import type { ToolRichContent } from './types.ts';
import {
  APA_CITATION_TABLE,
  APPLIANCE_WATTAGE_TABLE,
  PDF_PAPER_SIZES_TABLE,
  PH_GWA_SCALE_TABLE,
  PH_ID_PHOTO_TABLE,
} from './verifiedTables.ts';

/**
 * Hand-authored flagship tool content modules across Academic, PDF, Image,
 * Business, Household, and Writing categories.
 */
export const CORE_CONTENT_OVERRIDES: Record<string, ToolRichContent> = {
  'id-picture-maker': {
    slug: 'id-picture-maker',
    h1: 'Make 2x2, 1x1 & Passport ID Pictures Online (PH Specs)',
    seoTitle: 'Make Philippine ID Pictures Online — 2x2 PRC, 1x1 & Passport | The Idea Shelf',
    metaDescription:
      'Create 2x2 PRC, 1x1, and 35x45 mm passport ID photos with plain white background and printable A4 sheets at 300 DPI. Processed privately in your browser.',
    intro: [
      'Getting a compliant ID picture in the Philippines—whether for PRC Online Services (LERIS) board exam registration, passport renewal, NBI clearance, job applications, or school enrollment—should not require a trip to a mall photo studio every time you need a fresh copy. This ID Picture Maker lets you crop, align, brighten, and format any clear portrait photo into exact Philippine standard dimensions directly in your browser.',
      'For PRC Online Services (LERIS), the Professional Regulation Commission requires a 2×2 inch photo on a plain white background, taken within the last six months, wearing decent attire with a collar. Standard 1×1 inch photos (300×300 px at 300 DPI) are widely used for school and company forms, while 35×45 mm (413×531 px at 300 DPI) matches international passport and Schengen visa dimensions. Because everything processes locally on your device, your portrait is never stored permanently on external servers.',
      'After aligning your face and shoulders inside the guide frame, you can download either a single high-resolution digital file for online portal uploads or a ready-to-print A4 photo sheet laid out at 300 DPI—so you can print crisp copies on glossy photo paper at home or at any local print shop for a fraction of studio prices.',
      'To avoid common portal rejections on PRC LERIS, DFA passport appointments, or corporate HR systems, start with a sharp, eye-level smartphone photo taken in even daylight facing a window rather than standing directly under an overhead ceiling bulb that casts chin shadows. Keep a neutral expression with both ears visible, avoid eyeglasses that reflect light, and leave enough headroom above your hair so the crop guide keeps your face properly proportioned. When printing your exported A4 sheet at a local print shop or on a home inkjet printer, always select "100% / Actual Size" instead of "Fit to Page" so your 2×2 inch, 1×1 inch, and 35×45 mm prints measure accurately down to the millimeter.',
    ],
    steps: [
      'Upload a well-lit front-facing photo taken against a plain wall (avoid harsh shadows or busy backgrounds).',
      'Select your target size preset: 2×2 inch (PRC/US Visa), 1×1 inch (School/Local ID), or 35×45 mm (Passport).',
      'Center your eyes and head height inside the framing guide and switch the background to plain white if needed.',
      'Preview both the single digital upload photo (600×600 px for 2×2 at 300 DPI) and the multi-copy printable A4 sheet.',
      'Download the finished PNG/JPG and upload to your portal or print at 100% scale (no "Fit to Page" shrinking).',
    ],
    example: {
      title: 'Worked Example: PRC LERIS 2×2 Photo + Printable A4 Sheet',
      scenario: 'A nursing or medical graduate needs a 2×2 digital photo for PRC LERIS plus printed copies for documentary submission.',
      inputs: [
        { label: 'Target Size', value: '2 × 2 inches (51 × 51 mm)' },
        { label: 'Export Resolution', value: '600 × 600 px at 300 DPI' },
        { label: 'Background & Attire', value: 'Plain white background, collared attire' },
        { label: 'A4 Sheet Yield (210 × 297 mm)', value: '12 copies (3 columns × 4 rows with cut guides)' },
      ],
      resultSummary:
        'Outputs one 600×600 px digital file ready for PRC LERIS upload plus a 300 DPI A4 print sheet holding 12 crisp 2×2 photos.',
    },
    table: PH_ID_PHOTO_TABLE,
    faq: [
      {
        question: 'What are the official PRC LERIS online photo requirements?',
        answer:
          'Per PRC Online Services FAQs, the uploaded photo must be 2×2 inches in size, have a plain white background, be taken no more than 6 months prior to uploading, and show the applicant in decent attire with a collar.',
      },
      {
        question: 'What pixel size should a 2×2 ID picture be at 300 DPI?',
        answer:
          'At standard 300 DPI print quality, a 2×2 inch ID picture is 600 × 600 pixels, and a 1×1 inch ID picture is 300 × 300 pixels.',
      },
      {
        question: 'How many 2×2 photos fit on one A4 sheet at 300 DPI?',
        answer:
          'An A4 sheet (8.27 × 11.69 inches) comfortably fits 12 to 15 copies of 2×2 inch photos depending on cutting margins. Always print at 100% Actual Size so dimensions stay exact.',
      },
      {
        question: 'Are my uploaded portrait photos saved on your server?',
        answer:
          'No. Photo cropping, framing, and printable sheet generation run locally inside your web browser.',
      },
      {
        question: 'Why do government portals reject ID photos?',
        answer:
          'The most common rejection reasons are off-white or shadowed backgrounds, wearing sleeveless/collarless tops for PRC, eyeglasses glare, cropped ears or forehead, and low-resolution screenshots.',
      },
    ],
    related: [
      'passport-photo-formatter',
      'background-remover',
      'image-compressor',
      'image-resizer',
      'signature-extractor',
    ],
  },

  'philippine-gwa-calculator': {
    slug: 'philippine-gwa-calculator',
    h1: 'Calculate Philippine College GWA (1.0–5.0 & 4.0 Scales)',
    seoTitle: 'Calculate Philippine GWA Online — 1.0–5.0 & 4.0 Scales | The Idea Shelf',
    metaDescription:
      'Compute your exact Philippine college General Weighted Average (GWA) across 1.0–5.0 and 4.0 grading scales, check Dean’s List & Latin honors. Free online.',
    intro: [
      'Your General Weighted Average (GWA) determines Dean’s List eligibility, scholarship retention (such as DOST, CHED, or university entrance grants), Latin honors qualification, and medical or law school admissions across the Philippines. Unlike a simple arithmetic average, GWA weights every subject grade by its corresponding academic credit units—meaning a 5-unit Anatomy or Calculus course carries far more weight than a 2-unit elective.',
      'Philippine universities use two main grading systems: the 1.00–5.00 inverted scale (used by UP, UST, PUP, FEU, UE, and most state universities, where 1.00 is the highest grade and 3.00 is passing) and the 4.00 scale (used by DLSU, Ateneo, and Mapúa, where 4.00 is the highest). Some schools also exclude NSTP and PE units from GWA computation while others include them.',
      'This Philippine GWA Calculator lets you add all your subjects and credit units, toggle exclusions for non-credited courses like NSTP, and instantly see your exact weighted average alongside typical Latin honors and Dean’s List thresholds—100% free and private in your browser.',
      'Students often get caught off guard when planning semester targets because a single 5-unit laboratory or major course moves your GWA far more than two 2-unit electives combined. Before finals week or enrollment advising, you can plug in your confirmed midterm standings alongside projected final grades to see the exact grade you need in each remaining subject to maintain your DOST, CHED, or university scholarship cutoff. Because different registrars apply distinct rounding rules—some truncate at four decimal places while others round to two—and enforce residency or no-failing-grade clauses for Latin honors, treat your computed GWA here as an exact mathematical check and verify final honors eligibility against your school’s official student manual. You can also save your breakdown or print it for advising meetings with your college secretary.',
    ],
    steps: [
      'Select your university’s grading scale (1.0–5.0 Philippine scale or 4.0 GPA scale).',
      'Enter each subject’s final grade and its credit unit weight (e.g., 3 units, 5 units).',
      'Exclude non-computed subjects such as NSTP or PE if your registrar’s handbook excludes them from GWA.',
      'View your total units, total weighted grade points, and exact General Weighted Average.',
      'Compare your GWA against your university’s Dean’s List or Latin honors cutoff.',
    ],
    example: {
      title: 'Worked Example: 15-Unit Semester on the 1.00–5.00 Scale',
      scenario: 'A college student completes four subjects totaling 15 academic units (excluding NSTP).',
      inputs: [
        { label: 'Major Subject 1 (5 units × 1.25)', value: '6.25 grade points' },
        { label: 'Major Subject 2 (4 units × 1.50)', value: '6.00 grade points' },
        { label: 'Core Lecture (3 units × 1.75)', value: '5.25 grade points' },
        { label: 'General Ed (3 units × 1.25)', value: '3.75 grade points' },
      ],
      resultSummary:
        'Total Grade Points (21.25) ÷ Total Units (15) = 1.4167 GWA (typically within Magna Cum Laude / Dean’s List range).',
    },
    table: PH_GWA_SCALE_TABLE,
    faq: [
      {
        question: 'How is GWA calculated in Philippine universities?',
        answer:
          'Multiply each subject’s final grade by its credit units to get weighted grade points, sum all weighted grade points, and divide by the total number of credited units.',
      },
      {
        question: 'Are PE and NSTP included in the GWA calculation?',
        answer:
          'Most Philippine universities (including UP and many state universities) exclude NSTP and PE from GWA computation, though some private colleges include PE. Always check your student handbook or registrar’s policy.',
      },
      {
        question: 'What GWA is needed for Cum Laude, Magna, and Summa Cum Laude?',
        answer:
          'On the 1.00–5.00 scale, common benchmarks are 1.75 or better for Cum Laude, 1.45 or better for Magna Cum Laude, and 1.20 or better for Summa Cum Laude (with no failing/dropped grade disqualifications, depending on university rules).',
      },
      {
        question: 'Can I convert a 1.00–5.00 GWA to a 4.00 GPA scale?',
        answer:
          'Yes, you can estimate an equivalent using the reference table above, though foreign universities and scholarship boards (like WES or Fulbright) apply their own official transcript evaluation tables.',
      },
      {
        question: 'Is my grade data stored anywhere when I use this calculator?',
        answer:
          'No. All subject entries and GWA calculations run locally in your browser.',
      },
    ],
    related: [
      'apa-citation-generator',
      'plagiarism-screening',
      'ai-writing-detection',
      'research-statistics-calculator',
      'sample-size-calculator',
    ],
  },

  'electricity-submeter-calculator': {
    slug: 'electricity-submeter-calculator',
    h1: 'Compute Tenant Electricity Submeter Bill (Philippines)',
    seoTitle: 'Compute Electricity Submeter Bill — PH Tenant kWh Split | The Idea Shelf',
    metaDescription:
      'Compute fair electricity submeter charges for apartments, dorms, and commercial tenants in the Philippines using actual Meralco or utility peso-per-kWh rates.',
    intro: [
      'For apartment owners, dormitory operators, bedspace landlords, and commercial lessors across the Philippines, computing monthly tenant electricity from a submeter is the fastest way to prevent billing disputes. Instead of guessing a flat rate, you calculate the exact effective peso-per-kWh rate directly from your main utility bill (such as Meralco, VECO, or your provincial electric cooperative) and multiply it by each tenant’s actual kilowatt-hour usage.',
      'The formula is transparent and easy for tenants to verify: subtract the previous month’s submeter reading from the current month’s reading to get exact kWh consumed, then multiply by the effective rate (Main Bill Total Peso Amount ÷ Main Bill Total kWh Consumed). Providing a clear itemized breakdown—showing previous reading, current reading, kWh used, rate per kWh, and total due—builds trust and speeds up monthly collections.',
      'This free Electricity Submeter Calculator runs right in your browser so you can compute single or multiple tenant bills in seconds and copy a clean summary for Viber, Messenger, or printed monthly statements.',
      'In Philippine apartments, boarding houses, and condo subleases, most misunderstandings happen when tenants see only a final peso amount without seeing how the kWh rate was derived. Because Meralco and provincial electric cooperative generation charges fluctuate every billing cycle, dividing the current month’s Total Amount Due (excluding past-due arrears) by the current month’s Total kWh Consumed gives every tenant a verifiable, apples-to-apples peso-per-kWh rate. Pairing that rate with a quick reference check of common Philippine appliances—such as a 1.0 HP inverter aircon, induction cooker, electric kettle, or refrigerator—also helps tenants understand why their bill rose during hot summer months like April and May, keeping landlord-tenant relationships smooth and transparent.',
    ],
    steps: [
      'Take a photo of the tenant’s electric submeter on your monthly billing date and note the current kWh reading.',
      'Enter the previous month’s kWh reading and the current month’s kWh reading.',
      'Enter either your effective peso-per-kWh rate (Total Main Bill ÷ Total Main kWh) or your lease’s agreed submeter rate.',
      'Review the computed kWh consumption and exact peso amount due, then copy or print the breakdown for your tenant.',
    ],
    example: {
      title: 'Worked Example: Apartment Tenant Submeter Bill (Meralco-Style Rate)',
      scenario: 'A landlord’s main Meralco bill totals ₱7,680.00 for 640 kWh (effective rate: ₱12.00/kWh). Unit 2B’s submeter moved from 1,420 kWh to 1,565 kWh.',
      inputs: [
        { label: 'Previous Submeter Reading', value: '1,420 kWh' },
        { label: 'Current Submeter Reading', value: '1,565 kWh' },
        { label: 'Tenant Consumption (1,565 − 1,420)', value: '145 kWh' },
        { label: 'Effective Rate (₱7,680 ÷ 640 kWh)', value: '₱12.00 / kWh' },
      ],
      resultSummary: 'Unit 2B Electricity Charge: 145 kWh × ₱12.00 = ₱1,740.00.',
    },
    table: APPLIANCE_WATTAGE_TABLE,
    faq: [
      {
        question: 'How do I compute the exact peso-per-kWh rate from a Meralco bill?',
        answer:
          'Divide the Total Amount Due on your current electricity bill (excluding any previous unpaid balance or late fees) by the Total kWh Consumption shown on the same bill.',
      },
      {
        question: 'What if the sum of all tenant submeters is slightly lower than the main meter?',
        answer:
          'The difference usually comes from common-area lighting, water pumps, hallways, or minor submeter tolerance. Landlords typically cover common areas in association dues or split the common-area kWh transparently as stated in the lease.',
      },
      {
        question: 'How should I document submeter readings to avoid tenant disputes?',
        answer:
          'Take a timestamped smartphone photo of each submeter on the same day every month and share the previous reading, current reading, kWh used, and copy of the main utility bill rate with your tenant.',
      },
      {
        question: 'Does this calculator work for VECO, Davao Light, and provincial cooperatives?',
        answer:
          'Yes. Because you enter your own effective peso-per-kWh rate from your local electric bill, it works for Meralco, Visayan Electric, Davao Light, and all Philippine electric cooperatives.',
      },
      {
        question: 'Can I manage multiple units, water submeters, and rent ledgers together?',
        answer:
          'Yes—check out Rentfolio in our Digital Store for multi-unit tenant directories, lease tracking, and printable combined rent + electricity + water statements.',
      },
    ],
    related: [
      'water-submeter-calculator',
      'aircon-consumption-calculator',
      'appliance-electricity-calculator',
      'rental-yield-calculator',
      'bill-splitter',
    ],
  },

  'merge-pdf': {
    slug: 'merge-pdf',
    h1: 'Merge PDF Files Online — Combine Documents Privately in Browser',
    seoTitle: 'Merge PDF Files Online — Fast & Private Browser Tool | The Idea Shelf',
    metaDescription:
      'Combine multiple PDF documents into one clean file directly in your browser. Ideal for PRC/HR packets, receipts, and school requirements with local privacy.',
    intro: [
      'Submitting documentary requirements in the Philippines almost always means combining several separate PDFs—such as a Transcript of Records, PSA birth certificate, valid IDs, signed application forms, or BIR 2307 certificates—into one single PDF file before uploading to a government portal, HR email, or university LMS. This Merge PDF tool combines multiple PDF files into one neatly ordered document directly inside your browser.',
      'Unlike cloud PDF sites that upload your sensitive IDs, medical records, or financial statements to unknown third-party servers, our Merge PDF utility uses client-side PDF assembly (`pdf-lib`) so your files stay on your own computer or phone from start to finish. You can drag to reorder files before merging so cover sheets, forms, and supporting receipts appear in the exact sequence requested.',
      'Output pages retain their original vector text, signatures, and page sizes (Short Bond, A4, or Long Bond/Folio) without adding watermarks or degrading readability. If your merged file exceeds a portal’s file-size limit, you can run it through our Compress PDF tool immediately afterward.',
      'This workflow is especially practical for Filipino medical graduates compiling hospital residency packets, freelancers assembling monthly BIR 2307 withholding certificates and official receipts for their accountant, and students merging separate Word-to-PDF chapters with scanned approval sheets. Because you can inspect the exact file order before clicking Merge PDF, you avoid the common frustration of submitting upside-down or out-of-sequence attachments. Once merged, download the single clean PDF, rename it with your surname and document type (for example, DelaCruz_PRC_Requirements.pdf), and verify the final file size against your target portal or email limit. You can also combine mixed Short Bond, A4, and Long Bond pages seamlessly in one pass without cropping margins.',
    ],
    steps: [
      'Click Upload or drag two or more PDF files from your device into the workspace.',
      'Reorder the files in the exact page sequence you want (for example, application form first, supporting IDs last).',
      'Verify the page count and filename of each document.',
      'Click Merge PDF to assemble the combined file locally in your browser.',
      'Download the merged PDF and check that all pages open cleanly before submitting.',
    ],
    example: {
      title: 'Worked Example: Combining a 4-File Job or PRC Application Packet',
      scenario: 'An applicant needs to email one unified PDF containing a Resume (2 pages), TOR (3 pages), PRC License scan (1 page), and NBI Clearance (1 page).',
      inputs: [
        { label: 'Input Files', value: '4 separate PDFs (total 7 pages, 2.8 MB)' },
        { label: 'Order', value: 'Resume → PRC License → TOR → NBI Clearance' },
        { label: 'Processing Mode', value: '100% browser-local (zero server upload)' },
      ],
      resultSummary: 'Single 7-page merged PDF preserving crisp text and original page dimensions, ready for portal upload.',
    },
    table: PDF_PAPER_SIZES_TABLE,
    faq: [
      {
        question: 'Are my confidential PDF files uploaded to a server when merging?',
        answer:
          'No. Merging is performed locally inside your web browser using client-side PDF processing, keeping personal IDs, medical records, and financial files private.',
      },
      {
        question: 'Can I combine PDFs with different paper sizes (A4 and Long Bond)?',
        answer:
          'Yes. Each page keeps its original dimensions and orientation inside the merged PDF so tables and scanned documents are not distorted.',
      },
      {
        question: 'Does merging PDFs add any watermark or reduce text sharpness?',
        answer:
          'No. Original text remains selectable and crisp, and no branding watermark is added to your output file.',
      },
      {
        question: 'What if the merged PDF is too large for an email or portal upload limit?',
        answer:
          'Use our Compress PDF tool right after merging to reduce file size while keeping text and signatures legible.',
      },
      {
        question: 'Can I merge password-protected PDFs?',
        answer:
          'Encrypted PDFs that restrict modification must first be unlocked with their owner password before they can be merged.',
      },
    ],
    related: ['split-pdf', 'compress-pdf', 'organize-pdf', 'jpg-to-pdf', 'sign-pdf'],
  },

  'apa-citation-generator': {
    slug: 'apa-citation-generator',
    h1: 'Generate APA 7th Edition Citations Online (Free)',
    seoTitle: 'Generate APA 7th Edition Citations — Books, Journals & Websites | The Idea Shelf',
    metaDescription:
      'Create accurate APA 7th edition reference list entries and in-text citations for journals, books, websites, and theses in seconds. Free for PH students.',
    intro: [
      'Formatting a clean Reference list in APA 7th Edition is one of the most time-consuming steps of finishing a Philippine college thesis, medical research paper, or literature review. Small punctuation details—hanging indents, sentence case for article titles, italicized journal names, and full `https://doi.org/` links—often trigger revisions from thesis advisers and journal reviewers.',
      'This APA Citation Generator formats books, peer-reviewed journal articles, websites, government reports (such as DOH, PSA, or DOLE publications), and unpublished theses into clean APA 7th Edition reference entries alongside matching parenthetical and narrative in-text citations. You can copy each citation directly into Microsoft Word or Google Docs.',
      'Pair this tool with our Reference Checker (which verifies real DOIs against the official Crossref bibliographic registry) to make sure every cited paper exists and has accurate author, year, and title metadata before submitting your manuscript.',
      'Formatting consistency matters just as much as content accuracy when submitting manuscripts to Philippine universities, hospital research committees, or peer-reviewed journals. Common APA 7th pitfalls include leaving ALL CAPS titles copied from database search bars, forgetting the ampersand (&) before the final author inside parenthetical citations while using the word "and" in narrative sentences, and omitting italicization on journal volume numbers. For multi-author clinical studies with three or more researchers, APA 7th also requires shortening the in-text citation to the first author followed by "et al." from the very first mention, while listing up to twenty authors in the final Reference list. By generating every entry through a standardized APA 7th template here and then applying a clean 0.5-inch hanging indent in Word or Google Docs, you save hours of tedious manual proofreading before your defense or journal deadline.',
    ],
    steps: [
      'Select your source type: Journal Article, Book, Website / Government Page, or Thesis.',
      'Enter the author name(s), publication year, title, publisher or journal name, volume/issue, pages, and DOI or URL.',
      'Click Generate Citation to build both the full APA 7th reference entry and the matching in-text citation.',
      'Copy the formatted citation into your document and apply a 0.5-inch hanging indent in Word or Google Docs.',
    ],
    example: {
      title: 'Worked Example: Peer-Reviewed Journal Article with DOI',
      scenario: 'A medical student cites a 2024 clinical study with two authors and a DOI.',
      inputs: [
        { label: 'Authors', value: 'Santos, M. R., & Reyes, J. L.' },
        { label: 'Year & Title', value: '2024 · Clinical outcomes of structured reporting in chest radiography' },
        { label: 'Journal & Pages', value: 'Philippine Journal of Radiology, 18(2), 45–52' },
        { label: 'DOI', value: 'https://doi.org/10.1234/pjr.2024.0182' },
      ],
      resultSummary:
        'Reference: Santos, M. R., & Reyes, J. L. (2024). Clinical outcomes of structured reporting in chest radiography. Philippine Journal of Radiology, 18(2), 45–52. https://doi.org/10.1234/pjr.2024.0182 · In-text: (Santos & Reyes, 2024).',
    },
    table: APA_CITATION_TABLE,
    faq: [
      {
        question: 'What changed in APA 7th Edition compared to APA 6th?',
        answer:
          'APA 7th removed publisher cities/locations for books, removed "Retrieved from" before most URLs, standardized DOIs as full https://doi.org/ links, and shortened in-text citations with 3 or more authors to "et al." from the very first mention.',
      },
      {
        question: 'How do I cite a Philippine government agency like DOH or PSA in APA 7th?',
        answer:
          'List the agency as the group author (e.g., Department of Health. (2025). Title of report. https://...), and include the parent department if needed for clarity.',
      },
      {
        question: 'Should article titles be in Title Case or sentence case in APA 7th?',
        answer:
          'In the Reference list, article and book titles use sentence case (capitalize only the first word, the first word after a colon, and proper nouns), while journal titles use Title Case and italics.',
      },
      {
        question: 'How can I verify that a DOI or citation in my thesis is real?',
        answer:
          'Paste your references into our free Reference Checker tool, which queries the live Crossref bibliographic API to verify DOIs, authors, and publication years.',
      },
      {
        question: 'Is this APA Citation Generator free to use?',
        answer:
          'Yes, it is permanently free with no account required.',
      },
    ],
    related: [
      'reference-checker',
      'plagiarism-screening',
      'ai-writing-detection',
      'thesis-reviewer',
      'philippine-gwa-calculator',
    ],
  },
};
