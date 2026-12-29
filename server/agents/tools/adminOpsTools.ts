import crypto from 'crypto';
import { z } from 'zod';
import { APP_CONFIG, getIntegrationStatuses } from '../../config.ts';
import { fetchLiveExchangeRates } from '../../fx.ts';
import { getSpendSnapshot } from '../../gemini.ts';
import { PH_RATE_TABLES } from '../../ledger.ts';
import { CREDIT_PACKAGES_SERVER, PRODUCT_LICENSES_SERVER } from '../../payments.ts';
import {
  createFirestoreDoc,
  listFirestoreDocs,
  resolveAdminFirestoreToken,
  upsertFirestoreDoc,
} from '../firestoreRest.ts';
import { createLoadSkillTool } from '../skillLoader.ts';
import type { AgentTool } from '../types.ts';

export type OpsMode = 'daily_brief' | 'qrph_triage' | 'rate_watchdog' | 'site_health' | 'full_autopilot';

export interface PersistedOpsReport {
  id: string;
  mode: OpsMode;
  summaryMarkdown: string;
  alertsCount: number;
  generatedAt: string;
  triggeredBy?: string;
  persistedToFirestore: boolean;
}

export interface CreatedApprovalItem {
  id: string;
  title: string;
  reason: string;
  category: string;
  recommendedAction: string;
  status: 'pending';
  createdAt: string;
  persistedToFirestore: boolean;
}

export interface OpsRunArtifacts {
  approvalsCreated: CreatedApprovalItem[];
  savedReport: PersistedOpsReport | null;
}

// In-memory cache of latest persisted ops reports (supplements Firestore when running locally or offline)
const memoryOpsReports = new Map<string, PersistedOpsReport>();

export function getMemoryOpsReports(): PersistedOpsReport[] {
  return Array.from(memoryOpsReports.values()).sort((a, b) =>
    b.generatedAt.localeCompare(a.generatedAt),
  );
}

export function setMemoryOpsReport(report: PersistedOpsReport): void {
  memoryOpsReports.set(report.id, report);
}

const AUTHORITATIVE_PACKAGES = new Map<string, { amountPhp: number; credits: number }>([
  ...CREDIT_PACKAGES_SERVER.map((p) => [p.id, { amountPhp: p.pricePhp, credits: p.credits }] as const),
  ...PRODUCT_LICENSES_SERVER.map((p) => [p.id, { amountPhp: p.pricePhp, credits: p.credits }] as const),
]);

function hoursSince(isoDate: string): number {
  const ts = Date.parse(isoDate);
  if (!Number.isFinite(ts)) return 0;
  return Math.max(0, Math.round(((Date.now() - ts) / 3_600_000) * 10) / 10);
}

function daysSince(dateStr: string): number {
  const ts = Date.parse(dateStr);
  if (!Number.isFinite(ts)) return 0;
  return Math.max(0, Math.floor((Date.now() - ts) / 86_400_000));
}

export function createAdminOpsTools(options: {
  getBearerToken: () => Promise<string | null>;
  triggeredBy: string;
  artifacts: OpsRunArtifacts;
}): AgentTool<any>[] {
  const PendingOrdersSchema = z.object({
    limit: z.number().int().min(1).max(100).optional().describe('Max orders to inspect (default 50).'),
  });

  const getPendingQrphOrdersTool: AgentTool<typeof PendingOrdersSchema> = {
    name: 'get_pending_qrph_orders',
    description: 'Read pending QR Ph payment orders from Firestore with age in hours, duplicate reference flags, and amount mismatch checks. Strictly read-only.',
    parameters: PendingOrdersSchema,
    async execute(args) {
      const token = await options.getBearerToken();
      if (!token) {
        return {
          data: {
            firestoreAvailable: false,
            note: 'Firestore admin token unavailable in this environment; no paymentOrders were read.',
            pendingOrders: [],
            pendingCount: 0,
            totalPendingPhp: 0,
          },
        };
      }

      const docs = await listFirestoreDocs('paymentOrders', token, args.limit ?? 50);
      const refCounts = new Map<string, number>();
      for (const d of docs) {
        const ref = String(d.referenceNumber || '').trim().toUpperCase();
        if (ref) refCounts.set(ref, (refCounts.get(ref) || 0) + 1);
      }

      const statusCounts = { pending_verification: 0, verified: 0, rejected: 0 };
      let verifiedRevenuePhp = 0;

      const pendingOrders: Array<Record<string, unknown>> = [];
      for (const d of docs) {
        const st = String(d.status || 'pending_verification');
        if (st === 'verified') {
          statusCounts.verified += 1;
          verifiedRevenuePhp += typeof d.amountPhp === 'number' ? d.amountPhp : 0;
          continue;
        }
        if (st === 'rejected') {
          statusCounts.rejected += 1;
          continue;
        }
        statusCounts.pending_verification += 1;

        const createdAt = String(d.createdAt || '');
        const ageHours = hoursSince(createdAt);
        const ref = String(d.referenceNumber || '').trim();
        const duplicateRef = Boolean(ref && (refCounts.get(ref.toUpperCase()) || 0) > 1);
        const pkgId = String(d.packageId || '');
        const amountPhp = typeof d.amountPhp === 'number' ? d.amountPhp : 0;
        const credits = typeof d.credits === 'number' ? d.credits : 0;
        const expected = AUTHORITATIVE_PACKAGES.get(pkgId);
        const amountMismatch = !expected || expected.amountPhp !== amountPhp || expected.credits !== credits;

        pendingOrders.push({
          orderId: String(d.id || ''),
          orderRef: String(d.orderRef || ''),
          packageId: pkgId,
          packageName: String(d.packageName || ''),
          amountPhp,
          credits,
          referenceNumber: ref,
          ageHours,
          isStaleOver24h: ageHours > 24,
          duplicateReference: duplicateRef,
          amountMismatch,
          createdAt,
        });
      }

      pendingOrders.sort((a, b) => Number(b.ageHours || 0) - Number(a.ageHours || 0));

      return {
        data: {
          firestoreAvailable: true,
          statusCounts,
          verifiedRevenuePhp,
          pendingCount: pendingOrders.length,
          totalPendingPhp: pendingOrders.reduce((acc, o) => acc + Number(o.amountPhp || 0), 0),
          staleCount: pendingOrders.filter((o) => Boolean(o.isStaleOver24h)).length,
          duplicateReferenceCount: pendingOrders.filter((o) => Boolean(o.duplicateReference)).length,
          amountMismatchCount: pendingOrders.filter((o) => Boolean(o.amountMismatch)).length,
          pendingOrders,
          guardrail: 'Manual owner review only. Never auto-approve or allocate credits.',
        },
      };
    },
  };

  const OpenTicketsSchema = z.object({
    limit: z.number().int().min(1).max(100).optional().describe('Max tickets to inspect (default 50).'),
  });

  const getOpenSupportTicketsTool: AgentTool<typeof OpenTicketsSchema> = {
    name: 'get_open_support_tickets',
    description: 'Read unresolved support tickets from Firestore grouped by category and age.',
    parameters: OpenTicketsSchema,
    async execute(args) {
      const token = await options.getBearerToken();
      if (!token) {
        return {
          data: {
            firestoreAvailable: false,
            note: 'Firestore admin token unavailable in this environment; no supportTickets were read.',
            openCount: 0,
            tickets: [],
          },
        };
      }

      const docs = await listFirestoreDocs('supportTickets', token, args.limit ?? 50);
      const unresolved = docs
        .filter((d) => String(d.status || 'open') !== 'resolved')
        .map((d) => {
          const subject = String(d.subject || '');
          const catMatch = subject.match(/^\[([A-Z_]+)\]/);
          const category = catMatch ? catMatch[1].toLowerCase() : 'general';
          const createdAt = String(d.createdAt || '');
          const ageHours = hoursSince(createdAt);
          const urgency =
            category === 'payment' || category === 'download' || ageHours > 24 ? 'high' : 'normal';
          return {
            ticketId: String(d.id || ''),
            category,
            urgency,
            status: String(d.status || 'open'),
            subject,
            snippet: String(d.message || '').slice(0, 220),
            ageHours,
            createdAt,
          };
        })
        .sort((a, b) => (a.urgency === b.urgency ? b.ageHours - a.ageHours : a.urgency === 'high' ? -1 : 1));

      const byCategory: Record<string, number> = {};
      for (const t of unresolved) {
        byCategory[t.category] = (byCategory[t.category] || 0) + 1;
      }

      return {
        data: {
          firestoreAvailable: true,
          openCount: unresolved.length,
          highUrgencyCount: unresolved.filter((t) => t.urgency === 'high').length,
          byCategory,
          tickets: unresolved,
        },
      };
    },
  };

  const RecentReviewsSchema = z.object({
    days: z.number().int().min(1).max(90).optional().describe('Lookback window in days (default 14).'),
  });

  const getRecentProductReviewsTool: AgentTool<typeof RecentReviewsSchema> = {
    name: 'get_recent_product_reviews',
    description: 'Read recent product reviews from Firestore and highlight low ratings (<= 3) or bug/issue mentions.',
    parameters: RecentReviewsSchema,
    async execute(args) {
      const token = await options.getBearerToken();
      const windowDays = args.days ?? 14;
      if (!token) {
        return {
          data: {
            firestoreAvailable: false,
            note: 'Firestore admin token unavailable in this environment; no productReviews were read.',
            recentCount: 0,
            reviews: [],
          },
        };
      }

      const docs = await listFirestoreDocs('productReviews', token, 100);
      const cutoff = Date.now() - windowDays * 86_400_000;
      const bugRe = /\b(bug|error|broken|crash|stuck|failed|glitch|issue|problem|not working|hindi gumagana)\b/i;

      const recent = docs
        .filter((d) => {
          const ts = Date.parse(String(d.createdAt || ''));
          return Number.isFinite(ts) ? ts >= cutoff : true;
        })
        .map((d) => {
          const rating = typeof d.rating === 'number' ? d.rating : 0;
          const comment = String(d.comment || '');
          const title = String(d.title || '');
          return {
            reviewId: String(d.id || ''),
            productId: String(d.productId || ''),
            rating,
            verifiedBuyer: Boolean(d.verifiedBuyer),
            title,
            commentSnippet: comment.slice(0, 240),
            isLowRating: rating > 0 && rating <= 3,
            mentionsBug: bugRe.test(`${title} ${comment}`),
            createdAt: String(d.createdAt || ''),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      const avgRating =
        recent.length > 0
          ? Math.round((recent.reduce((sum, r) => sum + r.rating, 0) / recent.length) * 100) / 100
          : null;

      return {
        data: {
          firestoreAvailable: true,
          windowDays,
          totalStoredReviews: docs.length,
          recentCount: recent.length,
          averageRating: avgRating,
          lowRatingCount: recent.filter((r) => r.isLowRating).length,
          bugMentionCount: recent.filter((r) => r.mentionsBug).length,
          reviews: recent.slice(0, 25),
        },
      };
    },
  };

  const EmptySchema = z.object({});

  const getAiSpendAndIntegrationsTool: AgentTool<typeof EmptySchema> = {
    name: 'get_ai_spend_and_integrations',
    description: 'Return live AI spend vs daily/monthly PHP budget caps and integration configuration status (never exposing secret values).',
    parameters: EmptySchema,
    async execute() {
      const spend = getSpendSnapshot();
      const integrations = getIntegrationStatuses();
      return {
        data: {
          timezone: APP_CONFIG.timezone,
          spend,
          integrationsSummary: {
            total: integrations.length,
            liveOrConfigured: integrations.filter((i) => i.status === 'configured' || i.status === 'live_mode').length,
            missingConfiguration: integrations
              .filter((i) => i.status === 'missing_configuration')
              .map((i) => ({ id: i.id, name: i.name, requiredEnvVars: i.requiredEnvVars })),
            providerApprovalRequired: integrations
              .filter((i) => i.status === 'provider_approval_required')
              .map((i) => ({ id: i.id, name: i.name, requiredEnvVars: i.requiredEnvVars })),
          },
          integrations,
        },
      };
    },
  };

  const checkSiteEndpointsTool: AgentTool<typeof EmptySchema> = {
    name: 'check_site_endpoints',
    description: 'Run safe bounded-timeout health checks on internal health state, live currency FX provider, and Crossref citation API.',
    parameters: EmptySchema,
    async execute() {
      const healthCheck = {
        endpoint: '/api/health',
        ok: true,
        service: 'The Idea Shelf',
        timezone: APP_CONFIG.timezone,
        checkedAt: new Date().toISOString(),
      };

      const fxStart = Date.now();
      let fxCheck: Record<string, unknown>;
      try {
        const fx = await fetchLiveExchangeRates('PHP');
        fxCheck = {
          endpoint: '/api/tools/currency-rates',
          ok: Boolean(fx && fx.rates && typeof fx.rates.USD === 'number'),
          latencyMs: Date.now() - fxStart,
          source: fx?.source || 'unavailable',
          updatedAt: fx?.updatedAt || null,
        };
      } catch {
        fxCheck = {
          endpoint: '/api/tools/currency-rates',
          ok: false,
          latencyMs: Date.now() - fxStart,
          error: 'FX_FETCH_ERROR',
        };
      }

      const xrefStart = Date.now();
      let crossrefCheck: Record<string, unknown>;
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const res = await fetch('https://api.crossref.org/works?rows=1', {
          headers: { 'User-Agent': 'TheIdeaShelf/1.0 (OpsHealthCheck)' },
          signal: controller.signal,
        });
        clearTimeout(timer);
        crossrefCheck = {
          endpoint: '/api/tools/reference-check (Crossref)',
          ok: res.ok,
          statusCode: res.status,
          latencyMs: Date.now() - xrefStart,
        };
      } catch {
        crossrefCheck = {
          endpoint: '/api/tools/reference-check (Crossref)',
          ok: false,
          latencyMs: Date.now() - xrefStart,
          error: 'CROSSREF_TIMEOUT_OR_NETWORK_ERROR',
        };
      }

      const checks = [healthCheck, fxCheck, crossrefCheck];
      const failingCount = checks.filter((c) => !c.ok).length;

      return {
        data: {
          allHealthy: failingCount === 0,
          failingCount,
          checks,
        },
      };
    },
  };

  const inspectPhRateTablesTool: AgentTool<typeof EmptySchema> = {
    name: 'inspect_ph_rate_tables',
    description: 'Inspect current Philippine BIR, SSS, PhilHealth, and Pag-IBIG reference schedules, last-verified dates, and official agency URLs.',
    parameters: EmptySchema,
    async execute() {
      const tables = PH_RATE_TABLES.map((t) => {
        const ageDays = daysSince(t.dateVerified);
        const needsReview = t.status === 'review_recommended' || ageDays > 90;
        return {
          ...t,
          daysSinceVerified: ageDays,
          needsReview,
        };
      });

      return {
        data: {
          checkedAt: new Date().toISOString(),
          totalTables: tables.length,
          flaggedCount: tables.filter((t) => t.needsReview).length,
          tables,
        },
      };
    },
  };

  const CreateApprovalSchema = z.object({
    title: z.string().min(4).max(160).describe('Short action-oriented approval title.'),
    reason: z.string().min(10).max(1500).describe('Evidence-based reason why owner approval or review is required.'),
    category: z.enum(['payment_triage', 'ph_rates', 'support_escalation', 'site_health', 'budget', 'other']),
    recommendedAction: z.string().min(5).max(800).describe('Concrete recommended action for the owner to review.'),
  });

  const createApprovalRequestTool: AgentTool<typeof CreateApprovalSchema> = {
    name: 'create_approval_request',
    description: 'Create a pending owner approval item under /approvalRequests/{requestId} for any risky, financial, compliance, or operational decision.',
    parameters: CreateApprovalSchema,
    async execute(args) {
      const requestId = `apr_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
      const createdAt = new Date().toISOString();
      const docData = {
        id: requestId,
        title: args.title.trim(),
        reason: args.reason.trim(),
        category: args.category,
        recommendedAction: args.recommendedAction.trim(),
        status: 'pending' as const,
        createdBy: `ops_agent:${options.triggeredBy}`,
        createdAt,
      };

      const token = await options.getBearerToken();
      let persistedToFirestore = false;
      if (token) {
        try {
          await createFirestoreDoc('approvalRequests', requestId, docData, token);
          persistedToFirestore = true;
        } catch {
          persistedToFirestore = false;
        }
      }

      const item: CreatedApprovalItem = {
        id: requestId,
        title: docData.title,
        reason: docData.reason,
        category: docData.category,
        recommendedAction: docData.recommendedAction,
        status: 'pending',
        createdAt,
        persistedToFirestore,
      };
      options.artifacts.approvalsCreated.push(item);

      return {
        data: {
          requestId,
          status: 'pending',
          persistedToFirestore,
          note: persistedToFirestore
            ? 'Saved to Firestore /approvalRequests for owner review.'
            : 'Recorded in run output (Firestore persistence unavailable in this session).',
        },
      };
    },
  };

  const SaveOpsReportSchema = z.object({
    mode: z.enum(['daily_brief', 'qrph_triage', 'rate_watchdog', 'site_health', 'full_autopilot']),
    summaryMarkdown: z.string().min(20).max(12000).describe('Complete Markdown operations report.'),
    alertsCount: z.number().int().min(0).max(500).describe('Count of actionable alerts or flagged items.'),
    generatedAt: z.string().max(64).optional().describe('ISO timestamp when generated (defaults to now).'),
  });

  const saveOpsReportTool: AgentTool<typeof SaveOpsReportSchema> = {
    name: 'save_ops_report',
    description: 'Persist the completed Ops Agent Markdown report to /adminSettings/ops_latest_<mode>.',
    parameters: SaveOpsReportSchema,
    async execute(args) {
      const docId = `ops_latest_${args.mode}`;
      const generatedAt = args.generatedAt && !Number.isNaN(Date.parse(args.generatedAt))
        ? args.generatedAt
        : new Date().toISOString();

      const payload = {
        id: docId,
        mode: args.mode,
        summaryMarkdown: args.summaryMarkdown.trim(),
        alertsCount: args.alertsCount,
        generatedAt,
        triggeredBy: options.triggeredBy,
      };

      const token = await options.getBearerToken();
      let persistedToFirestore = false;
      if (token) {
        try {
          await upsertFirestoreDoc('adminSettings', docId, payload, token);
          persistedToFirestore = true;
        } catch {
          persistedToFirestore = false;
        }
      }

      const report: PersistedOpsReport = {
        ...payload,
        persistedToFirestore,
      };
      setMemoryOpsReport(report);
      options.artifacts.savedReport = report;

      return {
        data: {
          savedDocId: docId,
          mode: args.mode,
          alertsCount: args.alertsCount,
          generatedAt,
          persistedToFirestore,
        },
      };
    },
  };

  return [
    createLoadSkillTool('admin-ops'),
    getPendingQrphOrdersTool,
    getOpenSupportTicketsTool,
    getRecentProductReviewsTool,
    getAiSpendAndIntegrationsTool,
    checkSiteEndpointsTool,
    inspectPhRateTablesTool,
    createApprovalRequestTool,
    saveOpsReportTool,
  ];
}

export async function resolveOpsToken(verifiedAdminToken?: string | null): Promise<string | null> {
  return resolveAdminFirestoreToken(verifiedAdminToken);
}
