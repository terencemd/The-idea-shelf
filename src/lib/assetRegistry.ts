import type { ToolCategoryId } from './types';

export interface ShelfAssetEntry {
  src: string;
  alt: string;
  title: string;
}

export interface CategoryTheme {
  id: ToolCategoryId;
  accentHex: string;
  tintClass: string;
  hoverTintClass: string;
  activeClass: string;
  textClass: string;
  softBorderClass: string;
  badgeClass: string;
}

/**
 * Category pastel surface system derived directly from the 8 official illustrations.
 * Used sparingly for hover, selection, subtle tints, and empty states.
 */
export const CATEGORY_THEMES: Record<ToolCategoryId, CategoryTheme> = {
  writing: {
    id: 'writing',
    accentHex: '#B79AEF',
    tintClass: 'bg-[#F4EEFF] dark:bg-[#2B253A]',
    hoverTintClass: 'hover:bg-[#F4EEFF]/80 dark:hover:bg-[#2B253A]/80',
    activeClass: 'bg-[#F4EEFF] text-[#4C358F] border-[#C9B6F4] dark:bg-[#2B253A] dark:text-[#D9C8FF] dark:border-[#5D4C87]',
    textClass: 'text-[#5A429E] dark:text-[#CBB7F8]',
    softBorderClass: 'border-[#E5DAFB] dark:border-[#3D3554]',
    badgeClass: 'bg-[#F4EEFF] text-[#5A429E] dark:bg-[#2B253A] dark:text-[#CBB7F8]',
  },
  academic: {
    id: 'academic',
    accentHex: '#72B9F7',
    tintClass: 'bg-[#EAF4FF] dark:bg-[#1F2C3C]',
    hoverTintClass: 'hover:bg-[#EAF4FF]/80 dark:hover:bg-[#1F2C3C]/80',
    activeClass: 'bg-[#EAF4FF] text-[#1D5B94] border-[#B2D7FB] dark:bg-[#1F2C3C] dark:text-[#B4DAFC] dark:border-[#3B5E82]',
    textClass: 'text-[#1E63A1] dark:text-[#9BCEFA]',
    softBorderClass: 'border-[#D5E9FE] dark:border-[#2F435A]',
    badgeClass: 'bg-[#EAF4FF] text-[#1E63A1] dark:bg-[#1F2C3C] dark:text-[#9BCEFA]',
  },
  pdf: {
    id: 'pdf',
    accentHex: '#FF8178',
    tintClass: 'bg-[#FFF0EF] dark:bg-[#3A2527]',
    hoverTintClass: 'hover:bg-[#FFF0EF]/80 dark:hover:bg-[#3A2527]/80',
    activeClass: 'bg-[#FFF0EF] text-[#A2332C] border-[#F9C0BC] dark:bg-[#3A2527] dark:text-[#FFB8B2] dark:border-[#784347]',
    textClass: 'text-[#B03931] dark:text-[#FFA39D]',
    softBorderClass: 'border-[#FCDDD9] dark:border-[#553639]',
    badgeClass: 'bg-[#FFF0EF] text-[#B03931] dark:bg-[#3A2527] dark:text-[#FFA39D]',
  },
  image: {
    id: 'image',
    accentHex: '#F58FB2',
    tintClass: 'bg-[#FFF0F6] dark:bg-[#382330]',
    hoverTintClass: 'hover:bg-[#FFF0F6]/80 dark:hover:bg-[#382330]/80',
    activeClass: 'bg-[#FFF0F6] text-[#9B2C58] border-[#F6C0D6] dark:bg-[#382330] dark:text-[#FBB8D1] dark:border-[#73425E]',
    textClass: 'text-[#A4325F] dark:text-[#F8A8C6]',
    softBorderClass: 'border-[#FADCE7] dark:border-[#523244]',
    badgeClass: 'bg-[#FFF0F6] text-[#A4325F] dark:bg-[#382330] dark:text-[#F8A8C6]',
  },
  finance: {
    id: 'finance',
    accentHex: '#72D5AB',
    tintClass: 'bg-[#EAF9F1] dark:bg-[#1E312A]',
    hoverTintClass: 'hover:bg-[#EAF9F1]/80 dark:hover:bg-[#1E312A]/80',
    activeClass: 'bg-[#EAF9F1] text-[#1A6A49] border-[#B2E7CE] dark:bg-[#1E312A] dark:text-[#A9EBC9] dark:border-[#396A55]',
    textClass: 'text-[#1C7450] dark:text-[#8EE0BA]',
    softBorderClass: 'border-[#D2F2E2] dark:border-[#2C4B3F]',
    badgeClass: 'bg-[#EAF9F1] text-[#1C7450] dark:bg-[#1E312A] dark:text-[#8EE0BA]',
  },
  household: {
    id: 'household',
    accentHex: '#FFA568',
    tintClass: 'bg-[#FFF3E9] dark:bg-[#392920]',
    hoverTintClass: 'hover:bg-[#FFF3E9]/80 dark:hover:bg-[#392920]/80',
    activeClass: 'bg-[#FFF3E9] text-[#9A4B16] border-[#F8CCA9] dark:bg-[#392920] dark:text-[#FFC498] dark:border-[#78513A]',
    textClass: 'text-[#A4521C] dark:text-[#FFB783]',
    softBorderClass: 'border-[#FBE3CE] dark:border-[#543B2E]',
    badgeClass: 'bg-[#FFF3E9] text-[#A4521C] dark:bg-[#392920] dark:text-[#FFB783]',
  },
  business: {
    id: 'business',
    accentHex: '#FFCA62',
    tintClass: 'bg-[#FFF8E3] dark:bg-[#362E1D]',
    hoverTintClass: 'hover:bg-[#FFF8E3]/80 dark:hover:bg-[#362E1D]/80',
    activeClass: 'bg-[#FFF8E3] text-[#835B09] border-[#F4DB95] dark:bg-[#362E1D] dark:text-[#FFE099] dark:border-[#735E31]',
    textClass: 'text-[#8B620E] dark:text-[#FFD67D]',
    softBorderClass: 'border-[#F9ECC5] dark:border-[#504328]',
    badgeClass: 'bg-[#FFF8E3] text-[#8B620E] dark:bg-[#362E1D] dark:text-[#FFD67D]',
  },
  design: {
    id: 'design',
    accentHex: '#4DD3D1',
    tintClass: 'bg-[#E6F9F9] dark:bg-[#1C3234]',
    hoverTintClass: 'hover:bg-[#E6F9F9]/80 dark:hover:bg-[#1C3234]/80',
    activeClass: 'bg-[#E6F9F9] text-[#0E6D6E] border-[#A6E5E4] dark:bg-[#1C3234] dark:text-[#9BEBEA] dark:border-[#34696B]',
    textClass: 'text-[#127476] dark:text-[#7FDFDE]',
    softBorderClass: 'border-[#CCEFEF] dark:border-[#2B4D4F]',
    badgeClass: 'bg-[#E6F9F9] text-[#127476] dark:bg-[#1C3234] dark:text-[#7FDFDE]',
  },
};

/** Official homepage hero illustration (/shelf/hero.webp, 1080x720, transparent WebP). */
export const HERO_ASSET: ShelfAssetEntry = {
  "src": "/shelf/hero.webp",
  "alt": "The Idea Shelf miniature tools, calculators, documents, and books illustration",
  "title": "The Idea Shelf"
};

/** Official illustrations for all 8 tool categories (/shelf/category-*.webp). */
export const CATEGORY_ASSETS: Record<ToolCategoryId, ShelfAssetEntry> = {
  "writing": {
    "src": "/shelf/category-writing-translation.webp",
    "alt": "Writing & Translation category illustration",
    "title": "Writing & Translation"
  },
  "academic": {
    "src": "/shelf/category-academic-research.webp",
    "alt": "Academic & Research category illustration",
    "title": "Academic & Research"
  },
  "pdf": {
    "src": "/shelf/category-pdf-documents.webp",
    "alt": "PDF & Documents category illustration",
    "title": "PDF & Documents"
  },
  "image": {
    "src": "/shelf/category-image-photo.webp",
    "alt": "Image & Photo category illustration",
    "title": "Image & Photo"
  },
  "finance": {
    "src": "/shelf/category-money-finance.webp",
    "alt": "Money & Finance category illustration",
    "title": "Money & Finance"
  },
  "household": {
    "src": "/shelf/category-household-everyday.webp",
    "alt": "Household & Everyday category illustration",
    "title": "Household & Everyday"
  },
  "business": {
    "src": "/shelf/category-business-employment.webp",
    "alt": "Business & Employment category illustration",
    "title": "Business & Employment"
  },
  "design": {
    "src": "/shelf/category-design-digital.webp",
    "alt": "Design & Digital category illustration",
    "title": "Design & Digital"
  }
};

/** Official illustrations for all 13 digital store products (/shelf/product-*.webp). */
export const PRODUCT_ASSETS: Record<string, ShelfAssetEntry> = {
  "shiftcraft": {
    "src": "/shelf/product-shiftcraft.webp",
    "alt": "ShiftCraft illustration",
    "title": "ShiftCraft"
  },
  "rentfolio": {
    "src": "/shelf/product-rentfolio.webp",
    "alt": "Rentfolio illustration",
    "title": "Rentfolio"
  },
  "philippines-we-once-knew": {
    "src": "/shelf/product-the-philippines-we-once-knew.webp",
    "alt": "Philippines in Photographs illustration",
    "title": "Philippines in Photographs"
  },
  "anatomy-sketchbook": {
    "src": "/shelf/product-the-anatomy-sketchbook.webp",
    "alt": "The Radiology Sketchbook illustration",
    "title": "The Radiology Sketchbook"
  },
  "med-board-qbank": {
    "src": "/shelf/product-medical-board-exam-question-bank.webp",
    "alt": "Medical Board Exam Question Bank illustration",
    "title": "Medical Board Exam Question Bank"
  },
  "ph-salary-payroll-pro": {
    "src": "/shelf/product-philippine-salary-and-payroll-calculator.webp",
    "alt": "Philippine Salary and Payroll Calculator illustration",
    "title": "Philippine Salary and Payroll Calculator"
  },
  "research-stats-pro": {
    "src": "/shelf/product-research-statistics-calculator.webp",
    "alt": "Research Statistics Calculator illustration",
    "title": "Research Statistics Calculator"
  },
  "clinic-website-template": {
    "src": "/shelf/product-clinic-website-template.webp",
    "alt": "Clinic Website Template illustration",
    "title": "Clinic Website Template"
  },
  "airbnb-website-template": {
    "src": "/shelf/product-airbnb-property-website-template.webp",
    "alt": "Airbnb Property Website Template illustration",
    "title": "Airbnb Property Website Template"
  },
  "dental-studio-template": {
    "src": "/shelf/product-dental-studio-website-template.webp",
    "alt": "Dental Studio Website Template illustration",
    "title": "Dental Studio Website Template"
  },
  "radphrase-studio": {
    "src": "/shelf/product-radphrase-studio.webp",
    "alt": "RadPhrase Studio illustration",
    "title": "RadPhrase Studio"
  },
  "radiology-phrasebook": {
    "src": "/shelf/product-the-radiology-reporting-phrasebook.webp",
    "alt": "The Radiology Reporting Phrasebook illustration",
    "title": "The Radiology Reporting Phrasebook"
  },
  "medledger": {
    "src": "/shelf/product-medledger.webp",
    "alt": "MedLedger illustration",
    "title": "MedLedger"
  }
};

/** Official miniature icons for all 111 individual tools (/shelf/tool-*.webp). */
export const TOOL_ASSETS: Record<string, ShelfAssetEntry> = {
  "english-to-tagalog": {
    "src": "/shelf/tool-english-to-tagalog-translator.webp",
    "alt": "English to Tagalog Translator icon",
    "title": "English to Tagalog Translator"
  },
  "tagalog-to-english": {
    "src": "/shelf/tool-tagalog-to-english-translator.webp",
    "alt": "Tagalog to English Translator icon",
    "title": "Tagalog to English Translator"
  },
  "taglish-to-english": {
    "src": "/shelf/tool-taglish-to-professional-english.webp",
    "alt": "Taglish to Professional English icon",
    "title": "Taglish to Professional English"
  },
  "grammar-checker": {
    "src": "/shelf/tool-grammar-checker.webp",
    "alt": "Grammar Checker icon",
    "title": "Grammar Checker"
  },
  "paraphrasing-tool": {
    "src": "/shelf/tool-paraphrasing-tool.webp",
    "alt": "Paraphrasing Tool icon",
    "title": "Paraphrasing Tool"
  },
  "text-summarizer": {
    "src": "/shelf/tool-text-summarizer.webp",
    "alt": "Text Summarizer icon",
    "title": "Text Summarizer"
  },
  "professional-email-writer": {
    "src": "/shelf/tool-professional-email-writer.webp",
    "alt": "Professional Email Writer icon",
    "title": "Professional Email Writer"
  },
  "letter-generator": {
    "src": "/shelf/tool-letter-generator.webp",
    "alt": "Letter Generator icon",
    "title": "Letter Generator"
  },
  "sentence-expander": {
    "src": "/shelf/tool-sentence-expander.webp",
    "alt": "Sentence Expander icon",
    "title": "Sentence Expander"
  },
  "tone-changer": {
    "src": "/shelf/tool-tone-changer.webp",
    "alt": "Tone Changer icon",
    "title": "Tone Changer"
  },
  "word-counter": {
    "src": "/shelf/tool-word-counter.webp",
    "alt": "Word Counter icon",
    "title": "Word Counter"
  },
  "text-to-speech": {
    "src": "/shelf/tool-text-to-speech.webp",
    "alt": "Text to Speech icon",
    "title": "Text to Speech"
  },
  "ai-writing-detection": {
    "src": "/shelf/tool-ai-writing-detection.webp",
    "alt": "AI Writing Detection icon",
    "title": "AI Writing Detection"
  },
  "plagiarism-screening": {
    "src": "/shelf/tool-plagiarism-and-similarity-screening.webp",
    "alt": "Plagiarism and Similarity Screening icon",
    "title": "Plagiarism and Similarity Screening"
  },
  "apa-citation-generator": {
    "src": "/shelf/tool-apa-citation-generator.webp",
    "alt": "APA Citation Generator icon",
    "title": "APA Citation Generator"
  },
  "reference-checker": {
    "src": "/shelf/tool-reference-checker.webp",
    "alt": "Reference Checker icon",
    "title": "Reference Checker"
  },
  "thesis-reviewer": {
    "src": "/shelf/tool-thesis-reviewer.webp",
    "alt": "Thesis Reviewer icon",
    "title": "Thesis Reviewer"
  },
  "research-title-evaluator": {
    "src": "/shelf/tool-research-title-evaluator.webp",
    "alt": "Research Title Evaluator icon",
    "title": "Research Title Evaluator"
  },
  "abstract-generator": {
    "src": "/shelf/tool-abstract-generator.webp",
    "alt": "Abstract Generator icon",
    "title": "Abstract Generator"
  },
  "mock-thesis-defense": {
    "src": "/shelf/tool-mock-thesis-defense.webp",
    "alt": "Mock Thesis Defense icon",
    "title": "Mock Thesis Defense"
  },
  "ai-reviewer-generator": {
    "src": "/shelf/tool-ai-reviewer-generator.webp",
    "alt": "AI Reviewer Generator icon",
    "title": "AI Reviewer Generator"
  },
  "quiz-generator": {
    "src": "/shelf/tool-quiz-generator.webp",
    "alt": "Quiz Generator icon",
    "title": "Quiz Generator"
  },
  "flashcard-generator": {
    "src": "/shelf/tool-flashcard-generator.webp",
    "alt": "Flashcard Generator icon",
    "title": "Flashcard Generator"
  },
  "research-statistics-calculator": {
    "src": "/shelf/tool-research-statistics-calculator.webp",
    "alt": "Research Statistics Calculator icon",
    "title": "Research Statistics Calculator"
  },
  "sample-size-calculator": {
    "src": "/shelf/tool-sample-size-calculator.webp",
    "alt": "Sample Size Calculator icon",
    "title": "Sample Size Calculator"
  },
  "philippine-gwa-calculator": {
    "src": "/shelf/tool-philippine-gwa-calculator.webp",
    "alt": "Philippine GWA Calculator icon",
    "title": "Philippine GWA Calculator"
  },
  "merge-pdf": {
    "src": "/shelf/tool-merge-pdf.webp",
    "alt": "Merge PDF icon",
    "title": "Merge PDF"
  },
  "split-pdf": {
    "src": "/shelf/tool-split-pdf.webp",
    "alt": "Split PDF icon",
    "title": "Split PDF"
  },
  "compress-pdf": {
    "src": "/shelf/tool-compress-pdf.webp",
    "alt": "Compress PDF icon",
    "title": "Compress PDF"
  },
  "pdf-to-word": {
    "src": "/shelf/tool-pdf-to-word.webp",
    "alt": "PDF to Word icon",
    "title": "PDF to Word"
  },
  "word-to-pdf": {
    "src": "/shelf/tool-word-to-pdf.webp",
    "alt": "Word to PDF icon",
    "title": "Word to PDF"
  },
  "jpg-to-pdf": {
    "src": "/shelf/tool-jpg-to-pdf.webp",
    "alt": "JPG to PDF icon",
    "title": "JPG to PDF"
  },
  "pdf-to-jpg": {
    "src": "/shelf/tool-pdf-to-jpg.webp",
    "alt": "PDF to JPG icon",
    "title": "PDF to JPG"
  },
  "excel-to-pdf": {
    "src": "/shelf/tool-excel-to-pdf.webp",
    "alt": "Excel to PDF icon",
    "title": "Excel to PDF"
  },
  "rotate-pdf": {
    "src": "/shelf/tool-rotate-pdf.webp",
    "alt": "Rotate PDF icon",
    "title": "Rotate PDF"
  },
  "organize-pdf": {
    "src": "/shelf/tool-organize-pdf.webp",
    "alt": "Organize PDF icon",
    "title": "Organize PDF"
  },
  "add-pdf-watermark": {
    "src": "/shelf/tool-add-pdf-watermark.webp",
    "alt": "Add PDF Watermark icon",
    "title": "Add PDF Watermark"
  },
  "sign-pdf": {
    "src": "/shelf/tool-sign-pdf.webp",
    "alt": "Sign PDF icon",
    "title": "Sign PDF"
  },
  "add-page-numbers": {
    "src": "/shelf/tool-add-page-numbers.webp",
    "alt": "Add Page Numbers icon",
    "title": "Add Page Numbers"
  },
  "scan-to-pdf": {
    "src": "/shelf/tool-scan-to-pdf.webp",
    "alt": "Scan to PDF icon",
    "title": "Scan to PDF"
  },
  "extract-text-from-pdf": {
    "src": "/shelf/tool-extract-text-from-pdf.webp",
    "alt": "Extract Text from PDF icon",
    "title": "Extract Text from PDF"
  },
  "background-remover": {
    "src": "/shelf/tool-background-remover.webp",
    "alt": "Background Remover icon",
    "title": "Background Remover"
  },
  "id-picture-maker": {
    "src": "/shelf/tool-id-picture-maker.webp",
    "alt": "ID Picture Maker icon",
    "title": "ID Picture Maker"
  },
  "passport-photo-formatter": {
    "src": "/shelf/tool-passport-photo-formatter.webp",
    "alt": "Passport Photo Formatter icon",
    "title": "Passport Photo Formatter"
  },
  "image-compressor": {
    "src": "/shelf/tool-image-compressor.webp",
    "alt": "Image Compressor icon",
    "title": "Image Compressor"
  },
  "image-resizer": {
    "src": "/shelf/tool-image-resizer.webp",
    "alt": "Image Resizer icon",
    "title": "Image Resizer"
  },
  "image-format-converter": {
    "src": "/shelf/tool-image-format-converter.webp",
    "alt": "Image Format Converter icon",
    "title": "Image Format Converter"
  },
  "photo-enhancer": {
    "src": "/shelf/tool-photo-enhancer.webp",
    "alt": "Photo Enhancer icon",
    "title": "Photo Enhancer"
  },
  "signature-extractor": {
    "src": "/shelf/tool-signature-extractor.webp",
    "alt": "Signature Extractor icon",
    "title": "Signature Extractor"
  },
  "image-to-text": {
    "src": "/shelf/tool-image-to-text.webp",
    "alt": "Image to Text icon",
    "title": "Image to Text"
  },
  "image-to-excel": {
    "src": "/shelf/tool-image-to-excel.webp",
    "alt": "Image to Excel icon",
    "title": "Image to Excel"
  },
  "photo-collage-maker": {
    "src": "/shelf/tool-photo-collage-maker.webp",
    "alt": "Photo Collage Maker icon",
    "title": "Photo Collage Maker"
  },
  "poster-tiling-tool": {
    "src": "/shelf/tool-poster-tiling-tool.webp",
    "alt": "Poster Tiling Tool icon",
    "title": "Poster Tiling Tool"
  },
  "product-photo-editor": {
    "src": "/shelf/tool-product-photo-editor.webp",
    "alt": "Product Photo Editor icon",
    "title": "Product Photo Editor"
  },
  "face-blur-tool": {
    "src": "/shelf/tool-face-blur-tool.webp",
    "alt": "Face Blur Tool icon",
    "title": "Face Blur Tool"
  },
  "image-watermark-tool": {
    "src": "/shelf/tool-image-watermark-tool.webp",
    "alt": "Image Watermark Tool icon",
    "title": "Image Watermark Tool"
  },
  "philippine-salary-calculator": {
    "src": "/shelf/tool-philippine-salary-calculator.webp",
    "alt": "Philippine Salary Calculator icon",
    "title": "Philippine Salary Calculator"
  },
  "income-tax-calculator": {
    "src": "/shelf/tool-income-tax-calculator.webp",
    "alt": "Income Tax Calculator icon",
    "title": "Income Tax Calculator"
  },
  "sss-contribution-calculator": {
    "src": "/shelf/tool-sss-contribution-calculator.webp",
    "alt": "SSS Contribution Calculator icon",
    "title": "SSS Contribution Calculator"
  },
  "philhealth-contribution-calculator": {
    "src": "/shelf/tool-philhealth-contribution-calculator.webp",
    "alt": "PhilHealth Contribution Calculator icon",
    "title": "PhilHealth Contribution Calculator"
  },
  "pagibig-contribution-calculator": {
    "src": "/shelf/tool-pag-ibig-contribution-calculator.webp",
    "alt": "Pag-IBIG Contribution Calculator icon",
    "title": "Pag-IBIG Contribution Calculator"
  },
  "13th-month-pay-calculator": {
    "src": "/shelf/tool-13th-month-pay-calculator.webp",
    "alt": "13th Month Pay Calculator icon",
    "title": "13th Month Pay Calculator"
  },
  "overtime-calculator": {
    "src": "/shelf/tool-overtime-calculator.webp",
    "alt": "Overtime Calculator icon",
    "title": "Overtime Calculator"
  },
  "loan-amortization-calculator": {
    "src": "/shelf/tool-loan-amortization-calculator.webp",
    "alt": "Loan Amortization Calculator icon",
    "title": "Loan Amortization Calculator"
  },
  "car-loan-calculator": {
    "src": "/shelf/tool-car-loan-calculator.webp",
    "alt": "Car Loan Calculator icon",
    "title": "Car Loan Calculator"
  },
  "housing-loan-calculator": {
    "src": "/shelf/tool-housing-loan-calculator.webp",
    "alt": "Housing Loan Calculator icon",
    "title": "Housing Loan Calculator"
  },
  "savings-calculator": {
    "src": "/shelf/tool-savings-calculator.webp",
    "alt": "Savings Calculator icon",
    "title": "Savings Calculator"
  },
  "compound-interest-calculator": {
    "src": "/shelf/tool-compound-interest-calculator.webp",
    "alt": "Compound Interest Calculator icon",
    "title": "Compound Interest Calculator"
  },
  "currency-converter": {
    "src": "/shelf/tool-currency-converter.webp",
    "alt": "Currency Converter icon",
    "title": "Currency Converter"
  },
  "credit-card-payoff-calculator": {
    "src": "/shelf/tool-credit-card-payoff-calculator.webp",
    "alt": "Credit Card Payoff Calculator icon",
    "title": "Credit Card Payoff Calculator"
  },
  "retirement-calculator": {
    "src": "/shelf/tool-retirement-calculator.webp",
    "alt": "Retirement Calculator icon",
    "title": "Retirement Calculator"
  },
  "electricity-submeter-calculator": {
    "src": "/shelf/tool-electricity-submeter-calculator.webp",
    "alt": "Electricity Submeter Calculator icon",
    "title": "Electricity Submeter Calculator"
  },
  "water-submeter-calculator": {
    "src": "/shelf/tool-water-submeter-calculator.webp",
    "alt": "Water Submeter Calculator icon",
    "title": "Water Submeter Calculator"
  },
  "aircon-consumption-calculator": {
    "src": "/shelf/tool-aircon-consumption-calculator.webp",
    "alt": "Aircon Consumption Calculator icon",
    "title": "Aircon Consumption Calculator"
  },
  "appliance-electricity-calculator": {
    "src": "/shelf/tool-appliance-electricity-calculator.webp",
    "alt": "Appliance Electricity Calculator icon",
    "title": "Appliance Electricity Calculator"
  },
  "fuel-consumption-calculator": {
    "src": "/shelf/tool-fuel-consumption-calculator.webp",
    "alt": "Fuel Consumption Calculator icon",
    "title": "Fuel Consumption Calculator"
  },
  "bill-splitter": {
    "src": "/shelf/tool-bill-splitter.webp",
    "alt": "Bill Splitter icon",
    "title": "Bill Splitter"
  },
  "rental-yield-calculator": {
    "src": "/shelf/tool-rental-yield-calculator.webp",
    "alt": "Rental Yield Calculator icon",
    "title": "Rental Yield Calculator"
  },
  "construction-materials-estimator": {
    "src": "/shelf/tool-construction-materials-estimator.webp",
    "alt": "Construction Materials Estimator icon",
    "title": "Construction Materials Estimator"
  },
  "paint-calculator": {
    "src": "/shelf/tool-paint-calculator.webp",
    "alt": "Paint Calculator icon",
    "title": "Paint Calculator"
  },
  "tile-calculator": {
    "src": "/shelf/tool-tile-calculator.webp",
    "alt": "Tile Calculator icon",
    "title": "Tile Calculator"
  },
  "age-calculator": {
    "src": "/shelf/tool-age-calculator.webp",
    "alt": "Age Calculator icon",
    "title": "Age Calculator"
  },
  "date-calculator": {
    "src": "/shelf/tool-date-calculator.webp",
    "alt": "Date Calculator icon",
    "title": "Date Calculator"
  },
  "unit-converter": {
    "src": "/shelf/tool-unit-converter.webp",
    "alt": "Unit Converter icon",
    "title": "Unit Converter"
  },
  "resume-builder": {
    "src": "/shelf/tool-resume-builder.webp",
    "alt": "Resume Builder icon",
    "title": "Resume Builder"
  },
  "ats-resume-checker": {
    "src": "/shelf/tool-ats-resume-checker.webp",
    "alt": "ATS Resume Checker icon",
    "title": "ATS Resume Checker"
  },
  "cover-letter-generator": {
    "src": "/shelf/tool-cover-letter-generator.webp",
    "alt": "Cover Letter Generator icon",
    "title": "Cover Letter Generator"
  },
  "interview-simulator": {
    "src": "/shelf/tool-interview-simulator.webp",
    "alt": "Interview Simulator icon",
    "title": "Interview Simulator"
  },
  "resignation-letter-generator": {
    "src": "/shelf/tool-resignation-letter-generator.webp",
    "alt": "Resignation Letter Generator icon",
    "title": "Resignation Letter Generator"
  },
  "authorization-letter-generator": {
    "src": "/shelf/tool-authorization-letter-generator.webp",
    "alt": "Authorization Letter Generator icon",
    "title": "Authorization Letter Generator"
  },
  "invoice-generator": {
    "src": "/shelf/tool-invoice-generator.webp",
    "alt": "Invoice Generator icon",
    "title": "Invoice Generator"
  },
  "quotation-generator": {
    "src": "/shelf/tool-quotation-generator.webp",
    "alt": "Quotation Generator icon",
    "title": "Quotation Generator"
  },
  "payslip-generator": {
    "src": "/shelf/tool-payslip-generator.webp",
    "alt": "Payslip Generator icon",
    "title": "Payslip Generator"
  },
  "receipt-scanner": {
    "src": "/shelf/tool-receipt-scanner.webp",
    "alt": "Receipt Scanner icon",
    "title": "Receipt Scanner"
  },
  "payroll-calculator": {
    "src": "/shelf/tool-payroll-calculator.webp",
    "alt": "Payroll Calculator icon",
    "title": "Payroll Calculator"
  },
  "profit-margin-calculator": {
    "src": "/shelf/tool-profit-margin-calculator.webp",
    "alt": "Profit Margin Calculator icon",
    "title": "Profit Margin Calculator"
  },
  "break-even-calculator": {
    "src": "/shelf/tool-break-even-calculator.webp",
    "alt": "Break-even Calculator icon",
    "title": "Break-even Calculator"
  },
  "inventory-spreadsheet-generator": {
    "src": "/shelf/tool-inventory-spreadsheet-generator.webp",
    "alt": "Inventory Spreadsheet Generator icon",
    "title": "Inventory Spreadsheet Generator"
  },
  "bank-statement-to-excel": {
    "src": "/shelf/tool-bank-statement-to-excel.webp",
    "alt": "Bank Statement to Excel icon",
    "title": "Bank Statement to Excel"
  },
  "qr-code-generator": {
    "src": "/shelf/tool-qr-code-generator.webp",
    "alt": "QR Code Generator icon",
    "title": "QR Code Generator"
  },
  "barcode-generator": {
    "src": "/shelf/tool-barcode-generator.webp",
    "alt": "Barcode Generator icon",
    "title": "Barcode Generator"
  },
  "business-card-maker": {
    "src": "/shelf/tool-business-card-maker.webp",
    "alt": "Business Card Maker icon",
    "title": "Business Card Maker"
  },
  "certificate-template-maker": {
    "src": "/shelf/tool-certificate-template-maker.webp",
    "alt": "Certificate Template Maker icon",
    "title": "Certificate Template Maker"
  },
  "invitation-maker": {
    "src": "/shelf/tool-invitation-maker.webp",
    "alt": "Invitation Maker icon",
    "title": "Invitation Maker"
  },
  "color-palette-generator": {
    "src": "/shelf/tool-color-palette-generator.webp",
    "alt": "Color Palette Generator icon",
    "title": "Color Palette Generator"
  },
  "font-pairing-tool": {
    "src": "/shelf/tool-font-pairing-tool.webp",
    "alt": "Font Pairing Tool icon",
    "title": "Font Pairing Tool"
  },
  "social-media-caption-generator": {
    "src": "/shelf/tool-social-media-caption-generator.webp",
    "alt": "Social Media Caption Generator icon",
    "title": "Social Media Caption Generator"
  },
  "hashtag-generator": {
    "src": "/shelf/tool-hashtag-generator.webp",
    "alt": "Hashtag Generator icon",
    "title": "Hashtag Generator"
  },
  "text-case-converter": {
    "src": "/shelf/tool-text-case-converter.webp",
    "alt": "Text Case Converter icon",
    "title": "Text Case Converter"
  },
  "password-generator": {
    "src": "/shelf/tool-password-generator.webp",
    "alt": "Password Generator icon",
    "title": "Password Generator"
  },
  "random-name-picker": {
    "src": "/shelf/tool-random-name-picker.webp",
    "alt": "Random Name Picker icon",
    "title": "Random Name Picker"
  }
};

const normalizeKey = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export function getCategoryAsset(categoryId: ToolCategoryId): ShelfAssetEntry {
  return CATEGORY_ASSETS[categoryId];
}

export function getProductAsset(
  productIdOrRef: string | { id: string; name?: string; slug?: string },
  fallbackTitle = 'Digital product',
): ShelfAssetEntry | null {
  const id = typeof productIdOrRef === 'string' ? productIdOrRef : productIdOrRef.id;
  if (PRODUCT_ASSETS[id]) return PRODUCT_ASSETS[id];
  if (typeof productIdOrRef === 'object') {
    const titleNorm = productIdOrRef.name ? normalizeKey(productIdOrRef.name) : '';
    if (titleNorm) {
      const match = Object.values(PRODUCT_ASSETS).find((e) => normalizeKey(e.title) === titleNorm);
      if (match) return match;
    }
    if (productIdOrRef.slug && PRODUCT_ASSETS[productIdOrRef.slug]) {
      return PRODUCT_ASSETS[productIdOrRef.slug];
    }
  }
  return { src: '', alt: fallbackTitle, title: fallbackTitle };
}

export function getToolAsset(
  toolIdOrRef: string | { id: string; name?: string; slug?: string },
  fallbackTitle = 'Tool',
): ShelfAssetEntry {
  const id = typeof toolIdOrRef === 'string' ? toolIdOrRef : toolIdOrRef.id;
  if (TOOL_ASSETS[id]) return TOOL_ASSETS[id];
  if (typeof toolIdOrRef === 'object') {
    if (toolIdOrRef.slug && TOOL_ASSETS[toolIdOrRef.slug]) return TOOL_ASSETS[toolIdOrRef.slug];
    const titleNorm = toolIdOrRef.name ? normalizeKey(toolIdOrRef.name) : '';
    if (titleNorm) {
      const match = Object.values(TOOL_ASSETS).find((e) => normalizeKey(e.title) === titleNorm);
      if (match) return match;
    }
  }
  return { src: '', alt: fallbackTitle, title: fallbackTitle };
}
