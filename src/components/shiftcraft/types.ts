export type ShiftColor = 'teal' | 'amber' | 'navy' | 'sage' | 'rose' | 'slate';

export type LeaveType = 'Annual' | 'Sick' | 'Emergency' | 'Unpaid' | 'CTO';

export type LeaveStatus = 'pending' | 'approved' | 'declined';

export type RosterViewMode = 'week' | 'fortnight' | 'month';

export type ShiftCraftTab = 'roster' | 'staff' | 'shifts' | 'leaves' | 'reports';

export interface ShiftTemplate {
  id: string;
  code: string;
  name: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  breakMinutes: number;
  paidHours: number;
  color: ShiftColor;
  isOff: boolean;
  minStaffPerDay: number;
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  department: string;
  weeklyTargetHours: number;
  preferredOffDay: number; // 0 = Sun ... 6 = Sat, -1 = None
  annualLeaveAllowance: number;
  sickLeaveAllowance: number;
  hourlyRatePhp: number;
  active: boolean;
  notes?: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  type: LeaveType;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  status: LeaveStatus;
  reason: string;
  createdAt: string;
}

export interface RosterConflict {
  id: string;
  severity: 'error' | 'warning';
  kind: 'leave_overlap' | 'turnaround' | 'consecutive' | 'overtime' | 'understaffed';
  employeeId?: string;
  date?: string;
  message: string;
}

export interface ShiftCraftState {
  workspaceName: string;
  viewMode: RosterViewMode;
  anchorDate: string; // YYYY-MM-DD
  shiftTemplates: ShiftTemplate[];
  employees: Employee[];
  assignments: Record<string, string>; // key = `${employeeId}::${YYYY-MM-DD}`, val = shiftTemplateId
  leaves: LeaveRequest[];
  dailyNotes: Record<string, string>; // key = YYYY-MM-DD
  rotationPattern: string[]; // array of shiftTemplateIds
  restAfterNightRequired: boolean;
  maxConsecutiveDays: number;
  updatedAt: string;
}
