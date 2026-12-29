import type { z } from 'zod';

export interface AgentSkillMeta {
  name: string;
  agent: string;
  description: string;
  filePath: string;
}

export interface AgentSkill extends AgentSkillMeta {
  body: string;
}

export interface AgentTraceStep {
  step: number;
  tool: string;
  status: 'ok' | 'skipped' | 'error';
  summary: string;
  durationMs: number;
}

export interface AgentToolDefinition<TInput = unknown, TOutput = unknown> {
  name: string;
  description: string;
  inputSchema: z.ZodType<TInput>;
  execute: (input: TInput) => Promise<TOutput>;
}

export interface AgentUsageSummary {
  estimatedInputTokens: number;
  estimatedOutputTokens: number;
  estimatedCostPhp: number;
  geminiUsed: boolean;
  fallbackReason?: string;
}
