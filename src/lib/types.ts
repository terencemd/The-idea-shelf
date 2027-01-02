export type ToolCategoryId =
  | 'writing'
  | 'academic'
  | 'pdf'
  | 'image'
  | 'finance'
  | 'household'
  | 'business'
  | 'design';

export type ProcessingMethod = 'browser' | 'ai' | 'external' | 'formula';

export type ToolStatus = 'working' | 'requires_gemini' | 'requires_provider' | 'review_rate';

export interface ToolCategoryMeta {
  id: ToolCategoryId;
  name: string;
  shortName: string;
  description: string;
  accentClass: string;
  division: 'ToolShelf' | 'StudyShelf' | 'BusinessShelf';
}

export interface ToolDefinition {
  id: string;
  number: number;
  name: string;
  slug: string;
  category: ToolCategoryId;
  description: string;
  keywords: string[];
  tagalogKeywords?: string[];
  processingMethod: ProcessingMethod;
  creditCost: number;
  freeTrialEligible: boolean;
  permanentlyFree: boolean;
  outputFormat: string;
  status: ToolStatus;
  statusNote?: string;
  relatedToolIds?: string[];
  relatedProductIds?: string[];
  instructions?: string[];
  faq?: Array<{ q: string; a: string }>;
  estimatedCostPhp: number;
  featured?: boolean;
}

export interface DigitalProduct {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  category: 'Software' | 'Ebook' | 'Workbook' | 'Template' | 'Question Bank' | 'Craft Kit';
  division: 'Digital Store' | 'StudyShelf' | 'BusinessShelf';
  description: string;
  pricePhp: number;
  discountPricePhp?: number;
  status: 'draft' | 'published';
  salesMode: 'native' | 'payhip' | 'both';
  payhipUrl?: string;
  externalUrl?: string;
  hasAttachedFile: boolean;
  fileUrl?: string;
  fileName?: string;
  fileSizeLabel?: string;
  pageCount?: number;
  previewUrl?: string;
  previewLabel?: string;
  editorialNote?: string;
  formats: string[];
  compatibility: string;
  image?: string;
  featured?: boolean;
  relatedToolIds: string[];
}

export interface CreditPackage {
  id: string;
  name: string;
  pricePhp: number;
  credits: number;
  recommended?: boolean;
  note: string;
}

export interface UserProfile {
  uid: string;
  displayName?: string;
  email: string;
  role: 'customer' | 'admin';
  creditBalance: number;
  freeUsesRemaining: number;
  favorites: string[];
  recentTools: string[];
  wishlist: string[];
  language: 'en' | 'fil';
  createdAt: string;
  updatedAt: string;
}

export type PaymentMethod = 'qrph' | 'paypal';

export interface QrPhConfig {
  enabled: boolean;
  accountName: string;
  instructions: string;
  qrImageDataUrl: string;
  updatedAt: string;
  updatedBy?: string;
}

export interface PayPalConfig {
  enabled: boolean;
  paypalEmail: string;
  paypalMeUrl: string;
  accountName: string;
  instructions: string;
  updatedAt: string;
  updatedBy?: string;
}

export interface PaymentOrder {
  id: string;
  orderRef: string;
  userId: string;
  userEmail: string;
  packageId: string;
  packageName: string;
  amountPhp: number;
  credits: number;
  paymentMethod: PaymentMethod;
  referenceNumber: string;
  senderName?: string;
  notes?: string;
  status: 'pending_verification' | 'verified' | 'rejected';
  createdAt: string;
  verifiedAt?: string;
  verifiedBy?: string;
  adminNote?: string;
}

export type LicensedProductId =
  | 'shiftcraft'
  | 'rentfolio'
  | 'ph-salary-payroll-pro'
  | 'research-stats-pro'
  | 'med-board-qbank'
  | 'medledger'
  | 'anatomy-sketchbook'
  | 'philippines-we-once-knew'
  | 'radiology-phrasebook'
  | 'clinic-website-template'
  | 'airbnb-website-template'
  | 'dental-studio-template';

export interface ProductEntitlement {
  userId: string;
  userEmail: string;
  productId: LicensedProductId;
  orderId: string;
  orderRef: string;
  licenseId: string;
  amountPhp: number;
  status: 'active' | 'revoked';
  issuedAt: string;
  issuedBy: string;
}

export interface ProductReview {
  id: string;
  productId: LicensedProductId;
  userId: string;
  authorName: string;
  authorRole?: string;
  rating: number;
  title?: string;
  comment: string;
  verifiedBuyer: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductSeoOverride {
  seoTitle?: string;
  metaDescription?: string;
  canonicalOverride?: string;
  ogImage?: string;
  noindex?: boolean;
  customSlug?: string;
}

export interface SeoSiteConfig {
  googleVerificationToken?: string;
  bingVerificationToken?: string;
  productOverrides: Record<string, ProductSeoOverride>;
  updatedAt: string;
  updatedBy?: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  featuredImage?: string;
  seoTitle?: string;
  metaDescription?: string;
  author: string;
  publishedAt?: string;
  updatedAt: string;
  relatedProductIds: string[];
  status: 'draft' | 'published';
  category: string;
  readingTimeMinutes: number;
}

export type AppView =
  | 'home'
  | 'tools'
  | 'tool-category'
  | 'tool-detail'
  | 'id-picture-hub'
  | 'id-picture-spec'
  | 'ple-hub'
  | 'ple-subject'
  | 'ple-daily-quiz'
  | 'radphrase'
  | 'radphrase-philhealth-rsp'
  | 'health-hub'
  | 'health-tool'
  | 'health-article'
  | 'health-standards'
  | 'order-status'
  | 'embed-tool'
  | 'store'
  | 'product-detail'
  | 'studyshelf'
  | 'businessshelf'
  | 'pricing'
  | 'resources'
  | 'article-detail'
  | 'about'
  | 'myshelf'
  | 'admin'
  | 'policy'
  | 'shiftcraft'
  | 'rentfolio'
  | 'payroll-pro'
  | 'stats-pro'
  | 'med-board-qbank'
  | 'medledger'
  | 'templates';
