export interface IllustrationAsset {
  src: string;
  alt: string;
}

/**
 * Official visual asset registry for The Idea Shelf.
 * All 14 illustrations are stored permanently under /public/assets/aistudio/
 * and served from root-relative paths with native 4:3 proportions (1448×1086).
 */
export const HERO_ILLUSTRATION: IllustrationAsset = {
  src: '/assets/aistudio/hero_0caf2f14.png',
  alt: 'Hand-drawn notebook sketch of a wooden shelf with books, checklist laptop, and trailing potted plant',
};

export const PRODUCT_IMAGES: Record<string, IllustrationAsset> = {
  shiftcraft: {
    src: '/assets/aistudio/shiftcraft_16835e02.png',
    alt: 'Hand-drawn illustration for ShiftCraft employee scheduling and shift management software',
  },
  rentfolio: {
    src: '/assets/aistudio/rentfolio_9d67a3e7.png',
    alt: 'Hand-drawn illustration for Rentfolio rental property management application',
  },
  'philippines-we-once-knew': {
    src: '/assets/aistudio/philippines_8d6e12e8.png',
    alt: 'Hand-drawn illustration for The Philippines We Once Knew heritage publication',
  },
  'anatomy-sketchbook': {
    src: '/assets/aistudio/anatomy_5c648675.png',
    alt: 'Hand-drawn illustration for The Anatomy Sketchbook educational workbook',
  },
  'med-board-qbank': {
    src: '/assets/aistudio/medboards_3f85bca4.png',
    alt: 'Hand-drawn sketch of a bubble answer sheet, highlighter, and stethoscope for Medical Board Exam Question Bank',
  },
  'ph-salary-payroll-pro': {
    src: '/assets/aistudio/payroll_4781f950.png',
    alt: 'Hand-drawn sketch of a calculator, Philippine peso payslip, and coin stack for Philippine Salary and Payroll Calculator',
  },
  'research-stats-pro': {
    src: '/assets/aistudio/research_8cf017e5.png',
    alt: 'Hand-drawn illustration for Research Statistics Calculator academic toolkit',
  },
  'clinic-website-template': {
    src: '/assets/aistudio/clinic_efba87d6.png',
    alt: 'Hand-drawn sketch of a laptop showing a medical clinic website beside a stethoscope for Clinic Website Template',
  },
  'airbnb-website-template': {
    src: '/assets/aistudio/vacation_80ce8080.png',
    alt: 'Hand-drawn illustration for Airbnb Property Website Template vacation rental showcase',
  },
  'dental-studio-template': {
    src: '/assets/aistudio/dental_3fada89a.png',
    alt: 'Hand-drawn illustration for Dental Studio Website Template',
  },
  'radphrase-studio': {
    src: '/assets/aistudio/radphrase_f7f26a06.png',
    alt: 'Hand-drawn sketch of dual monitors displaying a chest radiograph and structured report for RadPhrase Studio',
  },
  'radiology-phrasebook': {
    src: '/assets/aistudio/phrasebook_e675f1c5.png',
    alt: 'Hand-drawn illustration for The Radiology Reporting Phrasebook ebook',
  },
  medledger: {
    src: '/assets/aistudio/medledger_7daf755a.png',
    alt: 'Hand-drawn illustration for MedLedger physician professional fee tracking app',
  },
};

export function getProductImage(productId: string, fallbackName = 'Product illustration'): IllustrationAsset {
  return PRODUCT_IMAGES[productId] ?? { src: '', alt: fallbackName };
}
