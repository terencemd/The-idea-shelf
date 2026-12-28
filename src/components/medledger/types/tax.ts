export type TaxRegime = '8_percent' | 'graduated_osd' | 'graduated_itemized';

export type TaxpayerType = 'purely_professional' | 'mixed_income';

export type Quarter = 1 | 2 | 3 | 4;

export type IncomeCategory =
  | 'clinic_consult'
  | 'hospital_pf'
  | 'hmo_payout'
  | 'procedure_surgery'
  | 'teleconsult'
  | 'medical_certificate'
  | 'compensation_salary';

export type ExpenseCategory =
  | 'clinic_rent'
  | 'staff_salary'
  | 'medical_supplies'
  | 'utilities_telecom'
  | 'prc_pma_dues'
  | 'cme_conference'
  | 'equipment_depreciation'
  | 'malpractice_insurance'
  | 'transportation'
  | 'software_emr'
  | 'other_deductible';

export type AtcCode = 'WI010' | 'WI011' | 'WI150' | 'WI151';

export type FilingStatus = 'upcoming' | 'prepared' | 'filed' | 'paid';

export type BirFormType = '1701Q' | '2551Q' | '2550Q' | '1701A' | '1701';

export type VatPricingMode = 'inclusive' | 'exclusive';

export type PfPaymentStatus = 'Paid' | 'Pending' | 'Short paid' | 'Overpaid';

export interface FollowUpNote {
  id: string;
  date: string; // YYYY-MM-DD
  body: string;
}

export interface DoctorProfile {
  fullName: string;
  specialty: string;
  tin: string;
  rdoCode: string;
  clinicAddress: string;
  zipCode: string;
  email: string;
  contactNumber: string;
  lineOfBusiness: string;
  psicCode: string;
  taxpayerType: TaxpayerType;
  regime: TaxRegime;
  isVatRegistered: boolean;
  vatPricingMode?: VatPricingMode;
  defaultTaxYear: number;
  has2551QExemption: boolean;
  defaultHospital?: string;
  defaultHmo?: string;
}

export interface IncomeEntry {
  id: string;
  date: string; // YYYY-MM-DD
  invoiceNumber: string; // e.g. PF-1043 or SI-00101
  payorName: string; // HMO / Payer (e.g. Maxicare Healthcare Corp., Intellicare, MediCard, PhilCare)
  facilityName?: string; // Hospital / Clinic (e.g. St. Luke's Medical Center, Makati Medical Center)
  category: IncomeCategory;
  description: string;
  grossAmount: number;
  taxWithheldAtSource: number; // Withholding tax (5% / 10% EWT)
  hospitalDeduction?: number; // Hospital admin/sharing deduction
  receivedAmount?: number; // Cash received to date (defaults to expected net when omitted)
  followUps?: FollowUpNote[];
  isNonTaxableComp?: boolean;
  isVatExempt?: boolean;
}

export interface ExpenseEntry {
  id: string;
  date: string; // YYYY-MM-DD
  invoiceNumber: string;
  vendorName: string;
  vendorTin?: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  deductible: boolean;
  hasVatInvoice?: boolean;
  inputVatAmount?: number;
}

export interface Withholding2307 {
  id: string;
  quarter: Quarter;
  taxYear: number;
  periodFrom: string; // YYYY-MM-DD
  periodTo: string; // YYYY-MM-DD
  payorName: string;
  payorTin: string;
  atcCode: AtcCode;
  incomePayment: number;
  taxRate: number;
  taxWithheld: number;
  notes?: string;
}

export interface CompensationSummary2316 {
  taxYear: number;
  employerName: string;
  employerTin: string;
  grossCompensation: number;
  nonTaxableBenefits: number;
  mandatoryContributions: number;
  taxWithheld2316: number;
}

export interface FilingRecord {
  id: string;
  taxYear: number;
  form: BirFormType;
  period: 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'ANNUAL';
  status: FilingStatus;
  amountPaid: number;
  dateFiled?: string;
  datePaid?: string;
  birConfirmationNo?: string;
  paymentChannel?: string;
  paymentRef?: string;
  notes?: string;
}

export interface AppState {
  profile: DoctorProfile;
  income: IncomeEntry[];
  expenses: ExpenseEntry[];
  certificates2307: Withholding2307[];
  comp2316: CompensationSummary2316[];
  filings: FilingRecord[];
  isSampleData: boolean;
  lastUpdated: string;
}

export type NavSection =
  | 'overview'
  | 'income'
  | 'payers'
  | 'expenses'
  | 'credits'
  | 'compare'
  | 'returns'
  | 'settings';
