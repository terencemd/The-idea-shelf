import type { Article } from '../src/lib/types.ts';

/**
 * Five genuinely useful seed draft articles mapped to real products on The Idea Shelf PH.
 * All five remain `status: 'draft'` (unpublished) until explicitly reviewed and published
 * by the owner in Admin -> SEO & Resources. Draft articles are never exposed publicly or
 * included in sitemap.xml.
 */
export const SEED_DRAFT_ARTICLES: Article[] = [
  {
    id: 'ph-physician-bir-tax-guide',
    slug: 'philippine-physician-bir-tax-guide-8-percent-vs-graduated',
    title: 'Philippine Physician BIR Tax Guide: 8% Flat Rate vs. Graduated Tax & Form 2307 Tracking',
    excerpt:
      'A practical breakdown for self-employed Filipino doctors comparing the 8% income tax option, Graduated + 40% OSD, and Itemized deductions—plus how to avoid losing BIR Form 2307 withholding credits.',
    seoTitle: 'Philippine Physician BIR Tax Guide: 8% vs Graduated & Form 2307 | The Idea Shelf PH',
    metaDescription:
      'Compare the 8% flat income tax rate vs. Graduated + OSD for Filipino physicians, track hospital & HMO Form 2307 credits, and prepare for quarterly 1701Q filings.',
    featuredImage: '/shelf/product-medledger.webp',
    author: 'The Idea Shelf PH Editorial',
    category: 'Medical Finance',
    readingTimeMinutes: 6,
    relatedProductIds: ['medledger'],
    status: 'draft',
    updatedAt: '2026-12-31',
    content: `## Why Physician Tax Preparation Gets Messy Quickly

Self-employed physicians in the Philippines rarely receive income from a single source. Between hospital professional fee (PF) payouts, HMO remittances, clinic consultations, and diagnostic reading fees, income arrives in irregular batches—often with 5%, 10%, or 15% creditable withholding tax already deducted.

Without a consistent ledger, two costly problems happen at filing time:
- **Unclaimed BIR Form 2307 certificates:** Tax was withheld by a hospital or HMO, but the physical or PDF Form 2307 was never collected or matched to the right quarter.
- **Suboptimal tax regime selection:** Choosing between the 8% flat rate and Graduated income tax without running actual annual numbers.

## Comparing the Three Tax Options Under TRAIN & EOPT

1. **8% Flat Income Tax Rate (for gross receipts ≤ ₱3,000,000):**
   - Computed as 8% of gross receipts in excess of ₱250,000 (in lieu of both graduated income tax and 3% percentage tax).
   - Best for physicians with relatively low documented clinic overhead (for example, hospital-based consultants or moonlighting doctors).
2. **Graduated Income Tax + 40% Optional Standard Deduction (OSD):**
   - Automatically deducts 40% from gross receipts without needing itemized official receipts for every clinic expense, plus applicable percentage tax if non-VAT.
   - Helpful when actual overhead is moderate or record-keeping is streamlined.
3. **Graduated Income Tax + Itemized Deductions:**
   - Deducts actual documented business expenses (clinic rent, staff salaries, medical supplies, equipment depreciation, utilities, association dues).
   - Typically favors doctors running full clinics with substantial documented operating costs.

## Quarterly Filing Checklist (1701Q & Annual 1701A / 1701)

- Log each hospital and HMO remittance as soon as the credit advice arrives.
- Record the gross PF, net received, and withheld tax amount separately.
- Reconcile every payer with a matching **BIR Form 2307** before each quarterly deadline (May 15, August 15, November 15, and April 15 for the annual return).

> **Important Note:** Tax calculations and software tools are for decision-support and organization only. Always confirm your final BIR filings and regime election with a licensed Philippine CPA or tax advisor.

## Organizing Your Ledger in MedLedger

[MedLedger](/products/medledger) is built specifically for Filipino physicians to track hospital and HMO professional fees, parse remittance notes, flag missing Form 2307 certificates, and compare 8% vs. Graduated + OSD vs. Itemized estimates in one local-first workspace.`,
  },
  {
    id: 'philippine-ple-study-plan-12-subjects',
    slug: 'how-to-prepare-for-the-philippine-ple-12-prc-subjects',
    title: 'How to Structure Your Philippine PLE Review Across All 12 PRC Subjects',
    excerpt:
      'A realistic, high-yield study structure for the Philippine Physician Licensure Exam covering basic sciences, clinical subjects, timed practice blocks, and active recall.',
    seoTitle: 'Philippine PLE Study Guide: 12 PRC Subjects & Active Recall | The Idea Shelf PH',
    metaDescription:
      'Build a structured Philippine Physician Licensure Exam (PLE) review schedule across all 12 PRC subjects using timed MCQ blocks, distractor review, and imaging practice.',
    featuredImage: '/shelf/product-medical-board-exam-question-bank.webp',
    author: 'The Idea Shelf PH Editorial',
    category: 'Medical Education',
    readingTimeMinutes: 5,
    relatedProductIds: ['med-board-qbank', 'anatomy-sketchbook'],
    status: 'draft',
    updatedAt: '2026-12-31',
    content: `## Understanding the 12-Subject Structure of the PLE

The Philippine Physician Licensure Examination (PLE) tests breadth, endurance, and clinical judgment across twelve subjects split into Basic Sciences and Clinical Sciences:

- **Basic Sciences:** Anatomy, Biochemistry, Physiology, Microbiology & Parasitology, Pathology, Pharmacology.
- **Clinical Sciences:** Internal Medicine, Surgery, Obstetrics & Gynecology, Pediatrics, Legal Medicine / Medical Jurisprudence, and Preventive Medicine & Public Health.

## Why Passive Re-Reading Falls Short

Reading handouts cover-to-cover creates familiarity, not exam-day recall. High-scoring examinees spend at least 40–50% of their daily review time doing **active retrieval**:
1. **Subject-focused Tutor blocks** right after studying a chapter to reinforce mechanisms and Philippine DOH/PRC guideline specifics (such as RA 2382, RA 9165, and RA 11223).
2. **Distractor analysis:** For every missed question, ask *"What single clinical clue in the vignette would make choice B or C the right answer?"*
3. **Timed mixed blocks** in the final 4–6 weeks to simulate real 100-item exam fatigue.

## Closing Your Weakest-Subject Gap Early

Track your accuracy by subject every week rather than relying on intuition. Moving a 62% subject up to 78% improves your overall board average far more than polishing an 88% subject to 92%.

## Practice Tools on StudyShelf

- [Medical Board Exam Question Bank](/products/medical-board-exam-question-bank) offers 1,935 original board-style PLE questions across all 12 PRC subjects with Tutor Mode, Timed Mock Mode, and free trial items.
- [The Radiology Sketchbook](/products/the-radiology-sketchbook) helps clerks and interns strengthen visual pattern recognition for chest X-rays, brain CT, and urgent clinical imaging findings.`,
  },
  {
    id: 'fair-clinic-duty-roster-guide',
    slug: 'fair-hospital-clinic-duty-roster-scheduling-guide',
    title: 'How to Build Fair Clinic & Hospital Duty Rosters Without Spreadsheet Errors',
    excerpt:
      'Practical scheduling rules for clinic managers and chief residents: preventing clopenings, balancing weekend and night duties, and locking approved leaves before publishing.',
    seoTitle: 'Clinic & Hospital Duty Roster Scheduling Guide | The Idea Shelf PH',
    metaDescription:
      'Learn how to design fair rotating duty schedules for clinics and small teams—avoiding leave collisions, uneven weekends, and back-to-back night-to-morning shifts.',
    featuredImage: '/shelf/product-shiftcraft.webp',
    author: 'The Idea Shelf PH Editorial',
    category: 'Clinic & Team Operations',
    readingTimeMinutes: 5,
    relatedProductIds: ['shiftcraft', 'ph-salary-payroll-pro'],
    status: 'draft',
    updatedAt: '2026-12-31',
    content: `## The Four Scheduling Mistakes That Cause Staff Burnout

When clinic or hospital schedules are assembled manually in spreadsheets, even careful coordinators run into four recurring problems:
1. **Leave collisions:** Assigning someone to a shift on an approved vacation or sick leave day.
2. **Clopenings (night-to-morning turnarounds):** Scheduling a morning shift immediately after a night duty with inadequate rest.
3. **Weekend and holiday inequity:** Accidentally giving the same two team members most Saturday/Sunday duties.
4. **Silent understaffing:** Discovering mid-week that an afternoon or night shift has fewer staff than minimum coverage requires.

## A 4-Step Repeatable Monthly Roster Workflow

1. **Lock approved leaves first:** Collect and approve leave requests before placing a single shift.
2. **Define standard shift templates:** Standardize Morning (AM), Afternoon (PM), and Night shift hours and minimum daily headcount.
3. **Run an equitable base rotation:** Distribute shifts evenly across active staff, then manually adjust for specialty or seniority skill-mix.
4. **Audit fairness metrics before publishing:** Check total hours, night shifts, and weekend counts per staff member so everyone sees a transparent, balanced schedule.

## Try ShiftCraft & Payroll Pro

- [ShiftCraft](/products/shiftcraft) lets clinics and small teams define shift templates, auto-rotate schedules, automatically block approved leaves, audit conflicts with the built-in Roster Copilot, and print clean schedules.
- Pair your attendance and overtime logs with [Philippine Salary and Payroll Calculator](/products/philippine-salary-and-payroll-calculator) to streamline monthly SSS, PhilHealth, Pag-IBIG, withholding tax, and payslip generation.`,
  },
  {
    id: 'philippine-landlord-submeter-billing-guide',
    slug: 'philippine-landlord-guide-submeter-utility-billing-rent-tracking',
    title: 'Philippine Landlord Guide: Accurate Submeter Utility Billing & Monthly Rent Ledgers',
    excerpt:
      'How apartment, condo, and dorm landlords in the Philippines can compute electricity and water submeter shares transparently and reduce late-payment disputes.',
    seoTitle: 'Philippine Landlord Guide to Submeter Billing & Rent Tracking | The Idea Shelf PH',
    metaDescription:
      'Compute Meralco/electric and water submeter shares transparently, issue itemized monthly tenant statements, and keep clean rent ledgers for Philippine properties.',
    featuredImage: '/shelf/product-rentfolio.webp',
    author: 'The Idea Shelf PH Editorial',
    category: 'Property Management',
    readingTimeMinutes: 5,
    relatedProductIds: ['rentfolio'],
    status: 'draft',
    updatedAt: '2026-12-31',
    content: `## Why Transparent Submeter Billing Prevents Tenant Disputes

For landlords managing apartments, studio rooms, dormitories, or commercial stalls in the Philippines, utility billing is the number-one source of tenant questions. Clear, itemized statements solve this immediately.

## How to Compute Electricity & Water Submeter Shares Fairly

1. **Photograph and log meter readings on the same day each month:** Record both the previous reading and the current reading (Usage = Current − Previous).
2. **Compute the effective per-kWh or per-cubic-meter rate from the main utility bill:** Divide the total utility bill amount by the total billed consumption (or apply the agreed contractual rate stated in the lease).
3. **Itemize every line on the monthly statement:**
   - Base monthly rent
   - Previous & current electric submeter readings, kWh used, rate, and subtotal
   - Previous & current water submeter readings, cubic meters used, rate, and subtotal
   - Any agreed association dues or prior balance
4. **Track lease dates and security deposits alongside payments:** Keep a running ledger of paid dates, payment references, and upcoming lease renewals (60 days ahead).

## Managing Your Properties in Rentfolio

[Rentfolio](/products/rentfolio) is a browser-based property manager for landlords that combines unit directories, lease tracking, electricity and water submeter calculators, printable statements, and a built-in Landlord Copilot for drafting polite English or Taglish reminders.`,
  },
  {
    id: 'structured-radiology-reporting-workflow',
    slug: 'structured-radiology-reporting-workflow-clinical-governance',
    title: 'Structured Radiology Reporting: Faster Drafts Without Compromising Clinical Clarity',
    excerpt:
      'How structured phrase templates, bracketed measurement fields, and local-first privacy help radiologists and trainees produce clearer, more consistent clinical reports.',
    seoTitle: 'Structured Radiology Reporting Workflow & Clinical Governance | The Idea Shelf PH',
    metaDescription:
      'Improve radiology report clarity and speed across Ultrasound, X-Ray, CT, and MRI using structured phrase blocks, editable bracketed fields, and local-first tools.',
    featuredImage: '/shelf/product-radphrase-studio.webp',
    author: 'The Idea Shelf PH Editorial',
    category: 'Radiology',
    readingTimeMinutes: 5,
    relatedProductIds: ['radphrase-studio', 'radiology-phrasebook', 'anatomy-sketchbook'],
    status: 'draft',
    updatedAt: '2026-12-31',
    content: `## Why Structured Reporting Matters to Referring Clinicians

Referring physicians scan radiology reports under time pressure. Structured, consistently organized reports—separated clearly into **Technique**, **Findings** (by organ or anatomical system), and a prioritized **Impression**—reduce missed pertinent negatives and make urgent recommendations unmistakable.

## Three Habits for Faster, Safer Reporting

1. **Use modular normal baselines with explicit editable fields:** Highlighting bracketed placeholders like [ size in cm ] or [ right / left ] ensures no default template text is accidentally left unedited before sign-off.
2. **Keep patient data local:** Never paste patient names, birthdates, or hospital record numbers into third-party cloud tools that are not approved under your institution's privacy governance.
3. **Verify current classification systems:** Always confirm current BI-RADS, TI-RADS, LI-RADS, PI-RADS, or Lung-RADS versions before finalizing clinical recommendations.

## Radiology Resources on The Idea Shelf PH

- [RadPhrase Studio](/products/radphrase-studio): Local-first structured reporting and macro snippet workspace created by a board-certified radiologist.
- [The Radiology Reporting Phrasebook](/products/the-radiology-reporting-phrasebook): A 13-page PDF reference with 163 report-ready entries across 16 sections (US, X-Ray, CT, MRI, and Impression crafting).
- [The Radiology Sketchbook](/products/the-radiology-sketchbook): A 150-page illustrated clinical imaging guide with 17 chapters and a 21-case practice workbook.`,
  },
];
