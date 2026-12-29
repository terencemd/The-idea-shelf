import { z } from 'zod';
import {
  computeRegimeScenario,
  getTaxYearDeadlines,
} from '../../../src/components/medledger/lib/taxEngine.ts';
import { parseBirConfirmationEmail } from '../../../src/components/medledger/lib/emailParser.ts';
import type { DoctorProfile, TaxRegime, TaxpayerType } from '../../../src/components/medledger/types/tax';
import { createLoadSkillTool } from '../skillLoader.ts';
import type { AgentAction, AgentTool } from '../types.ts';

export interface ProposedChange {
  id: string;
  kind: string;
  label: string;
  summary: string;
  payload: Record<string, unknown>;
}

const IncomeItemSchema = z.object({
  id: z.string().optional(),
  date: z.string().optional(),
  payerName: z.string().optional(),
  category: z.string().optional(),
  grossAmount: z.number().nonnegative(),
  withholdingTax: z.number().nonnegative().optional(),
});

const ExpenseItemSchema = z.object({
  id: z.string().optional(),
  date: z.string().optional(),
  amount: z.number().nonnegative(),
  deductible: z.boolean().optional(),
});

const Credit2307ItemSchema = z.object({
  id: z.string().optional(),
  quarter: z.number().int().min(1).max(4).optional(),
  taxYear: z.number().int().optional(),
  payorName: z.string().optional(),
  incomePayment: z.number().nonnegative().optional(),
  taxWithheld: z.number().nonnegative(),
});

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function quarterFromDate(dateStr?: string): number | null {
  if (!dateStr) return null;
  const m = Number(dateStr.slice(5, 7));
  if (!Number.isFinite(m) || m < 1 || m > 12) return null;
  return Math.floor((m - 1) / 3) + 1;
}

function normalizePayer(name?: string): string {
  return (name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function createMedLedgerTools(options: {
  workspaceState: Record<string, unknown>;
  proposedChanges: ProposedChange[];
}): AgentTool<any>[] {
  const SimulateSchema = z.object({
    incomeEntries: z.array(IncomeItemSchema).optional().describe('Optional income entries; defaults to active MedLedger workspace.'),
    expenseEntries: z.array(ExpenseItemSchema).optional().describe('Optional expense entries; defaults to active MedLedger workspace.'),
    credits2307: z.array(Credit2307ItemSchema).optional().describe('Optional Form 2307 credits; defaults to active MedLedger workspace.'),
    year: z.number().int().min(2020).max(2035).optional().describe('Tax year to simulate (defaults to workspace active year).'),
    taxpayerType: z.enum(['purely_professional', 'mixed_income']).optional(),
    isVatRegistered: z.boolean().optional(),
  });

  const simulateTaxRegimesTool: AgentTool<typeof SimulateSchema> = {
    name: 'simulate_tax_regimes',
    description: 'Deterministically compare BIR 8% flat, Graduated + 40% OSD, and Graduated + Itemized tax regimes using MedLedger taxEngine.',
    parameters: SimulateSchema,
    async execute(args) {
      const ws = options.workspaceState;
      const profile = (ws.profile && typeof ws.profile === 'object' ? ws.profile : {}) as Partial<DoctorProfile>;
      const year = args.year ?? (typeof ws.activeYear === 'number' ? ws.activeYear : new Date().getFullYear());
      const rawIncome = args.incomeEntries ?? (Array.isArray(ws.income) ? ws.income : []);
      const rawExpenses = args.expenseEntries ?? (Array.isArray(ws.expenses) ? ws.expenses : []);
      const raw2307 = args.credits2307 ?? (Array.isArray(ws.credits2307) ? ws.credits2307 : []);

      const yearPrefix = `${year}-`;
      const incomeForYear = (rawIncome as Array<Record<string, unknown>>).filter(
        (e) => !e.date || String(e.date).startsWith(yearPrefix),
      );
      const expensesForYear = (rawExpenses as Array<Record<string, unknown>>).filter(
        (e) => !e.date || String(e.date).startsWith(yearPrefix),
      );
      const certsForYear = (raw2307 as Array<Record<string, unknown>>).filter(
        (c) => !c.taxYear || Number(c.taxYear) === year,
      );

      let grossBusiness = 0;
      let taxableCompensation = 0;
      for (const item of incomeForYear) {
        const amt = Number(item.grossAmount || 0);
        if (item.category === 'compensation_salary') taxableCompensation += amt;
        else grossBusiness += amt;
      }

      const deductibleExpenses = expensesForYear
        .filter((e) => e.deductible !== false)
        .reduce((sum, e) => sum + Number(e.amount || 0), 0);

      const total2307 = certsForYear.reduce((sum, c) => sum + Number(c.taxWithheld || 0), 0);
      const taxpayerType: TaxpayerType =
        args.taxpayerType ??
        (profile.taxpayerType === 'mixed_income' || taxableCompensation > 0
          ? 'mixed_income'
          : 'purely_professional');
      const isVatRegistered = args.isVatRegistered ?? Boolean(profile.isVatRegistered);

      const regimes: TaxRegime[] = ['8_percent', 'graduated_osd', 'graduated_itemized'];
      const results = regimes.map((regime) => {
        const r = computeRegimeScenario({
          regime,
          taxpayerType,
          grossBusiness,
          deductibleExpenses,
          taxableCompensation,
          credits2307: total2307,
          isVatRegistered,
          has2551QExemption: Boolean(profile.has2551QExemption),
        });
        return {
          regime: r.regime,
          eligible: r.eligible,
          ineligibilityReason: r.ineligibilityReason,
          totalIncomeTaxDue: round2(r.totalIncomeTaxDue),
          percentageTax2551Q: round2(r.percentageTax2551Q),
          totalTaxLiability: round2(r.totalTaxLiability),
          credits2307Applied: round2(r.credits2307),
          netIncomeTaxPayable: round2(r.netIncomeTaxPayable),
          overpaymentCredit: round2(r.overpaymentCredit),
          effectiveRatePct: round2(r.effectiveRate * 100),
          takeHomeAfterTax: round2(r.takeHomeAfterTax),
        };
      });

      const eligible = results.filter((r) => r.eligible);
      eligible.sort((a, b) => a.totalTaxLiability - b.totalTaxLiability);
      const recommended = eligible[0] || results[0];

      return {
        data: {
          year,
          taxpayerType,
          isVatRegistered,
          grossBusinessPhp: round2(grossBusiness),
          deductibleExpensesPhp: round2(deductibleExpenses),
          credits2307Php: round2(total2307),
          recommendedRegime: recommended.regime,
          comparisons: results,
          disclaimer: 'Decision-support estimate only — not formal CPA or BIR tax counsel. Confirm before official eBIRForms filing.',
        },
      };
    },
  };

  const Audit2307Schema = z.object({
    incomeEntries: z.array(IncomeItemSchema).optional(),
    credits2307: z.array(Credit2307ItemSchema).optional(),
  });

  const audit2307CreditsTool: AgentTool<typeof Audit2307Schema> = {
    name: 'audit_2307_credits',
    description: 'Reconcile hospital/HMO withheld tax on PF entries against recorded BIR Form 2307 certificates to spot missing or mismatched credits.',
    parameters: Audit2307Schema,
    async execute(args) {
      const ws = options.workspaceState;
      const income = (args.incomeEntries ?? (Array.isArray(ws.income) ? ws.income : [])) as Array<Record<string, unknown>>;
      const certs = (args.credits2307 ?? (Array.isArray(ws.credits2307) ? ws.credits2307 : [])) as Array<Record<string, unknown>>;

      const pfByPayer = new Map<string, { displayName: string; withheldPhp: number; quarters: Set<number> }>();
      for (const item of income) {
        const wht = Number(item.taxWithheldAtSource ?? item.withholdingTax ?? 0);
        if (wht <= 0) continue;
        const name = String(item.payorName || item.payerName || 'Unknown Payer');
        const key = normalizePayer(name);
        const rec = pfByPayer.get(key) || { displayName: name, withheldPhp: 0, quarters: new Set<number>() };
        rec.withheldPhp += wht;
        const q = quarterFromDate(typeof item.date === 'string' ? item.date : undefined);
        if (q) rec.quarters.add(q);
        pfByPayer.set(key, rec);
      }

      const certByPayer = new Map<string, { displayName: string; certPhp: number; quarters: Set<number> }>();
      for (const c of certs) {
        const wht = Number(c.taxWithheld || 0);
        const name = String(c.payorName || 'Unknown Payer');
        const key = normalizePayer(name);
        const rec = certByPayer.get(key) || { displayName: name, certPhp: 0, quarters: new Set<number>() };
        rec.certPhp += wht;
        if (typeof c.quarter === 'number') rec.quarters.add(c.quarter);
        certByPayer.set(key, rec);
      }

      const findings: Array<Record<string, unknown>> = [];
      let totalUnmatchedPhp = 0;

      for (const [key, pf] of pfByPayer.entries()) {
        const cert = certByPayer.get(key);
        const certAmt = cert?.certPhp || 0;
        const gap = round2(pf.withheldPhp - certAmt);
        const missingQuarters = Array.from(pf.quarters).filter((q) => !cert?.quarters.has(q));

        if (!cert || Math.abs(gap) > 1 || missingQuarters.length > 0) {
          if (gap > 0) totalUnmatchedPhp += gap;
          findings.push({
            payerName: pf.displayName,
            pfWithheldPhp: round2(pf.withheldPhp),
            form2307RecordedPhp: round2(certAmt),
            gapPhp: gap,
            missingQuarters: missingQuarters.map((q) => `Q${q}`),
            issue: !cert
              ? 'missing_2307_certificate'
              : gap > 1
                ? 'under_documented_2307'
                : gap < -1
                  ? 'cert_exceeds_recorded_pf_withholding'
                  : 'quarter_mismatch',
          });
        }
      }

      return {
        data: {
          payersWithWithholding: pfByPayer.size,
          recordedCertificatesCount: certs.length,
          totalUnmatchedWithholdingPhp: round2(totalUnmatchedPhp),
          discrepanciesCount: findings.length,
          findings,
        },
      };
    },
  };

  const ParseRemittanceSchema = z.object({
    rawText: z.string().min(5).max(8000).describe('Raw hospital/HMO PF remittance note or BIR confirmation text.'),
  });

  const parsePfRemittanceNoteTool: AgentTool<typeof ParseRemittanceSchema> = {
    name: 'parse_pf_remittance_note',
    description: 'Extract structured draft PF remittance entry or BIR filing confirmation from pasted email/SMS text for user review.',
    parameters: ParseRemittanceSchema,
    async execute(args, ctx) {
      const text = args.rawText.trim();
      const birParsed = parseBirConfirmationEmail(text);

      // Extract payer, amount, withholding rate/amount, date for PF remittance notices
      const payerMatch = text.match(/(?:from|hospital|hmo|payer|clinic|center|medical\s+center)\s*[:\-]?\s*([A-Za-z0-9 &.,()'-]{3,80})/i);
      const grossMatch = text.match(/(?:gross|professional\s*fee|pf|total\s*fee)\s*[:\-]?\s*(?:PHP|Php|₱|P)?\s*([\d,]+(?:\.\d{1,2})?)/i);
      const whtMatch = text.match(/(?:withholding|ewt|tax\s*withheld|wht)\s*(?:\(\s*(\d{1,2})%\s*\))?\s*[:\-]?\s*(?:PHP|Php|₱|P)?\s*([\d,]+(?:\.\d{1,2})?)/i);
      const rateMatch = text.match(/\b(5|10|15)\s*%\s*(?:ewt|wht|withholding|tax)/i);
      const anyPhpMatch = text.match(/(?:PHP|Php|₱)\s*([\d,]+(?:\.\d{1,2})?)/);
      const refMatch = text.match(/(?:ref(?:erence)?|check|voucher|or|si)\s*(?:no\.?|#|:)?\s*([A-Z0-9-]{4,32})/i);

      const grossAmount = grossMatch
        ? Number(grossMatch[1].replace(/,/g, ''))
        : anyPhpMatch
          ? Number(anyPhpMatch[1].replace(/,/g, ''))
          : 0;
      const ratePct = whtMatch?.[1] ? Number(whtMatch[1]) : rateMatch ? Number(rateMatch[1]) : 0;
      const withholdingTax = whtMatch?.[2]
        ? Number(whtMatch[2].replace(/,/g, ''))
        : ratePct > 0 && grossAmount > 0
          ? round2((grossAmount * ratePct) / 100)
          : 0;

      const payerName = payerMatch ? payerMatch[1].trim().replace(/[.,;]+$/, '') : 'Hospital / HMO Payer';
      const isHmo = /\b(maxicare|medicard|intellicare|philcare|avega|cocolife|hmo)\b/i.test(text);
      const category = isHmo ? 'hmo_payout' : 'hospital_pf';
      const date = birParsed.dateFiled || new Date().toISOString().slice(0, 10);

      const draftEntry = {
        date,
        payerName,
        category,
        grossAmount: round2(grossAmount),
        withholdingTax: round2(withholdingTax),
        referenceNo: refMatch?.[1] || birParsed.birConfirmationNo || '',
        notes: 'Draft extracted by MedLedger Copilot — please verify figures before saving.',
      };

      const actions: AgentAction[] = [];
      if (draftEntry.grossAmount > 0) {
        const change: ProposedChange = {
          id: `ml_pf_${Date.now().toString(36)}`,
          kind: 'add_income_entry',
          label: `Add PF Entry: ${draftEntry.payerName} (₱${draftEntry.grossAmount.toLocaleString('en-PH')})`,
          summary: `${draftEntry.date} · Gross ₱${draftEntry.grossAmount.toLocaleString('en-PH')} · Withheld ₱${draftEntry.withholdingTax.toLocaleString('en-PH')}`,
          payload: { entry: draftEntry },
        };
        options.proposedChanges.push(change);
        const action: AgentAction = {
          type: 'apply_draft',
          label: change.label,
          payload: { changeId: change.id, kind: change.kind, entry: draftEntry },
        };
        actions.push(action);
        ctx.emitAction(action);
      }

      return {
        data: {
          birConfirmationFields: birParsed.matchedFields.length > 0 ? birParsed : null,
          draftPfEntry: draftEntry,
          readyToApply: draftEntry.grossAmount > 0,
        },
        actions,
      };
    },
  };

  const DeadlinesSchema = z.object({
    currentDate: z.string().optional().describe('ISO date YYYY-MM-DD (defaults to today).'),
  });

  const getUpcomingBirDeadlinesTool: AgentTool<typeof DeadlinesSchema> = {
    name: 'get_upcoming_bir_deadlines',
    description: 'Return upcoming Philippine BIR quarterly and annual filing deadlines relevant to the physician profile.',
    parameters: DeadlinesSchema,
    async execute(args) {
      const ws = options.workspaceState;
      const profile = (ws.profile && typeof ws.profile === 'object' ? ws.profile : {}) as Partial<DoctorProfile>;
      const refDateStr = args.currentDate && /^\d{4}-\d{2}-\d{2}$/.test(args.currentDate)
        ? args.currentDate
        : new Date().toISOString().slice(0, 10);
      const year = Number(refDateStr.slice(0, 4)) || new Date().getFullYear();

      const fullProfile: DoctorProfile = {
        fullName: profile.fullName || 'Physician',
        specialty: profile.specialty || '',
        tin: profile.tin || '',
        rdoCode: profile.rdoCode || '',
        clinicAddress: profile.clinicAddress || '',
        zipCode: profile.zipCode || '',
        email: profile.email || '',
        contactNumber: profile.contactNumber || '',
        lineOfBusiness: profile.lineOfBusiness || 'Medical Practice',
        psicCode: profile.psicCode || '86211',
        taxpayerType: profile.taxpayerType || 'purely_professional',
        regime: profile.regime || '8_percent',
        isVatRegistered: Boolean(profile.isVatRegistered),
        vatPricingMode: profile.vatPricingMode || 'inclusive',
        defaultTaxYear: profile.defaultTaxYear || year,
        has2551QExemption: Boolean(profile.has2551QExemption),
      };

      const all = [
        ...getTaxYearDeadlines(fullProfile, year),
        ...getTaxYearDeadlines(fullProfile, year + 1),
      ].filter((d) => d.applicable);

      const upcoming = all
        .filter((d) => d.dueDate >= refDateStr)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 6);

      return {
        data: {
          referenceDate: refDateStr,
          regime: fullProfile.regime,
          isVatRegistered: fullProfile.isVatRegistered,
          upcomingDeadlines: upcoming,
        },
      };
    },
  };

  return [
    createLoadSkillTool('copilots/medledger'),
    simulateTaxRegimesTool,
    audit2307CreditsTool,
    parsePfRemittanceNoteTool,
    getUpcomingBirDeadlinesTool,
  ];
}
