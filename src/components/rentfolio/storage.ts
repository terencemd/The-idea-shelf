import type { RentfolioState } from './types';

const STORAGE_KEY = 'tis_rentfolio_state_v1';

export function currentMonthKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function todayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr) || new Date().getFullYear();
  const m = (Number(mStr) || 1) - 1;
  const next = new Date(y, m + delta, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const d = new Date(Number(yStr) || 2026, (Number(mStr) || 1) - 1, 1);
  return d.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
}

export function getPeriodMonthKeys(activeMonth: string, mode: 'month' | 'quarter' | 'year'): string[] {
  if (mode === 'month') return [activeMonth];
  if (mode === 'quarter') return [shiftMonthKey(activeMonth, -2), shiftMonthKey(activeMonth, -1), activeMonth];
  const keys: string[] = [];
  for (let i = -11; i <= 0; i++) keys.push(shiftMonthKey(activeMonth, i));
  return keys;
}

export function formatPhp(amount: number): string {
  return `PHP ${Number(amount || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function daysUntil(dateKey: string): number | null {
  if (!dateKey) return null;
  const target = new Date(`${dateKey}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function createSamplePortfolio(): RentfolioState {
  const mk = currentMonthKey();
  const td = todayDateKey();
  const year = new Date().getFullYear();
  return {
    version: 1,
    portfolioName: 'Sampaguita Residences (Sample)',
    periodMode: 'month',
    activeMonth: mk,
    defaultElectricRate: 12.5,
    defaultWaterRate: 45,
    properties: [
      { id: 'prop_main', name: 'Sampaguita Residences', address: 'Sample Street, Quezon City' },
    ],
    units: [
      { id: 'u_101', propertyId: 'prop_main', unitCode: 'Door 101', type: 'Studio', monthlyRentPhp: 8500, depositPhp: 17000, status: 'occupied' },
      { id: 'u_102', propertyId: 'prop_main', unitCode: 'Door 102', type: '1BR', monthlyRentPhp: 12000, depositPhp: 24000, status: 'occupied' },
      { id: 'u_201', propertyId: 'prop_main', unitCode: 'Door 201', type: 'Studio', monthlyRentPhp: 8500, depositPhp: 17000, status: 'occupied' },
    ],
    leases: [
      {
        id: 'l_101',
        unitId: 'u_101',
        tenantName: 'Sample Tenant A',
        phone: '0917-000-0101',
        email: '',
        startDate: `${year}-01-01`,
        endDate: `${year}-12-31`,
        dueDay: 5,
        monthlyRentPhp: 8500,
        securityDepositPhp: 17000,
        advanceRentPhp: 8500,
        notes: '1-year standard lease (replace with real tenant details).',
      },
      {
        id: 'l_102',
        unitId: 'u_102',
        tenantName: 'Sample Tenant B',
        phone: '0917-000-0102',
        email: '',
        startDate: `${year}-02-01`,
        endDate: `${year + 1}-01-31`,
        dueDay: 1,
        monthlyRentPhp: 12000,
        securityDepositPhp: 24000,
        advanceRentPhp: 12000,
        notes: 'Includes 1 motorcycle parking slot.',
      },
      {
        id: 'l_201',
        unitId: 'u_201',
        tenantName: 'Sample Tenant C',
        phone: '0917-000-0201',
        email: '',
        startDate: `${year}-03-15`,
        endDate: `${year + 1}-03-14`,
        dueDay: 15,
        monthlyRentPhp: 8500,
        securityDepositPhp: 17000,
        advanceRentPhp: 8500,
        notes: 'Submeter billing due alongside monthly rent.',
      },
    ],
    meterReadings: [
      { id: 'mr_1', unitId: 'u_101', monthKey: mk, utility: 'electric', prevReading: 1210, currReading: 1282, ratePerUnit: 12.5, amountPhp: 900, readingDate: td },
      { id: 'mr_2', unitId: 'u_101', monthKey: mk, utility: 'water', prevReading: 140, currReading: 146, ratePerUnit: 45, amountPhp: 270, readingDate: td },
      { id: 'mr_3', unitId: 'u_102', monthKey: mk, utility: 'electric', prevReading: 2040, currReading: 2148, ratePerUnit: 12.5, amountPhp: 1350, readingDate: td },
    ],
    payments: [
      { id: 'pay_1', unitId: 'u_101', monthKey: mk, datePaid: td, amountPhp: 9670, method: 'GCash', reference: 'SAMPLE-001', note: 'Full rent + utilities' },
      { id: 'pay_2', unitId: 'u_102', monthKey: mk, datePaid: td, amountPhp: 6000, method: 'Bank Transfer', reference: 'SAMPLE-002', note: 'Partial payment' },
    ],
    maintenance: [
      {
        id: 'mt_1',
        unitId: 'u_201',
        title: 'Kitchen faucet washer replacement',
        category: 'Plumbing',
        priority: 'Medium',
        status: 'Open',
        costPhp: 450,
        loggedDate: td,
        notes: 'Minor drip reported under sink.',
      },
    ],
  };
}

export function createEmptyPortfolio(): RentfolioState {
  return {
    version: 1,
    portfolioName: 'My Rental Portfolio',
    periodMode: 'month',
    activeMonth: currentMonthKey(),
    defaultElectricRate: 12.5,
    defaultWaterRate: 45,
    properties: [{ id: makeId('prop'), name: 'Main Property', address: '' }],
    units: [],
    leases: [],
    meterReadings: [],
    payments: [],
    maintenance: [],
  };
}

export function loadRentfolioState(): RentfolioState {
  if (typeof window === 'undefined') return createSamplePortfolio();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSamplePortfolio();
    const parsed = JSON.parse(raw) as Partial<RentfolioState>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.units)) {
      return createSamplePortfolio();
    }
    return {
      version: 1,
      portfolioName: String(parsed.portfolioName || 'My Rental Portfolio'),
      periodMode: parsed.periodMode === 'quarter' || parsed.periodMode === 'year' ? parsed.periodMode : 'month',
      activeMonth: typeof parsed.activeMonth === 'string' && /^\d{4}-\d{2}$/.test(parsed.activeMonth) ? parsed.activeMonth : currentMonthKey(),
      defaultElectricRate: Number(parsed.defaultElectricRate) || 12.5,
      defaultWaterRate: Number(parsed.defaultWaterRate) || 45,
      properties: Array.isArray(parsed.properties) ? parsed.properties : [],
      units: Array.isArray(parsed.units) ? parsed.units : [],
      leases: Array.isArray(parsed.leases) ? parsed.leases : [],
      meterReadings: Array.isArray(parsed.meterReadings) ? parsed.meterReadings : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      maintenance: Array.isArray(parsed.maintenance) ? parsed.maintenance : [],
    };
  } catch {
    return createSamplePortfolio();
  }
}

export function saveRentfolioState(state: RentfolioState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
