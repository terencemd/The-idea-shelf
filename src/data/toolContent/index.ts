import { ALL_TOOLS, TOOL_CATEGORIES } from '../tools.ts';
import { SEO_GUIDES } from '../seoGuides.ts';
import type { ToolCategoryId, ToolDefinition } from '../../lib/types.ts';
import type {
  CategorySeoContent,
  ToolContentExample,
  ToolContentFaq,
  ToolContentTable,
  ToolRichContent,
} from './types.ts';
import { FINANCE_CONTENT_OVERRIDES } from './overridesFinance.ts';
import { CORE_CONTENT_OVERRIDES } from './overridesCore.ts';
import {
  APA_CITATION_TABLE,
  APPLIANCE_WATTAGE_TABLE,
  BIR_TRAIN_TABLE,
  PDF_PAPER_SIZES_TABLE,
  PH_ID_PHOTO_TABLE,
} from './verifiedTables.ts';

export type {
  CategorySeoContent,
  ToolContentExample,
  ToolContentFaq,
  ToolContentTable,
  ToolRichContent,
};

const ALL_OVERRIDES: Record<string, ToolRichContent> = {
  ...FINANCE_CONTENT_OVERRIDES,
  ...CORE_CONTENT_OVERRIDES,
};

const CATEGORY_DEFAULTS: Record<
  ToolCategoryId,
  {
    audience: string;
    contextNote: string;
    privacyNote: string;
    actionVerb: string;
    keyDetail: string;
    table?: ToolContentTable;
    exampleBuilder: (tool: ToolDefinition) => ToolContentExample;
  }
> = {
  finance: {
    audience: 'Philippine employees, freelancers, HR staff, and household budgeters',
    contextNote:
      'Calculations use Philippine Peso (PHP) formatting and deterministic formulas so you can double-check payslips, loan offers, savings projections, and statutory deductions before making financial decisions.',
    privacyNote:
      'All financial figures you enter stay in your browser—no payslips, bank numbers, or personal income data are saved on our servers.',
    actionVerb: 'Calculate',
    keyDetail: '2026 PH Calculator',
    table: BIR_TRAIN_TABLE,
    exampleBuilder: (tool) => ({
      title: `Worked Example: Using ${tool.name} with Philippine Peso Figures`,
      scenario: `A salaried employee or freelancer in Metro Manila uses ${tool.name} to verify monthly PHP figures before budgeting or signing an agreement.`,
      inputs: [
        { label: 'Currency & Region', value: 'Philippine Peso (PHP) · Philippines' },
        { label: 'Sample Principal / Monthly Base', value: '₱30,000.00' },
        { label: 'Output Format', value: tool.outputFormat },
      ],
      resultSummary: `Generates an itemized PHP breakdown instantly in your browser so you can compare scenarios and verify exact totals.`,
    }),
  },
  academic: {
    audience: 'Philippine college students, medical clerks, graduate researchers, and thesis advisers',
    contextNote:
      'Designed around common Philippine university workflows—thesis defense prep, APA 7th citations, Crossref DOI checks, biostatistics, and board-exam active recall.',
    privacyNote:
      'Draft manuscripts and study notes are processed strictly for your current run and are never published or shared with third-party repositories.',
    actionVerb: 'Use',
    keyDetail: 'PH Study & Research Tool',
    table: APA_CITATION_TABLE,
    exampleBuilder: (tool) => ({
      title: `Worked Example: ${tool.name} for a Philippine College Thesis`,
      scenario: `A graduating student preparing a chapter draft runs ${tool.name} before submitting to their thesis adviser.`,
      inputs: [
        { label: 'Academic Context', value: 'Undergraduate / Graduate Thesis or Review' },
        { label: 'Output Format', value: tool.outputFormat },
        { label: 'Processing Mode', value: tool.processingMethod === 'ai' ? 'AI-assisted review' : 'Deterministic browser engine' },
      ],
      resultSummary: `Produces structured, copy-ready ${tool.outputFormat} output tailored for academic submission and revision checklists.`,
    }),
  },
  pdf: {
    audience: 'Philippine job applicants, PRC examinees, office staff, accountants, and students',
    contextNote:
      'Handles standard Short Bond (8.5×11 in), A4, and Long Bond/Folio (8.5×13 in) documents commonly required by Philippine government agencies, banks, and schools.',
    privacyNote:
      'Document processing runs locally in your browser wherever supported so confidential IDs, transcripts, and signed contracts remain private on your device.',
    actionVerb: 'Run',
    keyDetail: 'Private Browser PDF Tool',
    table: PDF_PAPER_SIZES_TABLE,
    exampleBuilder: (tool) => ({
      title: `Worked Example: Processing a Multi-Page Document with ${tool.name}`,
      scenario: `An office coordinator prepares a 6-page A4/Long Bond PDF packet for email or government portal submission.`,
      inputs: [
        { label: 'Input Document', value: '6-page A4 / Short Bond PDF (2.4 MB)' },
        { label: 'Output Format', value: tool.outputFormat },
        { label: 'Privacy', value: 'Processed locally without permanent server storage' },
      ],
      resultSummary: `Delivers a clean, watermark-free ${tool.outputFormat} ready for immediate upload, printing, or archiving.`,
    }),
  },
  image: {
    audience: 'PRC/DFA applicants, online sellers (Shopee/Lazada), students, and office professionals',
    contextNote:
      'Supports crisp 300 DPI print layouts and lightweight web-ready image exports suitable for Philippine government upload portals, e-commerce listings, and slide decks.',
    privacyNote:
      'Client-side image canvas processing keeps personal portraits, IDs, and product photos on your own device without permanent cloud retention.',
    actionVerb: 'Edit',
    keyDetail: '300 DPI & Web Image Tool',
    table: PH_ID_PHOTO_TABLE,
    exampleBuilder: (tool) => ({
      title: `Worked Example: Preparing a Photo with ${tool.name}`,
      scenario: `A user formats a smartphone photo (3024×4032 px JPG) for an online portal or Shopee/Lazada listing.`,
      inputs: [
        { label: 'Source Photo', value: 'High-resolution JPG/PNG from phone or camera' },
        { label: 'Target Output', value: tool.outputFormat },
        { label: 'Quality Standard', value: 'Crisp edges, clean dimensions, portal-ready size' },
      ],
      resultSummary: `Outputs an optimized ${tool.outputFormat} file ready for portal upload, printing, or web publishing.`,
    }),
  },
  business: {
    audience: 'Philippine SME owners, clinic managers, HR/payroll clerks, freelancers, and job seekers',
    contextNote:
      'Built for real Philippine business workflows—quotations, invoices in PHP, payroll checks, ATS resume screening, and authorization or resignation letters.',
    privacyNote:
      'Business figures, employee records, and client details stay private in your browser session and are never shared with external directories.',
    actionVerb: 'Generate',
    keyDetail: 'PH Business & HR Tool',
    exampleBuilder: (tool) => ({
      title: `Worked Example: ${tool.name} for a Philippine Small Business`,
      scenario: `A clinic or small-business manager in the Philippines uses ${tool.name} to prepare clean documentation in minutes.`,
      inputs: [
        { label: 'Business Context', value: 'Philippine SME / Clinic / Freelance Practice' },
        { label: 'Currency / Standard', value: 'PHP · Standard PH business format' },
        { label: 'Output Format', value: tool.outputFormat },
      ],
      resultSummary: `Generates clean, ready-to-print or copy-ready ${tool.outputFormat} output tailored for local clients and HR records.`,
    }),
  },
  writing: {
    audience: 'Filipino professionals, students, BPO teams, freelancers, and everyday communicators',
    contextNote:
      'Supports clear Philippine English, natural Filipino/Tagalog, and workplace-ready tone adjustments for emails, official letters, reports, and academic essays.',
    privacyNote:
      'Text you paste is processed strictly to generate your requested output and is never published or reused to train public datasets on our site.',
    actionVerb: 'Write & Refine',
    keyDetail: 'PH English & Filipino Tool',
    exampleBuilder: (tool) => ({
      title: `Worked Example: Polishing Workplace Copy with ${tool.name}`,
      scenario: `A professional or student pastes a rough 120-word draft into ${tool.name} to produce a clear, polite final version.`,
      inputs: [
        { label: 'Input Draft', value: '120-word email, paragraph, or Taglish message' },
        { label: 'Output Format', value: tool.outputFormat },
        { label: 'Language Style', value: 'Clear Philippine English / Natural Filipino' },
      ],
      resultSummary: `Returns a clean, immediately usable ${tool.outputFormat} version while preserving your intended meaning.`,
    }),
  },
  household: {
    audience: 'Philippine homeowners, condo/apartment tenants, dorm landlords, and families',
    contextNote:
      'Uses realistic Philippine units (kWh, cubic meters, sqm, liters, PHP) for Meralco/electric submeters, aircon cost checks, renovations, and everyday calculations.',
    privacyNote:
      'All calculations run instantly and privately inside your browser with zero sign-up required.',
    actionVerb: 'Calculate',
    keyDetail: 'PH Home & Utility Tool',
    table: APPLIANCE_WATTAGE_TABLE,
    exampleBuilder: (tool) => ({
      title: `Worked Example: Household Estimate with ${tool.name}`,
      scenario: `A homeowner or landlord in Metro Manila runs ${tool.name} to estimate monthly costs or material quantities in PHP.`,
      inputs: [
        { label: 'Region & Currency', value: 'Philippines (PHP / metric units)' },
        { label: 'Output Format', value: tool.outputFormat },
      ],
      resultSummary: `Computes an exact, transparent breakdown you can save, print, or share with family members or tenants.`,
    }),
  },
  design: {
    audience: 'Philippine small-business owners, teachers, event organizers, and content creators',
    contextNote:
      'Creates crisp, printable and social-ready assets—QR codes, barcodes, certificates, invitations, color palettes, and captions—without heavy desktop design software.',
    privacyNote:
      'Generated graphics and codes render directly in your browser so you can download clean assets immediately.',
    actionVerb: 'Create',
    keyDetail: 'Fast Online Design Utility',
    exampleBuilder: (tool) => ({
      title: `Worked Example: Producing an Asset with ${tool.name}`,
      scenario: `A shop owner, teacher, or creator uses ${tool.name} to produce a clean digital or printable asset in under two minutes.`,
      inputs: [
        { label: 'Use Case', value: 'Shop signage, event printout, or social post' },
        { label: 'Output Format', value: tool.outputFormat },
      ],
      resultSummary: `Produces a crisp ${tool.outputFormat} ready for immediate download, sharing, or printing.`,
    }),
  },
};

function trimMetaDescription(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= 160 && clean.length >= 140) return clean;
  if (clean.length > 160) {
    const cut = clean.slice(0, 157);
    const lastSpace = cut.lastIndexOf(' ');
    return `${(lastSpace > 120 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:\-–]+$/, '')}.`;
  }
  const suffix = ' Fast, accurate, browser-based utility built for the Philippines on The Idea Shelf.';
  const combined = `${clean.replace(/\.$/, '')}.${suffix}`;
  return combined.length <= 160 ? combined : `${combined.slice(0, 157).replace(/\s+\S*$/, '')}.`;
}

function getSiblingSlugs(tool: ToolDefinition): string[] {
  const explicit = (tool.relatedToolIds || [])
    .map((id) => ALL_TOOLS.find((t) => t.id === id))
    .filter((t): t is ToolDefinition => Boolean(t && t.slug !== tool.slug))
    .map((t) => t.slug);
  const sameCategory = ALL_TOOLS.filter(
    (t) => t.category === tool.category && t.slug !== tool.slug && !explicit.includes(t.slug),
  ).map((t) => t.slug);
  return [...explicit, ...sameCategory].slice(0, 5);
}

function buildToolContent(tool: ToolDefinition): ToolRichContent {
  if (ALL_OVERRIDES[tool.slug]) {
    return ALL_OVERRIDES[tool.slug];
  }

  const cat = CATEGORY_DEFAULTS[tool.category];
  const guide = SEO_GUIDES[tool.id] || SEO_GUIDES[tool.slug];
  const siblingSlugs = getSiblingSlugs(tool);
  const freeLabel = tool.permanentlyFree ? 'Free' : 'Online';

  const h1 = `${tool.name} — ${cat.keyDetail}`;
  const seoTitle =
    guide?.seoTitle || `${cat.actionVerb} with ${tool.name} — ${cat.keyDetail} | The Idea Shelf`;
  const metaDescription = trimMetaDescription(
    guide?.seoDescription ||
      `${tool.description} Built for ${cat.audience}. ${tool.permanentlyFree ? 'Permanently free in your browser.' : 'Start free in your browser.'}`,
  );

  const keywordPhrase = tool.keywords.slice(0, 4).join(', ');
  const processingDetail =
    tool.processingMethod === 'browser'
      ? `${tool.name} executes locally inside your browser using modern client-side JavaScript, HTML5 Canvas, or WebAssembly libraries. Because the core processing happens on your own device rather than on a remote queue, you get near-instant results with no upload wait times, no hidden file-size throttling for normal documents, and full privacy for sensitive records, IDs, or personal files.`
      : tool.processingMethod === 'formula'
        ? `${tool.name} uses deterministic, auditable mathematical formulas rather than probabilistic guesswork. Every figure is computed directly from the inputs you enter using transparent rules, so you can verify each intermediate step, adjust assumptions in real time, and reuse the same numbers for payslips, budgets, academic submissions, or client quotations.`
        : `${tool.name} combines structured prompts with controlled AI assistance designed specifically for Philippine English, natural Filipino, and local workplace standards. Before finalizing any output, you can review, edit, and copy the result directly in the workspace so you always retain editorial control over tone, facts, and formatting.`;

  const bestPracticesNote =
    tool.category === 'finance'
      ? `When preparing numbers for payroll, BIR filings, bank loans, or family budgeting in the Philippines, always double-check your base inputs—such as basic monthly salary versus de minimis allowances, effective contribution schedules, and billing cutoffs—so your estimates match your actual payslip or statement.`
      : tool.category === 'academic'
        ? `For university submissions, thesis defenses, or board exam review in the Philippines, always verify your department's specific style guide (such as APA 7th edition rules, university grading tables, or institutional IRB standards) alongside the output generated here.`
        : tool.category === 'pdf'
          ? `Before submitting PDFs to Philippine government portals (PRC LERIS, BIR eFPS, SSS, PhilHealth, Pag-IBIG, or university registrars), check the portal's maximum file size limit and confirm that every page opens cleanly and remains legible after compression or merging.`
          : tool.category === 'image'
            ? `Before printing at a local photo studio or uploading to online portals, confirm that your source photo is well-lit, sharp, and taken straight-on without heavy filters or shadows, then inspect the exported ${tool.outputFormat} file at 100% zoom.`
            : tool.category === 'business'
              ? `For freelancers, clinics, and Philippine SMEs, keeping consistent document numbering, accurate TIN/business details, and clear payment terms makes every ${tool.outputFormat} deliverable easier to reconcile during monthly bookkeeping and quarterly tax preparation.`
              : tool.category === 'writing'
                ? `To get the sharpest output, provide complete context—such as your recipient, desired formality, and key dates or figures—and read the final ${tool.outputFormat} draft aloud once to ensure names, numbers, and polite Philippine greetings read naturally.`
                : tool.category === 'household'
                  ? `Because Philippine utility rates, Meralco generation charges, and hardware store prices fluctuate across regions and seasons, enter the exact rate printed on your latest bill or supplier quote to get the most accurate PHP estimate for your household.`
                  : `To get crisp results for both digital sharing and physical printing, verify your text contrast, spelling, and dimensions before downloading your ${tool.outputFormat} file so it looks clean on smartphones, laptops, and A4 printouts alike.`;

  const intro: string[] = [
    `${tool.name} helps ${cat.audience} handle ${keywordPhrase || tool.name.toLowerCase()} tasks quickly, accurately, and without installing bulky desktop software or paying for bloated monthly subscriptions. ${tool.description} ${guide?.summary || ''} Whether you are completing a last-minute government portal requirement, preparing school or research work, or managing day-to-day operations in the Philippines, this workspace brings the exact controls you need into a single fast browser page.`.trim(),
    `${cat.contextNote} Every control in ${tool.name} is arranged in a clean, distraction-free layout that produces ready-to-use ${tool.outputFormat} output on desktop, tablet, or mobile browsers. You do not need to hunt through nested menus, install browser plugins, or deal with intrusive pop-ups—simply enter your details or drop your files, inspect the live result, adjust any parameter on the spot, and download or copy the finished output in seconds.`,
    `${processingDetail} ${bestPracticesNote}`,
    `${cat.privacyNote} ${
      tool.permanentlyFree
        ? `Best of all, ${tool.name} is permanently free on The Idea Shelf with no account wall, no watermark traps, and no recurring subscription—so you can bookmark this page and return whenever you need it for work, study, or personal errands.`
        : `You can try eligible tools with complimentary free uses before deciding if you ever need non-expiring pay-per-use credits via QR Ph or PayPal, keeping your costs predictable with zero monthly lock-in or surprise auto-renewals.`
    }${tool.statusNote ? ` ${tool.statusNote}` : ''}`,
  ];

  const steps: string[] =
    tool.instructions && tool.instructions.length >= 3
      ? tool.instructions
      : [
          `Open ${tool.name} directly in your browser—no software download required.`,
          `Enter your inputs, paste your text, or upload your source file into the workspace above.`,
          `Adjust any optional settings or format preferences to match your exact requirement.`,
          `Run the tool and review the generated ${tool.outputFormat} output carefully.`,
          `Copy, print, or download your finished result for immediate use.`,
        ];

  const existingFaqs: ToolContentFaq[] = (guide?.faqs || []).map((f) => ({
    question: f.question,
    answer: f.answer,
  }));
  const defaultFaqs: ToolContentFaq[] = [
    {
      question: `What does ${tool.name} do?`,
      answer: `${tool.description} It outputs ${tool.outputFormat} cleanly inside your web browser.`,
    },
    {
      question: `Is ${tool.name} free to use on The Idea Shelf?`,
      answer: tool.permanentlyFree
        ? `Yes. ${tool.name} is permanently free to use with no subscription or sign-up wall.`
        : `You can try eligible tools with complimentary free uses first; if you need higher volume, non-expiring credits start at ₱29 via QR Ph or PayPal.`,
    },
    {
      question: `Who is ${tool.name} built for?`,
      answer: `It is tailored for ${cat.audience} who need reliable ${tool.outputFormat} results without complex setup.`,
    },
    {
      question: `Is my data kept private when using ${tool.name}?`,
      answer: cat.privacyNote,
    },
    {
      question: `Does ${tool.name} work on mobile phones and tablets?`,
      answer: `Yes. ${tool.name} runs in any modern mobile or desktop browser (Chrome, Safari, Edge, or Firefox) without installing an app.`,
    },
  ];

  const mergedFaqs: ToolContentFaq[] = [...existingFaqs];
  for (const df of defaultFaqs) {
    if (mergedFaqs.length >= 5) break;
    if (!mergedFaqs.some((f) => f.question.toLowerCase() === df.question.toLowerCase())) {
      mergedFaqs.push(df);
    }
  }

  return {
    slug: tool.slug,
    h1,
    seoTitle: seoTitle.includes('| The Idea Shelf') ? seoTitle : `${seoTitle} | The Idea Shelf`,
    metaDescription,
    intro,
    steps,
    example: cat.exampleBuilder(tool),
    table: cat.table,
    faq: mergedFaqs.slice(0, 5),
    related: siblingSlugs,
  };
}

export const ALL_TOOL_CONTENT: Record<string, ToolRichContent> = Object.fromEntries(
  ALL_TOOLS.map((tool) => [tool.slug, buildToolContent(tool)]),
);

export function getToolRichContent(slugOrId: string): ToolRichContent | undefined {
  if (ALL_TOOL_CONTENT[slugOrId]) return ALL_TOOL_CONTENT[slugOrId];
  const tool = ALL_TOOLS.find((t) => t.id === slugOrId || t.slug === slugOrId);
  return tool ? ALL_TOOL_CONTENT[tool.slug] : undefined;
}

export const CATEGORY_SEO_CONTENT: Record<ToolCategoryId, CategorySeoContent> = {
  finance: {
    id: 'finance',
    name: 'Money & Finance',
    h1: 'Philippine Money, Salary, Tax & Loan Calculators (2026)',
    seoTitle: 'Calculate PH Salary, Tax, SSS, PhilHealth & Loans — 2026 Tools | The Idea Shelf',
    metaDescription:
      'Free Philippine finance calculators: 2026 salary take-home pay, BIR TRAIN tax, SSS 15%, PhilHealth 5%, Pag-IBIG ₱200 cap, 13th month pay, and loans.',
    intro: [
      'Explore 15 browser-based Philippine finance calculators built around real local statutory schedules—including the BIR TRAIN Law graduated tax table, the 2025–2026 SSS 15% contribution schedule (₱5,000–₱35,000 MSC), PhilHealth’s 5.00% premium table, Pag-IBIG Circular No. 460 (₱10,000 cap), and DOLE PD 851 13th month pay rules.',
      'Whether you are verifying a job offer, computing overtime and holiday premiums, comparing housing or car loan amortizations in PHP, or checking live foreign exchange rates, every calculator runs cleanly in your browser with transparent breakdowns.',
    ],
    siblingCategories: ['business', 'household', 'academic'],
  },
  academic: {
    id: 'academic',
    name: 'Academic & Research',
    h1: 'Philippine Student, Thesis & Academic Research Tools',
    seoTitle: 'Use Academic & Thesis Research Tools — GWA, APA, Plagiarism & Stats | The Idea Shelf',
    metaDescription:
      '14 academic tools for Philippine students and researchers: GWA calculator (1.0–5.0 & 4.0), APA 7th citations, Crossref checker, plagiarism & AI detection, and stats.',
    intro: [
      'Built for Philippine college students, medical clerks, graduate researchers, and faculty, our Academic & Research collection brings together 14 focused utilities—from Philippine GWA computation and APA 7th citations to live Crossref DOI verification, plagiarism & AI stylometry screening, sample size estimation, and biostatistics.',
      'Every browser-based academic tool works on laptops, tablets, and phones with zero software installs so you can draft, verify, and format research requirements faster.',
    ],
    siblingCategories: ['writing', 'pdf', 'finance'],
  },
  pdf: {
    id: 'pdf',
    name: 'PDF & Documents',
    h1: 'Online PDF Tools — Merge, Split, Compress, Sign & Convert Privately',
    seoTitle: 'Edit & Convert PDF Files Online — Merge, Split, Compress & Sign | The Idea Shelf',
    metaDescription:
      '15 browser-based PDF tools for Philippine offices and students: merge, split, compress, sign, watermark, rotate, and convert PDF, Word, Excel, and JPG files.',
    intro: [
      'Prepare clean PDF packets for PRC applications, HR onboarding, BIR submissions, and university portals without uploading sensitive IDs or contracts to unknown cloud servers. Our 15 PDF utilities handle Short Bond, A4, and Long Bond/Folio documents right in your browser.',
      'Combine multiple scans with Merge PDF, shrink oversized attachments with Compress PDF, extract specific pages with Split PDF, or add digital signatures and page numbers in seconds.',
    ],
    siblingCategories: ['image', 'business', 'academic'],
  },
  image: {
    id: 'image',
    name: 'Image & Photo',
    h1: 'Online Image & Philippine ID Picture Tools (300 DPI)',
    seoTitle: 'Edit Images & Make Philippine ID Pictures Online — 2x2, 1x1 & Compress | The Idea Shelf',
    metaDescription:
      '15 browser image tools: Philippine 2x2 PRC & 1x1 ID picture maker, passport photo formatter, background remover, image compressor, resizer, and OCR.',
    intro: [
      'Format compliant 2×2 PRC LERIS and 35×45 mm passport photos at 300 DPI, remove busy backgrounds, extract clean signatures onto transparent PNGs, compress photos for Shopee/Lazada or government portals, and convert image formats directly in your browser.',
      'Every image tool is optimized for fast client-side processing so personal portraits and product photos stay private on your device.',
    ],
    siblingCategories: ['pdf', 'design', 'business'],
  },
  business: {
    id: 'business',
    name: 'Business & Employment',
    h1: 'Philippine Business, HR, Payroll & Career Document Tools',
    seoTitle: 'Create PH Resumes, Invoices, Payslips & Payroll Calculations | The Idea Shelf',
    metaDescription:
      '15 tools for Philippine SMEs, clinics, HR teams, and job seekers: resume & ATS checker, PHP invoice/quotation makers, payslip & payroll calculators, and letters.',
    intro: [
      'Run day-to-day Philippine business and employment paperwork cleanly in one workspace. Create PHP invoices and quotations, generate employee payslips, compute profit margins and break-even points, or draft professional resumes, cover letters, resignation letters, and authorization letters.',
      'Pair these free and pay-per-use utilities with our BusinessShelf web apps (ShiftCraft, Rentfolio, MedLedger, and Payroll Pro) when your team needs persistent workspaces.',
    ],
    siblingCategories: ['finance', 'writing', 'pdf'],
  },
  writing: {
    id: 'writing',
    name: 'Writing & Translation',
    h1: 'English–Tagalog Translation, Grammar & Professional Writing Tools',
    seoTitle: 'Translate English to Tagalog & Polish Writing — PH Writing Tools | The Idea Shelf',
    metaDescription:
      '12 writing and translation tools for the Philippines: English-to-Tagalog, Taglish-to-Professional English, grammar checker, paraphraser, summarizer, and email writer.',
    intro: [
      'Write clear workplace emails, school essays, official letters, and natural Filipino translations in seconds. Our 12 Writing & Translation tools are tuned for Philippine English and natural Tagalog/Taglish workflows—helping you move smoothly from rough draft to polished final copy.',
      'Includes permanently free utilities like Word Counter and Text-to-Speech alongside AI-assisted translators, grammar checkers, and tone adjusters.',
    ],
    siblingCategories: ['academic', 'business', 'design'],
  },
  household: {
    id: 'household',
    name: 'Household & Everyday',
    h1: 'Philippine Household, Submeter, Aircon & Renovation Calculators',
    seoTitle: 'Calculate PH Submeter Bills, Aircon Cost & Home Projects | The Idea Shelf',
    metaDescription:
      '13 practical Philippine home tools: electricity & water submeter calculators, aircon kWh cost estimator, rental yield, paint & tile calculators, and converters.',
    intro: [
      'Manage everyday Philippine household and landlord math accurately—compute tenant electricity and water submeter shares from your Meralco or Maynilad/Manila Water bill, estimate inverter aircon monthly kWh costs, split group bills, or calculate paint, tile, and construction quantities before buying supplies.',
      'Every household calculator runs 100% locally in your browser with Philippine Peso and metric unit defaults.',
    ],
    siblingCategories: ['finance', 'business', 'design'],
  },
  design: {
    id: 'design',
    name: 'Design & Digital',
    h1: 'Online QR Code, Certificate, Palette & Creator Design Tools',
    seoTitle: 'Create QR Codes, Certificates, Palettes & Captions Online | The Idea Shelf',
    metaDescription:
      '12 fast browser design utilities: QR code & barcode generators, business card & certificate makers, color palettes, font pairing, and social caption tools.',
    intro: [
      'Generate crisp QR codes, product barcodes, event invitations, printable certificates, business cards, color palettes, and social media captions right in your browser—no expensive creative suite required.',
      'Ideal for Philippine small shops, teachers, event organizers, and independent creators who need clean downloadable assets fast.',
    ],
    siblingCategories: ['image', 'writing', 'business'],
  },
};

export function getCategorySeoContent(categoryId: string): CategorySeoContent | undefined {
  return CATEGORY_SEO_CONTENT[categoryId as ToolCategoryId];
}

export function getToolsForCategory(categoryId: ToolCategoryId): ToolDefinition[] {
  return ALL_TOOLS.filter((t) => t.category === categoryId);
}

export { TOOL_CATEGORIES };
