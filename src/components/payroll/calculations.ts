export type PayFrequency = 'semi-monthly' | 'monthly';

export interface PayrollRateConfig {
  sssEmployeeRate: number; // default 0.05 (5% reference, MSC 5,000–35,000)
  sssEmployerRate: number; // default 0.10 (10% reference)
  sssMscFloor: number;
  sssMscCap: number;
  philHealthTotalRate: number; // default 0.05 (split 50/50)
  philHealthFloor: number;
  philHealthCap: number;
  pagIbigEmployeeCap: number; // default 200
  workingDaysPerMonth: number; // default 22
  hoursPerDay: number; // default 8
  overtimeMultiplier: number; // default 1.25
  thirteenthMonthTaxExemptCap: number; // default 90000
}

export interface PayrollEmployee {
  id: string;
  name: string;
  role: string;
  department: string;
  monthlySalary: number;
  allowancesPeriod: number;
  nonTaxableAllowancePeriod: number;
  overtimeHours: number;
  absentDays: number;
  undertimeMinutes: number;
  otherDeductions: number;
  monthsWorkedThisYear: number;
}

export interface PayrollRowResult {
  employee: PayrollEmployee;
  dailyRate: number;
  hourlyRate: number;
  basicPeriod: number;
  overtimePay: number;
  leaveDeduction: number;
  undertimeDeduction: number;
  allowances: number;
  grossPay: number;
  taxableIncomePeriod: number;
  sss: number;
  sssEmployer: number;
  philHealth: number;
  philHealthEmployer: number;
  pagIbig: number;
  withholdingTax: number;
  otherDeductions: number;
  totalDeductions: number;
  netPay: number;
  thirteenthMonthAccrued: number;
  thirteenthMonthTaxable: number;
}

export const DEFAULT_RATE_CONFIG: PayrollRateConfig = {
  sssEmployeeRate: 0.05,
  sssEmployerRate: 0.10,
  sssMscFloor: 5000,
  sssMscCap: 35000,
  philHealthTotalRate: 0.05,
  philHealthFloor: 10000,
  philHealthCap: 100000,
  pagIbigEmployeeCap: 200,
  workingDaysPerMonth: 22,
  hoursPerDay: 8,
  overtimeMultiplier: 1.25,
  thirteenthMonthTaxExemptCap: 90000,
};

// TRAIN Law (2023+ schedule) monthly withholding tax reference
export function computeTrainTaxMonthly(taxableMonthly: number): number {
  if (taxableMonthly <= 20833) return 0;
  if (taxableMonthly <= 33332) return (taxableMonthly - 20833) * 0.15;
  if (taxableMonthly <= 66666) return 1875 + (taxableMonthly - 33333) * 0.2;
  if (taxableMonthly <= 166666) return 8541.8 + (taxableMonthly - 66667) * 0.25;
  if (taxableMonthly <= 666666) return 33541.8 + (taxableMonthly - 166667) * 0.3;
  return 183541.8 + (taxableMonthly - 666667) * 0.35;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function computePayrollRow(
  emp: PayrollEmployee,
  frequency: PayFrequency,
  rates: PayrollRateConfig,
): PayrollRowResult {
  const divisor = frequency === 'semi-monthly' ? 2 : 1;
  const workDays = Math.max(1, rates.workingDaysPerMonth || 22);
  const hrsPerDay = Math.max(1, rates.hoursPerDay || 8);

  const dailyRate = emp.monthlySalary / workDays;
  const hourlyRate = dailyRate / hrsPerDay;
  const basicPeriod = emp.monthlySalary / divisor;
  const overtimePay = emp.overtimeHours * hourlyRate * (rates.overtimeMultiplier || 1.25);
  const leaveDeduction = emp.absentDays * dailyRate;
  const undertimeDeduction = (emp.undertimeMinutes / 60) * hourlyRate;
  const allowances = emp.allowancesPeriod + emp.nonTaxableAllowancePeriod;
  const grossPay = Math.max(0, basicPeriod + overtimePay + allowances - leaveDeduction - undertimeDeduction);

  // Monthly reference statutory basis (divided by 2 for semi-monthly payroll)
  const sssMsc = Math.min(Math.max(emp.monthlySalary, rates.sssMscFloor), rates.sssMscCap);
  const sssMonthlyEe = Math.round(sssMsc / 500) * 500 * rates.sssEmployeeRate;
  const sssMonthlyEr = Math.round(sssMsc / 500) * 500 * rates.sssEmployerRate;

  const phBase = Math.min(Math.max(emp.monthlySalary, rates.philHealthFloor), rates.philHealthCap);
  const phMonthlyHalf = (phBase * rates.philHealthTotalRate) / 2;

  const piMonthly =
    emp.monthlySalary <= 1500
      ? emp.monthlySalary * 0.01
      : Math.min(emp.monthlySalary * 0.02, rates.pagIbigEmployeeCap);

  const sss = round2(sssMonthlyEe / divisor);
  const sssEmployer = round2(sssMonthlyEr / divisor);
  const philHealth = round2(phMonthlyHalf / divisor);
  const philHealthEmployer = round2(phMonthlyHalf / divisor);
  const pagIbig = round2(piMonthly / divisor);

  const taxableIncomePeriod = Math.max(
    0,
    basicPeriod + overtimePay + emp.allowancesPeriod - leaveDeduction - undertimeDeduction - (sss + philHealth + pagIbig),
  );
  const monthlyEquivalentTaxable = taxableIncomePeriod * divisor;
  const withholdingTax = round2(computeTrainTaxMonthly(monthlyEquivalentTaxable) / divisor);

  const totalDeductions = round2(sss + philHealth + pagIbig + withholdingTax + emp.otherDeductions);
  const netPay = round2(Math.max(0, grossPay - totalDeductions));

  const thirteenthMonthAccrued = round2((emp.monthlySalary * Math.max(0, Math.min(12, emp.monthsWorkedThisYear))) / 12);
  const thirteenthMonthTaxable = round2(Math.max(0, thirteenthMonthAccrued - rates.thirteenthMonthTaxExemptCap));

  return {
    employee: emp,
    dailyRate: round2(dailyRate),
    hourlyRate: round2(hourlyRate),
    basicPeriod: round2(basicPeriod),
    overtimePay: round2(overtimePay),
    leaveDeduction: round2(leaveDeduction),
    undertimeDeduction: round2(undertimeDeduction),
    allowances: round2(allowances),
    grossPay: round2(grossPay),
    taxableIncomePeriod: round2(taxableIncomePeriod),
    sss,
    sssEmployer,
    philHealth,
    philHealthEmployer,
    pagIbig,
    withholdingTax,
    otherDeductions: round2(emp.otherDeductions),
    totalDeductions,
    netPay,
    thirteenthMonthAccrued,
    thirteenthMonthTaxable,
  };
}

export interface PayrollProState {
  companyName: string;
  cutoffLabel: string;
  payFrequency: PayFrequency;
  rates: PayrollRateConfig;
  employees: PayrollEmployee[];
}

const STORAGE_KEY = 'tis_payroll_pro_v1';

export function createSamplePayrollState(): PayrollProState {
  const now = new Date();
  const monthName = now.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
  return {
    companyName: 'Sample PH Clinic & Services',
    cutoffLabel: `${monthName} (1st–15th)`,
    payFrequency: 'semi-monthly',
    rates: { ...DEFAULT_RATE_CONFIG },
    employees: [
      {
        id: 'emp_1',
        name: 'Sample Employee A',
        role: 'Clinic Nurse',
        department: 'Clinical',
        monthlySalary: 28000,
        allowancesPeriod: 1000,
        nonTaxableAllowancePeriod: 500,
        overtimeHours: 4,
        absentDays: 0,
        undertimeMinutes: 0,
        otherDeductions: 0,
        monthsWorkedThisYear: 12,
      },
      {
        id: 'emp_2',
        name: 'Sample Employee B',
        role: 'Front Desk Staff',
        department: 'Admin',
        monthlySalary: 19500,
        allowancesPeriod: 500,
        nonTaxableAllowancePeriod: 500,
        overtimeHours: 2,
        absentDays: 0.5,
        undertimeMinutes: 30,
        otherDeductions: 500,
        monthsWorkedThisYear: 10,
      },
      {
        id: 'emp_3',
        name: 'Sample Employee C',
        role: 'Operations Lead',
        department: 'Management',
        monthlySalary: 42000,
        allowancesPeriod: 2000,
        nonTaxableAllowancePeriod: 1000,
        overtimeHours: 0,
        absentDays: 0,
        undertimeMinutes: 0,
        otherDeductions: 0,
        monthsWorkedThisYear: 12,
      },
    ],
  };
}

export function loadPayrollProState(): PayrollProState {
  if (typeof window === 'undefined') return createSamplePayrollState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSamplePayrollState();
    const parsed = JSON.parse(raw) as Partial<PayrollProState>;
    if (!parsed || !Array.isArray(parsed.employees)) return createSamplePayrollState();
    return {
      companyName: String(parsed.companyName || 'My Philippine Business'),
      cutoffLabel: String(parsed.cutoffLabel || 'Current Cutoff'),
      payFrequency: parsed.payFrequency === 'monthly' ? 'monthly' : 'semi-monthly',
      rates: { ...DEFAULT_RATE_CONFIG, ...(parsed.rates || {}) },
      employees: parsed.employees,
    };
  } catch {
    return createSamplePayrollState();
  }
}

export function savePayrollProState(state: PayrollProState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function fmtPhp(n: number): string {
  return `PHP ${Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
