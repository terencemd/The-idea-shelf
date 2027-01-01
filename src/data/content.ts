import type { CreditPackage } from '../lib/types';

export const CREDIT_PACKAGES: CreditPackage[] = [
  { id: 'starter', name: 'Starter', pricePhp: 29, credits: 10, note: 'Quick one-off tasks' },
  { id: 'basic', name: 'Basic', pricePhp: 49, credits: 25, note: 'Light weekly use' },
  { id: 'plus', name: 'Plus', pricePhp: 99, credits: 60, recommended: true, note: 'Best value for regular work' },
  { id: 'pro', name: 'Pro', pricePhp: 199, credits: 150, note: 'Heavy study & office output' },
  { id: 'business', name: 'Business', pricePhp: 499, credits: 450, note: 'Teams & daily production' },
];

export const HOMEPAGE_FAQS = [
  {
    q: 'How do the 10 complimentary tool uses work?',
    a: 'Every new visitor receives ten (10) free successful uses shared across eligible AI-backed ToolShelf tools—no subscription or credit card required. All 30 PDF & image utilities, calculators, and core converters are permanently free, and failed runs never count toward your allowance.',
  },
  {
    q: 'Which tools are permanently free?',
    a: 'Word Counter, Text to Speech, APA Citation Generator, Reference Checker (Crossref), Research Statistics, Sample Size, Philippine GWA, payroll/finance calculators, submeter calculators, construction estimators, Age/Date/Unit converters, QR and Barcode generators, Color Palette, Font Pairing, Text Case Converter, Password Generator, and Random Name Picker.',
  },
  {
    q: 'Do purchased credits expire?',
    a: 'No. Purchased credits do not expire by default and there is no mandatory monthly subscription. You buy a pack only when you need more eligible tool runs.',
  },
  {
    q: 'Are my uploaded files stored on your servers?',
    a: 'Browser-side tools (PDF merging/splitting, ID picture maker, image compression, signature extraction, password generation, and calculators) process files entirely on your device. AI-assisted tools process submitted text or images on the server strictly to return your result and do not retain uploads by default.',
  },
  {
    q: 'What payment methods are accepted?',
    a: 'Payments are accepted via QR Ph only. Scan our QR Ph code using GCash, Maya, or any Philippine banking app, then submit your transfer reference number. Credits unlock after the owner manually verifies receipt in our account.',
  },
  {
    q: 'Why are some digital products marked Draft?',
    a: 'To protect buyers, every digital product stays in draft mode until the owner attaches a real downloadable product file or verifies an external Payhip checkout link. No placeholder files are ever sold.',
  },
];

export const POLICIES: Record<string, { title: string; updated: string; sections: Array<{ heading: string; body: string }> }> = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'Draft for owner legal review — Philippines (RA 10173 Data Privacy Act context)',
    sections: [
      {
        heading: 'Local-first processing',
        body: 'Whenever technically possible, uploaded PDFs, photos, passwords, and spreadsheet calculations run locally inside your browser and are never transmitted to our servers.',
      },
      {
        heading: 'AI processing & third-party services',
        body: 'When you explicitly invoke an AI writing, translation, OCR, or assistant tool, the text or image you submit is processed server-side via the Gemini API strictly to produce your requested output. We request stateless processing (`store: false`) and never knowingly use customer documents to train models.',
      },
      {
        heading: 'Account & payment data',
        body: 'Sign-in uses Google Authentication via Firebase. Transfers are made directly via QR Ph inside your own banking or e-wallet app; The Idea Shelf only stores the order reference, transfer reference number, and optional sender name/notes needed for manual payment verification.',
      },
      {
        heading: 'Retention & deletion',
        body: 'Temporary processing artifacts are not retained after completion. Customers may request account deletion and review privacy preferences inside My Shelf.',
      },
    ],
  },
  terms: {
    title: 'Terms and Conditions',
    updated: 'Draft for owner review',
    sections: [
      {
        heading: 'Nature of services',
        body: 'The Idea Shelf provides online utilities, educational publications, templates, and digital software. Outputs from calculators, document generators, or AI tools are informational aids and are not certified legal, tax, accounting, or medical advice.',
      },
      {
        heading: 'Credits & digital products',
        body: 'Credits apply only to eligible ToolShelf services, carry no cash withdrawal value, and are non-transferable between accounts. Digital products are licensed according to their individual Digital Product License.',
      },
      {
        heading: 'Medical disclaimer',
        body: 'Educational books or workbooks offered in StudyShelf do not constitute clinical diagnosis, prescriptions, medical certificates, or individual physician consultations.',
      },
    ],
  },
  refund: {
    title: 'Refund Policy',
    updated: 'Draft for owner review',
    sections: [
      {
        heading: 'Failed tool runs',
        body: 'If a paid tool run fails due to a technical or provider error, no credit is consumed and any reserved credit is restored automatically.',
      },
      {
        heading: 'Credit packages & digital downloads',
        body: 'Unused credit bundles or accidental duplicate charges are eligible for review via support tickets in My Shelf. Due to the instant nature of downloadable files, refunds for verified delivered digital products are assessed case-by-case.',
      },
    ],
  },
  license: {
    title: 'Digital Product License',
    updated: 'Draft for owner review',
    sections: [
      {
        heading: 'Standard license',
        body: 'Purchases grant a non-exclusive, non-transferable license for personal or single-business use unless a commercial/team license is explicitly stated on the product page.',
      },
      {
        heading: 'Restrictions',
        body: 'Reselling, redistributing, or sharing paid source files publicly is prohibited.',
      },
    ],
  },
  ai: {
    title: 'AI Processing Disclosure',
    updated: 'Active platform disclosure',
    sections: [
      {
        heading: 'Where AI is used',
        body: 'AI is used only when language generation, translation, summarization, structured OCR verification, study reviewers, or Shelf Assistant support genuinely benefit from it. Mathematical calculators, PDF merging, image resizing, credit accounting, and payment verification never use AI.',
      },
      {
        heading: 'Verification & limitations',
        body: 'AI-generated drafts and OCR extractions can contain errors. Always review extracted spreadsheet figures, resumes, academic citations, and financial documents before official submission.',
      },
    ],
  },
};
