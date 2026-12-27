import { GoogleGenAI } from '@google/genai';
import { APP_CONFIG } from './config.ts';

let sharedClient: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }
  if (!sharedClient) {
    sharedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return sharedClient;
}

// Conservative server-side spend tracking (reset daily/monthly in Asia/Manila timezone)
interface SpendState {
  dailyKey: string;
  monthlyKey: string;
  dailyPhp: number;
  monthlyPhp: number;
  inputTokensToday: number;
  outputTokensToday: number;
  callsToday: number;
  alertsTriggered: string[];
  dailyBudgetPhp: number;
  monthlyBudgetPhp: number;
}

function getManilaKeys() {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_CONFIG.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const dateStr = fmt.format(now); // YYYY-MM-DD
  return { dailyKey: dateStr, monthlyKey: dateStr.slice(0, 7) };
}

const spendState: SpendState = {
  ...getManilaKeys(),
  dailyPhp: 0,
  monthlyPhp: 0,
  inputTokensToday: 0,
  outputTokensToday: 0,
  callsToday: 0,
  alertsTriggered: [],
  dailyBudgetPhp: APP_CONFIG.dailyAiBudgetPhp,
  monthlyBudgetPhp: APP_CONFIG.monthlyAiBudgetPhp,
};

function rolloverIfNeeded() {
  const { dailyKey, monthlyKey } = getManilaKeys();
  if (spendState.dailyKey !== dailyKey) {
    spendState.dailyKey = dailyKey;
    spendState.dailyPhp = 0;
    spendState.inputTokensToday = 0;
    spendState.outputTokensToday = 0;
    spendState.callsToday = 0;
    spendState.alertsTriggered = [];
  }
  if (spendState.monthlyKey !== monthlyKey) {
    spendState.monthlyKey = monthlyKey;
    spendState.monthlyPhp = 0;
  }
}

export function getSpendSnapshot() {
  rolloverIfNeeded();
  return {
    ...spendState,
    dailyPercent: spendState.dailyBudgetPhp > 0 ? Math.min(100, (spendState.dailyPhp / spendState.dailyBudgetPhp) * 100) : 0,
    monthlyPercent: spendState.monthlyBudgetPhp > 0 ? Math.min(100, (spendState.monthlyPhp / spendState.monthlyBudgetPhp) * 100) : 0,
    model: APP_CONFIG.geminiModel,
    configured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
  };
}

export function updateSpendLimits(dailyBudgetPhp: number, monthlyBudgetPhp: number) {
  rolloverIfNeeded();
  spendState.dailyBudgetPhp = Math.max(0, Math.min(100000, dailyBudgetPhp));
  spendState.monthlyBudgetPhp = Math.max(0, Math.min(1000000, monthlyBudgetPhp));
  return getSpendSnapshot();
}

function recordSpend(inputChars: number, outputChars: number) {
  rolloverIfNeeded();
  const estIn = Math.ceil(inputChars / 4);
  const estOut = Math.ceil(outputChars / 4);
  const cost =
    (estIn / 1000) * APP_CONFIG.estimatedPhpPer1kInputTokens +
    (estOut / 1000) * APP_CONFIG.estimatedPhpPer1kOutputTokens;

  spendState.inputTokensToday += estIn;
  spendState.outputTokensToday += estOut;
  spendState.callsToday += 1;
  spendState.dailyPhp += cost;
  spendState.monthlyPhp += cost;

  const pct = spendState.dailyBudgetPhp > 0 ? (spendState.dailyPhp / spendState.dailyBudgetPhp) * 100 : 0;
  for (const threshold of [50, 75, 90, 100]) {
    const label = `${spendState.dailyKey}:${threshold}`;
    if (pct >= threshold && !spendState.alertsTriggered.includes(label)) {
      spendState.alertsTriggered.push(label);
    }
  }
  return { estimatedInputTokens: estIn, estimatedOutputTokens: estOut, estimatedCostPhp: cost };
}

function assertWithinBudget(estimatedMaxPhp: number) {
  rolloverIfNeeded();
  if (spendState.dailyPhp + estimatedMaxPhp > spendState.dailyBudgetPhp) {
    throw new Error('DAILY_AI_BUDGET_EXCEEDED');
  }
  if (spendState.monthlyPhp + estimatedMaxPhp > spendState.monthlyBudgetPhp) {
    throw new Error('MONTHLY_AI_BUDGET_EXCEEDED');
  }
}

export interface RunGeminiTextOptions {
  prompt: string;
  systemInstruction: string;
  thinkingLevel?: 'minimal' | 'low' | 'medium';
  responseSchema?: Record<string, unknown>;
}

export async function runGeminiText(opts: RunGeminiTextOptions): Promise<{
  text: string;
  usage: { estimatedInputTokens: number; estimatedOutputTokens: number; estimatedCostPhp: number };
}> {
  const ai = getClient();
  const inputLen = opts.prompt.length + opts.systemInstruction.length;
  const estMax = ((inputLen / 4 + 2000) / 1000) * APP_CONFIG.estimatedPhpPer1kOutputTokens;
  assertWithinBudget(estMax);

  const interaction = await ai.interactions.create({
    model: APP_CONFIG.geminiModel,
    input: opts.prompt,
    system_instruction: opts.systemInstruction,
    generation_config: opts.thinkingLevel ? { thinking_level: opts.thinkingLevel } : { thinking_level: 'low' },
    response_format: opts.responseSchema
      ? {
          type: 'text',
          mime_type: 'application/json',
          schema: opts.responseSchema,
        }
      : undefined,
    store: false,
  });

  const text = interaction.output_text?.trim() || '';
  const usage = recordSpend(inputLen, text.length);
  return { text, usage };
}

export async function runGeminiImageOcr(opts: {
  base64Data: string;
  mimeType: string;
  prompt: string;
  systemInstruction: string;
  responseSchema?: Record<string, unknown>;
}): Promise<{
  text: string;
  usage: { estimatedInputTokens: number; estimatedOutputTokens: number; estimatedCostPhp: number };
}> {
  const ai = getClient();
  assertWithinBudget(0.5);

  const interaction = await ai.interactions.create({
    model: APP_CONFIG.geminiModel,
    input: [
      {
        type: 'image',
        mime_type: opts.mimeType,
        data: opts.base64Data,
      },
      {
        type: 'text',
        text: opts.prompt,
      },
    ],
    system_instruction: opts.systemInstruction,
    generation_config: { thinking_level: 'low' },
    response_format: opts.responseSchema
      ? {
          type: 'text',
          mime_type: 'application/json',
          schema: opts.responseSchema,
        }
      : undefined,
    store: false,
  });

  const text = interaction.output_text?.trim() || '';
  const usage = recordSpend(opts.prompt.length + opts.systemInstruction.length + 1200, text.length);
  return { text, usage };
}
