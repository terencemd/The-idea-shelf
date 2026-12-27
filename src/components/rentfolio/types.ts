export type RentfolioTab = 'ledger' | 'units' | 'leases' | 'submeters' | 'maintenance' | 'exports';
export type LedgerPeriodMode = 'month' | 'quarter' | 'year';
export type UnitType = 'Studio' | '1BR' | '2BR' | 'Bedspace' | 'Commercial' | 'Other';
export type UnitStatus = 'occupied' | 'vacant' | 'maintenance';
export type UtilityKind = 'electric' | 'water';
export type PaymentMethod = 'GCash' | 'Maya' | 'Bank Transfer' | 'Cash' | 'Check';
export type MaintenancePriority = 'Low' | 'Medium' | 'High';
export type MaintenanceStatus = 'Open' | 'In Progress' | 'Done';

export interface PropertyItem {
  id: string;
  name: string;
  address: string;
}

export interface RentalUnit {
  id: string;
  propertyId: string;
  unitCode: string;
  type: UnitType;
  monthlyRentPhp: number;
  depositPhp: number;
  status: UnitStatus;
}

export interface LeaseRecord {
  id: string;
  unitId: string;
  tenantName: string;
  phone: string;
  email: string;
  startDate: string;
  endDate: string;
  dueDay: number;
  monthlyRentPhp: number;
  securityDepositPhp: number;
  advanceRentPhp: number;
  notes: string;
}

export interface SubmeterReading {
  id: string;
  unitId: string;
  monthKey: string; // YYYY-MM
  utility: UtilityKind;
  prevReading: number;
  currReading: number;
  ratePerUnit: number;
  amountPhp: number;
  readingDate: string;
}

export interface RentPayment {
  id: string;
  unitId: string;
  monthKey: string; // YYYY-MM
  datePaid: string;
  amountPhp: number;
  method: PaymentMethod;
  reference: string;
  note: string;
}

export interface MaintenanceNote {
  id: string;
  unitId: string;
  title: string;
  category: 'Plumbing' | 'Electrical' | 'Appliance' | 'Painting' | 'Roofing' | 'Other';
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  costPhp: number;
  loggedDate: string;
  notes: string;
}

export interface RentfolioState {
  version: number;
  portfolioName: string;
  periodMode: LedgerPeriodMode;
  activeMonth: string; // YYYY-MM
  defaultElectricRate: number;
  defaultWaterRate: number;
  properties: PropertyItem[];
  units: RentalUnit[];
  leases: LeaseRecord[];
  meterReadings: SubmeterReading[];
  payments: RentPayment[];
  maintenance: MaintenanceNote[];
}
