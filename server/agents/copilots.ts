import { getFirestoreDoc } from './firestoreRest.ts';
import { runAgent } from './runtime.ts';
import { createMedLedgerTools, type ProposedChange } from './tools/medledgerTools.ts';
import { createShiftCraftTools } from './tools/shiftcraftTools.ts';
import { createQBankTools } from './tools/qbankTools.ts';
import {
  createPayrollCopilotTools,
  createRentfolioCopilotTools,
  createStatsCopilotTools,
} from './tools/proCopilotTools.ts';
import type {
  AgentAction,
  AgentDefinition,
  AgentMessage,
  AgentRunResult,
  AgentStepRunner,
} from './types.ts';
import {
  fetchProductEntitlement,
  verifyFirebaseIdToken,
  type ServerLicensedProductId,
} from '../shiftcraftLicense.ts';

export type CopilotAppId =
  | 'medledger'
  | 'shiftcraft'
  | 'qbank'
  | 'payroll-pro'
  | 'rentfolio'
  | 'stats-pro';

export const COPILOT_APP_IDS: readonly CopilotAppId[] = [
  'medledger',
  'shiftcraft',
  'qbank',
  'payroll-pro',
  'rentfolio',
  'stats-pro',
] as const;

export function isCopilotAppId(raw: string): raw is CopilotAppId {
  return (COPILOT_APP_IDS as readonly string[]).includes(raw);
}

const APP_LICENSE_MAP: Record<CopilotAppId, { productId: ServerLicensedProductId; title: string }> = {
  medledger: { productId: 'medledger', title: 'MedLedger PH Tax Copilot' },
  shiftcraft: { productId: 'shiftcraft', title: 'ShiftCraft Roster Copilot' },
  qbank: { productId: 'med-board-qbank', title: 'MedBoard QBank Study Tutor' },
  'payroll-pro': { productId: 'ph-salary-payroll-pro', title: 'Payroll Pro Copilot' },
  rentfolio: { productId: 'rentfolio', title: 'Rentfolio Landlord Copilot' },
  'stats-pro': { productId: 'research-stats-pro', title: 'Research Stats Pro Copilot' },
};

const APP_SYSTEM_PROMPTS: Record<CopilotAppId, string> = {
  medledger: [
    'You are the MedLedger PH Tax Copilot for Philippine physicians.',
    'Always load relevant skills (`ph-physician-tax` or `form-2307-reconciliation`) and call verified tools (`simulate_tax_regimes`, `audit_2307_credits`, `parse_pf_remittance_note`, `get_upcoming_bir_deadlines`) instead of guessing numbers.',
    'Never store or transmit patient-identifying clinical data. Always note that outputs are decision-support estimates, not formal CPA advice.',
  ].join('\n'),
  shiftcraft: [
    'You are the ShiftCraft Roster Copilot for clinic and small-team duty managers.',
    'Always load relevant skills (`clinical-roster-rules` or `leave-conflict-resolution`) and call `audit_roster_conflicts`, `compute_staff_fairness_metrics`, or `propose_shift_swaps` before giving roster advice.',
    'Proposed roster edits require the manager to click Apply to Workspace.',
  ].join('\n'),
  qbank: [
    'You are the MedBoard QBank PLE Study Tutor covering all 12 Philippine Physician Licensure Examination subjects.',
    'Load `ple-high-yield-tutor` or `distractor-analysis` as appropriate. Use `list_qbank_subjects`, `fetch_qbank_questions`, and `analyze_study_weaknesses` so drills and stats use real question bank items.',
    'Give Socratic hints first when requested, concise high-yield pearls, and clear distractor rationales.',
  ].join('\n'),
  'payroll-pro': [
    'You are the Philippine Salary & Payroll Pro Copilot.',
    'Load `ph-payroll-compliance` and always call `run_payroll_scenario` to compute SSS, PhilHealth, Pag-IBIG, BIR TRAIN tax, net pay, and 13th month accrual deterministically.',
    'Remind users to confirm current agency circulars before formal remittance.',
  ].join('\n'),
  rentfolio: [
    'You are the Rentfolio Philippine Landlord Copilot.',
    'Load `ph-landlord-ops` and call `summarize_rent_arrears` or `draft_tenant_notice`.',
    'Notices are strictly drafts in English or Taglish and are NEVER auto-sent.',
  ].join('\n'),
  'stats-pro': [
    'You are the Research Stats Pro Biostatistics Copilot.',
    'Load `biostats-test-selection` and call `recommend_statistical_test` or `run_verified_stat_test` so every p-value, confidence interval, and effect size is computed deterministically.',
    'Report results in clean APA 7th edition style with assumption caveats.',
  ].join('\n'),
};

function summarizeWorkspaceContext(appId: CopilotAppId, state: Record<string, unknown>): string {
  try {
    if (appId === 'medledger') {
      const income = Array.isArray(state.income) ? state.income.length : 0;
      const expenses = Array.isArray(state.expenses) ? state.expenses.length : 0;
      const certs = Array.isArray(state.credits2307) ? state.credits2307.length : 0;
      const profile = (state.profile && typeof state.profile === 'object' ? state.profile : {}) as Record<string, unknown>;
      return `MedLedger workspace (read-only snapshot, not persisted): year=${state.activeYear ?? 'current'}, regime=${profile.regime ?? '8_percent'}, taxpayerType=${profile.taxpayerType ?? 'purely_self_employed'}, incomeEntries=${income}, expenseEntries=${expenses}, certs2307=${certs}.`;
    }
    if (appId === 'shiftcraft') {
      const emps = Array.isArray(state.employees) ? state.employees.length : 0;
      const shifts = Array.isArray(state.shiftTemplates) ? state.shiftTemplates.length : 0;
      const leaves = Array.isArray(state.leaves) ? state.leaves.length : 0;
      const dates = Array.isArray(state.visibleDates) ? state.visibleDates : [];
      return `ShiftCraft workspace: period=${state.periodLabel ?? ''}, employees=${emps}, shiftTemplates=${shifts}, leaves=${leaves}, dates=${dates[0] ?? ''}..${dates[dates.length - 1] ?? ''}.`;
    }
    if (appId === 'qbank') {
      const attempts = Array.isArray(state.attemptHistory) ? state.attemptHistory.length : 0;
      const activeQ = state.activeQuestion && typeof state.activeQuestion === 'object'
        ? JSON.stringify(state.activeQuestion).slice(0, 1200)
        : 'none';
      return `MedBoard QBank workspace: activeSubject=${state.activeSubject ?? 'all'}, attemptsRecorded=${attempts}, activeQuestion=${activeQ}`;
    }
    if (appId === 'payroll-pro') {
      const staff = Array.isArray(state.employees) ? state.employees.length : 0;
      return `Payroll Pro workspace: payFrequency=${state.payFrequency ?? 'semi-monthly'}, employees=${staff}.`;
    }
    if (appId === 'rentfolio') {
      const units = Array.isArray(state.units) ? state.units.length : 0;
      const leases = Array.isArray(state.leases) ? state.leases.length : 0;
      return `Rentfolio workspace: monthKey=${state.monthKey ?? ''}, units=${units}, leases=${leases}.`;
    }
    const rows = typeof state.rowCount === 'number' ? state.rowCount : 0;
    const cols = Array.isArray(state.columns) ? (state.columns as string[]).join(', ') : '';
    return `Research Stats Pro workspace: activeTab=${state.activeTab ?? ''}, rowCount=${rows}, columns=[${cols}].`;
  } catch {
    return `${appId} workspace snapshot provided.`;
  }
}

export interface CopilotAccessDecision {
  allowed: boolean;
  accessMode: 'licensed' | 'credit' | 'free_trial' | 'denied';
  statusCode?: number;
  error?: string;
}

export async function checkCopilotAccess(options: {
  appId: CopilotAppId;
  idToken?: string | null;
  guestFreeUsesRemaining: number;
}): Promise<CopilotAccessDecision> {
  const { productId, title } = APP_LICENSE_MAP[options.appId];

  if (options.idToken) {
    const entitlementCheck = await fetchProductEntitlement(options.idToken, productId);
    if (entitlementCheck.license) {
      return { allowed: true, accessMode: 'licensed' };
    }
    const identity = await verifyFirebaseIdToken(options.idToken);
    if (identity) {
      try {
        const profile = await getFirestoreDoc('users', identity.uid, options.idToken);
        const credits = typeof profile?.creditBalance === 'number' ? profile.creditBalance : 0;
        const freeLeft = typeof profile?.freeUsesRemaining === 'number' ? profile.freeUsesRemaining : 0;
        if (credits > 0) return { allowed: true, accessMode: 'credit' };
        if (freeLeft > 0) return { allowed: true, accessMode: 'free_trial' };
      } catch {
        // Fall through to guest trial allowance check
      }
    }
  }

  if (options.guestFreeUsesRemaining > 0) {
    return { allowed: true, accessMode: 'free_trial' };
  }

  return {
    allowed: false,
    accessMode: 'denied',
    statusCode: 402,
    error: `Your 3 complimentary trial uses are exhausted. Unlock the ${title.replace(' Copilot', '').replace(' Study Tutor', '')} full license or top up credits to continue using Copilot.`,
  };
}

export interface CopilotRunResult {
  appId: CopilotAppId;
  title: string;
  reply: string;
  proposedChanges: ProposedChange[];
  actions: AgentAction[];
  toolCallsUsed: string[];
  skillsLoaded: string[];
  tokenUsage: AgentRunResult['tokenUsage'];
  stoppedReason: AgentRunResult['stoppedReason'];
}

export async function runAppCopilot(options: {
  appId: CopilotAppId;
  message: string;
  history?: AgentMessage[];
  workspaceState?: Record<string, unknown>;
  stepRunner?: AgentStepRunner;
  silentLogs?: boolean;
}): Promise<CopilotRunResult> {
  const workspaceState = options.workspaceState || {};
  const proposedChanges: ProposedChange[] = [];

  const tools =
    options.appId === 'medledger'
      ? createMedLedgerTools({ workspaceState, proposedChanges })
      : options.appId === 'shiftcraft'
        ? createShiftCraftTools({ workspaceState, proposedChanges })
        : options.appId === 'qbank'
          ? createQBankTools({ workspaceState, proposedChanges })
          : options.appId === 'payroll-pro'
            ? createPayrollCopilotTools({ workspaceState, proposedChanges })
            : options.appId === 'rentfolio'
              ? createRentfolioCopilotTools({ workspaceState, proposedChanges })
              : createStatsCopilotTools();

  const definition: AgentDefinition = {
    id: `copilot-${options.appId}`,
    name: APP_LICENSE_MAP[options.appId].title,
    skillsAgentDir: `copilots/${options.appId}`,
    maxSteps: 5,
    temperature: 0.25,
    systemPrompt: APP_SYSTEM_PROMPTS[options.appId],
    tools,
  };

  const contextSummary = summarizeWorkspaceContext(options.appId, workspaceState);
  const result = await runAgent(definition, {
    message: options.message,
    history: options.history,
    context: contextSummary,
    stepRunner: options.stepRunner,
    silentLogs: options.silentLogs,
  });

  return {
    appId: options.appId,
    title: APP_LICENSE_MAP[options.appId].title,
    reply: result.reply,
    proposedChanges,
    actions: result.actions,
    toolCallsUsed: result.toolCallsUsed,
    skillsLoaded: result.skillsLoaded,
    tokenUsage: result.tokenUsage,
    stoppedReason: result.stoppedReason,
  };
}
