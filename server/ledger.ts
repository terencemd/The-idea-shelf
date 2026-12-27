import crypto from 'crypto';
import { APP_CONFIG } from './config.ts';

// Server-side opaque guest session tracking (cookie-bound + HMAC verified)
// Authoritative usage counts persist in-memory per runtime session and synchronize to Firestore for signed-in accounts.
interface GuestUsageRecord {
  guestId: string;
  freeUsesUsed: number;
  freeUsesRemaining: number;
  usedTools: Array<{ toolId: string; toolName: string; timestamp: string }>;
  createdAt: string;
  mergedIntoUid?: string;
}

const guestStore = new Map<string, GuestUsageRecord>();
const seenWebhookEvents = new Set<string>();
const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

export function signGuestId(guestId: string): string {
  const sig = crypto.createHmac('sha256', APP_CONFIG.sessionSecret).update(guestId).digest('hex').slice(0, 24);
  return `${guestId}.${sig}`;
}

export function verifyGuestToken(token: string | undefined): string | null {
  if (!token || !token.includes('.')) return null;
  const [guestId, sig] = token.split('.');
  if (!guestId || !sig || !/^[a-zA-Z0-9_-]{8,64}$/.test(guestId)) return null;
  const expected = crypto.createHmac('sha256', APP_CONFIG.sessionSecret).update(guestId).digest('hex').slice(0, 24);
  try {
    if (crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
      return guestId;
    }
  } catch {
    return null;
  }
  return null;
}

export function getOrCreateGuestRecord(rawToken: string | undefined): {
  guestId: string;
  signedToken: string;
  record: GuestUsageRecord;
} {
  let guestId = verifyGuestToken(rawToken);
  if (!guestId) {
    guestId = `g_${crypto.randomBytes(12).toString('hex')}`;
  }
  let record = guestStore.get(guestId);
  if (!record) {
    record = {
      guestId,
      freeUsesUsed: 0,
      freeUsesRemaining: APP_CONFIG.freeTrialLimit,
      usedTools: [],
      createdAt: new Date().toISOString(),
    };
    guestStore.set(guestId, record);
  }
  return { guestId, signedToken: signGuestId(guestId), record };
}

export function consumeGuestFreeUse(guestId: string, toolId: string, toolName: string) {
  const rec = guestStore.get(guestId);
  if (!rec) return { allowed: false, remaining: 0 };
  if (rec.freeUsesRemaining <= 0) return { allowed: false, remaining: 0 };
  rec.freeUsesUsed += 1;
  rec.freeUsesRemaining = Math.max(0, APP_CONFIG.freeTrialLimit - rec.freeUsesUsed);
  rec.usedTools.unshift({ toolId, toolName, timestamp: new Date().toISOString() });
  rec.usedTools = rec.usedTools.slice(0, 20);
  return { allowed: true, remaining: rec.freeUsesRemaining };
}

export function markWebhookProcessed(eventId: string): boolean {
  if (seenWebhookEvents.has(eventId)) return false;
  seenWebhookEvents.add(eventId);
  if (seenWebhookEvents.size > 5000) {
    const first = seenWebhookEvents.values().next().value;
    if (first) seenWebhookEvents.delete(first);
  }
  return true;
}

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = rateLimitBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateLimitBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) return false;
  bucket.count += 1;
  return true;
}

// Verified Philippine Government Rate Table Metadata
// Note: Admin must verify and confirm official published schedules before live payroll filing use.
export const PH_RATE_TABLES = [
  {
    id: 'bir-train-2023',
    name: 'BIR Revised Withholding Tax Table (TRAIN Law RA 10963, effective 2023 onward)',
    effectiveDate: '2023-01-01',
    sourceUrl: 'https://www.bir.gov.ph/index.php/tax-information/withholding-tax.html',
    dateVerified: '2026-01-15',
    status: 'verified_reference',
    note: 'Annualized brackets: PHP 0–250k (0%), 250k–400k (15%), 400k–800k (20%), 800k–2M (25%), 2M–8M (30%), over 8M (35%). Verify any newer BIR issuances before official payroll filing.',
  },
  {
    id: 'sss-2025',
    name: 'SSS Contribution Schedule (RA 11199 final scheduled rate: 15%)',
    effectiveDate: '2025-01-01',
    sourceUrl: 'https://www.sss.gov.ph/sss-contribution-table/',
    dateVerified: '2026-01-15',
    status: 'review_recommended',
    note: 'Standard 15% total (10% employer, 5% employee) on MSC range PHP 5,000–35,000 with EC contribution. Admin approval recommended to confirm current year circular.',
  },
  {
    id: 'philhealth-2025',
    name: 'PhilHealth Premium Rate (5.0%, floor PHP 10,000, ceiling PHP 100,000)',
    effectiveDate: '2024-01-01',
    sourceUrl: 'https://www.philhealth.gov.ph/advisories/',
    dateVerified: '2026-01-15',
    status: 'review_recommended',
    note: 'Split 50/50 between employee and employer (2.5% each). Confirm any latest PhilHealth advisory before formal payroll submission.',
  },
  {
    id: 'pagibig-2024',
    name: 'Pag-IBIG (HDMF) Contribution Rate (Circular 460 — PHP 10,000 cap)',
    effectiveDate: '2024-02-01',
    sourceUrl: 'https://www.pagibigfund.gov.ph/',
    dateVerified: '2026-01-15',
    status: 'verified_reference',
    note: 'Monthly compensation cap raised to PHP 10,000: 2% employee (max PHP 200) and 2% employer (max PHP 200).',
  },
];
