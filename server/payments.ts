import crypto from 'crypto';

// Authoritative server-side credit package prices (integer minor units = centavos)
export const CREDIT_PACKAGES_SERVER = [
  { id: 'starter', name: 'Starter', credits: 10, pricePhpCentavos: 2900, pricePhp: 29, recommended: false },
  { id: 'basic', name: 'Basic', credits: 25, pricePhpCentavos: 4900, pricePhp: 49, recommended: false },
  { id: 'plus', name: 'Plus', credits: 60, pricePhpCentavos: 9900, pricePhp: 99, recommended: true },
  { id: 'pro', name: 'Pro', credits: 150, pricePhpCentavos: 19900, pricePhp: 199, recommended: false },
  { id: 'business', name: 'Business', credits: 450, pricePhpCentavos: 49900, pricePhp: 499, recommended: false },
] as const;

export const PRODUCT_LICENSES_SERVER = [
  { id: 'shiftcraft', name: 'ShiftCraft Full License', credits: 0, pricePhpCentavos: 129000, pricePhp: 1290 },
  { id: 'rentfolio', name: 'Rentfolio Full License', credits: 0, pricePhpCentavos: 149000, pricePhp: 1490 },
  { id: 'ph-salary-payroll-pro', name: 'Payroll Calculator Pro', credits: 0, pricePhpCentavos: 59900, pricePhp: 599 },
  { id: 'research-stats-pro', name: 'Research Stats Pro', credits: 0, pricePhpCentavos: 49900, pricePhp: 499 },
  { id: 'med-board-qbank', name: 'Medical Board QBank', credits: 0, pricePhpCentavos: 99000, pricePhp: 990 },
  { id: 'medledger', name: 'MedLedger Full License', credits: 0, pricePhpCentavos: 119900, pricePhp: 1199 },
  { id: 'anatomy-sketchbook', name: 'The Radiology Sketchbook', credits: 0, pricePhpCentavos: 34900, pricePhp: 349 },
  { id: 'philippines-we-once-knew', name: 'Philippines in Photographs', credits: 0, pricePhpCentavos: 10000, pricePhp: 100 },
  { id: 'radiology-phrasebook', name: 'Radiology Reporting Phrasebook', credits: 0, pricePhpCentavos: 10000, pricePhp: 100 },
  { id: 'clinic-website-template', name: 'Clinic Website Template (One-Time Download)', credits: 0, pricePhpCentavos: 199000, pricePhp: 1990 },
  { id: 'airbnb-website-template', name: 'Airbnb Property Website Template (One-Time Download)', credits: 0, pricePhpCentavos: 149000, pricePhp: 1490 },
  { id: 'dental-studio-template', name: 'Dental Studio Website Template (One-Time Download)', credits: 0, pricePhpCentavos: 199000, pricePhp: 1990 },
] as const;

export function getAvailablePaymentMethods() {
  return {
    qrph: {
      available: true,
      mode: 'manual_qr' as const,
      label: 'QR Ph (Philippines — GCash, Maya & PH Banks)',
      currency: 'PHP' as const,
      verification: 'manual_owner_review' as const,
    },
    paypal: {
      available: true,
      mode: 'manual_paypal' as const,
      label: 'PayPal (International — Cards & PayPal Balance)',
      currency: 'PHP/USD' as const,
      verification: 'manual_owner_review' as const,
    },
  };
}

export function generateOrderReference(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `TIS-${year}-${suffix}`;
}
