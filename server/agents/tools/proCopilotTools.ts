import { z } from 'zod';
import {
  DEFAULT_RATE_CONFIG,
  computePayrollRow,
  type PayFrequency,
} from '../../../src/components/payroll/calculations.ts';
import {
  computeAssumptions,
  computeChiSquareIndependence,
  computeCorrelationRegression,
  computeDescriptive,
  computeMannWhitneyU,
  computeOneWayAnova,
  computeWelchTTest,
  formatP,
} from '../../../src/components/stats/statsMath.ts';
import { createLoadSkillTool } from '../skillLoader.ts';
import type { AgentAction, AgentTool } from '../types.ts';
import type { ProposedChange } from './medledgerTools.ts';

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

// ============================================================
// 3D-1: PAYROLL PRO COPILOT TOOLS
// ============================================================
export function createPayrollCopilotTools(options: {
  workspaceState: Record<string, unknown>;
  proposedChanges: ProposedChange[];
}): AgentTool<any>[] {
  const PayrollScenarioSchema = z.object({
    employeeName: z.string().max(80).optional().describe('Optional employee name for draft addition.'),
    role: z.string().max(80).optional(),
    monthlySalary: z.number().positive().max(100_000_000).describe('Monthly basic salary in PHP.'),
    frequency: z.enum(['semi-monthly', 'monthly']).optional().describe('Pay cutoff frequency (default semi-monthly).'),
    allowancesPeriod: z.number().min(0).optional(),
    nonTaxableAllowancePeriod: z.number().min(0).optional(),
    overtimeHours: z.number().min(0).max(200).optional(),
    absentDays: z.number().min(0).max(31).optional(),
    undertimeMinutes: z.number().min(0).max(10_000).optional(),
    otherDeductions: z.number().min(0).optional(),
    monthsWorkedThisYear: z.number().min(0.5).max(12).optional(),
  });

  const runPayrollScenarioTool: AgentTool<typeof PayrollScenarioSchema> = {
    name: 'run_payroll_scenario',
    description: 'Compute deterministic Philippine payroll breakdown (SSS, PhilHealth, Pag-IBIG, BIR TRAIN tax, net pay, 13th month accrual) using Payroll Pro calculations.ts.',
    parameters: PayrollScenarioSchema,
    async execute(args, ctx) {
      const freq: PayFrequency =
        args.frequency ??
        (options.workspaceState.payFrequency === 'monthly' ? 'monthly' : 'semi-monthly');

      const employee = {
        id: `emp_${Date.now().toString(36)}`,
        name: args.employeeName?.trim() || 'Scenario Employee',
        role: args.role?.trim() || 'Staff',
        department: 'General',
        monthlySalary: args.monthlySalary,
        allowancesPeriod: args.allowancesPeriod ?? 0,
        nonTaxableAllowancePeriod: args.nonTaxableAllowancePeriod ?? 0,
        overtimeHours: args.overtimeHours ?? 0,
        absentDays: args.absentDays ?? 0,
        undertimeMinutes: args.undertimeMinutes ?? 0,
        otherDeductions: args.otherDeductions ?? 0,
        monthsWorkedThisYear: args.monthsWorkedThisYear ?? 12,
      };

      const row = computePayrollRow(employee, freq, DEFAULT_RATE_CONFIG);
      const actions: AgentAction[] = [];

      if (args.employeeName?.trim()) {
        const change: ProposedChange = {
          id: `pay_add_${Date.now().toString(36)}`,
          kind: 'add_payroll_employee',
          label: `Add ${employee.name} (₱${employee.monthlySalary.toLocaleString('en-PH')}/mo) to Register`,
          summary: `${freq} Net Pay ₱${row.netPay.toLocaleString('en-PH')} · Deductions ₱${row.totalDeductions.toLocaleString('en-PH')}`,
          payload: { employee },
        };
        options.proposedChanges.push(change);
        const action: AgentAction = {
          type: 'apply_draft',
          label: change.label,
          payload: { changeId: change.id, kind: change.kind, employee },
        };
        actions.push(action);
        ctx.emitAction(action);
      }

      return {
        data: {
          frequency: freq,
          monthlySalaryPhp: employee.monthlySalary,
          grossPayPhp: row.grossPay,
          overtimePayPhp: row.overtimePay,
          sssEmployeePhp: row.sss,
          sssEmployerPhp: row.sssEmployer,
          philHealthEmployeePhp: row.philHealth,
          philHealthEmployerPhp: row.philHealthEmployer,
          pagIbigEmployeePhp: row.pagIbig,
          withholdingTaxPhp: row.withholdingTax,
          totalDeductionsPhp: row.totalDeductions,
          netPayPhp: row.netPay,
          thirteenthMonthAccruedPhp: row.thirteenthMonthAccrued,
          thirteenthMonthTaxablePhp: row.thirteenthMonthTaxable,
          disclaimer: 'Reference estimate — confirm latest SSS, PhilHealth, Pag-IBIG, and BIR circulars before formal remittance.',
        },
        actions,
      };
    },
  };

  return [createLoadSkillTool('copilots/payroll-pro'), runPayrollScenarioTool];
}

// ============================================================
// 3D-2: RENTFOLIO COPILOT TOOLS
// ============================================================
export function createRentfolioCopilotTools(options: {
  workspaceState: Record<string, unknown>;
  proposedChanges: ProposedChange[];
}): AgentTool<any>[] {
  const EmptySchema = z.object({});

  const summarizeRentArrearsTool: AgentTool<typeof EmptySchema> = {
    name: 'summarize_rent_arrears',
    description: 'Compute unpaid rent, submeter utility dues, and upcoming lease expirations from the active Rentfolio workspace.',
    parameters: EmptySchema,
    async execute() {
      const ws = options.workspaceState;
      const monthKey = typeof ws.monthKey === 'string' ? ws.monthKey : new Date().toISOString().slice(0, 7);
      const units = (Array.isArray(ws.units) ? ws.units : []) as Array<Record<string, unknown>>;
      const leases = (Array.isArray(ws.leases) ? ws.leases : []) as Array<Record<string, unknown>>;
      const meters = (Array.isArray(ws.meterReadings) ? ws.meterReadings : []) as Array<Record<string, unknown>>;
      const payments = (Array.isArray(ws.payments) ? ws.payments : []) as Array<Record<string, unknown>>;

      const unitMap = new Map(units.map((u) => [String(u.id || ''), u]));
      const activeLeases = leases.filter((l) => l.status === 'active');

      const arrears: Array<Record<string, unknown>> = [];
      const expiringSoon: Array<Record<string, unknown>> = [];
      const nowMs = Date.now();
      let totalDuePhp = 0;
      let totalCollectedPhp = 0;

      for (const lease of activeLeases) {
        const unitId = String(lease.unitId || '');
        const unit = unitMap.get(unitId);
        const unitLabel = String(unit?.label || unitId);
        const tenantName = String(lease.tenantName || 'Tenant');
        const monthlyRent = Number(lease.monthlyRent || unit?.monthlyRent || 0);

        const utilityTotal = meters
          .filter((m) => String(m.unitId || '') === unitId && String(m.monthKey || '') === monthKey)
          .reduce((sum, m) => sum + Number(m.totalCharge || 0), 0);

        const paidTotal = payments
          .filter((p) => String(p.leaseId || '') === String(lease.id || '') && String(p.monthKey || '') === monthKey)
          .reduce((sum, p) => sum + Number(p.amountPaid || 0), 0);

        const billed = round2(monthlyRent + utilityTotal);
        const balance = round2(Math.max(0, billed - paidTotal));
        totalDuePhp += billed;
        totalCollectedPhp += paidTotal;

        if (balance > 0) {
          arrears.push({
            leaseId: String(lease.id || ''),
            unitLabel,
            tenantName,
            monthlyRentPhp: monthlyRent,
            utilitiesPhp: round2(utilityTotal),
            billedPhp: billed,
            paidPhp: round2(paidTotal),
            balanceDuePhp: balance,
          });
        }

        const endTs = Date.parse(String(lease.endDate || ''));
        if (Number.isFinite(endTs)) {
          const daysLeft = Math.ceil((endTs - nowMs) / 86_400_000);
          if (daysLeft <= 60) {
            expiringSoon.push({
              unitLabel,
              tenantName,
              endDate: String(lease.endDate),
              daysLeft,
            });
          }
        }
      }

      return {
        data: {
          monthKey,
          activeLeasesCount: activeLeases.length,
          totalBilledPhp: round2(totalDuePhp),
          totalCollectedPhp: round2(totalCollectedPhp),
          totalOutstandingPhp: round2(Math.max(0, totalDuePhp - totalCollectedPhp)),
          overdueTenantsCount: arrears.length,
          arrears,
          expiringWithin60Days: expiringSoon,
        },
      };
    },
  };

  const DraftNoticeSchema = z.object({
    noticeType: z.enum(['overdue_reminder', 'lease_renewal']).describe('Type of tenant notice to draft.'),
    tenantName: z.string().min(1).max(120),
    unitLabel: z.string().min(1).max(80),
    amountDuePhp: z.number().nonnegative().optional(),
    dueDate: z.string().max(40).optional(),
    language: z.enum(['en', 'taglish']).optional().describe('Preferred language (en or taglish).'),
    tone: z.enum(['polite', 'firm', 'formal']).optional(),
  });

  const draftTenantNoticeTool: AgentTool<typeof DraftNoticeSchema> = {
    name: 'draft_tenant_notice',
    description: 'Draft a respectful English or Taglish overdue rent reminder or lease renewal notice (draft only — never auto-sent).',
    parameters: DraftNoticeSchema,
    async execute(args, ctx) {
      const lang = args.language ?? 'en';
      const tone = args.tone ?? 'polite';
      const amtLabel = typeof args.amountDuePhp === 'number'
        ? `PHP ${args.amountDuePhp.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`
        : 'your current balance';
      const dueLabel = args.dueDate || 'at your earliest convenience';

      let subject = '';
      let body = '';

      if (args.noticeType === 'overdue_reminder') {
        if (lang === 'taglish') {
          subject = `Reminder: Rent & Utilities Balance — ${args.unitLabel}`;
          body =
            tone === 'firm'
              ? `Magandang araw po ${args.tenantName},\n\nFormal reminder po ito regarding your overdue balance of ${amtLabel} para sa ${args.unitLabel}. Paki-settle po on or before ${dueLabel} at paki-send ang proof of payment. Maraming salamat po.`
              : `Hi ${args.tenantName},\n\nGentle reminder lang po regarding your rent/utilities balance of ${amtLabel} for ${args.unitLabel}. Paki-settle na lang po by ${dueLabel}, or let us know if you already sent payment para ma-update namin ang ledger. Salamat po!`;
        } else {
          subject = `Payment Reminder — ${args.unitLabel}`;
          body =
            tone === 'formal'
              ? `Dear ${args.tenantName},\n\nThis is a formal reminder that a balance of ${amtLabel} remains outstanding for ${args.unitLabel}. Kindly settle this amount on or before ${dueLabel} and share your payment reference so we may issue your receipt.\n\nThank you for your prompt attention.`
              : `Hello ${args.tenantName},\n\nThis is a friendly reminder regarding your remaining balance of ${amtLabel} for ${args.unitLabel}, due ${dueLabel}. Please let us know once payment has been made so we can update your billing statement.\n\nThank you!`;
        }
      } else {
        if (lang === 'taglish') {
          subject = `Lease Renewal Check-In — ${args.unitLabel}`;
          body = `Hi ${args.tenantName},\n\nMalapit na pong matapos ang lease term para sa ${args.unitLabel} (${dueLabel}). Gusto lang po naming itanong kung plano ninyong mag-renew para maihanda natin ang updated contract. Let us know po this week. Salamat!`;
        } else {
          subject = `Upcoming Lease Renewal — ${args.unitLabel}`;
          body = `Dear ${args.tenantName},\n\nYour current lease for ${args.unitLabel} is approaching its end date (${dueLabel}). We would be glad to continue hosting you—please let us know if you wish to renew so we can prepare the renewal agreement.\n\nBest regards,`;
        }
      }

      const change: ProposedChange = {
        id: `rf_notice_${Date.now().toString(36)}`,
        kind: 'copy_tenant_notice',
        label: `Copy Draft Notice for ${args.tenantName}`,
        summary: `${subject} (Draft only — never auto-sent)`,
        payload: { subject, body },
      };
      options.proposedChanges.push(change);
      const action: AgentAction = {
        type: 'apply_draft',
        label: change.label,
        payload: { changeId: change.id, kind: change.kind, subject, body },
      };
      ctx.emitAction(action);

      return {
        data: {
          sent: false,
          draftOnly: true,
          subject,
          body,
        },
        actions: [action],
      };
    },
  };

  return [createLoadSkillTool('copilots/rentfolio'), summarizeRentArrearsTool, draftTenantNoticeTool];
}

// ============================================================
// 3D-3: RESEARCH STATS PRO COPILOT TOOLS
// ============================================================
export function createStatsCopilotTools(): AgentTool<any>[] {
  const RecommendTestSchema = z.object({
    outcomeType: z.enum(['continuous', 'ordinal', 'categorical']).describe('Type of dependent/outcome variable.'),
    groupsCount: z.number().int().min(1).max(20).optional().describe('Number of independent groups being compared.'),
    paired: z.boolean().optional().describe('Whether observations are paired/repeated measures.'),
    normalDistribution: z.boolean().optional().describe('Whether normality assumption holds (true/false).'),
    goal: z.enum(['compare_groups', 'association_correlation', 'describe_single_sample']).optional(),
  });

  const recommendStatisticalTestTool: AgentTool<typeof RecommendTestSchema> = {
    name: 'recommend_statistical_test',
    description: 'Deterministically recommend the appropriate biostatistics hypothesis test based on outcome scale, group count, pairing, and normality.',
    parameters: RecommendTestSchema,
    async execute(args) {
      let recommended = 'Descriptive Statistics';
      let alternative = '';
      let rationale = '';

      if (args.goal === 'describe_single_sample' || args.groupsCount === 1) {
        recommended = 'Descriptive Statistics (Mean/SD + Median/IQR + 95% CI)';
        rationale = 'Single sample summarization without group comparison.';
      } else if (args.outcomeType === 'categorical') {
        recommended = 'Chi-Square Test of Independence';
        alternative = "Fisher's Exact Test (when expected cell counts < 5)";
        rationale = 'Tests association between two categorical variables in a contingency table.';
      } else if (args.goal === 'association_correlation') {
        recommended = args.outcomeType === 'continuous' && args.normalDistribution !== false
          ? 'Pearson Correlation (r) & Simple Linear Regression'
          : 'Spearman Rank Correlation (non-parametric)';
        rationale = 'Measures strength and direction of relationship between two numeric/ordinal variables.';
      } else if ((args.groupsCount ?? 2) === 2) {
        if (args.paired) {
          recommended = args.normalDistribution === false ? 'Wilcoxon Signed-Rank Test' : 'Paired t-test';
          rationale = 'Compares two matched/repeated observations per subject.';
        } else {
          recommended =
            args.outcomeType === 'ordinal' || args.normalDistribution === false
              ? 'Mann-Whitney U Test'
              : "Welch's Two-Sample t-test";
          alternative = recommended === 'Mann-Whitney U Test' ? "Welch's t-test (if normal)" : 'Mann-Whitney U (if skewed/ordinal)';
          rationale = 'Compares two independent groups; Welch t-test does not assume equal variances.';
        }
      } else {
        recommended =
          args.outcomeType === 'ordinal' || args.normalDistribution === false
            ? 'Kruskal-Wallis H Test'
            : 'One-Way ANOVA';
        alternative = 'Kruskal-Wallis H Test (if non-normal) + post-hoc pairwise comparisons';
        rationale = `Compares ${args.groupsCount} independent groups simultaneously without inflating Type I error.`;
      }

      return {
        data: {
          recommendedTest: recommended,
          alternative,
          rationale,
          supportedInStatsPro: [
            'descriptive',
            'welch_t_test',
            'one_way_anova',
            'mann_whitney_u',
            'correlation_regression',
            'chi_square',
          ],
        },
      };
    },
  };

  const RunStatTestSchema = z.object({
    testType: z.enum([
      'descriptive',
      'welch_t_test',
      'one_way_anova',
      'mann_whitney_u',
      'correlation_regression',
      'chi_square',
    ]),
    alpha: z.number().min(0.001).max(0.2).optional(),
    values: z.array(z.number()).optional().describe('Single numeric array (for descriptive).'),
    group1: z.array(z.number()).optional().describe('First group values (for welch_t_test, mann_whitney_u, or X in correlation_regression).'),
    group2: z.array(z.number()).optional().describe('Second group values (for welch_t_test, mann_whitney_u, or Y in correlation_regression).'),
    groups: z.array(z.object({ name: z.string(), values: z.array(z.number()) })).optional().describe('Named numeric groups (for one_way_anova).'),
    contingencyTable: z.array(z.array(z.number().nonnegative())).optional().describe('2D observed counts matrix (for chi_square).'),
    rowLabels: z.array(z.string()).optional(),
    colLabels: z.array(z.string()).optional(),
  });

  const runVerifiedStatTestTool: AgentTool<typeof RunStatTestSchema> = {
    name: 'run_verified_stat_test',
    description: 'Run deterministic hypothesis testing using Research Stats Pro statsMath.ts so p-values, CIs, and effect sizes are exact.',
    parameters: RunStatTestSchema,
    async execute(args) {
      const alpha = args.alpha ?? 0.05;

      if (args.testType === 'descriptive') {
        const res = computeDescriptive(args.values || [], alpha);
        if (!res) return { data: { error: 'INSUFFICIENT_DATA', message: 'Provide at least 1 numeric value.' } };
        return { data: { testType: 'descriptive', alpha, result: res } };
      }

      if (args.testType === 'welch_t_test') {
        const g1 = args.group1 || [];
        const g2 = args.group2 || [];
        const res = computeWelchTTest(g1, g2, alpha);
        if (!res) return { data: { error: 'INSUFFICIENT_DATA', message: 'Each group requires at least 2 numeric values.' } };
        const assumptions = computeAssumptions([
          { name: 'Group 1', values: g1 },
          { name: 'Group 2', values: g2 },
        ]);
        return {
          data: {
            testType: 'welch_t_test',
            alpha,
            formattedP: formatP(res.pValue),
            significant: res.pValue < alpha,
            result: res,
            assumptions,
          },
        };
      }

      if (args.testType === 'mann_whitney_u') {
        const res = computeMannWhitneyU(args.group1 || [], args.group2 || []);
        if (!res) return { data: { error: 'INSUFFICIENT_DATA', message: 'Each group requires at least 2 numeric values.' } };
        return {
          data: {
            testType: 'mann_whitney_u',
            alpha,
            formattedP: formatP(res.pValue),
            significant: res.pValue < alpha,
            result: res,
          },
        };
      }

      if (args.testType === 'one_way_anova') {
        const groups = args.groups || [];
        const res = computeOneWayAnova(groups);
        if (!res) return { data: { error: 'INSUFFICIENT_DATA', message: 'Provide at least 2 groups with numeric values.' } };
        const assumptions = computeAssumptions(groups);
        return {
          data: {
            testType: 'one_way_anova',
            alpha,
            formattedP: formatP(res.pValue),
            significant: res.pValue < alpha,
            result: res,
            assumptions,
          },
        };
      }

      if (args.testType === 'correlation_regression') {
        const res = computeCorrelationRegression(args.group1 || [], args.group2 || []);
        if (!res) return { data: { error: 'INSUFFICIENT_DATA', message: 'Provide paired group1 (X) and group2 (Y) arrays with at least 3 points.' } };
        return {
          data: {
            testType: 'correlation_regression',
            alpha,
            formattedP: formatP(res.pValue),
            significant: res.pValue < alpha,
            result: res,
          },
        };
      }

      // chi_square
      const table = args.contingencyTable || [];
      const rowLabels = args.rowLabels || table.map((_, i) => `Row ${i + 1}`);
      const colLabels = args.colLabels || (table[0] || []).map((_, j) => `Col ${j + 1}`);
      const res = computeChiSquareIndependence(rowLabels, colLabels, table);
      if (!res) return { data: { error: 'INSUFFICIENT_DATA', message: 'Provide a valid 2x2+ contingency table with non-negative counts.' } };
      return {
        data: {
          testType: 'chi_square',
          alpha,
          formattedP: formatP(res.pValue),
          significant: res.pValue < alpha,
          result: res,
        },
      };
    },
  };

  return [
    createLoadSkillTool('copilots/stats-pro'),
    recommendStatisticalTestTool,
    runVerifiedStatTestTool,
  ];
}
