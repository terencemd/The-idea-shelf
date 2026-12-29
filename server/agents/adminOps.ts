import crypto from 'crypto';
import type express from 'express';
import { APP_CONFIG } from '../config.ts';
import { verifyFirebaseIdToken } from '../shiftcraftLicense.ts';
import { listFirestoreDocs } from './firestoreRest.ts';
import { runAgent } from './runtime.ts';
import {
  createAdminOpsTools,
  getMemoryOpsReports,
  resolveOpsToken,
  setMemoryOpsReport,
  type CreatedApprovalItem,
  type OpsMode,
  type OpsRunArtifacts,
  type PersistedOpsReport,
} from './tools/adminOpsTools.ts';
import type { AgentDefinition, AgentRunResult, AgentStepRunner } from './types.ts';

export type { OpsMode, PersistedOpsReport, CreatedApprovalItem };

export interface AdminAuthResult {
  authorized: boolean;
  via?: 'admin_firebase' | 'scheduler_secret';
  actor?: string;
  idToken?: string | null;
  statusCode?: number;
  error?: string;
}

export function verifySchedulerSecretHeader(headerVal: string | undefined, expectedSecret: string | undefined): boolean {
  const provided = (headerVal || '').trim();
  const expected = (expectedSecret || '').trim();
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export async function verifyAdminOrSchedulerAuth(req: express.Request): Promise<AdminAuthResult> {
  const schedulerHeader =
    typeof req.headers['x-scheduler-secret'] === 'string' ? req.headers['x-scheduler-secret'] : undefined;
  if (schedulerHeader !== undefined) {
    if (verifySchedulerSecretHeader(schedulerHeader, process.env.SCHEDULER_SECRET)) {
      return {
        authorized: true,
        via: 'scheduler_secret',
        actor: 'cloud_scheduler',
        idToken: null,
      };
    }
    return {
      authorized: false,
      statusCode: 403,
      error: 'Invalid scheduler secret.',
    };
  }

  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const idToken = match?.[1]?.trim();
  if (!idToken) {
    return {
      authorized: false,
      statusCode: 401,
      error: 'Owner Firebase ID token or valid x-scheduler-secret is required.',
    };
  }

  const identity = await verifyFirebaseIdToken(idToken);
  if (!identity) {
    return {
      authorized: false,
      statusCode: 401,
      error: 'Invalid or expired Firebase ID token.',
    };
  }
  if (!identity.emailVerified || identity.email.toLowerCase() !== APP_CONFIG.adminEmail) {
    return {
      authorized: false,
      statusCode: 403,
      error: 'Admin Ops Agent is restricted to the verified platform owner account.',
    };
  }

  return {
    authorized: true,
    via: 'admin_firebase',
    actor: identity.email,
    idToken,
  };
}

function getManilaTimestampLabel(): string {
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: APP_CONFIG.timezone,
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(new Date());
}

const MODE_INSTRUCTIONS: Record<OpsMode, { skill: string; prompt: string }> = {
  daily_brief: {
    skill: 'daily-ops-brief',
    prompt:
      'Run the Daily Operations Brief. First load the `daily-ops-brief` skill, inspect pending QR Ph orders, open support tickets, recent product reviews, and AI spend/integrations, create approval request(s) only for urgent owner decisions, and persist the report via `save_ops_report` with mode `daily_brief`.',
  },
  qrph_triage: {
    skill: 'qrph-queue-triage',
    prompt:
      'Run QR Ph Payment Queue Triage. First load the `qrph-queue-triage` skill, inspect pending QR Ph orders for stale (>24h), duplicate reference numbers, or amount mismatches, file an approval request if any anomalies exist, and persist the checklist via `save_ops_report` with mode `qrph_triage`. Never approve or allocate credits.',
  },
  rate_watchdog: {
    skill: 'ph-rate-watchdog',
    prompt:
      'Run the Philippine Government Rate Table Watchdog. First load the `ph-rate-watchdog` skill, call `inspect_ph_rate_tables`, flag any schedules marked review_recommended or older than 90 days since verification with official agency URLs, file an approval request if review is needed, and persist via `save_ops_report` with mode `rate_watchdog`.',
  },
  site_health: {
    skill: 'site-health-audit',
    prompt:
      'Run a Site Health & Integration Audit. First load the `site-health-audit` skill, call `check_site_endpoints` and `get_ai_spend_and_integrations`, report latencies and missing env variable names (never secret values), file an approval request if any endpoint failed or AI spend >= 75%, and persist via `save_ops_report` with mode `site_health`.',
  },
  full_autopilot: {
    skill: 'daily-ops-brief',
    prompt:
      'Run a Full Autopilot Ops Sweep covering daily brief, QR Ph queue triage, PH rate watchdog, and site health audit. Call `get_pending_qrph_orders`, `get_open_support_tickets`, `get_recent_product_reviews`, `get_ai_spend_and_integrations`, `check_site_endpoints`, and `inspect_ph_rate_tables` cleanly in parallel batches, file approval request(s) for any flagged anomalies/reviews, and persist a unified executive Markdown report via `save_ops_report` with mode `full_autopilot`.',
  },
};

export interface AdminOpsRunResponse {
  mode: OpsMode;
  reportMarkdown: string;
  alertsCount: number;
  generatedAt: string;
  persistedToFirestore: boolean;
  approvalsCreated: CreatedApprovalItem[];
  toolCallsUsed: string[];
  skillsLoaded: string[];
  tokenUsage: AgentRunResult['tokenUsage'];
  stoppedReason: AgentRunResult['stoppedReason'];
}

export async function runAdminOpsAgent(options: {
  mode: OpsMode;
  adminIdToken?: string | null;
  triggeredBy: string;
  stepRunner?: AgentStepRunner;
  silentLogs?: boolean;
}): Promise<AdminOpsRunResponse> {
  const artifacts: OpsRunArtifacts = {
    approvalsCreated: [],
    savedReport: null,
  };

  let resolvedTokenPromise: Promise<string | null> | null = null;
  const getBearerToken = () => {
    if (!resolvedTokenPromise) {
      resolvedTokenPromise = resolveOpsToken(options.adminIdToken);
    }
    return resolvedTokenPromise;
  };

  const tools = createAdminOpsTools({
    getBearerToken,
    triggeredBy: options.triggeredBy,
    artifacts,
  });

  const agentDefinition: AgentDefinition = {
    id: 'admin-ops',
    name: 'Owner Ops Agent',
    skillsAgentDir: 'admin-ops',
    maxSteps: 6,
    temperature: 0.2,
    systemPrompt: [
      'You are the private Owner Operations Agent (/admin Autopilot) for The Idea Shelf.',
      `Current Asia/Manila timestamp: ${getManilaTimestampLabel()}.`,
      'Non-negotiable operational guardrails:',
      '1. NEVER approve, reject, or credit any QR Ph payment order. Only prepare human review checklists and file /approvalRequests items.',
      '2. NEVER invent metrics, revenue totals, ticket counts, circular numbers, or API statuses. Cite only verified tool outputs.',
      '3. NEVER print raw secrets, API keys, or tokens. Report only environment variable names.',
      '4. Call multiple independent read-only tools in parallel when possible to stay concise within the step limit.',
      '5. Always persist your final Markdown report using `save_ops_report` before giving your concluding reply.',
    ].join('\n'),
    tools,
  };

  const spec = MODE_INSTRUCTIONS[options.mode];
  const result = await runAgent(agentDefinition, {
    message: spec.prompt,
    context: `Admin Ops mode=${options.mode}; triggeredBy=${options.triggeredBy}`,
    stepRunner: options.stepRunner,
    silentLogs: options.silentLogs,
  });

  const generatedAt = artifacts.savedReport?.generatedAt || new Date().toISOString();
  const reportMarkdown = artifacts.savedReport?.summaryMarkdown || result.reply;
  const alertsCount = artifacts.savedReport?.alertsCount ?? artifacts.approvalsCreated.length;

  // Ensure a report is stored even if the model exited before calling save_ops_report
  if (!artifacts.savedReport && result.stoppedReason === 'completed' && reportMarkdown.length >= 20) {
    const saveTool = tools.find((t) => t.name === 'save_ops_report');
    if (saveTool) {
      try {
        await saveTool.execute(
          {
            mode: options.mode,
            summaryMarkdown: reportMarkdown,
            alertsCount,
            generatedAt,
          },
          {
            agentId: 'admin-ops',
            auth: null,
            loadedSkills: new Set(result.skillsLoaded),
            emitAction: () => {},
          },
        );
      } catch {
        // Keep in-memory report fallback cleanly
      }
    }
  }

  return {
    mode: options.mode,
    reportMarkdown,
    alertsCount,
    generatedAt,
    persistedToFirestore: artifacts.savedReport?.persistedToFirestore ?? false,
    approvalsCreated: artifacts.approvalsCreated,
    toolCallsUsed: result.toolCallsUsed,
    skillsLoaded: result.skillsLoaded,
    tokenUsage: result.tokenUsage,
    stoppedReason: result.stoppedReason,
  };
}

const VALID_OPS_MODES = new Set<string>(['daily_brief', 'qrph_triage', 'rate_watchdog', 'site_health', 'full_autopilot']);

export async function listRecentOpsRuns(adminIdToken?: string | null): Promise<PersistedOpsReport[]> {
  const byId = new Map<string, PersistedOpsReport>();
  for (const r of getMemoryOpsReports()) {
    byId.set(r.id, r);
  }

  const token = await resolveOpsToken(adminIdToken);
  if (token) {
    try {
      const docs = await listFirestoreDocs('adminSettings', token, 50);
      for (const doc of docs) {
        const id = String(doc.id || '');
        if (!id.startsWith('ops_latest_')) continue;
        const mode = String(doc.mode || id.replace('ops_latest_', ''));
        if (!VALID_OPS_MODES.has(mode)) continue;
        const report: PersistedOpsReport = {
          id,
          mode: mode as OpsMode,
          summaryMarkdown: String(doc.summaryMarkdown || ''),
          alertsCount: typeof doc.alertsCount === 'number' ? doc.alertsCount : 0,
          generatedAt: String(doc.generatedAt || ''),
          triggeredBy: doc.triggeredBy ? String(doc.triggeredBy) : undefined,
          persistedToFirestore: true,
        };
        setMemoryOpsReport(report);
        byId.set(id, report);
      }
    } catch {
      // Return memory cache if Firestore listing fails
    }
  }

  return Array.from(byId.values()).sort((a, b) => b.generatedAt.localeCompare(a.generatedAt));
}
