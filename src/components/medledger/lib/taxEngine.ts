import type {
  AppState,
  BirFormType,
  CompensationSummary2316,
  DoctorProfile,
  ExpenseCategory,
  ExpenseEntry,
  IncomeCategory,
  IncomeEntry,
  Quarter,
  TaxRegime,
  TaxpayerType,
  Withholding2307,
} from '../types/tax';
import { csvEscape, formatNumber, getQuarterFromDate, getYearFromDate } from './formatters.ts';

export const VAT_THRESHOLD = 3_000_000;
export const ANNUAL_EXEMPTION = 250_000;
export const OSD_RATE = 0.4;
export const FLAT_RATE_8 = 0.08;
export const PERCENTAGE_TAX_RATE = 0.03;
export const VAT_RATE = 0.12;

export function computeVatForIncome(
  entry: Pick<IncomeEntry, 'grossAmount' | 'category' | 'isVatExempt'>,
  profile: Pick<DoctorProfile, 'isVatRegistered' | 'vatPricingMode'>
): { netSales: number; outputVat: number; vatableSales: number; exemptSales: number } {
  if (entry.category === 'compensation_salary') {
    return { netSales: entry.grossAmount, outputVat: 0, vatableSales: 0, exemptSales: 0 };
  }
  if (!profile.isVatRegistered) {
    return { netSales: entry.grossAmount, outputVat: 0, vatableSales: 0, exemptSales: 0 };
  }
  if (entry.isVatExempt) {
    return { netSales: entry.grossAmount, outputVat: 0, vatableSales: 0, exemptSales: entry.grossAmount };
  }
  const mode = profile.vatPricingMode || 'inclusive';
  if (mode === 'exclusive') {
    const netSales = entry.grossAmount;
    const outputVat = netSales * VAT_RATE;
    return { netSales, outputVat, vatableSales: netSales, exemptSales: 0 };
  }
  // VAT-inclusive (gross receipt already includes 12% VAT)
  const netSales = entry.grossAmount / (1 + VAT_RATE);
  const outputVat = entry.grossAmount - netSales;
  return { netSales, outputVat, vatableSales: netSales, exemptSales: 0 };
}

export function computeInputVatForExpense(
  entry: Pick<ExpenseEntry, 'amount' | 'deductible' | 'hasVatInvoice' | 'inputVatAmount'>,
  isVatRegistered: boolean
): { netExpense: number; inputVat: number } {
  if (!isVatRegistered || !entry.hasVatInvoice) {
    return { netExpense: entry.amount, inputVat: 0 };
  }
  const inputVat =
    entry.inputVatAmount !== undefined && Number.isFinite(entry.inputVatAmount) && entry.inputVatAmount >= 0
      ? Math.min(entry.inputVatAmount, entry.amount)
      : entry.amount - entry.amount / (1 + VAT_RATE);
  const netExpense = Math.max(0, entry.amount - inputVat);
  return { netExpense, inputVat };
}

export const INCOME_CATEGORY_LABELS: Record<IncomeCategory, string> = {
  clinic_consult: 'Clinic Consultation',
  hospital_pf: 'Hospital PF',
  hmo_payout: 'HMO Payout',
  procedure_surgery: 'Procedure / Surgery',
  teleconsult: 'Teleconsultation',
  medical_certificate: 'Medical Certificate / Clearance',
  compensation_salary: 'Hospital Salary (Compensation)',
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  clinic_rent: 'Clinic Rent & Assoc. Dues',
  staff_salary: 'Secretary / Clinic Staff',
  medical_supplies: 'Medical & Clinic Supplies',
  utilities_telecom: 'Utilities, Internet & Mobile',
  prc_pma_dues: 'PRC / PMA / Society Dues',
  cme_conference: 'CME, Conventions & CPD',
  equipment_depreciation: 'Equipment & Depreciation',
  malpractice_insurance: 'Malpractice / Liability Insurance',
  transportation: 'Clinic Travel & Parking',
  software_emr: 'EMR / Accounting Software',
  other_deductible: 'Other Allowable Expense',
};

export const REGIME_LABELS: Record<TaxRegime, string> = {
  '8_percent': '8% Flat Income Tax',
  graduated_osd: 'Graduated + 40% OSD',
  graduated_itemized: 'Graduated + Itemized',
};

export const REGIME_SHORT_LABELS: Record<TaxRegime, string> = {
  '8_percent': '8% Flat',
  graduated_osd: 'Graduated · OSD',
  graduated_itemized: 'Graduated · Itemized',
};

export const ATC_OPTIONS = [
  { code: 'WI010' as const, label: 'WI010 — Prof. Fee (≤ ₱3M Gross, 5%)', defaultRate: 0.05 },
  { code: 'WI011' as const, label: 'WI011 — Prof. Fee (> ₱3M Gross, 10%)', defaultRate: 0.1 },
  { code: 'WI150' as const, label: 'WI150 — Hospital/HMO to Doctor (5%)', defaultRate: 0.05 },
  { code: 'WI151' as const, label: 'WI151 — Hospital/HMO to Doctor (10%)', defaultRate: 0.1 },
];

/**
 * TRAIN Law (RA 10963) Graduated Individual Income Tax Schedule (2023 onward)
 */
export function computeGraduatedTax(taxableIncome: number): number {
  const t = Math.max(0, taxableIncome);
  if (t <= 250_000) return 0;
  if (t <= 400_000) return (t - 250_000) * 0.15;
  if (t <= 800_000) return 22_500 + (t - 400_000) * 0.2;
  if (t <= 2_000_000) return 102_500 + (t - 800_000) * 0.25;
  if (t <= 8_000_000) return 402_500 + (t - 2_000_000) * 0.3;
  return 2_202_500 + (t - 8_000_000) * 0.35;
}

export function getGraduatedBracketInfo(taxableIncome: number): { label: string; marginalRate: number; baseTax: number; excessOver: number } {
  const t = Math.max(0, taxableIncome);
  if (t <= 250_000) return { label: '₱250,000 & below', marginalRate: 0, baseTax: 0, excessOver: 0 };
  if (t <= 400_000) return { label: 'Over ₱250k – ₱400k', marginalRate: 0.15, baseTax: 0, excessOver: 250_000 };
  if (t <= 800_000) return { label: 'Over ₱400k – ₱800k', marginalRate: 0.2, baseTax: 22_500, excessOver: 400_000 };
  if (t <= 2_000_000) return { label: 'Over ₱800k – ₱2M', marginalRate: 0.25, baseTax: 102_500, excessOver: 800_000 };
  if (t <= 8_000_000) return { label: 'Over ₱2M – ₱8M', marginalRate: 0.3, baseTax: 402_500, excessOver: 2_000_000 };
  return { label: 'Over ₱8,000,000', marginalRate: 0.35, baseTax: 2_202_500, excessOver: 8_000_000 };
}

/**
 * EOPT Act (RA 11976) Taxpayer Classification based on Annual Gross Sales/Receipts
 */
export function getEoptClassification(annualGrossReceipts: number): {
  tier: 'Micro' | 'Small' | 'Medium' | 'Large';
  range: string;
} {
  if (annualGrossReceipts < 3_000_000) return { tier: 'Micro', range: 'Under ₱3M annual gross' };
  if (annualGrossReceipts < 20_000_000) return { tier: 'Small', range: '₱3M to under ₱20M' };
  if (annualGrossReceipts < 1_000_000_000) return { tier: 'Medium', range: '₱20M to under ₱1B' };
  return { tier: 'Large', range: '₱1B and above' };
}

export interface RegimeComputation {
  regime: TaxRegime;
  eligible: boolean;
  ineligibilityReason?: string;
  grossBusiness: number;
  deductionAmount: number;
  taxableBusiness: number;
  taxableCompensation: number;
  totalTaxableIncome: number;
  incomeTaxOnBusiness: number;
  incomeTaxOnComp: number;
  totalIncomeTaxDue: number;
  percentageTax2551Q: number;
  vatNotice: boolean;
  totalTaxLiability: number; // Income Tax + 3% Percentage Tax (excludes VAT pass-through)
  effectiveRate: number;
  credits2307: number;
  taxWithheld2316: number;
  netIncomeTaxPayable: number; // Total Income Tax - 2307 - 2316 (floored at 0)
  overpaymentCredit: number; // Excess credits if credits > totalIncomeTaxDue
  takeHomeAfterTax: number; // Gross Business + Taxable Comp - Actual Expenses - Total Tax
}

export function computeRegimeScenario(params: {
  regime: TaxRegime;
  taxpayerType: TaxpayerType;
  grossBusiness: number;
  deductibleExpenses: number;
  taxableCompensation?: number;
  credits2307?: number;
  taxWithheld2316?: number;
  isVatRegistered?: boolean;
  has2551QExemption?: boolean;
}): RegimeComputation {
  const {
    regime,
    taxpayerType,
    grossBusiness,
    deductibleExpenses,
    taxableCompensation = 0,
    credits2307 = 0,
    taxWithheld2316 = 0,
    isVatRegistered = false,
    has2551QExemption = false,
  } = params;

  const isMixed = taxpayerType === 'mixed_income';
  const effectiveComp = isMixed ? Math.max(0, taxableCompensation) : 0;
  const exceedsVat = grossBusiness > VAT_THRESHOLD || isVatRegistered;
  const effective2316 = isMixed ? taxWithheld2316 : 0;

  let eligible = true;
  let ineligibilityReason: string | undefined;
  let deductionAmount = 0;
  let taxableBusiness = 0;
  let totalTaxableIncome = 0;
  let incomeTaxOnBusiness = 0;
  let incomeTaxOnComp = 0;
  let totalIncomeTaxDue = 0;
  let percentageTax2551Q = 0;

  if (regime === '8_percent') {
    if (exceedsVat) {
      eligible = false;
      ineligibilityReason = 'Unavailable above ₱3,000,000 gross receipts or for VAT-registered taxpayers.';
    }
    deductionAmount = isMixed ? 0 : Math.min(grossBusiness, ANNUAL_EXEMPTION);
    taxableBusiness = Math.max(0, grossBusiness - deductionAmount);
    incomeTaxOnBusiness = taxableBusiness * FLAT_RATE_8;
    incomeTaxOnComp = isMixed ? computeGraduatedTax(effectiveComp) : 0;
    totalTaxableIncome = taxableBusiness + effectiveComp;
    totalIncomeTaxDue = incomeTaxOnBusiness + incomeTaxOnComp;
    percentageTax2551Q = 0; // Replaced by 8% flat tax
  } else if (regime === 'graduated_osd') {
    deductionAmount = grossBusiness * OSD_RATE;
    taxableBusiness = Math.max(0, grossBusiness - deductionAmount);
    totalTaxableIncome = taxableBusiness + effectiveComp;
    totalIncomeTaxDue = computeGraduatedTax(totalTaxableIncome);
    incomeTaxOnComp = isMixed ? computeGraduatedTax(effectiveComp) : 0;
    incomeTaxOnBusiness = Math.max(0, totalIncomeTaxDue - incomeTaxOnComp);
    percentageTax2551Q = !exceedsVat && !has2551QExemption ? grossBusiness * PERCENTAGE_TAX_RATE : 0;
  } else {
    // graduated_itemized
    deductionAmount = Math.min(grossBusiness, deductibleExpenses);
    taxableBusiness = Math.max(0, grossBusiness - deductibleExpenses);
    totalTaxableIncome = taxableBusiness + effectiveComp;
    totalIncomeTaxDue = computeGraduatedTax(totalTaxableIncome);
    incomeTaxOnComp = isMixed ? computeGraduatedTax(effectiveComp) : 0;
    incomeTaxOnBusiness = Math.max(0, totalIncomeTaxDue - incomeTaxOnComp);
    percentageTax2551Q = !exceedsVat && !has2551QExemption ? grossBusiness * PERCENTAGE_TAX_RATE : 0;
  }

  const totalTaxLiability = totalIncomeTaxDue + percentageTax2551Q;
  const totalCredits = credits2307 + effective2316;
  const netIncomeTaxPayable = Math.max(0, totalIncomeTaxDue - totalCredits);
  const overpaymentCredit = Math.max(0, totalCredits - totalIncomeTaxDue);
  const totalBaseIncome = grossBusiness + effectiveComp;
  const effectiveRate = totalBaseIncome > 0 ? totalTaxLiability / totalBaseIncome : 0;
  const takeHomeAfterTax = totalBaseIncome - deductibleExpenses - totalTaxLiability;

  return {
    regime,
    eligible,
    ineligibilityReason,
    grossBusiness,
    deductionAmount,
    taxableBusiness,
    taxableCompensation: effectiveComp,
    totalTaxableIncome,
    incomeTaxOnBusiness,
    incomeTaxOnComp,
    totalIncomeTaxDue,
    percentageTax2551Q,
    vatNotice: exceedsVat,
    totalTaxLiability,
    effectiveRate,
    credits2307,
    taxWithheld2316: effective2316,
    netIncomeTaxPayable,
    overpaymentCredit,
    takeHomeAfterTax,
  };
}

export function getTaxableCompForYear(compList: CompensationSummary2316[], taxYear: number): {
  gross: number;
  nonTaxable: number;
  contributions: number;
  taxable: number;
  taxWithheld: number;
} {
  const row = compList.find((c) => c.taxYear === taxYear);
  if (!row) {
    return { gross: 0, nonTaxable: 0, contributions: 0, taxable: 0, taxWithheld: 0 };
  }
  const taxable = Math.max(0, row.grossCompensation - row.nonTaxableBenefits - row.mandatoryContributions);
  return {
    gross: row.grossCompensation,
    nonTaxable: row.nonTaxableBenefits,
    contributions: row.mandatoryContributions,
    taxable,
    taxWithheld: row.taxWithheld2316,
  };
}

export interface PeriodSummary {
  year: number;
  quarter: Quarter;
  qBusinessGross: number; // Net of VAT if VAT-registered
  qCompensationGross: number;
  qExpensesDeductible: number; // Net of Input VAT if VAT-registered
  qCredits2307: number;
  cumBusinessGross: number;
  cumExpensesDeductible: number;
  cumCredits2307: number;
  cumIncomeTaxDue: number;
  priorQuarterTaxDue: number; // Cumulative tax due for prior quarters (computed)
  priorQuarterPaymentsRecorded: number; // Recorded payments in filings ledger
  quarterlyIncomeTaxPayable: number; // 1701Q net payable
  percentageTax2551QDue: number; // Non-cumulative for the quarter
  qVatableSales: number;
  qVatExemptSales: number;
  qOutputVat: number;
  qInputVat: number;
  priorExcessInputVat: number;
  netVatPayable2550Q: number;
  excessInputVatCarryOver: number;
}

export function filterYearIncome(income: IncomeEntry[], year: number): IncomeEntry[] {
  return income.filter((i) => getYearFromDate(i.date) === year);
}

export function filterYearExpenses(expenses: ExpenseEntry[], year: number): ExpenseEntry[] {
  return expenses.filter((e) => getYearFromDate(e.date) === year);
}

export function filterYear2307(certs: Withholding2307[], year: number): Withholding2307[] {
  return certs.filter((c) => c.taxYear === year);
}

export function computeYearQuarterlyBreakdown(state: AppState, year: number): PeriodSummary[] {
  const yearIncome = filterYearIncome(state.income, year);
  const yearExpenses = filterYearExpenses(state.expenses, year);
  const year2307 = filterYear2307(state.certificates2307, year);
  const { regime, taxpayerType, isVatRegistered, has2551QExemption } = state.profile;

  const summaries: PeriodSummary[] = [];
  let prevCumTaxDue = 0;
  let prevExcessInputVat = 0;

  for (const q of [1, 2, 3, 4] as Quarter[]) {
    const qInc = yearIncome.filter((i) => getQuarterFromDate(i.date) === q);
    const qBusinessEntries = qInc.filter((i) => i.category !== 'compensation_salary');
    const qBusinessVat = qBusinessEntries.reduce(
      (acc, i) => {
        const v = computeVatForIncome(i, state.profile);
        acc.net += v.netSales;
        acc.vatable += v.vatableSales;
        acc.exempt += v.exemptSales;
        acc.outputVat += v.outputVat;
        return acc;
      },
      { net: 0, vatable: 0, exempt: 0, outputVat: 0 }
    );
    const qBusinessGross = qBusinessVat.net;

    const qCompensationGross = qInc
      .filter((i) => i.category === 'compensation_salary')
      .reduce((s, i) => s + i.grossAmount, 0);

    const qExpAll = yearExpenses.filter((e) => getQuarterFromDate(e.date) === q);
    const qExpensesDeductible = qExpAll
      .filter((e) => e.deductible)
      .reduce((s, e) => s + computeInputVatForExpense(e, isVatRegistered).netExpense, 0);

    const qInputVat = isVatRegistered
      ? qExpAll.reduce((s, e) => s + computeInputVatForExpense(e, true).inputVat, 0)
      : 0;

    const qCredits2307 = year2307
      .filter((c) => c.quarter === q)
      .reduce((s, c) => s + c.taxWithheld, 0);

    const cumBusinessGross = yearIncome
      .filter((i) => i.category !== 'compensation_salary' && getQuarterFromDate(i.date) <= q)
      .reduce((s, i) => s + computeVatForIncome(i, state.profile).netSales, 0);

    const cumExpensesDeductible = yearExpenses
      .filter((e) => e.deductible && getQuarterFromDate(e.date) <= q)
      .reduce((s, e) => s + computeInputVatForExpense(e, isVatRegistered).netExpense, 0);

    const cumCredits2307 = year2307
      .filter((c) => c.quarter <= q)
      .reduce((s, c) => s + c.taxWithheld, 0);

    const effectiveRegime: TaxRegime = isVatRegistered && regime === '8_percent' ? 'graduated_osd' : regime;

    const comp = computeRegimeScenario({
      regime: effectiveRegime,
      taxpayerType,
      grossBusiness: cumBusinessGross,
      deductibleExpenses: cumExpensesDeductible,
      taxableCompensation: 0,
      credits2307: cumCredits2307,
      taxWithheld2316: 0,
      isVatRegistered,
      has2551QExemption,
    });

    const cumIncomeTaxDue = comp.totalIncomeTaxDue;
    const priorQuarterTaxDue = prevCumTaxDue;

    const priorQuarterPaymentsRecorded = state.filings
      .filter(
        (f) =>
          f.taxYear === year &&
          f.form === '1701Q' &&
          Number(f.period.replace('Q', '')) < q &&
          (f.status === 'paid' || f.status === 'filed')
      )
      .reduce((s, f) => s + (f.amountPaid || 0), 0);

    const priorBaseline = Math.max(0, priorQuarterPaymentsRecorded);
    const quarterlyIncomeTaxPayable = Math.max(0, cumIncomeTaxDue - cumCredits2307 - priorBaseline);

    const exceedsVat = cumBusinessGross > VAT_THRESHOLD || isVatRegistered;
    const percentageTax2551QDue =
      effectiveRegime === '8_percent' || exceedsVat || has2551QExemption
        ? 0
        : qBusinessGross * PERCENTAGE_TAX_RATE;

    const totalAllowableInputVat = qInputVat + prevExcessInputVat;
    const netVatPayable2550Q = isVatRegistered ? Math.max(0, qBusinessVat.outputVat - totalAllowableInputVat) : 0;
    const excessInputVatCarryOver = isVatRegistered ? Math.max(0, totalAllowableInputVat - qBusinessVat.outputVat) : 0;

    summaries.push({
      year,
      quarter: q,
      qBusinessGross,
      qCompensationGross,
      qExpensesDeductible,
      qCredits2307,
      cumBusinessGross,
      cumExpensesDeductible,
      cumCredits2307,
      cumIncomeTaxDue,
      priorQuarterTaxDue,
      priorQuarterPaymentsRecorded,
      quarterlyIncomeTaxPayable,
      percentageTax2551QDue,
      qVatableSales: qBusinessVat.vatable,
      qVatExemptSales: qBusinessVat.exempt,
      qOutputVat: qBusinessVat.outputVat,
      qInputVat,
      priorExcessInputVat: prevExcessInputVat,
      netVatPayable2550Q,
      excessInputVatCarryOver,
    });

    prevCumTaxDue = cumIncomeTaxDue;
    prevExcessInputVat = excessInputVatCarryOver;
  }

  return summaries;
}

export interface AnnualSummary {
  year: number;
  grossBusiness: number; // Net of VAT if VAT-registered
  grossBusinessRaw: number;
  deductibleExpenses: number; // Net of Input VAT if VAT-registered
  nonDeductibleExpenses: number;
  totalCredits2307: number;
  annualOutputVat: number;
  annualInputVat: number;
  annualNetVatPayable: number;
  compInfo: ReturnType<typeof getTaxableCompForYear>;
  activeRegimeResult: RegimeComputation;
  allRegimes: RegimeComputation[];
  optimalRegime: RegimeComputation;
  savingsVsActive: number;
  prior1701QPayments: number;
  finalAnnualIncomeTaxPayable: number;
  recommendedAnnualForm: BirFormType;
  eoptTier: ReturnType<typeof getEoptClassification>;
  vatProgress: number; // 0 to 1+
}

export function computeAnnualSummary(state: AppState, year: number): AnnualSummary {
  const yearIncome = filterYearIncome(state.income, year);
  const yearExpenses = filterYearExpenses(state.expenses, year);
  const year2307 = filterYear2307(state.certificates2307, year);
  const { regime, taxpayerType, isVatRegistered, has2551QExemption } = state.profile;

  const businessEntries = yearIncome.filter((i) => i.category !== 'compensation_salary');
  const grossBusinessRaw = businessEntries.reduce((s, i) => s + i.grossAmount, 0);
  const vatTotals = businessEntries.reduce(
    (acc, i) => {
      const v = computeVatForIncome(i, state.profile);
      acc.net += v.netSales;
      acc.outputVat += v.outputVat;
      return acc;
    },
    { net: 0, outputVat: 0 }
  );
  const grossBusiness = vatTotals.net;
  const annualOutputVat = vatTotals.outputVat;

  const salaryFromLedger = yearIncome
    .filter((i) => i.category === 'compensation_salary' && !i.isNonTaxableComp)
    .reduce((s, i) => s + i.grossAmount, 0);

  const deductibleExpenses = yearExpenses
    .filter((e) => e.deductible)
    .reduce((s, e) => s + computeInputVatForExpense(e, isVatRegistered).netExpense, 0);
  const nonDeductibleExpenses = yearExpenses
    .filter((e) => !e.deductible)
    .reduce((s, e) => s + computeInputVatForExpense(e, isVatRegistered).netExpense, 0);
  const annualInputVat = isVatRegistered
    ? yearExpenses.reduce((s, e) => s + computeInputVatForExpense(e, true).inputVat, 0)
    : 0;
  const annualNetVatPayable = isVatRegistered ? Math.max(0, annualOutputVat - annualInputVat) : 0;

  const totalCredits2307 = year2307.reduce((s, c) => s + c.taxWithheld, 0);

  const compInfo = getTaxableCompForYear(state.comp2316, year);
  const taxableCompensation = compInfo.taxable > 0 ? compInfo.taxable : salaryFromLedger;

  const allRegimes = (['8_percent', 'graduated_osd', 'graduated_itemized'] as TaxRegime[]).map((r) =>
    computeRegimeScenario({
      regime: r,
      taxpayerType,
      grossBusiness,
      deductibleExpenses,
      taxableCompensation,
      credits2307: totalCredits2307,
      taxWithheld2316: compInfo.taxWithheld,
      isVatRegistered,
      has2551QExemption,
    })
  );

  const rawActive = allRegimes.find((r) => r.regime === regime) || allRegimes[0];
  const eligibleRegimes = allRegimes.filter((r) => r.eligible);
  const optimalRegime = [...eligibleRegimes].sort(
    (a, b) => a.totalTaxLiability - b.totalTaxLiability
  )[0] || rawActive;

  // If VAT-registered and profile somehow still had 8_percent selected, compute effective payable with graduated_osd
  const activeRegimeResult = rawActive.eligible ? rawActive : optimalRegime;

  const savingsVsActive = Math.max(
    0,
    activeRegimeResult.totalTaxLiability - optimalRegime.totalTaxLiability
  );

  const prior1701QPayments = state.filings
    .filter((f) => f.taxYear === year && f.form === '1701Q' && (f.status === 'paid' || f.status === 'filed'))
    .reduce((s, f) => s + (f.amountPaid || 0), 0);

  const finalAnnualIncomeTaxPayable = Math.max(
    0,
    activeRegimeResult.totalIncomeTaxDue -
      totalCredits2307 -
      (taxpayerType === 'mixed_income' ? compInfo.taxWithheld : 0) -
      prior1701QPayments
  );

  const recommendedAnnualForm: BirFormType =
    taxpayerType === 'mixed_income' || regime === 'graduated_itemized' || isVatRegistered || grossBusiness > VAT_THRESHOLD
      ? '1701'
      : '1701A';

  return {
    year,
    grossBusiness,
    grossBusinessRaw,
    deductibleExpenses,
    nonDeductibleExpenses,
    totalCredits2307,
    annualOutputVat,
    annualInputVat,
    annualNetVatPayable,
    compInfo,
    activeRegimeResult,
    allRegimes,
    optimalRegime,
    savingsVsActive,
    prior1701QPayments,
    finalAnnualIncomeTaxPayable,
    recommendedAnnualForm,
    eoptTier: getEoptClassification(grossBusiness),
    vatProgress: grossBusiness / VAT_THRESHOLD,
  };
}

export interface DeadlineItem {
  id: string;
  form: BirFormType;
  period: 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'ANNUAL';
  title: string;
  dueDate: string; // YYYY-MM-DD
  applicable: boolean;
  reason?: string;
}

export function getTaxYearDeadlines(profile: DoctorProfile, year: number): DeadlineItem[] {
  const isVat = profile.isVatRegistered;
  const is8Percent = profile.regime === '8_percent' && !isVat;
  const annualForm: BirFormType =
    profile.taxpayerType === 'mixed_income' || profile.regime === 'graduated_itemized' || isVat
      ? '1701'
      : '1701A';

  const businessTaxItems = (['Q1', 'Q2', 'Q3', 'Q4'] as const).map((period, idx) => {
    const dueDates = [`${year}-04-25`, `${year}-07-25`, `${year}-10-25`, `${year + 1}-01-25`];
    const ordinals = ['1st', '2nd', '3rd', '4th'];
    if (isVat) {
      return {
        id: `${year}-2550Q-${period}`,
        form: '2550Q' as BirFormType,
        period,
        title: `${ordinals[idx]} Quarter VAT Return`,
        dueDate: dueDates[idx],
        applicable: true,
      };
    }
    return {
      id: `${year}-2551Q-${period}`,
      form: '2551Q' as BirFormType,
      period,
      title: `${ordinals[idx]} Quarter Percentage Tax`,
      dueDate: dueDates[idx],
      applicable: !is8Percent && !profile.has2551QExemption,
      reason: is8Percent ? 'Waived under 8% flat rate' : undefined,
    };
  });

  return [
    businessTaxItems[0],
    {
      id: `${year}-1701Q-Q1`,
      form: '1701Q',
      period: 'Q1',
      title: '1st Quarter Income Tax',
      dueDate: `${year}-05-15`,
      applicable: true,
    },
    businessTaxItems[1],
    {
      id: `${year}-1701Q-Q2`,
      form: '1701Q',
      period: 'Q2',
      title: '2nd Quarter Income Tax',
      dueDate: `${year}-08-15`,
      applicable: true,
    },
    businessTaxItems[2],
    {
      id: `${year}-1701Q-Q3`,
      form: '1701Q',
      period: 'Q3',
      title: '3rd Quarter Income Tax',
      dueDate: `${year}-11-15`,
      applicable: true,
    },
    businessTaxItems[3],
    {
      id: `${year}-${annualForm}-ANNUAL`,
      form: annualForm,
      period: 'ANNUAL',
      title: `Annual Income Tax Return (${annualForm})`,
      dueDate: `${year + 1}-04-15`,
      applicable: true,
    },
  ];
}

export interface BirFormBox {
  item: string;
  label: string;
  value: string;
  copyValue: string;
  highlight?: boolean;
  note?: string;
}

export function buildBirFormBoxes(
  state: AppState,
  year: number,
  form: BirFormType,
  period: 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'ANNUAL'
): BirFormBox[] {
  const { profile } = state;
  const qSummaries = computeYearQuarterlyBreakdown(state, year);
  const annual = computeAnnualSummary(state, year);

  if (form === '2550Q' && period !== 'ANNUAL') {
    const qNum = Number(period.replace('Q', '')) as Quarter;
    const qs = qSummaries.find((q) => q.quarter === qNum)!;
    const totalAllowableInput = qs.priorExcessInputVat + qs.qInputVat;
    return [
      { item: 'Item 1', label: 'For the Year', value: String(year), copyValue: String(year) },
      { item: 'Item 2', label: 'Quarter', value: period, copyValue: String(qNum) },
      { item: 'Item 5', label: 'Taxpayer Identification Number (TIN)', value: profile.tin || 'Not set', copyValue: profile.tin },
      { item: 'Item 6', label: 'RDO Code', value: profile.rdoCode || 'Not set', copyValue: profile.rdoCode },
      { item: 'Item 8', label: 'Taxpayer Name', value: profile.fullName || 'Not set', copyValue: profile.fullName },
      {
        item: 'Item 15A',
        label: 'VATable Sales / Receipts (Net of 12% VAT)',
        value: `₱ ${formatNumber(qs.qVatableSales)}`,
        copyValue: qs.qVatableSales.toFixed(2),
      },
      {
        item: 'Item 15B',
        label: 'Output Tax Due (12% of VATable Sales)',
        value: `₱ ${formatNumber(qs.qOutputVat)}`,
        copyValue: qs.qOutputVat.toFixed(2),
      },
      {
        item: 'Item 18',
        label: 'VAT-Exempt Sales / Receipts',
        value: `₱ ${formatNumber(qs.qVatExemptSales)}`,
        copyValue: qs.qVatExemptSales.toFixed(2),
      },
      {
        item: 'Item 20A',
        label: 'Input Tax Carried Over from Previous Quarter',
        value: `₱ ${formatNumber(qs.priorExcessInputVat)}`,
        copyValue: qs.priorExcessInputVat.toFixed(2),
      },
      {
        item: 'Item 21',
        label: 'Input Tax on Current Domestic Purchases (VAT Invoices)',
        value: `₱ ${formatNumber(qs.qInputVat)}`,
        copyValue: qs.qInputVat.toFixed(2),
        note: 'Mark clinic expenses with "VAT Invoice" in Expenses to claim Input VAT.',
      },
      {
        item: 'Item 24',
        label: 'Total Allowable Input Tax',
        value: `₱ ${formatNumber(totalAllowableInput)}`,
        copyValue: totalAllowableInput.toFixed(2),
      },
      {
        item: 'Item 25',
        label: qs.excessInputVatCarryOver > 0 ? 'Excess Input Tax (Carried Over to Next Qtr)' : 'Net VAT Payable (Form 2550Q)',
        value: `₱ ${formatNumber(qs.excessInputVatCarryOver > 0 ? qs.excessInputVatCarryOver : qs.netVatPayable2550Q)}`,
        copyValue: (qs.excessInputVatCarryOver > 0 ? -qs.excessInputVatCarryOver : qs.netVatPayable2550Q).toFixed(2),
        highlight: true,
        note: !profile.isVatRegistered
          ? 'Preview only — turn on VAT-Registered (12%) in Settings to activate Form 2550Q.'
          : qs.excessInputVatCarryOver > 0
            ? 'Zero VAT payable this quarter; excess carries forward automatically.'
            : 'Monthly Form 2550M was abolished under TRAIN Law — file quarterly only.',
      },
    ];
  }

  if (form === '2551Q' && period !== 'ANNUAL') {
    const qNum = Number(period.replace('Q', '')) as Quarter;
    const qs = qSummaries.find((q) => q.quarter === qNum)!;
    return [
      { item: 'Item 1', label: 'For the Year', value: String(year), copyValue: String(year) },
      { item: 'Item 2', label: 'Quarter', value: period, copyValue: String(qNum) },
      { item: 'Item 5', label: 'Taxpayer Identification Number (TIN)', value: profile.tin || 'Not set', copyValue: profile.tin },
      { item: 'Item 6', label: 'RDO Code', value: profile.rdoCode || 'Not set', copyValue: profile.rdoCode },
      { item: 'Item 8', label: 'Taxpayer Name', value: profile.fullName || 'Not set', copyValue: profile.fullName },
      { item: 'Item 13', label: 'Line of Business', value: profile.lineOfBusiness, copyValue: profile.lineOfBusiness },
      {
        item: 'Sched 1 · PT010',
        label: 'Taxable Amount (Gross Receipts for Quarter)',
        value: `₱ ${formatNumber(qs.qBusinessGross)}`,
        copyValue: qs.qBusinessGross.toFixed(2),
      },
      {
        item: 'Sched 1 · Rate',
        label: 'Percentage Tax Rate (Section 116)',
        value: '3%',
        copyValue: '3',
      },
      {
        item: 'Item 14 / 21',
        label: 'Total Percentage Tax Due & Payable',
        value: `₱ ${formatNumber(qs.percentageTax2551QDue)}`,
        copyValue: qs.percentageTax2551QDue.toFixed(2),
        highlight: true,
        note: profile.isVatRegistered
          ? 'Not applicable — VAT-registered doctors file Form 2550Q (12% VAT) instead.'
          : profile.regime === '8_percent'
            ? 'Waived when enrolled in 8% flat income tax rate.'
            : undefined,
      },
    ];
  }

  if (form === '1701Q' && period !== 'ANNUAL') {
    const qNum = Number(period.replace('Q', '')) as Quarter;
    const qs = qSummaries.find((q) => q.quarter === qNum)!;
    const prevQSum = qNum > 1 ? qSummaries.find((q) => q.quarter === (qNum - 1) as Quarter)! : null;
    const effectiveRegime: TaxRegime = profile.isVatRegistered && profile.regime === '8_percent' ? 'graduated_osd' : profile.regime;
    const is8 = effectiveRegime === '8_percent';
    const isOSD = effectiveRegime === 'graduated_osd';
    const priorBusinessGross = prevQSum ? prevQSum.cumBusinessGross : 0;
    const deduction = is8
      ? profile.taxpayerType === 'mixed_income'
        ? 0
        : Math.min(qs.cumBusinessGross, ANNUAL_EXEMPTION)
      : isOSD
        ? qs.cumBusinessGross * OSD_RATE
        : qs.cumExpensesDeductible;
    const netTaxable = Math.max(0, qs.cumBusinessGross - deduction);
    const priorTaxCredit = qs.priorQuarterPaymentsRecorded;

    return [
      { item: 'Item 1', label: 'For the Year', value: String(year), copyValue: String(year) },
      { item: 'Item 2', label: 'Quarter', value: period, copyValue: String(qNum) },
      { item: 'Item 5', label: 'TIN', value: profile.tin || 'Not set', copyValue: profile.tin },
      { item: 'Item 6', label: 'RDO Code', value: profile.rdoCode || 'Not set', copyValue: profile.rdoCode },
      { item: 'Item 8', label: 'Taxpayer Name', value: profile.fullName || 'Not set', copyValue: profile.fullName },
      {
        item: 'Item 16',
        label: 'Tax Rate / Method',
        value: REGIME_LABELS[effectiveRegime],
        copyValue: REGIME_LABELS[effectiveRegime],
      },
      {
        item: is8 ? 'Item 47' : 'Item 36',
        label: profile.isVatRegistered
          ? 'Sales / Gross Receipts — Current Quarter (Net of 12% VAT)'
          : 'Sales / Gross Receipts — Current Quarter',
        value: `₱ ${formatNumber(qs.qBusinessGross)}`,
        copyValue: qs.qBusinessGross.toFixed(2),
      },
      {
        item: is8 ? 'Item 49' : 'Item 38',
        label: 'Total Taxable Income from Previous Quarter(s)',
        value: `₱ ${formatNumber(priorBusinessGross)}`,
        copyValue: priorBusinessGross.toFixed(2),
      },
      {
        item: is8 ? 'Item 52' : 'Item 41',
        label: is8
          ? 'Allowable Reduction (₱250,000 if Purely Professional)'
          : isOSD
            ? 'Optional Standard Deduction (40% of Gross)'
            : 'Total Itemized Deductions (Cumulative)',
        value: `₱ ${formatNumber(deduction)}`,
        copyValue: deduction.toFixed(2),
      },
      {
        item: is8 ? 'Item 53' : 'Item 45',
        label: 'Cumulative Net Taxable Income to Date',
        value: `₱ ${formatNumber(netTaxable)}`,
        copyValue: netTaxable.toFixed(2),
      },
      {
        item: 'Item 26 / 54',
        label: 'Cumulative Income Tax Due',
        value: `₱ ${formatNumber(qs.cumIncomeTaxDue)}`,
        copyValue: qs.cumIncomeTaxDue.toFixed(2),
      },
      {
        item: 'Item 55',
        label: 'Less: Prior Quarter(s) Income Tax Payments (Recorded)',
        value: `₱ ${formatNumber(priorTaxCredit)}`,
        copyValue: priorTaxCredit.toFixed(2),
        note: qNum > 1 && priorTaxCredit === 0 ? 'Log prior quarter 1701Q payments in Filing Log to deduct automatically.' : undefined,
      },
      {
        item: 'Item 56',
        label: 'Less: Creditable Tax Withheld (Form 2307, Cumulative)',
        value: `₱ ${formatNumber(qs.cumCredits2307)}`,
        copyValue: qs.cumCredits2307.toFixed(2),
      },
      {
        item: 'Item 30 / 63',
        label: 'Total Income Tax Payable (Net Amount Due)',
        value: `₱ ${formatNumber(qs.quarterlyIncomeTaxPayable)}`,
        copyValue: qs.quarterlyIncomeTaxPayable.toFixed(2),
        highlight: true,
      },
    ];
  }

  // Annual 1701A or 1701
  const r = annual.activeRegimeResult;
  return [
    { item: 'Item 1', label: 'For the Year', value: String(year), copyValue: String(year) },
    { item: 'Item 5', label: 'TIN', value: profile.tin || 'Not set', copyValue: profile.tin },
    { item: 'Item 6', label: 'RDO Code', value: profile.rdoCode || 'Not set', copyValue: profile.rdoCode },
    { item: 'Item 8', label: 'Taxpayer Name', value: profile.fullName || 'Not set', copyValue: profile.fullName },
    { item: 'Taxpayer Type', label: 'Source of Income', value: profile.taxpayerType === 'mixed_income' ? 'Mixed Income Earner' : 'Purely Self-Employed / Professional', copyValue: profile.taxpayerType },
    { item: 'Tax Method', label: 'Selected Computation Regime', value: REGIME_LABELS[profile.regime], copyValue: REGIME_LABELS[profile.regime] },
    { item: 'Part IV-A · Gross', label: 'Annual Gross Professional Receipts / Fees', value: `₱ ${formatNumber(r.grossBusiness)}`, copyValue: r.grossBusiness.toFixed(2) },
    {
      item: 'Part IV-A · Less',
      label: profile.regime === '8_percent' ? 'Allowable Reduction (₱250k if Purely Prof.)' : profile.regime === 'graduated_osd' ? '40% Optional Standard Deduction' : 'Total Itemized Deductible Expenses',
      value: `₱ ${formatNumber(r.deductionAmount)}`,
      copyValue: r.deductionAmount.toFixed(2),
    },
    ...(profile.taxpayerType === 'mixed_income'
      ? [{
          item: 'Part V · Comp',
          label: 'Taxable Compensation Income (Form 2316)',
          value: `₱ ${formatNumber(r.taxableCompensation)}`,
          copyValue: r.taxableCompensation.toFixed(2),
        }]
      : []),
    { item: 'Taxable Base', label: 'Total Net Taxable Income', value: `₱ ${formatNumber(r.totalTaxableIncome)}`, copyValue: r.totalTaxableIncome.toFixed(2) },
    { item: 'Tax Due', label: 'Total Annual Income Tax Due', value: `₱ ${formatNumber(r.totalIncomeTaxDue)}`, copyValue: r.totalIncomeTaxDue.toFixed(2) },
    { item: 'Less · 1701Q', label: 'Prior 1701Q Tax Payments (Q1–Q3 Recorded)', value: `₱ ${formatNumber(annual.prior1701QPayments)}`, copyValue: annual.prior1701QPayments.toFixed(2) },
    { item: 'Less · 2307', label: 'Creditable Tax Withheld (All Form 2307s)', value: `₱ ${formatNumber(annual.totalCredits2307)}`, copyValue: annual.totalCredits2307.toFixed(2) },
    ...(profile.taxpayerType === 'mixed_income'
      ? [{
          item: 'Less · 2316',
          label: 'Tax Withheld per BIR Form 2316',
          value: `₱ ${formatNumber(annual.compInfo.taxWithheld)}`,
          copyValue: annual.compInfo.taxWithheld.toFixed(2),
        }]
      : []),
    {
      item: 'Net Payable',
      label: `Total Income Tax Payable (${annual.recommendedAnnualForm})`,
      value: `₱ ${formatNumber(annual.finalAnnualIncomeTaxPayable)}`,
      copyValue: annual.finalAnnualIncomeTaxPayable.toFixed(2),
      highlight: true,
      note: r.overpaymentCredit > 0 ? `Overpayment / Carry-over tax credit: ₱ ${formatNumber(r.overpaymentCredit)}` : undefined,
    },
  ];
}

export function generateSawtCsv(certs: Withholding2307[], taxpayerTin: string, year: number, quarter?: Quarter | 'ALL'): string {
  const filtered = certs
    .filter((c) => c.taxYear === year && (quarter === 'ALL' || !quarter || c.quarter === quarter))
    .sort((a, b) => a.periodFrom.localeCompare(b.periodFrom));

  const header = [
    'Taxpayer TIN',
    'Tax Year',
    'Quarter',
    'Seq No',
    'Payor TIN',
    'Payor Registered Name',
    'ATC Code',
    'Period From',
    'Period To',
    'Income Payment (PHP)',
    'Tax Rate (%)',
    'Tax Withheld (PHP)',
  ].join(',');

  const rows = filtered.map((c, idx) =>
    [
      csvEscape(taxpayerTin),
      c.taxYear,
      `Q${c.quarter}`,
      idx + 1,
      csvEscape(c.payorTin),
      csvEscape(c.payorName),
      c.atcCode,
      c.periodFrom,
      c.periodTo,
      c.incomePayment.toFixed(2),
      (c.taxRate * 100).toFixed(2),
      c.taxWithheld.toFixed(2),
    ].join(',')
  );

  const totalPayment = filtered.reduce((s, c) => s + c.incomePayment, 0);
  const totalWithheld = filtered.reduce((s, c) => s + c.taxWithheld, 0);
  rows.push(['', '', '', 'TOTAL', '', '', '', '', '', totalPayment.toFixed(2), '', totalWithheld.toFixed(2)].join(','));

  return [header, ...rows].join('\n');
}

export function generateDraftXml(state: AppState, year: number, form: BirFormType, period: 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'ANNUAL'): string {
  const boxes = buildBirFormBoxes(state, year, form, period);
  const escapeXml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const lines = boxes.map(
    (b) => `    <Field item="${escapeXml(b.item)}" label="${escapeXml(b.label)}">${escapeXml(b.copyValue)}</Field>`
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- MedLedger PH Offline Return Draft (Reference Archive for eBIRForms Manual Entry) -->
<!-- Note: BIR does not offer a public direct-filing API. Enter these validated values in the official Offline eBIRForms Package. -->
<BIRReturnDraft form="${form}" taxYear="${year}" period="${period}" generatedAt="${new Date().toISOString()}">
  <Taxpayer>
    <Name>${escapeXml(state.profile.fullName)}</Name>
    <TIN>${escapeXml(state.profile.tin)}</TIN>
    <RDOCode>${escapeXml(state.profile.rdoCode)}</RDOCode>
    <Regime>${state.profile.regime}</Regime>
    <TaxpayerType>${state.profile.taxpayerType}</TaxpayerType>
  </Taxpayer>
  <Fields>
${lines.join('\n')}
  </Fields>
</BIRReturnDraft>`;
}
