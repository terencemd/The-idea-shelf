import test from 'node:test';
import assert from 'node:assert/strict';
import { listAgentSkills } from './skillLoader.ts';
import { checkCopilotAccess, runAppCopilot } from './copilots.ts';
import { createMedLedgerTools } from './tools/medledgerTools.ts';
import { createShiftCraftTools } from './tools/shiftcraftTools.ts';
import { createQBankTools } from './tools/qbankTools.ts';
import {
  createPayrollCopilotTools,
  createRentfolioCopilotTools,
  createStatsCopilotTools,
} from './tools/proCopilotTools.ts';
import type { AgentStepRunner } from './types.ts';

const dummyCtx = {
  agentId: 'test-copilot',
  auth: null,
  loadedSkills: new Set<string>(),
  emitAction: () => {},
};

test('all 9 copilot Markdown skills load cleanly across all 6 flagship app folders', () => {
  assert.deepEqual(
    listAgentSkills('copilots/medledger').map((s) => s.name).sort(),
    ['form-2307-reconciliation', 'ph-physician-tax'],
  );
  assert.deepEqual(
    listAgentSkills('copilots/shiftcraft').map((s) => s.name).sort(),
    ['clinical-roster-rules', 'leave-conflict-resolution'],
  );
  assert.deepEqual(
    listAgentSkills('copilots/qbank').map((s) => s.name).sort(),
    ['distractor-analysis', 'ple-high-yield-tutor'],
  );
  assert.deepEqual(
    listAgentSkills('copilots/payroll-pro').map((s) => s.name),
    ['ph-payroll-compliance'],
  );
  assert.deepEqual(
    listAgentSkills('copilots/rentfolio').map((s) => s.name),
    ['ph-landlord-ops'],
  );
  assert.deepEqual(
    listAgentSkills('copilots/stats-pro').map((s) => s.name),
    ['biostats-test-selection'],
  );
});

test('checkCopilotAccess denies with 402 when free trial is exhausted and no license exists', async () => {
  const denied = await checkCopilotAccess({
    appId: 'medledger',
    idToken: null,
    guestFreeUsesRemaining: 0,
  });
  assert.equal(denied.allowed, false);
  assert.equal(denied.statusCode, 402);

  const allowed = await checkCopilotAccess({
    appId: 'medledger',
    idToken: null,
    guestFreeUsesRemaining: 2,
  });
  assert.equal(allowed.allowed, true);
  assert.equal(allowed.accessMode, 'free_trial');
});

test('MedLedger copilot tools simulate regimes, audit 2307 gaps, and parse PF remittance into proposedChanges', async () => {
  const proposed: Array<{ kind: string; label: string; summary: string; id: string; payload: Record<string, unknown> }> = [];
  const tools = createMedLedgerTools({
    workspaceState: {
      activeYear: 2026,
      profile: { regime: '8_percent', taxpayerType: 'purely_professional', isVatRegistered: false },
      income: [
        { date: '2026-02-10', payorName: 'Maxicare Healthcare', category: 'hmo_payout', grossAmount: 600000, taxWithheldAtSource: 30000 },
        { date: '2026-05-12', payorName: 'St. Lukes Medical Center', category: 'hospital_pf', grossAmount: 600000, taxWithheldAtSource: 30000 },
      ],
      expenses: [{ date: '2026-03-01', amount: 150000, deductible: true }],
      credits2307: [{ quarter: 1, taxYear: 2026, payorName: 'Maxicare Healthcare', taxWithheld: 30000 }],
    },
    proposedChanges: proposed,
  });

  const sim = (await tools.find((t) => t.name === 'simulate_tax_regimes')!.execute({}, dummyCtx)) as {
    data: { grossBusinessPhp: number; recommendedRegime: string; comparisons: Array<{ regime: string; totalTaxLiability: number }> };
  };
  assert.equal(sim.data.grossBusinessPhp, 1200000);
  assert.equal(sim.data.recommendedRegime, '8_percent');
  const eightPct = sim.data.comparisons.find((c) => c.regime === '8_percent');
  assert.equal(eightPct?.totalTaxLiability, 76000); // (1,200,000 - 250,000) * 0.08

  const audit = (await tools.find((t) => t.name === 'audit_2307_credits')!.execute({}, dummyCtx)) as {
    data: { discrepanciesCount: number; totalUnmatchedWithholdingPhp: number };
  };
  assert.equal(audit.data.discrepanciesCount, 1);
  assert.equal(audit.data.totalUnmatchedWithholdingPhp, 30000);

  const parsed = (await tools.find((t) => t.name === 'parse_pf_remittance_note')!.execute(
    { rawText: 'Hospital: Makati Medical Center\nProfessional Fee: PHP 25,000\nWithholding Tax (5%): PHP 1,250\nDate: 2026-06-15\nRef No: VCH-9910' },
    dummyCtx,
  )) as { data: { readyToApply: boolean } };
  assert.equal(parsed.data.readyToApply, true);
  assert.equal(proposed.length, 1);
  assert.equal(proposed[0].kind, 'add_income_entry');
});

test('ShiftCraft copilot tools detect leave collisions & clopenings and propose conflict-free swaps', async () => {
  const proposed: Array<{ kind: string; label: string; summary: string; id: string; payload: Record<string, unknown> }> = [];
  const tools = createShiftCraftTools({
    workspaceState: {
      visibleDates: ['2026-06-01', '2026-06-02'],
      employees: [
        { id: 'e1', name: 'Nurse Ana', role: 'RN', active: true },
        { id: 'e2', name: 'Nurse Ben', role: 'RN', active: true },
      ],
      shiftTemplates: [
        { id: 'am', code: 'AM', name: 'Morning', startTime: '07:00', endTime: '15:00', breakMinutes: 60, isOff: false },
        { id: 'pm', code: 'NS', name: 'Night', startTime: '22:00', endTime: '06:00', breakMinutes: 60, isOff: false },
      ],
      leaves: [{ employeeId: 'e1', startDate: '2026-06-02', endDate: '2026-06-02', status: 'approved', type: 'Vacation' }],
      assignments: {
        'e1__2026-06-01': 'pm',
        'e1__2026-06-02': 'am', // Both leave collision AND clopening!
      },
    },
    proposedChanges: proposed,
  });

  const audit = (await tools.find((t) => t.name === 'audit_roster_conflicts')!.execute({}, dummyCtx)) as {
    data: { errorCount: number; conflicts: Array<{ type: string }> };
  };
  assert.equal(audit.data.errorCount, 1);
  assert.ok(audit.data.conflicts.some((c) => c.type === 'leave_collision'));
  assert.ok(audit.data.conflicts.some((c) => c.type === 'clopening_rest_violation'));

  const swaps = (await tools.find((t) => t.name === 'propose_shift_swaps')!.execute(
    { targetDate: '2026-06-02', shiftId: 'am' },
    dummyCtx,
  )) as { data: { topCandidates: Array<{ employeeId: string }> } };
  assert.equal(swaps.data.topCandidates[0]?.employeeId, 'e2');
  assert.equal(proposed[0]?.kind, 'assign_shift');
});

test('MedBoard QBank copilot reads real PLE subjects & questions and ranks weaknesses', async () => {
  const proposed: Array<{ kind: string; label: string; summary: string; id: string; payload: Record<string, unknown> }> = [];
  const tools = createQBankTools({
    workspaceState: {
      attemptHistory: [
        { subject: 'anatomy', topic: 'Upper Extremity', correct: true },
        { subject: 'pharmacology', topic: 'Antimicrobials', correct: false },
        { subject: 'pharmacology', topic: 'Antimicrobials', correct: false },
      ],
    },
    proposedChanges: proposed,
  });

  const subs = (await tools.find((t) => t.name === 'list_qbank_subjects')!.execute({}, dummyCtx)) as {
    data: { totalQuestions: number; subjects: unknown[] };
  };
  assert.equal(subs.data.subjects.length, 12);
  assert.equal(subs.data.totalQuestions, 1935);

  const fetched = (await tools.find((t) => t.name === 'fetch_qbank_questions')!.execute(
    { subject: 'anatomy', topicKeyword: 'brachial', count: 2 },
    dummyCtx,
  )) as { data: { questions: Array<{ id: string }> } };
  assert.ok(fetched.data.questions.length >= 1);
  assert.equal(proposed[0]?.kind, 'select_subject');

  const weak = (await tools.find((t) => t.name === 'analyze_study_weaknesses')!.execute({}, dummyCtx)) as {
    data: { recommendedNextSubject: string };
  };
  assert.equal(weak.data.recommendedNextSubject, 'pharmacology');
});

test('Payroll Pro, Rentfolio, and Research Stats Pro copilots run deterministic engines cleanly', async () => {
  const payProposed: Array<{ kind: string; label: string; summary: string; id: string; payload: Record<string, unknown> }> = [];
  const payTools = createPayrollCopilotTools({ workspaceState: { payFrequency: 'monthly' }, proposedChanges: payProposed });
  const payRes = (await payTools.find((t) => t.name === 'run_payroll_scenario')!.execute(
    { employeeName: 'Maria Cruz', monthlySalary: 50000, frequency: 'monthly' },
    dummyCtx,
  )) as { data: { netPayPhp: number } };
  assert.equal(payRes.data.netPayPhp, 42231.6);
  assert.equal(payProposed[0]?.kind, 'add_payroll_employee');

  const rfProposed: Array<{ kind: string; label: string; summary: string; id: string; payload: Record<string, unknown> }> = [];
  const rfTools = createRentfolioCopilotTools({
    workspaceState: {
      monthKey: '2026-06',
      units: [{ id: 'u1', label: 'Unit 2B', monthlyRent: 12000 }],
      leases: [{ id: 'l1', unitId: 'u1', tenantName: 'Juan Dela Cruz', status: 'active', monthlyRent: 12000, endDate: '2026-07-01' }],
      meterReadings: [{ unitId: 'u1', monthKey: '2026-06', totalCharge: 1800 }],
      payments: [{ leaseId: 'l1', monthKey: '2026-06', amountPaid: 5000 }],
    },
    proposedChanges: rfProposed,
  });
  const arrears = (await rfTools.find((t) => t.name === 'summarize_rent_arrears')!.execute({}, dummyCtx)) as {
    data: { totalOutstandingPhp: number; overdueTenantsCount: number };
  };
  assert.equal(arrears.data.overdueTenantsCount, 1);
  assert.equal(arrears.data.totalOutstandingPhp, 8800);

  const notice = (await rfTools.find((t) => t.name === 'draft_tenant_notice')!.execute(
    { noticeType: 'overdue_reminder', tenantName: 'Juan Dela Cruz', unitLabel: 'Unit 2B', amountDuePhp: 8800, language: 'taglish', tone: 'polite' },
    dummyCtx,
  )) as { data: { sent: boolean; draftOnly: boolean; body: string } };
  assert.equal(notice.data.sent, false);
  assert.equal(notice.data.draftOnly, true);
  assert.match(notice.data.body, /Unit 2B/);

  const statsTools = createStatsCopilotTools();
  const statRes = (await statsTools.find((t) => t.name === 'run_verified_stat_test')!.execute(
    { testType: 'welch_t_test', group1: [10, 12, 11, 13, 12], group2: [20, 22, 21, 23, 22] },
    dummyCtx,
  )) as { data: { significant: boolean; result: { pValue: number } } };
  assert.equal(statRes.data.significant, true);
  assert.ok(statRes.data.result.pValue < 0.001);
});

test('runAppCopilot end-to-end executes MedLedger skill + tool and surfaces proposedChanges', async () => {
  let turn = 0;
  const stepRunner: AgentStepRunner = async () => {
    turn += 1;
    if (turn === 1) {
      return {
        text: '',
        functionCalls: [
          { name: 'load_skill', args: { skillName: 'ph-physician-tax' } },
          { name: 'get_upcoming_bir_deadlines', args: { currentDate: '2026-04-01' } },
        ],
        usage: { inputTokens: 160, outputTokens: 40, estimatedCostPhp: 0.004 },
      };
    }
    return {
      text: 'Your next BIR deadline is April 15, 2026 for Annual Form 1701A (decision-support estimate only, not formal CPA advice).',
      functionCalls: [],
      usage: { inputTokens: 250, outputTokens: 35, estimatedCostPhp: 0.006 },
    };
  };

  const result = await runAppCopilot({
    appId: 'medledger',
    message: 'When is my next BIR deadline?',
    workspaceState: { activeYear: 2026, profile: { regime: '8_percent' } },
    stepRunner,
    silentLogs: true,
  });

  assert.equal(result.stoppedReason, 'completed');
  assert.deepEqual(result.skillsLoaded, ['ph-physician-tax']);
  assert.ok(result.toolCallsUsed.includes('get_upcoming_bir_deadlines'));
});
