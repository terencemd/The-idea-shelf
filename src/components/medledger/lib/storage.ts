import { AppState } from '../types/tax';

const STORAGE_KEY = 'medledger_ph_state_v2';
const LEGACY_STORAGE_KEY = 'medledger_ph_state_v1';

export function createEmptyState(defaultYear = 2026): AppState {
  return {
    profile: {
      fullName: '',
      specialty: '',
      tin: '',
      rdoCode: '',
      clinicAddress: '',
      zipCode: '',
      email: '',
      contactNumber: '',
      lineOfBusiness: 'Medical Practitioner',
      psicCode: '86200',
      taxpayerType: 'purely_professional',
      regime: '8_percent',
      isVatRegistered: false,
      defaultTaxYear: defaultYear,
      has2551QExemption: false,
      defaultHospital: '',
      defaultHmo: '',
    },
    income: [],
    expenses: [],
    certificates2307: [],
    comp2316: [],
    filings: [],
    isSampleData: false,
    lastUpdated: new Date().toISOString(),
  };
}

export function createSampleState(): AppState {
  const y = 2026;
  return {
    profile: {
      fullName: 'Dr. Terence Aaron Burgo, MD',
      specialty: 'Diagnostic Radiology',
      tin: '412-883-509-000',
      rdoCode: '033',
      clinicAddress: 'Suite 408, Taft Medical Plaza, Ermita, Manila',
      zipCode: '1000',
      email: 'terence.burgo@medledger.example',
      contactNumber: '0917-555-0148',
      lineOfBusiness: 'Medical Practitioner',
      psicCode: '86200',
      taxpayerType: 'purely_professional',
      regime: '8_percent',
      isVatRegistered: false,
      defaultTaxYear: y,
      has2551QExemption: false,
      defaultHospital: 'St. Luke’s Medical Center - Ermita',
      defaultHmo: 'Maxicare Healthcare Corp.',
    },
    income: [
      {
        id: 'inc_14',
        date: `${y}-12-18`,
        invoiceNumber: 'PF-1043',
        payorName: 'Maxicare Healthcare Corp.',
        facilityName: 'St. Luke’s Medical Center - Ermita',
        category: 'hmo_payout',
        description: 'CT & MRI reading fees — Dec batch',
        grossAmount: 90000,
        taxWithheldAtSource: 4500,
        hospitalDeduction: 4500,
        receivedAmount: 81000,
        followUps: [],
      },
      {
        id: 'inc_13',
        date: `${y}-12-14`,
        invoiceNumber: 'PF-1042',
        payorName: 'Intellicare (Asalus Corp.)',
        facilityName: 'Makati Medical Center',
        category: 'hmo_payout',
        description: 'CT reading fees — LOA batch #IC-884',
        grossAmount: 70000,
        taxWithheldAtSource: 3500,
        hospitalDeduction: 3500,
        receivedAmount: 51000,
        followUps: [
          {
            id: 'fu_1',
            date: `${y}-12-19`,
            body: 'Requested itemized remittance advice from Makati Med Billing for ₱12,000 shortfall.',
          },
        ],
      },
      {
        id: 'inc_12',
        date: `${y}-12-09`,
        invoiceNumber: 'PF-1041',
        payorName: 'MediCard Philippines Inc.',
        facilityName: 'The Medical City',
        category: 'hmo_payout',
        description: 'Ultrasound & Doppler reading fees',
        grossAmount: 50000,
        taxWithheldAtSource: 2500,
        hospitalDeduction: 2500,
        receivedAmount: 0,
        followUps: [
          {
            id: 'fu_2',
            date: `${y}-12-16`,
            body: 'Transmitted SOA & signed LOAs to MediCard Claims Desk; awaiting cheque release.',
          },
        ],
      },
      {
        id: 'inc_11',
        date: `${y}-11-25`,
        invoiceNumber: 'PF-1040',
        payorName: 'PhilCare (PhilhealthCare Inc.)',
        facilityName: 'Manila Doctors Hospital',
        category: 'hmo_payout',
        description: 'X-ray & CT reading fees — Nov settlement',
        grossAmount: 80000,
        taxWithheldAtSource: 4000,
        hospitalDeduction: 4000,
        receivedAmount: 72000,
      },
      {
        id: 'inc_10',
        date: `${y}-10-20`,
        invoiceNumber: 'SI-00112',
        payorName: 'Private / Self-Pay',
        facilityName: 'Private Clinic / OPD',
        category: 'clinic_consult',
        description: 'OPD consultations & diagnostic reads (49 patients)',
        grossAmount: 61500,
        taxWithheldAtSource: 0,
        hospitalDeduction: 0,
        receivedAmount: 61500,
      },
      {
        id: 'inc_9',
        date: `${y}-09-25`,
        invoiceNumber: 'SI-00111',
        payorName: 'Manila Doctors Hospital',
        facilityName: 'Manila Doctors Hospital',
        category: 'hospital_pf',
        description: 'Inpatient radiology & interventional PF',
        grossAmount: 108000,
        taxWithheldAtSource: 5400,
        hospitalDeduction: 5400,
        receivedAmount: 97200,
      },
      {
        id: 'inc_8',
        date: `${y}-08-14`,
        invoiceNumber: 'SI-00110',
        payorName: 'Maxicare Healthcare Corp.',
        facilityName: 'St. Luke’s Medical Center - Ermita',
        category: 'hmo_payout',
        description: 'Q3 HMO settlement batch',
        grossAmount: 84500,
        taxWithheldAtSource: 4225,
        hospitalDeduction: 4225,
        receivedAmount: 76050,
      },
      {
        id: 'inc_7',
        date: `${y}-07-19`,
        invoiceNumber: 'SI-00109',
        payorName: 'Private / Self-Pay',
        facilityName: 'Private Clinic / OPD',
        category: 'clinic_consult',
        description: 'OPD consultations & med certs',
        grossAmount: 58200,
        taxWithheldAtSource: 0,
        hospitalDeduction: 0,
        receivedAmount: 58200,
      },
      {
        id: 'inc_6',
        date: `${y}-06-22`,
        invoiceNumber: 'SI-00108',
        payorName: 'St. Luke’s Medical Center - Ermita',
        facilityName: 'St. Luke’s Medical Center - Ermita',
        category: 'hospital_pf',
        description: 'Inpatient admissions & referral PF',
        grossAmount: 96000,
        taxWithheldAtSource: 4800,
        hospitalDeduction: 4800,
        receivedAmount: 86400,
      },
      {
        id: 'inc_5',
        date: `${y}-05-09`,
        invoiceNumber: 'SI-00107',
        payorName: 'Intellicare (Asalus Corp.)',
        facilityName: 'Makati Medical Center',
        category: 'hmo_payout',
        description: 'HMO remittance batch #2026-05B',
        grossAmount: 78400,
        taxWithheldAtSource: 3920,
        hospitalDeduction: 3920,
        receivedAmount: 70560,
      },
      {
        id: 'inc_4',
        date: `${y}-04-16`,
        invoiceNumber: 'SI-00106',
        payorName: 'Private / Self-Pay',
        facilityName: 'Private Clinic / OPD',
        category: 'clinic_consult',
        description: 'OPD consultations (44 patients)',
        grossAmount: 52800,
        taxWithheldAtSource: 0,
        hospitalDeduction: 0,
        receivedAmount: 52800,
      },
      {
        id: 'inc_3',
        date: `${y}-03-27`,
        invoiceNumber: 'SI-00105',
        payorName: 'Manila Doctors Hospital',
        facilityName: 'Manila Doctors Hospital',
        category: 'procedure_surgery',
        description: 'Diagnostic procedures & clearance PF',
        grossAmount: 54000,
        taxWithheldAtSource: 2700,
        hospitalDeduction: 2700,
        receivedAmount: 48600,
      },
      {
        id: 'inc_2',
        date: `${y}-02-18`,
        invoiceNumber: 'SI-00103',
        payorName: 'Maxicare Healthcare Corp.',
        facilityName: 'St. Luke’s Medical Center - Ermita',
        category: 'hmo_payout',
        description: 'Q1 LOA batch settlement (consults)',
        grossAmount: 64200,
        taxWithheldAtSource: 3210,
        hospitalDeduction: 3210,
        receivedAmount: 57780,
      },
      {
        id: 'inc_1',
        date: `${y}-01-29`,
        invoiceNumber: 'SI-00102',
        payorName: 'St. Luke’s Medical Center - Ermita',
        facilityName: 'St. Luke’s Medical Center - Ermita',
        category: 'hospital_pf',
        description: 'Inpatient rounds & co-management PF',
        grossAmount: 82500,
        taxWithheldAtSource: 4125,
        hospitalDeduction: 4125,
        receivedAmount: 74250,
      },
    ],
    expenses: [
      { id: 'exp_1', date: `${y}-01-05`, invoiceNumber: 'INV-9021', vendorName: 'Taft Medical Plaza Corp.', vendorTin: '004-219-883-000', category: 'clinic_rent', description: 'Q1 Clinic suite rental & assoc. dues', amount: 54000, deductible: true },
      { id: 'exp_2', date: `${y}-02-01`, invoiceNumber: 'PR-2026-02', vendorName: 'Clinic Secretary Payroll', category: 'staff_salary', description: 'Q1 Clinic secretary salary', amount: 48000, deductible: true },
      { id: 'exp_3', date: `${y}-02-20`, invoiceNumber: 'INV-4418', vendorName: 'MedEquip PH Supply', vendorTin: '231-009-441-000', category: 'medical_supplies', description: 'Ultrasound gel, thermal paper, disposables', amount: 16800, deductible: true },
      { id: 'exp_4', date: `${y}-03-15`, invoiceNumber: 'PLDT-0326', vendorName: 'PLDT & Meralco', category: 'utilities_telecom', description: 'Q1 Electricity, fiber internet & clinic phone', amount: 14500, deductible: true },
      { id: 'exp_5', date: `${y}-04-06`, invoiceNumber: 'INV-9310', vendorName: 'Taft Medical Plaza Corp.', vendorTin: '004-219-883-000', category: 'clinic_rent', description: 'Q2 Clinic suite rental & assoc. dues', amount: 54000, deductible: true },
      { id: 'exp_6', date: `${y}-05-12`, invoiceNumber: 'PCR-2026-11', vendorName: 'Philippine College of Radiology', category: 'cme_conference', description: 'Annual convention registration & CPD units', amount: 18500, deductible: true },
      { id: 'exp_7', date: `${y}-06-01`, invoiceNumber: 'PR-2026-06', vendorName: 'Clinic Secretary Payroll', category: 'staff_salary', description: 'Q2 Clinic secretary salary', amount: 48000, deductible: true },
      { id: 'exp_8', date: `${y}-07-07`, invoiceNumber: 'INV-9604', vendorName: 'Taft Medical Plaza Corp.', vendorTin: '004-219-883-000', category: 'clinic_rent', description: 'Q3 Clinic suite rental & assoc. dues', amount: 54000, deductible: true },
      { id: 'exp_9', date: `${y}-08-22`, invoiceNumber: 'PRC-2026-88', vendorName: 'PRC / PMA Manila', category: 'prc_pma_dues', description: 'Annual PMA chapter & PTR renewal fees', amount: 7200, deductible: true },
      { id: 'exp_10', date: `${y}-09-10`, vendorName: 'SeriousMD EMR Subscription', invoiceNumber: 'SER-9921', category: 'software_emr', description: 'Annual EMR & clinic scheduling plan', amount: 14400, deductible: true },
      { id: 'exp_11', date: `${y}-10-08`, invoiceNumber: 'INV-9899', vendorName: 'Taft Medical Plaza Corp.', vendorTin: '004-219-883-000', category: 'clinic_rent', description: 'Q4 Clinic suite rental & assoc. dues', amount: 54000, deductible: true },
      { id: 'exp_12', date: `${y}-11-04`, invoiceNumber: 'PR-2026-11', vendorName: 'Clinic Secretary Payroll', category: 'staff_salary', description: 'Q3–Q4 Clinic secretary salary', amount: 96000, deductible: true },
      { id: 'exp_13', date: `${y}-11-26`, invoiceNumber: 'INS-5510', vendorName: 'Pioneer Insurance Corp.', category: 'malpractice_insurance', description: 'Annual physician liability policy', amount: 22000, deductible: true },
    ],
    certificates2307: [
      { id: 'c2307_1', quarter: 1, taxYear: y, periodFrom: `${y}-01-01`, periodTo: `${y}-03-31`, payorName: 'St. Luke’s Medical Center - Ermita', payorTin: '000-418-291-000', atcCode: 'WI150', incomePayment: 82500, taxRate: 0.05, taxWithheld: 4125, notes: 'Received via Billing Portal' },
      { id: 'c2307_2', quarter: 1, taxYear: y, periodFrom: `${y}-01-01`, periodTo: `${y}-03-31`, payorName: 'Maxicare Healthcare Corp.', payorTin: '002-611-840-000', atcCode: 'WI150', incomePayment: 64200, taxRate: 0.05, taxWithheld: 3210, notes: 'Email PDF archived' },
      { id: 'c2307_3', quarter: 1, taxYear: y, periodFrom: `${y}-01-01`, periodTo: `${y}-03-31`, payorName: 'Manila Doctors Hospital', payorTin: '000-310-774-000', atcCode: 'WI150', incomePayment: 54000, taxRate: 0.05, taxWithheld: 2700 },
      { id: 'c2307_4', quarter: 2, taxYear: y, periodFrom: `${y}-04-01`, periodTo: `${y}-06-30`, payorName: 'Intellicare (Asalus Corp.)', payorTin: '004-912-102-000', atcCode: 'WI150', incomePayment: 78400, taxRate: 0.05, taxWithheld: 3920 },
      { id: 'c2307_5', quarter: 2, taxYear: y, periodFrom: `${y}-04-01`, periodTo: `${y}-06-30`, payorName: 'St. Luke’s Medical Center - Ermita', payorTin: '000-418-291-000', atcCode: 'WI150', incomePayment: 96000, taxRate: 0.05, taxWithheld: 4800 },
      { id: 'c2307_6', quarter: 3, taxYear: y, periodFrom: `${y}-07-01`, periodTo: `${y}-09-30`, payorName: 'Maxicare Healthcare Corp.', payorTin: '002-611-840-000', atcCode: 'WI150', incomePayment: 84500, taxRate: 0.05, taxWithheld: 4225 },
      { id: 'c2307_7', quarter: 3, taxYear: y, periodFrom: `${y}-07-01`, periodTo: `${y}-09-30`, payorName: 'Manila Doctors Hospital', payorTin: '000-310-774-000', atcCode: 'WI150', incomePayment: 108000, taxRate: 0.05, taxWithheld: 5400 },
      { id: 'c2307_8', quarter: 4, taxYear: y, periodFrom: `${y}-10-01`, periodTo: `${y}-12-31`, payorName: 'PhilCare (PhilhealthCare Inc.)', payorTin: '000-519-403-000', atcCode: 'WI150', incomePayment: 80000, taxRate: 0.05, taxWithheld: 4000 },
      { id: 'c2307_9', quarter: 4, taxYear: y, periodFrom: `${y}-10-01`, periodTo: `${y}-12-31`, payorName: 'Maxicare Healthcare Corp.', payorTin: '002-611-840-000', atcCode: 'WI150', incomePayment: 90000, taxRate: 0.05, taxWithheld: 4500 },
    ],
    comp2316: [],
    filings: [
      {
        id: `${y}-1701Q-Q1`,
        taxYear: y,
        form: '1701Q',
        period: 'Q1',
        status: 'paid',
        amountPaid: 0,
        dateFiled: `${y}-05-12`,
        datePaid: `${y}-05-12`,
        birConfirmationNo: 'TRRC-2026-Q1-88412',
        paymentChannel: 'No Payment / Covered by 2307',
        notes: '8% tax due fully offset by Form 2307 credits.',
      },
      {
        id: `${y}-1701Q-Q2`,
        taxYear: y,
        form: '1701Q',
        period: 'Q2',
        status: 'paid',
        amountPaid: 1445,
        dateFiled: `${y}-08-11`,
        datePaid: `${y}-08-11`,
        birConfirmationNo: 'TRRC-2026-Q2-91044',
        paymentChannel: 'Maya / LandBank Link.Biz',
        paymentRef: 'LBP-8830192',
      },
      {
        id: `${y}-1701Q-Q3`,
        taxYear: y,
        form: '1701Q',
        period: 'Q3',
        status: 'filed',
        amountPaid: 10431,
        dateFiled: `${y}-11-13`,
        birConfirmationNo: 'TRRC-2026-Q3-95218',
        paymentChannel: 'GCash BIR ePayment',
        paymentRef: 'GC-4490122',
      },
    ],
    isSampleData: true,
    lastUpdated: new Date().toISOString(),
  };
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) {
      return createSampleState();
    }
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !parsed.profile || !Array.isArray(parsed.income)) {
      return createSampleState();
    }
    return {
      ...createEmptyState(),
      ...parsed,
      profile: {
        ...createEmptyState().profile,
        ...parsed.profile,
      },
      income: Array.isArray(parsed.income) ? parsed.income : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      certificates2307: Array.isArray(parsed.certificates2307) ? parsed.certificates2307 : [],
      comp2316: Array.isArray(parsed.comp2316) ? parsed.comp2316 : [],
      filings: Array.isArray(parsed.filings) ? parsed.filings : [],
    };
  } catch {
    return createSampleState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    const updated: AppState = {
      ...state,
      lastUpdated: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Handle storage quota silently
  }
}

export function parseBackupJson(jsonText: string): AppState {
  const parsed = JSON.parse(jsonText) as Partial<AppState>;
  if (!parsed || typeof parsed !== 'object' || !parsed.profile || !Array.isArray(parsed.income)) {
    throw new Error('Invalid MedLedger PH backup file. Expected profile and ledger arrays.');
  }
  const base = createEmptyState();
  return {
    profile: { ...base.profile, ...parsed.profile },
    income: parsed.income,
    expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
    certificates2307: Array.isArray(parsed.certificates2307) ? parsed.certificates2307 : [],
    comp2316: Array.isArray(parsed.comp2316) ? parsed.comp2316 : [],
    filings: Array.isArray(parsed.filings) ? parsed.filings : [],
    isSampleData: false,
    lastUpdated: new Date().toISOString(),
  };
}
