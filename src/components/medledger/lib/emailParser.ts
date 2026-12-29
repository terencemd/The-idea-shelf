import type { BirFormType, FilingStatus } from '../types/tax';

export interface ParsedConfirmation {
  form?: BirFormType;
  period?: 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'ANNUAL';
  taxYear?: number;
  dateFiled?: string; // YYYY-MM-DD
  birConfirmationNo?: string;
  paymentChannel?: string;
  paymentRef?: string;
  amountPaid?: number;
  status?: FilingStatus;
  matchedFields: string[];
}

const MONTH_MAP: Record<string, string> = {
  jan: '01', january: '01',
  feb: '02', february: '02',
  mar: '03', march: '03',
  apr: '04', april: '04',
  may: '05',
  jun: '06', june: '06',
  jul: '07', july: '07',
  aug: '08', august: '08',
  sep: '09', sept: '09', september: '09',
  oct: '10', october: '10',
  nov: '11', november: '11',
  dec: '12', december: '12',
};

function parseDateToken(text: string): string | undefined {
  // YYYY-MM-DD
  const isoMatch = text.match(/\b(20\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/);
  if (isoMatch) return isoMatch[0];

  // MM/DD/YYYY or MM-DD-YYYY
  const slashMatch = text.match(/\b(0?[1-9]|1[0-2])[\/\-](0?[1-9]|[12]\d|3[01])[\/\-](20\d{2})\b/);
  if (slashMatch) {
    const [, m, d, y] = slashMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  // Month DD, YYYY (e.g. May 12, 2026)
  const namedMatch = text.match(
    /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2}),?\s+(20\d{2})\b/i
  );
  if (namedMatch) {
    const [, mon, d, y] = namedMatch;
    const mm = MONTH_MAP[mon.toLowerCase()];
    if (mm) return `${y}-${mm}-${d.padStart(2, '0')}`;
  }

  // DD Month YYYY (e.g. 12 May 2026)
  const revNamedMatch = text.match(
    /\b(\d{1,2})\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(20\d{2})\b/i
  );
  if (revNamedMatch) {
    const [, d, mon, y] = revNamedMatch;
    const mm = MONTH_MAP[mon.toLowerCase()];
    if (mm) return `${y}-${mm}-${d.padStart(2, '0')}`;
  }

  return undefined;
}

/**
 * Offline parser for raw BIR eBIRForms confirmation emails and ePayment receipts
 * (LandBank Link.Biz, DBP PayTax, GCash, Maya, MyEG).
 */
export function parseBirConfirmationEmail(rawText: string): ParsedConfirmation {
  const text = rawText.trim();
  const result: ParsedConfirmation = { matchedFields: [] };
  if (!text) return result;

  // 1. BIR Form number
  const formMatch = text.match(/\b(1701Q|1701A|1701|2551Q|2550Q)\b/i);
  if (formMatch) {
    result.form = formMatch[1].toUpperCase() as BirFormType;
    result.matchedFields.push('Form');
  }

  // 2. Period (Q1–Q4 or Annual)
  const qMatch = text.match(/\b(?:quarter\s*[:#-]?\s*([1-4])|Q([1-4])|([1-4])(?:st|nd|rd|th)\s+quarter)\b/i);
  if (qMatch) {
    const q = qMatch[1] || qMatch[2] || qMatch[3];
    result.period = `Q${q}` as 'Q1' | 'Q2' | 'Q3' | 'Q4';
    result.matchedFields.push('Period');
  } else if (/\bannual\b/i.test(text) || result.form === '1701A' || result.form === '1701') {
    result.period = 'ANNUAL';
    result.matchedFields.push('Period');
  }

  // 3. Return period tax year
  const returnYearMatch = text.match(/(?:tax\s*year|taxable\s*year|return\s*period|for\s*the\s*year)[^\n\d]{0,20}(20\d{2})/i);
  if (returnYearMatch) {
    result.taxYear = Number(returnYearMatch[1]);
    result.matchedFields.push('Tax Year');
  }

  // 4. Date filed / received
  const dateLineMatch = text.match(/(?:date\s*(?:filed|submitted|received|of\s*payment|paid)|timestamp|received\s*on)[^\n\r]{0,60}/i);
  const parsedDate = (dateLineMatch && parseDateToken(dateLineMatch[0])) || parseDateToken(text);
  if (parsedDate) {
    result.dateFiled = parsedDate;
    result.matchedFields.push('Date');
  }

  // 5. BIR Email Confirmation / TRRC / Filing Reference Number
  const confPatterns = [
    /(?:TRRC\s*(?:number|no\.?|#)?|email\s*confirmation\s*(?:number|no\.?|#)?|confirmation\s*(?:number|no\.?|code|#)|filing\s*reference\s*(?:number|no\.?|#)|transaction\s*(?:number|no\.?|id|#))\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-]{4,35})/i,
    /\b(TRRC[\-A-Z0-9]{4,30})\b/i,
  ];
  for (const pat of confPatterns) {
    const m = text.match(pat);
    if (m) {
      result.birConfirmationNo = m[1].trim();
      result.matchedFields.push('Confirmation #');
      break;
    }
  }

  // 6. Payment Channel Detection
  const channels: { name: string; regex: RegExp }[] = [
    { name: 'LandBank Link.BizPortal', regex: /\b(?:landbank|lbp|link\.?biz)\b/i },
    { name: 'DBP PayTax', regex: /\b(?:dbp|paytax)\b/i },
    { name: 'GCash', regex: /\bgcash\b/i },
    { name: 'Maya', regex: /\b(?:maya|paymaya)\b/i },
    { name: 'MyEG Philippines', regex: /\bmyeg\b/i },
    { name: 'UnionBank', regex: /\bunionbank\b/i },
    { name: 'BPI', regex: /\bbpi\b/i },
    { name: 'BDO', regex: /\bbdo\b/i },
  ];
  for (const ch of channels) {
    if (ch.regex.test(text)) {
      result.paymentChannel = ch.name;
      result.matchedFields.push('Channel');
      break;
    }
  }

  // 7. Payment Reference #
  const payRefMatch = text.match(
    /(?:payment\s*ref(?:erence)?|epay\s*ref(?:erence)?|reference\s*(?:no\.?|number|#)|OR\s*(?:no\.?|number|#)|ref\s*(?:no\.?|#))\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-]{4,30})/i
  );
  if (payRefMatch && payRefMatch[1].trim() !== result.birConfirmationNo) {
    result.paymentRef = payRefMatch[1].trim();
    result.matchedFields.push('Payment Ref #');
  }

  // 8. Amount Paid (PHP / ₱)
  const amountMatch = text.match(
    /(?:amount\s*paid|total\s*(?:amount\s*)?(?:paid|payable|due)|tax\s*paid|payment\s*amount)[^\d₱P]{0,16}(?:PHP|Php|₱|P)?\s*([\d,]+(?:\.\d{1,2})?)/i
  );
  if (amountMatch) {
    const val = Number(amountMatch[1].replace(/,/g, ''));
    if (Number.isFinite(val) && val >= 0) {
      result.amountPaid = val;
      result.matchedFields.push('Amount Paid');
    }
  }

  // 9. Infer Status
  if (result.paymentRef || (result.amountPaid !== undefined && result.amountPaid > 0 && result.paymentChannel)) {
    result.status = 'paid';
  } else if (result.birConfirmationNo || /successfully\s*received|has\s*been\s*received|accepted\s*by\s*bir/i.test(text)) {
    result.status = 'filed';
  }

  return result;
}
