import type { z } from 'zod';
import type {
  RunGeminiFunctionCallingStepOptions,
  RunGeminiFunctionCallingStepResult,
} from '../gemini.ts';

// ============================================================
// SHARED AGENT SKILL, TRACE & USAGE TYPES (PR #2 + RUNTIME)
// ============================================================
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

// ============================================================
// FUNCTION-CALLING AGENT RUNTIME TYPES
// ============================================================
export type AgentActionType = 'open_tool' | 'open_product' | 'open_myshelf' | 'apply_draft';

export interface AgentAction {
  type: AgentActionType;
  label: string;
  payload: Record<string, unknown>;
}

export interface VerifiedAgentUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  idToken: string;
}

export interface AgentToolTrace {
  step: number;
  toolName: string;
  ok: boolean;
  durationMs: number;
  errorCode?: string;
}

export interface AgentToolResult {
  data: unknown;
  actions?: AgentAction[];
}

export interface AgentToolContext {
  agentId: string;
  auth: VerifiedAgentUser | null;
  pageContext?: string;
  loadedSkills: Set<string>;
  emitAction: (action: AgentAction) => void;
}

export interface AgentTool<TSchema extends z.ZodTypeAny = z.ZodTypeAny> {
  name: string;
  description: string;
  parameters: TSchema;
  requiresAuth?: boolean;
  execute: (args: z.infer<TSchema>, ctx: AgentToolContext) => Promise<AgentToolResult | unknown>;
}

export interface AgentDefinition {
  id: string;
  name: string;
  systemPrompt: string;
  maxSteps?: number;
  temperature?: number;
  skillsAgentDir?: string;
  tools: AgentTool<any>[];
}

export interface AgentMessage {
  role: 'user' | 'assistant';
  content: string;
}

export type AgentStoppedReason =
  | 'completed'
  | 'max_steps'
  | 'budget_exceeded'
  | 'not_configured'
  | 'error';

export interface AgentTokenUsage {
  inputTokens: number;
  outputTokens: number;
  estimatedCostPhp: number;
  steps: number;
}

export interface AgentRunResult {
  reply: string;
  actions: AgentAction[];
  toolCallsUsed: string[];
  skillsLoaded: string[];
  tokenUsage: AgentTokenUsage;
  stoppedReason: AgentStoppedReason;
  traces: AgentToolTrace[];
}

export type AgentStepRunner = (
  opts: RunGeminiFunctionCallingStepOptions,
) => Promise<RunGeminiFunctionCallingStepResult>;

export interface RunAgentOptions {
  message: string;
  history?: AgentMessage[];
  context?: string;
  auth?: VerifiedAgentUser | null;
  /** Optional dependency injection for deterministic unit tests. */
  stepRunner?: AgentStepRunner;
  /** Disable console trace logging in quiet unit test runs. */
  silentLogs?: boolean;
}
