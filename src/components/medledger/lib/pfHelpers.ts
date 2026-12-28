import { IncomeEntry, PfPaymentStatus } from '../types/tax';

export function getExpectedNet(entry: Pick<IncomeEntry, 'grossAmount' | 'taxWithheldAtSource' | 'hospitalDeduction'>): number {
  return Math.max(0, entry.grossAmount - (entry.taxWithheldAtSource || 0) - (entry.hospitalDeduction || 0));
}

export function getReceivedAmount(entry: Pick<IncomeEntry, 'grossAmount' | 'taxWithheldAtSource' | 'hospitalDeduction' | 'receivedAmount'>): number {
  if (entry.receivedAmount !== undefined && Number.isFinite(entry.receivedAmount)) {
    return entry.receivedAmount;
  }
  return getExpectedNet(entry);
}

/**
 * Positive = still owed (outstanding / shortfall)
 * Zero = settled
 * Negative = overpaid
 */
export function getPfBalance(entry: Pick<IncomeEntry, 'grossAmount' | 'taxWithheldAtSource' | 'hospitalDeduction' | 'receivedAmount'>): number {
  return getExpectedNet(entry) - getReceivedAmount(entry);
}

export function getPfDue(entry: Pick<IncomeEntry, 'grossAmount' | 'taxWithheldAtSource' | 'hospitalDeduction' | 'receivedAmount'>): number {
  return Math.max(0, getPfBalance(entry));
}

/**
 * Discrepancy applies when cash was received and does not match expected net.
 */
export function getPfDiscrepancy(entry: Pick<IncomeEntry, 'grossAmount' | 'taxWithheldAtSource' | 'hospitalDeduction' | 'receivedAmount'>): number {
  const rec = getReceivedAmount(entry);
  if (rec <= 0) return 0;
  return Math.abs(getPfBalance(entry));
}

export function getPfStatus(entry: Pick<IncomeEntry, 'grossAmount' | 'taxWithheldAtSource' | 'hospitalDeduction' | 'receivedAmount'>): PfPaymentStatus {
  const bal = getPfBalance(entry);
  const rec = getReceivedAmount(entry);
  if (Math.abs(bal) < 0.01) return 'Paid';
  if (bal < 0) return 'Overpaid';
  if (rec > 0) return 'Short paid';
  return 'Pending';
}

export interface PayerRollup {
  name: string;
  items: IncomeEntry[];
  gross: number;
  taxWithheld: number;
  hospitalDeduction: number;
  expectedNet: number;
  received: number;
  outstanding: number;
  discrepancy: number;
}

export function groupIncomeByField(
  entries: IncomeEntry[],
  field: 'payorName' | 'facilityName'
): PayerRollup[] {
  const map = new Map<string, IncomeEntry[]>();
  for (const entry of entries) {
    const raw = field === 'facilityName' ? entry.facilityName || entry.payorName : entry.payorName;
    const key = raw?.trim() || 'Unspecified';
    const list = map.get(key);
    if (list) list.push(entry);
    else map.set(key, [entry]);
  }

  return Array.from(map.entries())
    .map(([name, items]) => {
      const gross = items.reduce((s, i) => s + i.grossAmount, 0);
      const taxWithheld = items.reduce((s, i) => s + (i.taxWithheldAtSource || 0), 0);
      const hospitalDeduction = items.reduce((s, i) => s + (i.hospitalDeduction || 0), 0);
      const expectedNet = items.reduce((s, i) => s + getExpectedNet(i), 0);
      const received = items.reduce((s, i) => s + getReceivedAmount(i), 0);
      const outstanding = items.reduce((s, i) => s + getPfDue(i), 0);
      const discrepancy = items.reduce((s, i) => s + getPfDiscrepancy(i), 0);
      return {
        name,
        items,
        gross,
        taxWithheld,
        hospitalDeduction,
        expectedNet,
        received,
        outstanding,
        discrepancy,
      };
    })
    .sort((a, b) => b.gross - a.gross);
}

export const KNOWN_PH_HOSPITALS = [
  'St. Luke’s Medical Center - Ermita',
  'St. Luke’s Medical Center - BGC',
  'St. Luke’s Medical Center - QC',
  'Makati Medical Center',
  'The Medical City',
  'Manila Doctors Hospital',
  'Asian Hospital and Medical Center',
  'Cardinal Santos Medical Center',
  'Private Clinic / OPD',
];

export const KNOWN_PH_HMOS = [
  'Maxicare Healthcare Corp.',
  'Intellicare (Asalus Corp.)',
  'MediCard Philippines Inc.',
  'PhilCare (PhilhealthCare Inc.)',
  'Private / Self-Pay',
];
