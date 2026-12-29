export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface SeoGuideEntry {
  seoTitle?: string;
  seoDescription?: string;
  guideHeading: string;
  summary: string;
  keyPoints: string[];
  faqs: SeoFaqItem[];
}

/**
 * Curated Philippine, Medical/PLE, and Student SEO guides & FAQs for high-intent pages.
 * Consumed by both server/seo.ts (for <title>, <meta description>, and FAQPage JSON-LD)
 * and the frontend tool/product views (for visible How-to & FAQ sections).
 */
export const SEO_GUIDES: Record<string, SeoGuideEntry> = {
  'philippine-salary-calculator': {
    seoTitle: 'Philippine Salary Calculator 2026 — SSS, PhilHealth, Pag-IBIG & BIR Net Pay | The Idea Shelf',
    seoDescription:
      'Compute your exact 2026 Philippine net take-home pay with SSS, PhilHealth, Pag-IBIG, and BIR TRAIN withholding tax deductions. Free online calculator.',
    guideHeading: 'How Philippine Net Salary & Statutory Deductions Work (2026)',
    summary:
      'Your take-home pay in the Philippines is calculated by subtracting mandatory employee contributions (SSS, PhilHealth, and Pag-IBIG) from your gross basic pay, then applying the BIR TRAIN Law withholding tax table to your remaining taxable income.',
    keyPoints: [
      'Non-taxable statutory contributions (SSS employee share, PhilHealth 2.5% employee share, and Pag-IBIG) are deducted first before computing BIR withholding tax.',
      'Annual taxable income up to PHP 250,000 is exempt from BIR income tax under the TRAIN Law.',
      'Always cross-check final payslips against your employer HR payroll schedule and latest SSS, PhilHealth, Pag-IBIG, and BIR circulars.',
    ],
    faqs: [
      {
        question: 'How is net take-home pay computed in the Philippines?',
        answer:
          'Net pay equals Gross Pay minus employee shares of SSS, PhilHealth, and Pag-IBIG, minus BIR withholding tax computed on the remaining taxable compensation.',
      },
      {
        question: 'Are SSS, PhilHealth, and Pag-IBIG deductions tax-exempt?',
        answer:
          'Yes. Mandatory employee contributions to SSS, PhilHealth, and Pag-IBIG are excluded from taxable income before BIR withholding tax is calculated.',
      },
      {
        question: 'Who is exempt from BIR withholding tax in the Philippines?',
        answer:
          'Employees whose net taxable compensation does not exceed PHP 250,000 per year (around PHP 20,833 per month after mandatory contributions) have zero BIR income tax.',
      },
    ],
  },
  '13th-month-pay-calculator': {
    seoTitle: '13th Month Pay Calculator Philippines 2026 (DOLE Formula & Tax Cap) | The Idea Shelf',
    seoDescription:
      'Calculate your exact Philippine 13th month pay using the official DOLE formula, pro-rated months worked, and the PHP 90,000 BIR tax-exemption cap. Free.',
    guideHeading: 'Official DOLE 13th Month Pay Formula & BIR Tax Rule',
    summary:
      'Under Presidential Decree No. 851 and DOLE guidelines, rank-and-file private sector employees in the Philippines who have worked at least one month during the calendar year are entitled to 13th month pay on or before December 24.',
    keyPoints: [
      'Formula: Total Basic Salary Earned During the Calendar Year ÷ 12.',
      'Pro-rated example: If you earned PHP 30,000/month for 8 months, your 13th month pay is (30,000 × 8) ÷ 12 = PHP 20,000.',
      'Under the TRAIN Law, 13th month pay and other bonuses up to PHP 90,000 per year are completely tax-exempt.',
    ],
    faqs: [
      {
        question: 'How do you compute pro-rated 13th month pay in the Philippines?',
        answer:
          'Add all basic salary actually earned during the calendar year (excluding overtime, night differential, and allowances unless integrated into basic pay) and divide the total by 12.',
      },
      {
        question: 'Is 13th month pay taxable in the Philippines?',
        answer:
          '13th month pay and other de minimis/productivity bonuses are tax-exempt up to a combined ceiling of PHP 90,000 per year. Only the excess above PHP 90,000 is added to taxable income.',
      },
      {
        question: 'When must employers release 13th month pay?',
        answer:
          'DOLE mandates that employers pay 13th month pay on or before December 24 each year, though some companies split payment into half in May/June and half in November/December.',
      },
    ],
  },
  'sss-contribution-calculator': {
    seoTitle: 'SSS Contribution Calculator Philippines 2026 (Employee, Employer & Voluntary) | The Idea Shelf',
    seoDescription:
      'Check your exact SSS Monthly Salary Credit (MSC), employee share, employer share, EC, and WISP contributions in the Philippines. Free instant calculator.',
    guideHeading: 'Understanding SSS Monthly Salary Credit (MSC) & Shares',
    summary:
      'SSS contributions are based on your Monthly Salary Credit (MSC) bracket rather than a flat percentage of raw salary. Employed members split the contribution between employee and employer, while self-employed and voluntary members pay the full scheduled rate.',
    keyPoints: [
      'Higher salary brackets include mandatory Workers’ Investment and Savings Program (WISP) contributions.',
      'Employers shoulder the Employee Compensation (EC) contribution on top of the regular employer share.',
      'Verify official bracket updates against the latest SSS contribution circular before remitting.',
    ],
    faqs: [
      {
        question: 'How is the SSS employee share calculated?',
        answer:
          'Your monthly compensation is matched to an official SSS Monthly Salary Credit (MSC) bracket, and the employee contribution rate is applied to that MSC bracket.',
      },
      {
        question: 'What is WISP in the SSS contribution table?',
        answer:
          'WISP (Workers’ Investment and Savings Program) is the mandatory provident fund component for members whose Monthly Salary Credit exceeds PHP 20,000.',
      },
    ],
  },
  'income-tax-calculator': {
    seoTitle: 'Philippine Income Tax Calculator (BIR TRAIN Law & 8% vs Graduated) | The Idea Shelf',
    seoDescription:
      'Estimate Philippine BIR income tax under TRAIN Law for employees, freelancers, and self-employed professionals. Compare 8% flat vs Graduated rates free.',
    guideHeading: 'BIR Income Tax Brackets for Employees & Self-Employed Professionals',
    summary:
      'Self-employed individuals and professionals in the Philippines earning up to PHP 3,000,000 in gross receipts can choose between the 8% flat income tax rate (on gross receipts exceeding PHP 250,000) or the Graduated Income Tax table with OSD (40%) or Itemized Deductions.',
    keyPoints: [
      'Purely compensation income earners use the BIR TRAIN Law graduated table with PHP 250,000 annual tax-free threshold.',
      'Freelancers and physicians with low deductible expenses often save more under the 8% flat rate; clinics with high operating costs often benefit from Graduated + Itemized deductions.',
      'For Filipino doctors tracking hospital/HMO Form 2307 credits, try MedLedger PH for full quarterly 1701Q and annual 1701A preparation.',
    ],
    faqs: [
      {
        question: 'Which is better in the Philippines: 8% flat tax or Graduated tax?',
        answer:
          'If your gross receipts are under PHP 3,000,000 and your documented business expenses are below ~40% of gross income, the 8% flat rate is usually lower. If expenses are high, Graduated + Itemized Deductions may save more.',
      },
      {
        question: 'Does the PHP 250,000 exemption apply to the 8% tax option?',
        answer:
          'Yes for purely self-employed individuals and professionals. For mixed-income earners (those who also have a salaried job), the PHP 250,000 exemption is already applied to compensation income.',
      },
    ],
  },
  'aircon-consumption-calculator': {
    seoTitle: 'Aircon Electricity Cost Calculator Philippines (Meralco kWh Estimate) | The Idea Shelf',
    seoDescription:
      'Compute daily and monthly Meralco electricity cost of your inverter or window aircon in the Philippines based on wattage, hours used, and PHP/kWh rate.',
    guideHeading: 'How to Estimate Aircon Kuryente Cost in the Philippines',
    summary:
      'Aircon power consumption depends on rated wattage (or horsepower), daily running hours, whether the unit is inverter or non-inverter, and your local utility rate (such as Meralco’s monthly PHP/kWh generation + distribution rate).',
    keyPoints: [
      'Formula: (Watts ÷ 1,000) × Hours per Day × Days × PHP per kWh.',
      'Inverter aircons typically draw 30%–50% less average power once the room reaches the set temperature (24°C–26°C).',
      'Check your latest Meralco or electric cooperative bill for your exact all-in PHP/kWh rate.',
    ],
    faqs: [
      {
        question: 'How much electricity does a 1HP aircon use per hour in the Philippines?',
        answer:
          'A typical 1HP non-inverter aircon uses roughly 800–1,000W (0.8–1.0 kWh/hour, or about PHP 10–13/hour at PHP 12.50/kWh). A 1HP inverter unit averages less once the room is cool.',
      },
      {
        question: 'How do I find my Meralco rate per kWh?',
        answer:
          'Divide your Total Amount Due on your latest Meralco bill by your Total kWh Consumed to get your true all-in PHP per kWh rate.',
      },
    ],
  },
  'electricity-submeter-calculator': {
    seoTitle: 'Electricity Submeter Calculator Philippines — Apartment & Tenant Billing | The Idea Shelf',
    seoDescription:
      'Calculate accurate Philippine apartment and boarding house electricity submeter bills from previous/current kWh readings and Meralco rate. Free tool.',
    guideHeading: 'Fair Submeter Electricity Billing for Philippine Landlords & Tenants',
    summary:
      'Submeter billing prevents disputes between landlords and tenants by multiplying each unit’s exact kWh usage (Current Reading minus Previous Reading) by the verified effective PHP/kWh rate from the main utility bill.',
    keyPoints: [
      'Always take a dated photo of the submeter dial at move-in and every billing cut-off.',
      'Compute the effective rate from the main Meralco/coop bill: Total Bill Amount ÷ Total Main Meter kWh.',
      'Managing multiple units? Try Rentfolio to store monthly submeter readings, rent ledgers, and printable tenant statements.',
    ],
    faqs: [
      {
        question: 'How do you compute a submeter electric bill in the Philippines?',
        answer:
          'Subtract the previous kWh reading from the current kWh reading to get kWh consumed, then multiply by the effective PHP/kWh rate from your main utility bill.',
      },
      {
        question: 'Why does the sum of submeters sometimes differ slightly from the main meter?',
        answer:
          'Common-area lights, water pumps, and slight meter tolerance can create a small gap between the main meter and individual submeters.',
      },
    ],
  },
  'plagiarism-screening': {
    seoTitle: 'Free Plagiarism & Similarity Checker Philippines (Crossref, arXiv & Wikipedia) | The Idea Shelf',
    seoDescription:
      'Free online plagiarism and text similarity checker for Philippine students and researchers. Screens Crossref, arXiv, Wikipedia, and Document B comparison.',
    guideHeading: 'How Our Free Hybrid Plagiarism & Similarity Screening Works',
    summary:
      'Designed for Philippine students, thesis writers, and researchers who need fast, transparent similarity screening without paywalls. It checks extracted key phrases against open academic and knowledge indexes plus optional Document-vs-Document comparison.',
    keyPoints: [
      'Screens open academic & knowledge indexes (Crossref, arXiv, Wikipedia) plus pasted Document B comparison, with live Google web search when SERPER_API_KEY is active.',
      'Transparent scope: does not scan paywalled publisher full text or private Turnitin student repositories.',
      'Pair with our free APA 7th Citation Generator and Crossref Reference Checker before final thesis submission.',
    ],
    faqs: [
      {
        question: 'Is this plagiarism checker really free for students in the Philippines?',
        answer:
          'Yes. Plagiarism and Similarity Screening on The Idea Shelf is permanently free and requires no subscription.',
      },
      {
        question: 'Does this check Turnitin or paywalled journals?',
        answer:
          'No. It checks open academic and knowledge indexes (Crossref, arXiv, Wikipedia) plus optional Document B comparison (and live Google web search when configured), not private Turnitin repositories or paywalled publisher databases.',
      },
    ],
  },
  'ai-writing-detection': {
    seoTitle: 'Free AI Writing & ChatGPT Content Detector Philippines (Stylometry + Forensic Review) | The Idea Shelf',
    seoDescription:
      'Free AI content indicator using deterministic stylometry (burstiness, lexical diversity, phrasing patterns) plus optional Gemini forensic review.',
    guideHeading: 'Understanding AI Writing Detection & Stylometric Indicators',
    summary:
      'AI writing detectors measure statistical patterns—such as sentence-length uniformity (low burstiness), repetitive transitions, and vocabulary predictability—to estimate whether a passage resembles AI-generated prose.',
    keyPoints: [
      'Combines transparent, deterministic stylometry metrics with optional Gemini forensic commentary.',
      'Treat all AI detector scores as probabilistic indicators, never definitive proof of authorship—ESL/academic writing can occasionally trigger false positives.',
      'Keep draft revision histories and source notes whenever submitting graded academic work.',
    ],
    faqs: [
      {
        question: 'Is an AI writing detector 100% proof that a text was written by AI?',
        answer:
          'No. All AI detectors provide probabilistic stylometric indicators, not definitive proof of authorship. Formal academic prose and edited ESL writing can sometimes score higher on uniformity metrics.',
      },
      {
        question: 'What metrics does the AI Writing Detector analyze?',
        answer:
          'It evaluates deterministic linguistic signals including sentence-length burstiness, lexical diversity, n-gram repetition, and common AI phrasing patterns, alongside an optional forensic summary.',
      },
    ],
  },
  'philippine-gwa-calculator': {
    seoTitle: 'Philippine GWA Calculator (1.0–5.0 & 4.0 Scale) — Dean’s List & Latin Honors | The Idea Shelf',
    seoDescription:
      'Compute your exact Philippine college General Weighted Average (GWA) across subjects and units. Supports UP/PUP/UST 1.0–5.0 and DLSU/Ateneo 4.0 scales. Free.',
    guideHeading: 'How to Compute Your Philippine College GWA',
    summary:
      'Your General Weighted Average (GWA) weights every subject grade by its academic units, giving a true measure of your semester or cumulative academic standing for Dean’s List, scholarships, and Latin honors.',
    keyPoints: [
      'Formula: Sum of (Subject Grade × Units) ÷ Total Academic Units.',
      'Exclude non-academic subjects (such as NSTP or PE) if your university registrar excludes them from official GWA computation.',
      'Double-check your school’s exact Cum Laude / Magna Cum Laude / Summa Cum Laude cutoffs in your student handbook.',
    ],
    faqs: [
      {
        question: 'Are NSTP and PE included in Philippine GWA?',
        answer:
          'Most Philippine universities (including UP and many state universities) exclude NSTP and PE from official GWA calculations, though some private schools include PE—always confirm with your registrar.',
      },
      {
        question: 'What is the difference between 1.0–5.0 and 4.0 GWA scales?',
        answer:
          'On the 1.0–5.0 scale (e.g., UP, UST, PUP), 1.00 is the highest grade and lower numbers are better. On the 4.0 scale (e.g., DLSU, Ateneo), 4.00 is the highest grade.',
      },
    ],
  },
  'sample-size-calculator': {
    seoTitle: 'Research Sample Size Calculator (Slovin’s Formula & Cochran) | The Idea Shelf',
    seoDescription:
      'Calculate thesis and research survey sample size using Slovin’s formula and Cochran’s confidence interval method. Free tool for Philippine students & researchers.',
    guideHeading: 'Choosing Slovin’s Formula vs. Cochran’s Formula for Thesis Research',
    summary:
      'Determining an adequate sample size is essential for valid quantitative research, capstone projects, and medical or social science theses.',
    keyPoints: [
      'Slovin’s formula: n = N ÷ (1 + N × e²), commonly used when population size N is known and margin of error e is 0.05 (5%).',
      'Cochran’s formula accounts for confidence level (95% → Z = 1.96), expected proportion (p = 0.50 for maximum variability), and finite population correction.',
      'Need full hypothesis testing (t-test, ANOVA, Chi-Square, Mann-Whitney U)? Try Research Statistics Calculator Pro.',
    ],
    faqs: [
      {
        question: 'What margin of error should I use in Slovin’s formula?',
        answer:
          'Most undergraduate and graduate theses use a 5% margin of error (e = 0.05) at a 95% confidence level, though clinical or high-precision studies may use 1%–3%.',
      },
      {
        question: 'Should I add a buffer for non-response?',
        answer:
          'Yes. Adding 10%–20% to your calculated minimum sample size helps ensure you still meet your target even if some survey forms are incomplete.',
      },
    ],
  },
  'apa-citation-generator': {
    seoTitle: 'Free APA 7th Edition Citation Generator (Journals, Books & Websites) | The Idea Shelf',
    seoDescription:
      'Generate clean APA 7th edition references and in-text citations for journals, books, and websites instantly. Free browser tool for students and researchers.',
    guideHeading: 'Quick APA 7th Edition Reference Checklist',
    summary:
      'APA 7th edition standardizes academic citations with author-date in-text citations and hanging-indent reference list entries.',
    keyPoints: [
      'Journal articles include Author(s), (Year), Article title in sentence case, Journal Title in Title Case (italicized), volume, issue, page range, and full https://doi.org/ link.',
      'APA 7th no longer requires publisher locations for books and drops “Retrieved from” before most website URLs.',
      'Verify DOI metadata directly using our free Crossref Reference Checker tool.',
    ],
    faqs: [
      {
        question: 'What changed in APA 7th edition compared to 6th edition?',
        answer:
          'APA 7th removed publisher city/state for books, formats DOIs as clickable https://doi.org/ URLs, and uses “et al.” starting from the first citation for sources with 3 or more authors.',
      },
    ],
  },
  'id-picture-maker': {
    seoTitle: 'Free 2x2 & Passport ID Picture Maker Philippines (Print-Ready Sheet) | The Idea Shelf',
    seoDescription:
      'Crop and format Philippine 2x2, 1x1, PRC, and passport ID photos directly in your browser with printable 4R sheet layout. Private local processing.',
    guideHeading: 'Philippine 2x2, 1x1 & Passport ID Photo Dimensions',
    summary:
      'Create properly sized Philippine ID photos directly in your browser without uploading personal photos to third-party servers.',
    keyPoints: [
      'Standard PH 2×2 inch ID photo: 600×600 px at 300 DPI (used for PRC, NBI, resumes, and government forms).',
      'Standard PH Passport photo: 35×45 mm with neutral expression, plain white background, and ears visible.',
      'Arrange multiple copies on a 4R (4×6 inch) sheet for affordable printing at local photo shops.',
    ],
    faqs: [
      {
        question: 'Are my ID photos uploaded to a server?',
        answer:
          'No. Image cropping and sheet generation run locally inside your browser for privacy.',
      },
    ],
  },
  'med-board-qbank': {
    seoTitle: 'Philippine Medical Board Exam (PLE) Question Bank — 1,935 Original MCQs | The Idea Shelf',
    seoDescription:
      'Review for the Philippine Physician Licensure Exam (PLE) with 1,935 original board-style MCQs across all 12 PRC subjects, 180 free trial items, and timed mocks.',
    guideHeading: 'Built for the 12-Subject Philippine Physician Licensure Exam (PLE)',
    summary:
      'Covers all 12 official PRC PLE subjects—Anatomy, Biochemistry, Physiology, Pathology, Microbiology & Parasitology, Pharmacology, Internal Medicine, Surgery, OB-GYN, Pediatrics, Legal Medicine & Ethics, and Preventive Medicine—with clinical vignettes and Philippine DOH/RA references.',
    keyPoints: [
      'Try 180 questions free (15 per subject) plus 15-item mock exams before unlocking the full 1,935-item bank.',
      'Includes distractor explanations, high-yield pearl flashcards, timed 25–100 item board simulations, and an AI PLE Study Tutor copilot.',
      'One-time QR Ph license (PHP 990) with no monthly subscription.',
    ],
    faqs: [
      {
        question: 'How many free PLE questions can I try before paying?',
        answer:
          'You can practice the first 15 questions in every subject (180 free questions total) plus 15-item mock exams at no cost.',
      },
      {
        question: 'Does the PLE Question Bank require a monthly subscription?',
        answer:
          'No. It is a one-time PHP 990 payment via QR Ph (GCash, Maya, or Philippine banks), verified manually in Admin.',
      },
    ],
  },
  medledger: {
    seoTitle: 'MedLedger PH — Physician PF, Form 2307 & BIR Tax Tracker for Filipino Doctors | The Idea Shelf',
    seoDescription:
      'Track hospital & HMO professional fees, clinic expenses, BIR Form 2307 CWT credits, and compare 8% vs Graduated tax regimes for Philippine physicians.',
    guideHeading: 'Professional Fee & BIR Form 2307 Tracking for Philippine Doctors',
    summary:
      'MedLedger PH helps self-employed Filipino physicians reconcile hospital and HMO remittances, track missing BIR Form 2307 certificates, and compare 8% flat vs. Graduated + OSD/Itemized tax regimes under TRAIN Law and the EOPT Act.',
    keyPoints: [
      'Log PF entries, clinic expenses, and Form 2307 withholding credits locally in an offline-capable PWA.',
      'Includes a built-in MedLedger Tax Copilot to audit missing 2307 certificates, parse remittance emails, and simulate tax regimes.',
      'Decision-support estimation tool—always confirm final BIR 1701Q / 1701A / 1701 filings with your CPA or bookkeeper.',
    ],
    faqs: [
      {
        question: 'Does MedLedger PH store my clinic income data on external servers?',
        answer:
          'No. Your financial records stay local in your browser with JSON/CSV/SAWT export backups; AI copilot queries process only ephemeral workspace summaries when you ask.',
      },
      {
        question: 'Can MedLedger compare BIR 8% vs Graduated + OSD vs Itemized deductions?',
        answer:
          'Yes. MedLedger deterministically compares all three Philippine tax regimes using your recorded PF income, clinic expenses, and Form 2307 credits.',
      },
    ],
  },
  'anatomy-sketchbook': {
    seoTitle: 'The Radiology Sketchbook (150-Page Illustrated PDF) — Clerks, Interns & Residents | The Idea Shelf',
    seoDescription:
      '150-page illustrated clinical imaging guide by a board-certified radiologist covering CXR, CT, MRI, ultrasound, and a 21-case workbook. Free 5-page sample PDF.',
    guideHeading: 'Inside The Radiology Sketchbook (150-Page Illustrated Edition)',
    summary:
      'Written by a board-certified radiologist for medical clerks, post-graduate interns, and incoming radiology residents, this 150-page PDF breaks down systematic image interpretation across 17 practical chapters.',
    keyPoints: [
      'Covers chest X-ray, brain & thoracic CT, abdomen, MSK, ultrasound, MRI sequences, urgent findings, and structured reporting.',
      'Includes a 21-case practice workbook, 35 licensed clinical images, 34 references, and an imaging glossary.',
      'Download the free 5-page sample PDF immediately; full 4.3 MB PDF unlocks via one-time PHP 349 QR Ph payment.',
    ],
    faqs: [
      {
        question: 'Can I preview The Radiology Sketchbook before buying?',
        answer:
          'Yes. Click "Preview 5-page sample" directly on this page to open the free sample PDF in your browser.',
      },
      {
        question: 'How do I download the full PDF after paying via QR Ph?',
        answer:
          'After submitting your QR Ph reference and manual owner approval, the "Download Full PDF" button unlocks both on this page and inside My Shelf.',
      },
    ],
  },
  'radiology-phrasebook': {
    seoTitle: 'The Radiology Reporting Phrasebook PDF — 163 Structured Templates | The Idea Shelf',
    seoDescription:
      '13-page structured radiology reporting reference prepared by a board-certified radiologist with 163 report-ready entries across US, X-Ray, CT, and MRI. Free sample.',
    guideHeading: '163 Structured Reporting Phrases Across US, X-Ray, CT & MRI',
    summary:
      'A concise 13-page clinical desk reference featuring 16 organized sections and 163 report-ready phrasing templates with editable bracketed fields ([ ]) and a Clinical Governance & Safe Use guide.',
    keyPoints: [
      'Spans Ultrasound, Plain Radiography, CT, MRI, and Impression crafting.',
      'Preview the free 4-page sample PDF immediately before unlocking the full 13-page edition (PHP 100 one-time via QR Ph).',
      'Educational reference—always verify current BI-RADS, TI-RADS, LI-RADS, and PI-RADS criteria before clinical sign-off.',
    ],
    faqs: [
      {
        question: 'What modalities are covered in The Radiology Reporting Phrasebook?',
        answer:
          'It spans 16 sections covering Ultrasound, X-Ray, CT, MRI, and Impression phrasing with 163 structured entries.',
      },
    ],
  },
  shiftcraft: {
    seoTitle: 'ShiftCraft — Clinic & Team Duty Roster Scheduler Philippines | The Idea Shelf',
    seoDescription:
      'Create fair clinical and team rotating shift schedules, detect leave conflicts and clopenings, and print clean duty rosters. Free web trial available.',
    guideHeading: 'Conflict-Free Duty Rostering for Philippine Clinics & Small Teams',
    summary:
      'ShiftCraft streamlines rotating morning, afternoon, and night shift assignments while automatically catching overlapping leaves, double bookings, and back-to-back night-to-morning clopenings.',
    keyPoints: [
      'Try free with up to 4 active staff and a 1-week view before upgrading once via QR Ph (PHP 1,290).',
      'Built-in ShiftCraft Roster Copilot audits conflicts, computes weekend/night fairness metrics, and ranks valid shift-swap replacements.',
      'Export schedules to Excel, CSV, JSON, or a standalone offline HTML copy.',
    ],
    faqs: [
      {
        question: 'Can I test ShiftCraft before purchasing a license?',
        answer:
          'Yes. The free web trial supports up to 4 active staff and a 1-week roster view with no account required.',
      },
    ],
  },
  rentfolio: {
    seoTitle: 'Rentfolio — Philippine Rental Property, Tenant & Submeter Ledger App | The Idea Shelf',
    seoDescription:
      'Track apartment tenants, leases, electricity/water submeter billing, rent arrears, and monthly cashflow for Philippine landlords. Free web trial.',
    guideHeading: 'Simple Rental Ledger & Submeter Billing for Philippine Landlords',
    summary:
      'Rentfolio keeps tenant profiles, lease dates, monthly rent collections, and electricity/water submeter statements organized in one local-first workspace.',
    keyPoints: [
      'Free web trial covers up to 3 rental units and a 1-month ledger view.',
      'Built-in Rentfolio Copilot summarizes rent arrears and drafts polite English or Taglish tenant reminders (never auto-sent).',
      'One-time PHP 1,490 QR Ph license unlocks unlimited units, annual cashflow summaries, and Excel/CSV/JSON backups.',
    ],
    faqs: [
      {
        question: 'Does Rentfolio handle Philippine electricity and water submeters?',
        answer:
          'Yes. You can record monthly submeter readings and generate itemized tenant billing statements.',
      },
    ],
  },
};

export function getSeoGuide(idOrSlug?: string): SeoGuideEntry | null {
  if (!idOrSlug) return null;
  if (SEO_GUIDES[idOrSlug]) return SEO_GUIDES[idOrSlug];
  // Support matching by product slugs that differ from product IDs
  const aliasMap: Record<string, string> = {
    'medical-board-exam-question-bank': 'med-board-qbank',
    'the-radiology-sketchbook': 'anatomy-sketchbook',
    'the-radiology-reporting-phrasebook': 'radiology-phrasebook',
  };
  const mapped = aliasMap[idOrSlug];
  return mapped ? SEO_GUIDES[mapped] || null : null;
}
