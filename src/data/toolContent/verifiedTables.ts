import type { ToolContentTable } from './types.ts';

/**
 * Officially verified Philippine regulatory & technical reference tables.
 * Every statutory figure links directly to the issuing agency's published reference.
 */

export const BIR_TRAIN_TABLE: ToolContentTable = {
  caption: 'BIR Annual Graduated Income Tax Table (TRAIN Law RA 10963, effective Jan 1, 2023 onward)',
  headers: ['Annual Net Taxable Income (PHP)', 'Base Tax', 'Rate on Excess'],
  rows: [
    ['₱0 – ₱250,000', '₱0', '0% (Exempt)'],
    ['Over ₱250,000 – ₱400,000', '₱0', '15% of excess over ₱250,000'],
    ['Over ₱400,000 – ₱800,000', '₱22,500', '20% of excess over ₱400,000'],
    ['Over ₱800,000 – ₱2,000,000', '₱102,500', '25% of excess over ₱800,000'],
    ['Over ₱2,000,000 – ₱8,000,000', '₱402,500', '30% of excess over ₱2,000,000'],
    ['Over ₱8,000,000', '₱2,202,500', '35% of excess over ₱8,000,000'],
  ],
  sourceLabel: 'Bureau of Internal Revenue (BIR) — Tax Information & Withholding Tax',
  sourceUrl: 'https://www.bir.gov.ph/index.php/tax-information/withholding-tax.html',
};

export const SSS_2025_TABLE: ToolContentTable = {
  caption: 'SSS Contribution Summary (RA 11199 — 15% Total Rate, Effective Jan 1, 2025 onward)',
  headers: ['Monthly Salary Credit (MSC)', 'Employer (10%)', 'Employee (5%)', 'EC (Employer)', 'Total Monthly'],
  rows: [
    ['₱5,000 (Minimum MSC)', '₱500.00', '₱250.00', '₱10.00', '₱760.00'],
    ['₱10,000', '₱1,000.00', '₱500.00', '₱10.00', '₱1,510.00'],
    ['₱15,000', '₱1,500.00', '₱750.00', '₱30.00', '₱2,280.00'],
    ['₱20,000 (Regular SS Cap)', '₱2,000.00', '₱1,000.00', '₱30.00', '₱3,030.00'],
    ['₱25,000 (₱20k SS + ₱5k MPF)', '₱2,500.00', '₱1,250.00', '₱30.00', '₱3,780.00'],
    ['₱30,000 (₱20k SS + ₱10k MPF)', '₱3,000.00', '₱1,500.00', '₱30.00', '₱4,530.00'],
    ['₱35,000 (Maximum MSC)', '₱3,500.00', '₱1,750.00', '₱30.00', '₱5,280.00'],
  ],
  sourceLabel: 'Social Security System (SSS) — Pay Contributions & 2025 Schedule',
  sourceUrl: 'https://www.sss.gov.ph/pay-contribution/',
};

export const PHILHEALTH_TABLE: ToolContentTable = {
  caption: 'PhilHealth Direct Contributor Premium Schedule (5.00% Rate, Circular No. 2019-0009 & PA2025-0002)',
  headers: ['Monthly Basic Salary (MBS)', 'Premium Rate', 'Total Monthly Premium', 'Employee Share (2.5%)', 'Employer Share (2.5%)'],
  rows: [
    ['₱10,000.00 and below (Floor)', '5.00%', '₱500.00', '₱250.00', '₱250.00'],
    ['₱20,000.00', '5.00%', '₱1,000.00', '₱500.00', '₱500.00'],
    ['₱30,000.00', '5.00%', '₱1,500.00', '₱750.00', '₱750.00'],
    ['₱50,000.00', '5.00%', '₱2,500.00', '₱1,250.00', '₱1,250.00'],
    ['₱100,000.00 and above (Ceiling)', '5.00%', '₱5,000.00', '₱2,500.00', '₱2,500.00'],
  ],
  sourceLabel: 'PhilHealth — Official Contribution Table & CY 2025 Advisory',
  sourceUrl: 'https://www.philhealth.gov.ph/partners/employers/ContributionTable_v2.pdf',
};

export const PAGIBIG_TABLE: ToolContentTable = {
  caption: 'Pag-IBIG Fund Mandatory Savings Schedule (Circular No. 460 — ₱10,000 Max Fund Salary)',
  headers: ['Monthly Fund Salary (MFS)', 'Employee Rate', 'Employer Rate', 'Max Employee Share', 'Max Employer Share'],
  rows: [
    ['₱1,500 and below', '1%', '2%', '₱15.00', '₱30.00'],
    ['Over ₱1,500 – ₱9,999.99', '2%', '2%', 'Up to ₱199.99', 'Up to ₱199.99'],
    ['₱10,000 and above (Cap)', '2%', '2%', '₱200.00', '₱200.00'],
  ],
  sourceLabel: 'Pag-IBIG Fund (HDMF) — Official Portal (verify latest circulars)',
  sourceUrl: 'https://www.pagibigfund.gov.ph/',
};

export const THIRTEENTH_MONTH_TABLE: ToolContentTable = {
  caption: 'Philippine 13th Month Pay Rules (Presidential Decree No. 851 & DOLE Labor Advisory)',
  headers: ['Rule / Component', 'Requirement'],
  rows: [
    ['Formula', 'Total Basic Salary Earned During Calendar Year ÷ 12'],
    ['Eligibility', 'All rank-and-file private-sector employees who worked at least 1 month'],
    ['Release Deadline', 'On or before December 24 of each year (no exemption/deferment allowed)'],
    ['Included in Base', 'Basic salary only (excludes overtime, holiday premiums, allowances unless integrated)'],
    ['Tax Exemption Cap', 'Up to ₱90,000 combined with other bonuses under TRAIN Law (RA 10963)'],
  ],
  sourceLabel: 'Department of Labor and Employment (DOLE) — 13th Month Pay Guidelines',
  sourceUrl: 'https://dole.gov.ph/news/dole-clarifies-13th-month-pay-rules-ensures-workers-receive-rightful-benefits/',
};

export const OVERTIME_TABLE: ToolContentTable = {
  caption: 'Philippine Labor Code Overtime & Holiday Pay Reference Multipliers',
  headers: ['Work Day Type', 'Base Day Rate', 'Overtime Hourly Multiplier', 'Night Shift Diff (10 PM–6 AM)'],
  rows: [
    ['Ordinary Working Day', '100%', '125% of hourly rate', '+10% of hourly rate'],
    ['Rest Day / Special Non-Working Day', '130%', '169% (130% × 130%)', '+10% of applicable hourly rate'],
    ['Special Day Falling on Rest Day', '150%', '195% (150% × 130%)', '+10% of applicable hourly rate'],
    ['Regular Holiday', '200%', '260% (200% × 130%)', '+10% of applicable hourly rate'],
    ['Regular Holiday on Rest Day', '260%', '338% (260% × 130%)', '+10% of applicable hourly rate'],
  ],
  sourceLabel: 'DOLE Bureau of Working Conditions — Handbook on Workers’ Statutory Monetary Benefits',
  sourceUrl: 'https://bwc.dole.gov.ph/',
};

export const PH_ID_PHOTO_TABLE: ToolContentTable = {
  caption: 'Common Philippine ID & Passport Photo Specifications (at 300 DPI)',
  headers: ['Requirement / Use Case', 'Physical Size', 'Pixels (300 DPI)', 'Background', 'Key Notes'],
  rows: [
    ['PRC Online (LERIS)', '2 × 2 inches (51 × 51 mm)', '600 × 600 px', 'Plain white', 'Taken within 6 months; decent collared attire'],
    ['Standard 1×1 ID', '1 × 1 inch (25.4 × 25.4 mm)', '300 × 300 px', 'Plain white', 'Common for school, company, and local forms'],
    ['Passport / Schengen (35×45 mm)', '35 × 45 mm', '413 × 531 px', 'Plain white', 'Neutral expression, ears visible, no eyeglasses'],
    ['US Visa (2×2 in)', '2 × 2 inches (51 × 51 mm)', '600 × 600 px', 'Plain white', 'Head height 25–35 mm; taken within 6 months'],
  ],
  sourceLabel: 'Professional Regulation Commission (PRC) — Online Services FAQ',
  sourceUrl: 'https://www.prc.gov.ph/frequently-asked-questions-prc-online-services',
};

export const PH_GWA_SCALE_TABLE: ToolContentTable = {
  caption: 'Common Philippine University Grading Scales (1.0–5.0 vs. 4.0 Equivalent)',
  headers: ['1.0–5.0 Scale (UP/UST/PUP)', 'Percentage Equivalent', '4.0 Scale (DLSU/ADMU)', 'Typical Standing'],
  rows: [
    ['1.00 – 1.25', '96% – 100%', '4.00', 'Summa Cum Laude range (varies by university)'],
    ['1.26 – 1.45', '92% – 95%', '3.50 – 3.79', 'Magna Cum Laude range'],
    ['1.46 – 1.75', '88% – 91%', '3.00 – 3.49', 'Cum Laude / Dean’s List range'],
    ['1.76 – 2.50', '80% – 87%', '2.00 – 2.99', 'Good Standing'],
    ['2.75 – 3.00', '75% – 79%', '1.00 – 1.50', 'Passing'],
    ['5.00', 'Below 75%', '0.00', 'Failing'],
  ],
};

export const PDF_PAPER_SIZES_TABLE: ToolContentTable = {
  caption: 'Standard Document & Print Paper Sizes Used in Philippine Offices & Schools',
  headers: ['Paper Name', 'Inches', 'Millimeters', 'Pixels at 300 DPI'],
  rows: [
    ['Short Bond (US Letter)', '8.5 × 11 in', '215.9 × 279.4 mm', '2550 × 3300 px'],
    ['A4 (ISO Standard)', '8.27 × 11.69 in', '210 × 297 mm', '2480 × 3508 px'],
    ['Long Bond / Folio (PH Legal)', '8.5 × 13 in', '215.9 × 330.2 mm', '2550 × 3900 px'],
    ['US Legal', '8.5 × 14 in', '215.9 × 355.6 mm', '2550 × 4200 px'],
  ],
};

export const APA_CITATION_TABLE: ToolContentTable = {
  caption: 'APA 7th Edition Reference List Quick Templates',
  headers: ['Source Type', 'APA 7th Edition Format'],
  rows: [
    ['Journal Article (with DOI)', 'Author, A. A. (Year). Title of article. Journal Name, Volume(Issue), pages. https://doi.org/xxxx'],
    ['Book', 'Author, A. A. (Year). Title of work: Capital letter also for subtitle. Publisher.'],
    ['Webpage / Government Report', 'Organization Name. (Year, Month Day). Page title. Site Name. https://url'],
    ['Thesis / Dissertation', 'Author, A. A. (Year). Title of thesis [Unpublished master’s thesis]. University Name.'],
  ],
};

export const APPLIANCE_WATTAGE_TABLE: ToolContentTable = {
  caption: 'Typical Philippine Household Appliance Wattage Reference (for Cost Estimates)',
  headers: ['Appliance', 'Typical Wattage', '8 Hours / Day (kWh)', 'Est. Monthly (30d @ ₱12/kWh)'],
  rows: [
    ['Stand Electric Fan (16")', '55 – 65 W', '0.48 kWh', '~₱173'],
    ['1.0 HP Inverter Aircon (avg draw)', '550 – 850 W', '5.60 kWh', '~₱2,016'],
    ['1.5 HP Non-Inverter Aircon', '1,200 – 1,500 W', '10.80 kWh', '~₱3,888'],
    ['Inverter Refrigerator (24h duty cycle)', '60 – 100 W avg', '1.92 kWh / 24h', '~₱691'],
    ['Induction Cooker (1 hr/day)', '1,500 – 2,000 W', '1.75 kWh / 1h', '~₱630'],
  ],
};
