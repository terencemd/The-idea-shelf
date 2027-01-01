import type { ToolRichContent } from './types.ts';
import {
  BIR_TRAIN_TABLE,
  OVERTIME_TABLE,
  PAGIBIG_TABLE,
  PHILHEALTH_TABLE,
  SSS_2025_TABLE,
  THIRTEENTH_MONTH_TABLE,
} from './verifiedTables.ts';

/**
 * Hand-authored, verified Philippine Money & Finance tool content modules.
 * Every statutory figure cites official BIR, SSS, PhilHealth, Pag-IBIG, or DOLE sources.
 */
export const FINANCE_CONTENT_OVERRIDES: Record<string, ToolRichContent> = {
  'salary-calculator-philippines': {
    slug: 'salary-calculator-philippines',
    h1: 'Compute Net Take-Home Pay in the Philippines (2026)',
    seoTitle: 'Compute Philippine Net Salary — 2026 SSS, PhilHealth, Pag-IBIG & BIR | The Idea Shelf',
    metaDescription:
      'Compute your 2026 Philippine net take-home pay with verified SSS 15%, PhilHealth 5%, Pag-IBIG ₱200 cap, and BIR TRAIN withholding tax breakdowns. Free online.',
    intro: [
      'When you receive a job offer or check your bi-monthly payslip in the Philippines, the gross monthly salary printed on the contract is rarely what lands in your bank account. Mandatory government contributions—Social Security System (SSS), PhilHealth, and Pag-IBIG Fund—are deducted first, followed by Bureau of Internal Revenue (BIR) withholding tax under the TRAIN Law (Republic Act No. 10963). This Philippine Salary Calculator breaks down every statutory deduction line by line so employees, job applicants, and HR coordinators can verify net take-home pay in seconds.',
      'Under the 2025–2026 statutory schedules, SSS applies a 15% total contribution rate (5% employee share, 10% employer share) on Monthly Salary Credits from ₱5,000 up to ₱35,000, PhilHealth applies a 5.00% premium rate split equally (2.5% employee, 2.5% employer) between the ₱10,000 floor and ₱100,000 ceiling, and Pag-IBIG caps mandatory monthly savings at 2% of the ₱10,000 Maximum Fund Salary (₱200 employee share). Because these mandatory employee contributions are non-taxable, they are subtracted from gross compensation before applying the BIR graduated withholding tax table.',
      'Whether you are comparing two Metro Manila job offers, checking if your semi-monthly payslip matches your expected net pay, or budgeting monthly household expenses, the calculator runs deterministically right in your browser with zero sign-up required. Always cross-check final payroll remittances against your employer’s HR schedule and the latest official BIR, SSS, PhilHealth, and Pag-IBIG circulars.',
      'One detail that often surprises newly hired Filipino employees is how semi-monthly (kinsenas) payroll schedules split government deductions across the 15th and 30th cutoffs. Some employers deduct half of SSS, PhilHealth, and Pag-IBIG on every payday, while others deduct PhilHealth and Pag-IBIG on the first cutoff and the full SSS employee share on the second cutoff. Non-taxable de minimis benefits—such as rice subsidy, uniform allowance, and laundry allowance within BIR ceilings—also increase your real take-home pay without raising your withholding tax. By modeling your basic pay separately from allowances here, you can see your true monthly net cash flow before signing an employment contract or committing to monthly rent and loan amortizations.',
    ],
    steps: [
      'Enter your gross monthly basic salary in Philippine Pesos (PHP).',
      'Add any non-taxable de minimis allowances (such as rice subsidy or laundry allowance) separately if applicable.',
      'Choose your pay frequency (monthly or semi-monthly / kinsenas) to see per-cutoff take-home pay.',
      'Review the itemized employee shares for SSS (5%), PhilHealth (2.5%), Pag-IBIG (up to ₱200), and BIR TRAIN withholding tax.',
      'Compare your net take-home pay against your payslip or export the summary for your personal budget.',
    ],
    example: {
      title: 'Worked Example: ₱35,000 Monthly Basic Salary (Private-Sector Employee)',
      scenario: 'A full-time private-sector employee in Metro Manila earns ₱35,000.00 monthly basic salary with no additional taxable allowances.',
      inputs: [
        { label: 'Gross Monthly Basic Salary', value: '₱35,000.00' },
        { label: 'SSS Employee Share (5% of ₱35,000 max MSC)', value: '− ₱1,750.00' },
        { label: 'PhilHealth Employee Share (2.5% of ₱35,000)', value: '− ₱875.00' },
        { label: 'Pag-IBIG Employee Share (2% of ₱10,000 cap)', value: '− ₱200.00' },
        { label: 'Monthly Taxable Income', value: '₱32,175.00' },
        { label: 'BIR Withholding Tax (15% of excess over ₱20,833.33)', value: '− ₱1,701.25' },
      ],
      resultSummary:
        'Estimated Net Take-Home Pay: ₱30,473.75 per month (or approximately ₱15,236.88 per semi-monthly cutoff).',
    },
    table: BIR_TRAIN_TABLE,
    faq: [
      {
        question: 'How is net take-home pay computed in the Philippines?',
        answer:
          'Net take-home pay equals Gross Basic Pay minus mandatory employee contributions (SSS, PhilHealth, and Pag-IBIG), minus BIR withholding tax computed on the remaining taxable compensation, plus any non-taxable de minimis allowances.',
      },
      {
        question: 'Are SSS, PhilHealth, and Pag-IBIG deductions excluded from BIR taxable income?',
        answer:
          'Yes. Mandatory employee contributions to SSS, PhilHealth, and Pag-IBIG are non-taxable exclusions under the Tax Code and are deducted from gross compensation before calculating BIR withholding tax.',
      },
      {
        question: 'What monthly salary is exempt from BIR income tax under TRAIN Law?',
        answer:
          'Employees whose net taxable compensation does not exceed ₱250,000 per year (approximately ₱20,833.33 per month after deducting mandatory SSS, PhilHealth, and Pag-IBIG shares) pay ₱0 in BIR income tax.',
      },
      {
        question: 'Why does my actual payslip differ slightly from this estimate?',
        answer:
          'Actual payslips can reflect tardiness, absences, overtime premiums, night shift differentials, company-specific HMO dependents, or semi-monthly contribution splitting (for example, deducting SSS on the 30th and PhilHealth/Pag-IBIG on the 15th).',
      },
      {
        question: 'Is this Philippine salary calculator free to use?',
        answer:
          'Yes. The Philippine Salary Calculator is permanently free to use in your browser with no account registration or paywall.',
      },
    ],
    related: [
      'income-tax-calculator',
      'sss-contribution-calculator',
      'philhealth-contribution-calculator',
      'pagibig-contribution-calculator',
      '13th-month-pay-calculator',
    ],
  },

  'income-tax-calculator': {
    slug: 'income-tax-calculator',
    h1: 'Compute BIR Income Tax Philippines (TRAIN Law 2026)',
    seoTitle: 'Calculate BIR Income Tax Philippines — 2026 TRAIN Law Table | The Idea Shelf',
    metaDescription:
      'Calculate Philippine BIR income tax using the 2023–2026 TRAIN Law graduated brackets and 8% flat tax comparison. Free, fast, browser-based estimator.',
    intro: [
      'Understanding how much income tax you owe the Bureau of Internal Revenue (BIR) is essential whether you are a salaried private-sector employee checking your monthly withholding tax or a self-employed freelancer, physician, or small business owner preparing quarterly BIR Form 1701Q filings. Under Republic Act No. 10963 (the TRAIN Law), the second-wave graduated income tax table took effect on January 1, 2023 and remains the governing schedule for 2026.',
      'Under this schedule, the first ₱250,000 of annual net taxable income is completely exempt (0% tax). Income above ₱250,000 is taxed progressively across five brackets starting at 15% and reaching 35% only on annual taxable income above ₱8,000,000. Self-employed individuals and professionals whose annual gross sales or receipts do not exceed the ₱3,000,000 VAT threshold may also elect the optional 8% flat income tax rate on gross receipts in excess of ₱250,000, in lieu of both graduated income tax and the 3% percentage tax.',
      'This BIR Income Tax Calculator lets you test monthly or annual taxable income figures instantly in your browser without uploading financial documents to any server. Results are provided for planning and educational reference—confirm formal filings with your licensed Philippine CPA or the official BIR eBIRForms package.',
      'When using this estimator for self-employed or mixed-income planning, remember to distinguish between gross receipts, Optional Standard Deduction (OSD at 40% of gross receipts), and Itemized Deductions backed by official receipts and invoices. Mixed-income earners who hold a salaried hospital or corporate role alongside freelance or clinic income do not get a second ₱250,000 exemption on their business income under the 8% option—their ₱250,000 threshold is already consumed by their compensation bracket. Keeping your BIR Form 2316 from your employer and any BIR Form 2307 creditable withholding tax certificates from hospitals, HMOs, or corporate clients allows you to deduct taxes already withheld from your final quarterly or annual tax payable.',
    ],
    steps: [
      'Enter your monthly or annual taxable income in Philippine Pesos (after deducting mandatory SSS, PhilHealth, and Pag-IBIG shares for employees).',
      'Select whether you are computing compensation withholding tax or comparing graduated vs. 8% flat tax.',
      'Review the exact BIR tax bracket, base tax, excess rate, and effective tax percentage.',
      'Check your annualized tax due alongside estimated monthly withholding.',
      'Verify your final numbers against your BIR Form 2316 (employees) or quarterly Form 1701Q / 1701A (self-employed).',
    ],
    example: {
      title: 'Worked Example: ₱600,000 Annual Net Taxable Income',
      scenario: 'An employee or professional has ₱600,000.00 in annual net taxable income (₱50,000/month taxable).',
      inputs: [
        { label: 'Annual Net Taxable Income', value: '₱600,000.00' },
        { label: 'Applicable TRAIN Bracket', value: 'Over ₱400,000 to ₱800,000' },
        { label: 'Base Tax on First ₱400,000', value: '₱22,500.00' },
        { label: '20% on Excess over ₱400,000 (₱200,000 × 20%)', value: '₱40,000.00' },
      ],
      resultSummary:
        'Total Annual BIR Income Tax: ₱62,500.00 (effective tax rate: 10.42%, or ₱5,208.33/month).',
    },
    table: BIR_TRAIN_TABLE,
    faq: [
      {
        question: 'What is the current BIR tax-exempt income threshold in the Philippines?',
        answer:
          'Under the TRAIN Law (RA 10963), annual net taxable income up to ₱250,000 is exempt from Philippine income tax (0% rate).',
      },
      {
        question: 'When is the 8% flat income tax rate better than graduated tax?',
        answer:
          'For self-employed professionals and freelancers earning ₱3,000,000 or less per year with low documented operating expenses (generally under 40% of gross receipts), the 8% option on receipts over ₱250,000 often results in lower combined tax than graduated tax plus 3% percentage tax.',
      },
      {
        question: 'Are 13th month pay and bonuses taxed by the BIR?',
        answer:
          '13th month pay and other productivity or Christmas bonuses are exempt from income tax up to a combined ceiling of ₱90,000 per calendar year. Only the amount exceeding ₱90,000 is added to taxable income.',
      },
      {
        question: 'Did BIR income tax rates change after 2023?',
        answer:
          'The TRAIN Law scheduled its final personal income tax rate reduction effective January 1, 2023 (lowering brackets from 20%–32% down to 15%–30% for incomes up to ₱8M). Always verify any newer BIR revenue regulations before filing.',
      },
      {
        question: 'Does this tool file my BIR tax return for me?',
        answer:
          'No. This calculator provides instant deterministic estimates for planning and verification. Formal returns must be filed through eBIRForms, eFPS, or an authorized tax practitioner.',
      },
    ],
    related: [
      'salary-calculator-philippines',
      '13th-month-pay-calculator',
      'sss-contribution-calculator',
      'philhealth-contribution-calculator',
      'pagibig-contribution-calculator',
    ],
  },

  'sss-contribution-calculator': {
    slug: 'sss-contribution-calculator',
    h1: 'Compute SSS Contribution Philippines (2025–2026 15% Table)',
    seoTitle: 'Calculate SSS Contribution 2026 — 15% Rate & ₱35k MSC Table | The Idea Shelf',
    metaDescription:
      'Compute your 2025–2026 Philippine SSS monthly contribution using the 15% rate (5% employee, 10% employer) and ₱5,000–₱35,000 MSC schedule. Free calculator.',
    intro: [
      'Under Republic Act No. 11199 (the Social Security Act of 2018), the Social Security System implemented its final scheduled rate adjustment effective January 1, 2025—raising the total SSS contribution rate to 15% and expanding the Monthly Salary Credit (MSC) range to ₱5,000 minimum and ₱35,000 maximum. This SSS Contribution Calculator instantly determines your exact Monthly Salary Credit bracket, employee deduction, employer share, Mandatory Provident Fund (MySSS Pension Booster) allocation, and Employees’ Compensation (EC) contribution.',
      'For employed members, the 15% rate is shared between the employer (10.0%) and the employee (5.0%), while the employer solely pays the EC contribution (₱10 for MSC ₱14,500 and below, or ₱30 for MSC ₱15,000 and above). Contributions on MSC amounts above ₱20,000 up to ₱35,000 are automatically credited to the member’s individual Mandatory Provident Fund account (MySSS Pension Booster), which earns investment income alongside regular Social Security retirement, sickness, maternity, disability, and funeral benefits.',
      'Self-employed, voluntary, and land-based OFW members (who have an ₱8,000 minimum MSC) shoulder the full 15% rate themselves based on their declared monthly earnings. Use this free calculator to verify your payslip deductions or plan monthly PRN payments before remitting through My.SSS.',
      'Checking your posted SSS contributions regularly inside your My.SSS portal is especially important if you plan to apply for an SSS Salary Loan, Calamity Loan, Maternity Benefit, Sickness Benefit, or future retirement pension. Under SSS rules, both the number of posted monthly contributions and your Average Monthly Salary Credit (AMSC) over the relevant qualifying period directly determine your cash benefit payout. For HR officers and small business owners running monthly payroll for multiple employees, verifying each staff member’s exact MSC bracket before generating the employer Payment Reference Number (PRN) prevents underpayment penalties and ensures timely posting to every employee’s Social Security and MySSS Pension Booster accounts across every monthly cutoff.',
    ],
    steps: [
      'Enter your actual monthly gross compensation (including COLA, excluding amounts above the ₱35,000 MSC cap).',
      'Select your membership type (Employed, Self-Employed, Voluntary, or OFW).',
      'View your matched Monthly Salary Credit (MSC) bracket from the 2025–2026 SSS schedule.',
      'Inspect the itemized Regular SS, Mandatory Provident Fund (MPF), and EC breakdown for both employee and employer.',
      'Cross-check your PRN amount in My.SSS before paying.',
    ],
    example: {
      title: 'Worked Example: Employed Member Earning ₱25,000/Month',
      scenario: 'A private-sector employee receives ₱25,000.00 monthly compensation, falling into the ₱25,000 MSC bracket.',
      inputs: [
        { label: 'Monthly Salary Credit (MSC)', value: '₱25,000.00 (₱20,000 Regular SS + ₱5,000 MPF)' },
        { label: 'Employee Share (5.0%)', value: '₱1,250.00 (₱1,000 SS + ₱250 MPF)' },
        { label: 'Employer Share (10.0%)', value: '₱2,500.00 (₱2,000 SS + ₱500 MPF)' },
        { label: 'Employer EC Contribution (MSC ≥ ₱15,000)', value: '₱30.00' },
      ],
      resultSummary:
        'Employee Payslip Deduction: ₱1,250.00/month · Employer Total Cost: ₱2,530.00/month · Combined SSS Remittance: ₱3,780.00/month.',
    },
    table: SSS_2025_TABLE,
    faq: [
      {
        question: 'What is the current SSS contribution rate in 2025 and 2026?',
        answer:
          'Effective January 1, 2025 under RA 11199, the SSS contribution rate is 15% of the Monthly Salary Credit (10% employer share and 5% employee share for employed members; full 15% for self-employed, voluntary, and OFW members).',
      },
      {
        question: 'What is the maximum SSS employee deduction per month?',
        answer:
          'At the maximum MSC of ₱35,000, the maximum monthly employee share is 5% × ₱35,000 = ₱1,750.00 (₱1,000 Regular SS + ₱750 MySSS Pension Booster MPF).',
      },
      {
        question: 'What is the MySSS Pension Booster (Mandatory Provident Fund)?',
        answer:
          'For members with an MSC above ₱20,000 up to ₱35,000, contributions on the excess portion go into the individual Mandatory Provident Fund account (MySSS Pension Booster), which adds to retirement, disability, or death benefits.',
      },
      {
        question: 'Who pays the SSS Employees’ Compensation (EC) contribution?',
        answer:
          'For employed members, the EC contribution (₱10 for MSC ₱14,500 and below; ₱30 for MSC ₱15,000 and above) is paid solely by the employer and is never deducted from the employee’s salary.',
      },
      {
        question: 'What is the minimum SSS MSC for land-based OFWs?',
        answer:
          'Per official SSS contribution guidelines, the minimum Monthly Salary Credit for land-based OFW members is ₱8,000.00.',
      },
    ],
    related: [
      'salary-calculator-philippines',
      'philhealth-contribution-calculator',
      'pagibig-contribution-calculator',
      'income-tax-calculator',
      '13th-month-pay-calculator',
    ],
  },

  'philhealth-contribution-calculator': {
    slug: 'philhealth-contribution-calculator',
    h1: 'Compute PhilHealth Contribution Philippines (5% Rate)',
    seoTitle: 'Calculate PhilHealth Contribution — 5% Premium & ₱100k Ceiling | The Idea Shelf',
    metaDescription:
      'Compute monthly PhilHealth employee and employer shares using the official 5.00% rate, ₱10,000 floor (₱500), and ₱100,000 ceiling (₱5,000). Free calculator.',
    intro: [
      'PhilHealth premiums for direct contributors are governed by Republic Act No. 11223 (the Universal Health Care Act), PhilHealth Circular No. 2019-0009, and PhilHealth Advisory No. 2025-0002. Under the current schedule, the premium rate is 5.00% of Monthly Basic Salary (MBS), subject to an income floor of ₱10,000 (minimum total premium of ₱500.00 per month) and an income ceiling of ₱100,000 (maximum total premium of ₱5,000.00 per month).',
      'For formal-sector employees, the 5.00% total premium is split equally: 2.50% is deducted from the employee’s payslip and 2.50% is shouldered by the employer. As clarified in PhilHealth Advisory PA2025-0002, Monthly Basic Salary refers strictly to the fixed basic rate—it excludes overtime pay, sales commissions, allowances, 13th month pay, and bonuses, and is not reduced by tardiness or unpaid absences.',
      'Self-earning individuals, practicing professionals (such as doctors, lawyers, and freelancers), and migrant workers remit the full 5.00% direct contributor premium based on their declared monthly income. Use this free browser calculator to verify your monthly deduction and employer share immediately.',
      'Maintaining active, uninterrupted PhilHealth contributions protects both you and your declared qualified dependents—such as your legal spouse, unmarried children under 21, and senior citizen parents—when availing inpatient case rates, outpatient Konsulta packages, Z-Benefit packages, and maternity care across PhilHealth-accredited Philippine hospitals and clinics. For employers and clinic administrators managing staff payroll, checking each employee’s fixed Monthly Basic Salary against the ₱10,000 floor and ₱100,000 ceiling before generating the Statement of Premium Account (SPA) in the PhilHealth Electronic Premium Remittance System (EPRS) avoids billing adjustments and delayed benefit eligibility. If you are transitioning between formal employment and independent practice, updating your member category promptly ensures continuous coverage without surprise arrears.',
    ],
    steps: [
      'Enter your fixed Monthly Basic Salary (MBS) in Philippine Pesos.',
      'Select whether you are an employed member (50/50 split) or a self-earning/voluntary direct contributor.',
      'Check how the ₱10,000 floor and ₱100,000 ceiling automatically cap the computation.',
      'Review the exact employee share (2.5%), employer share (2.5%), and total monthly premium.',
    ],
    example: {
      title: 'Worked Example: ₱40,000 Monthly Basic Salary (Employed)',
      scenario: 'An employee receives ₱40,000.00 fixed monthly basic salary (within the ₱10,000–₱100,000 bracket).',
      inputs: [
        { label: 'Monthly Basic Salary (MBS)', value: '₱40,000.00' },
        { label: 'Total PhilHealth Premium (5.00%)', value: '₱2,000.00' },
        { label: 'Employee Share (2.50%)', value: '₱1,000.00' },
        { label: 'Employer Share (2.50%)', value: '₱1,000.00' },
      ],
      resultSummary:
        'Employee Payslip Deduction: ₱1,000.00/month · Employer Counterpart: ₱1,000.00/month · Total Remitted: ₱2,000.00/month.',
    },
    table: PHILHEALTH_TABLE,
    faq: [
      {
        question: 'What is the current PhilHealth contribution rate?',
        answer:
          'Under PhilHealth Circular No. 2019-0009 and Advisory PA2025-0002, the direct contributor premium rate is 5.00% of Monthly Basic Salary, split 2.5% employee and 2.5% employer for employed members.',
      },
      {
        question: 'What is the maximum PhilHealth employee deduction per month?',
        answer:
          'Because the income ceiling is ₱100,000, the maximum total monthly premium is ₱5,000.00—meaning an employed member’s maximum monthly deduction is ₱2,500.00 (2.5%).',
      },
      {
        question: 'Are overtime pay and allowances included in PhilHealth computation?',
        answer:
          'No. PhilHealth Advisory PA2025-0002 specifies that Monthly Basic Salary is the fixed basic rate only and excludes overtime pay, allowances, commissions, 13th month pay, and bonuses.',
      },
      {
        question: 'What if I earn less than ₱10,000 per month?',
        answer:
          'Direct contributors earning ₱10,000 or below are computed at the ₱10,000 income floor, resulting in a ₱500.00 total monthly premium (₱250 employee / ₱250 employer for formal employees).',
      },
      {
        question: 'Is my PhilHealth employee share deductible from BIR taxable income?',
        answer:
          'Yes. Mandatory employee PhilHealth contributions are excluded from gross compensation before calculating BIR withholding tax.',
      },
    ],
    related: [
      'salary-calculator-philippines',
      'sss-contribution-calculator',
      'pagibig-contribution-calculator',
      'income-tax-calculator',
      '13th-month-pay-calculator',
    ],
  },

  'pagibig-contribution-calculator': {
    slug: 'pagibig-contribution-calculator',
    h1: 'Compute Pag-IBIG Contribution Philippines (₱10,000 Cap)',
    seoTitle: 'Calculate Pag-IBIG Contribution — Circular 460 ₱200 Cap | The Idea Shelf',
    metaDescription:
      'Compute monthly Pag-IBIG mandatory savings (HDMF) under Circular No. 460 with the ₱10,000 Maximum Fund Salary cap (₱200 employee + ₱200 employer). Free tool.',
    intro: [
      'Under Republic Act No. 9679 and Pag-IBIG Fund Circular No. 460 (effective February 2024 and carried into 2025–2026 payroll schedules), the Maximum Fund Salary (MFS) used for mandatory Pag-IBIG savings doubled from ₱5,000 to ₱10,000. This Pag-IBIG Contribution Calculator computes the exact employee deduction, employer counterpart, and combined monthly savings posted to your Total Accumulated Value (TAV).',
      'Employees with a Monthly Fund Salary of ₱1,500 and below contribute 1%, while employees earning over ₱1,500 contribute 2% up to the ₱10,000 ceiling. Employers contribute a flat 2% across all brackets up to the same ₱10,000 ceiling. As a result, anyone earning ₱10,000 or more per month pays a fixed mandatory share of ₱200.00, matched by ₱200.00 from the employer for ₱400.00 in total monthly savings.',
      'Unlike insurance premiums, every peso contributed to Pag-IBIG Regular Savings stays in your personal provident account, earns annual tax-free dividends, and counts toward eligibility for Pag-IBIG Multi-Purpose Loans, Calamity Loans, and Housing Loans. Members may also opt to upgrade their personal monthly savings voluntarily or open a separate Pag-IBIG MP2 account.',
      'For employees verifying their monthly payslip, the Circular No. 460 update means you should expect a ₱200.00 Pag-IBIG deduction per month (or ₱100.00 per semi-monthly cutoff if your company splits deductions evenly across the 15th and 30th) whenever your basic monthly pay is ₱10,000 or higher. Because your employer is legally required to match the ₱200.00 counterpart share, your Total Accumulated Value grows by ₱4,800.00 per year before annual dividends are credited—giving you a higher loanable balance for Pag-IBIG Multi-Purpose Loans and a stronger savings cushion upon maturity or retirement. Self-employed professionals and OFWs can check their posted monthly remittances directly through Virtual Pag-IBIG.',
    ],
    steps: [
      'Enter your Monthly Fund Salary (basic monthly pay) in Philippine Pesos.',
      'Observe whether your salary falls at or below ₱1,500 (1% employee) or above ₱1,500 (2% employee, capped at ₱10,000).',
      'Review your employee share, employer share, and combined monthly provident savings.',
      'Optionally add any voluntary employee upgrade above the ₱200 mandatory ceiling.',
    ],
    example: {
      title: 'Worked Example: ₱22,000 Monthly Basic Salary',
      scenario: 'A private-sector employee earns ₱22,000.00 per month, which exceeds the ₱10,000 Maximum Fund Salary cap.',
      inputs: [
        { label: 'Actual Monthly Basic Salary', value: '₱22,000.00' },
        { label: 'Capped Monthly Fund Salary (MFS)', value: '₱10,000.00' },
        { label: 'Employee Mandatory Share (2%)', value: '₱200.00' },
        { label: 'Employer Mandatory Share (2%)', value: '₱200.00' },
      ],
      resultSummary:
        'Employee Deduction: ₱200.00/month · Employer Share: ₱200.00/month · Total Monthly Pag-IBIG Savings: ₱400.00 (₱4,800/year plus annual dividends).',
    },
    table: PAGIBIG_TABLE,
    faq: [
      {
        question: 'Why did my Pag-IBIG deduction increase from ₱100 to ₱200?',
        answer:
          'Pag-IBIG Fund Circular No. 460 raised the Maximum Fund Salary cap from ₱5,000 to ₱10,000 effective February 2024, increasing the standard 2% maximum mandatory share from ₱100 to ₱200 for both employee and employer.',
      },
      {
        question: 'Is ₱200 the maximum mandatory Pag-IBIG deduction even if I earn ₱80,000?',
        answer:
          'Yes. Mandatory employee savings are capped at 2% of ₱10,000 (₱200/month) regardless of how far your salary exceeds ₱10,000, unless you explicitly authorize a higher voluntary contribution.',
      },
      {
        question: 'Are Pag-IBIG mandatory contributions tax-exempt?',
        answer:
          'Yes. Mandatory employee Pag-IBIG contributions up to the statutory cap are excluded from BIR taxable compensation, and Pag-IBIG dividends are tax-free.',
      },
      {
        question: 'Can I still contribute to Pag-IBIG MP2 separately?',
        answer:
          'Yes. Pag-IBIG MP2 is a voluntary 5-year savings program separate from your mandatory Regular Savings, starting at ₱500 per remittance.',
      },
      {
        question: 'When must employers remit Pag-IBIG contributions?',
        answer:
          'Under Pag-IBIG implementing rules, employers generally remit collected contributions within 15 days following the applicable month or according to their assigned remittance schedule.',
      },
    ],
    related: [
      'salary-calculator-philippines',
      'sss-contribution-calculator',
      'philhealth-contribution-calculator',
      'income-tax-calculator',
      'savings-calculator',
    ],
  },

  '13th-month-pay-calculator': {
    slug: '13th-month-pay-calculator',
    h1: 'Compute 13th Month Pay Philippines (Prorated & Full Year)',
    seoTitle: 'Calculate 13th Month Pay Philippines — PD 851 & Prorated Formula | The Idea Shelf',
    metaDescription:
      'Compute full-year or prorated Philippine 13th month pay under DOLE PD 851, check mid-year hires or resignations, and verify the ₱90,000 BIR tax-free cap.',
    intro: [
      'Under Presidential Decree No. 851 and annual Department of Labor and Employment (DOLE) Labor Advisories, every rank-and-file employee in the Philippine private sector who has worked for at least one (1) month during the calendar year is legally entitled to 13th month pay—released on or before December 24. This 13th Month Pay Calculator computes both full-year and prorated payouts accurately, including employees who joined mid-year, received a mid-year raise, had unpaid absences, or resigned before December.',
      'The statutory DOLE formula is simple: Total Basic Salary Earned During the Calendar Year divided by 12. Basic salary includes all regular remunerations paid by the employer for services rendered, but generally excludes cost-of-living allowances (COLA), overtime pay, holiday premiums, night shift differentials, profit-sharing payments, and non-integrated commissions unless company policy or a Collective Bargaining Agreement (CBA) explicitly includes them.',
      'For tax purposes under the TRAIN Law (RA 10963), your 13th month pay combined with other productivity and Christmas bonuses is tax-exempt up to ₱90,000 per year. Any excess above ₱90,000 is added to your annual taxable compensation. Run your figures below in seconds—permanently free and processed 100% locally in your browser.',
      'Many employees and HR coordinators double-check 13th month pay computations during three specific situations: mid-year salary adjustments (such as a regularization increase in July), unpaid leave of absence or maternity leave periods where basic salary was not paid by the employer, and final pay processing after resignation. Because the DOLE formula sums actual basic salary earned across all twelve calendar months before dividing by 12, any month with a raise or unpaid leave affects the numerator directly rather than simply multiplying your latest monthly rate. Entering your exact monthly basic earnings here ensures both employees and employers arrive at an accurate, dispute-free figure well ahead of the December 24 statutory deadline and BIR Form 2316 year-end annualization.',
    ],
    steps: [
      'Enter your monthly basic salary (or enter month-by-month basic earnings if you had a salary increase or unpaid leaves).',
      'Specify how many months you worked during the calendar year (1 to 12 months).',
      'Review the total basic salary earned divided by 12 to get your exact 13th month pay.',
      'Check whether your combined 13th month pay and other bonuses stay within the ₱90,000 BIR tax-exempt ceiling.',
    ],
    example: {
      title: 'Worked Example: Mid-Year Hire (8 Months Worked at ₱28,000/Month)',
      scenario: 'An employee started on May 1 with a ₱28,000.00 monthly basic salary and worked 8 full months through December with no unpaid absences.',
      inputs: [
        { label: 'Monthly Basic Salary', value: '₱28,000.00' },
        { label: 'Months Worked in Calendar Year', value: '8 months' },
        { label: 'Total Basic Salary Earned (₱28,000 × 8)', value: '₱224,000.00' },
        { label: 'Statutory Formula (÷ 12)', value: '₱224,000.00 ÷ 12' },
      ],
      resultSummary:
        'Prorated 13th Month Pay: ₱18,666.67 (100% tax-exempt since it is within the ₱90,000 ceiling).',
    },
    table: THIRTEENTH_MONTH_TABLE,
    faq: [
      {
        question: 'Who is entitled to 13th month pay in the Philippines?',
        answer:
          'All rank-and-file private-sector employees—whether regular, probationary, contractual, or piece-rate—who have worked for at least one (1) month during the calendar year are entitled to 13th month pay under PD 851.',
      },
      {
        question: 'Do resigned employees still receive 13th month pay?',
        answer:
          'Yes. Employees who resign or are separated before December are entitled to proportionate 13th month pay based on the basic salary they actually earned from January up to their last working day, typically released with final pay.',
      },
      {
        question: 'Are overtime pay and allowances included in 13th month pay?',
        answer:
          'Generally no. Under DOLE guidelines, 13th month pay is computed on basic salary only; overtime, holiday pay, night differentials, and non-integrated allowances are excluded unless company policy or a CBA grants them.',
      },
      {
        question: 'When is the legal deadline for releasing 13th month pay?',
        answer:
          'Employers must pay 13th month pay on or before December 24 of each year. Employers may optionally release half before the school year opens and the remaining half on or before December 24.',
      },
      {
        question: 'Is 13th month pay subject to BIR withholding tax?',
        answer:
          '13th month pay and other benefits are tax-exempt up to ₱90,000 per year under TRAIN Law. Only the portion exceeding ₱90,000 is taxable.',
      },
    ],
    related: [
      'salary-calculator-philippines',
      'income-tax-calculator',
      'overtime-calculator',
      'sss-contribution-calculator',
      'philhealth-contribution-calculator',
    ],
  },

  'overtime-calculator': {
    slug: 'overtime-calculator',
    h1: 'Compute Overtime, Holiday & Night Differential Pay (PH)',
    seoTitle: 'Calculate Philippine Overtime & Holiday Pay — DOLE Labor Code | The Idea Shelf',
    metaDescription:
      'Compute Philippine ordinary-day overtime (125%), rest day/special holiday OT (169%), regular holiday OT (260%), and 10% night differential. Free calculator.',
    intro: [
      'Overtime and holiday premiums in the Philippines follow specific multipliers under the Labor Code of the Philippines and DOLE Bureau of Working Conditions (BWC) guidelines. Whether you are a nurse working a 12-hour shift on a regular holiday, a BPO agent on a 10 PM–6 AM graveyard schedule, or an HR clerk verifying cutoff timesheets, misapplying a single multiplier can underpay or overpay an entire payroll run.',
      'On an ordinary working day, work performed beyond eight (8) hours earns at least 125% of the regular hourly rate. On a rest day or special non-working day, the first 8 hours pay 130% and overtime pays 169% (130% × 130%). On a regular holiday, the first 8 hours pay 200% and overtime pays 260% (200% × 130%). Any hours worked between 10:00 PM and 6:00 AM earn an additional Night Shift Differential of at least 10% on top of the applicable hourly rate.',
      'This Philippine Overtime Calculator computes your exact hourly base rate from daily or monthly pay and outputs itemized regular overtime, holiday premium, and night shift differential totals right in your browser.',
      'When verifying overtime on a semi-monthly payslip, pay close attention to how your company converts a monthly salary into a daily rate and hourly rate. Under DOLE payroll conventions, a 5-day workweek typically uses 261 paid working days per year (or 313 days for a 6-day workweek, and 365 days for employees paid every calendar day including rest days and holidays). Also remember that night shift differential stacks multiplicatively on top of overtime and holiday rates—so an hour of graveyard overtime on a regular holiday pays significantly more than ordinary daytime overtime. Running your approved overtime hours through this calculator before payroll cutoff helps you spot missing multipliers early and reconcile your payslip with HR.',
    ],
    steps: [
      'Enter your basic daily rate or monthly basic salary (along with your standard working days per month, typically 22 or 26 days).',
      'Select the day type: Ordinary Working Day, Rest Day / Special Non-Working Day, Regular Holiday, or Regular Holiday on Rest Day.',
      'Enter the number of overtime hours worked beyond 8 hours and any night shift hours (10:00 PM – 6:00 AM).',
      'Review the exact hourly rate, applicable DOLE multiplier, and total overtime + night differential payout.',
    ],
    example: {
      title: 'Worked Example: 3 Hours Ordinary-Day Overtime at ₱800 Daily Rate',
      scenario: 'An employee earning ₱800.00/day (₱100.00/hour for an 8-hour shift) works 3 hours of approved overtime on an ordinary weekday.',
      inputs: [
        { label: 'Hourly Basic Rate (₱800 ÷ 8)', value: '₱100.00 / hr' },
        { label: 'Ordinary-Day OT Multiplier', value: '125% (₱125.00 / hr)' },
        { label: 'Overtime Hours Worked', value: '3 hours' },
      ],
      resultSummary: 'Total Overtime Pay: ₱375.00 (₱125.00 × 3 hours).',
    },
    table: OVERTIME_TABLE,
    faq: [
      {
        question: 'How is the hourly rate derived from a monthly salary in the Philippines?',
        answer:
          'Under DOLE handbook conventions, monthly salary is converted to a daily rate using your company’s Equivalent Monthly Rate (EMR) factor (for example, × 12 ÷ 261 days for a 5-day workweek, or ÷ 313 days for a 6-day workweek), then divided by 8 hours.',
      },
      {
        question: 'What hours qualify for the 10% Night Shift Differential?',
        answer:
          'Under Article 86 of the Labor Code, employees working between 10:00 PM and 6:00 AM are entitled to a Night Shift Differential of not less than 10% of their regular wage for each hour worked in that window.',
      },
      {
        question: 'Is overtime pay taxable in the Philippines?',
        answer:
          'Yes, for non-minimum-wage earners, overtime pay is part of taxable compensation. Minimum Wage Earners (MWEs) are exempt from income tax on their statutory minimum wage, holiday pay, overtime pay, night shift differential, and hazard pay.',
      },
      {
        question: 'Can undertime on another day offset overtime pay?',
        answer:
          'No. Article 88 of the Philippine Labor Code explicitly prohibits offsetting undertime work on any particular day by overtime work on any other day.',
      },
      {
        question: 'What is the multiplier for overtime on a Regular Holiday?',
        answer:
          'Overtime on a Regular Holiday is paid at 260% of the regular hourly rate (200% regular holiday rate × 130% holiday overtime rate).',
      },
    ],
    related: [
      'salary-calculator-philippines',
      '13th-month-pay-calculator',
      'income-tax-calculator',
      'sss-contribution-calculator',
      'philhealth-contribution-calculator',
    ],
  },
};
