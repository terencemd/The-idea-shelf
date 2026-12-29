import type {
  Employee,
  LeaveRequest,
  RosterConflict,
  RosterViewMode,
  ShiftColor,
  ShiftCraftState,
  ShiftTemplate,
} from './types';

export const SHIFTCRAFT_STORAGE_KEY = 'the_idea_shelf_shiftcraft_v1';

export const SHIFT_COLOR_STYLES: Record<
  ShiftColor,
  {
    label: string;
    cell: string;
    badge: string;
    dot: string;
    excelArgb: string;
    excelTextArgb: string;
  }
> = {
  teal: {
    label: 'Teal',
    cell: 'bg-[#F4F4F5] text-[#111827] border-[#D4D4D8] dark:bg-[#27272A] dark:text-[#FAFAFA] dark:border-[#3F3F46]',
    badge: 'bg-[#18181B] text-white dark:bg-[#3F3F46]',
    dot: 'bg-[#18181B] dark:bg-[#FAFAFA]',
    excelArgb: 'FFE1F3F2',
    excelTextArgb: 'FF0F5C59',
  },
  amber: {
    label: 'Ochre',
    cell: 'bg-[#FDF0D5] text-[#8B5E1A] border-[#F0D39A] dark:bg-[#E9A84A]/20 dark:text-[#F4C97D] dark:border-[#E9A84A]/45',
    badge: 'bg-[#D69232] text-white',
    dot: 'bg-[#E9A84A]',
    excelArgb: 'FFFDF0D5',
    excelTextArgb: 'FF8B5E1A',
  },
  navy: {
    label: 'Navy',
    cell: 'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1] dark:bg-[#334155]/35 dark:text-[#E2E8F0] dark:border-[#475569]/50',
    badge: 'bg-[#334155] text-white',
    dot: 'bg-[#334155]',
    excelArgb: 'FFE4E9F2',
    excelTextArgb: 'FF17243B',
  },
  sage: {
    label: 'Sage',
    cell: 'bg-[#E8F1E4] text-[#2F5B2A] border-[#C5DBBC] dark:bg-[#3C6E36]/25 dark:text-[#A9D6A2] dark:border-[#4F8948]/50',
    badge: 'bg-[#3C6E36] text-white',
    dot: 'bg-[#4E8447]',
    excelArgb: 'FFE8F1E4',
    excelTextArgb: 'FF2F5B2A',
  },
  rose: {
    label: 'Terracotta',
    cell: 'bg-[#F8E7E4] text-[#8A3B31] border-[#E7C2BC] dark:bg-[#9E473D]/25 dark:text-[#F0B3AB] dark:border-[#B8594E]/50',
    badge: 'bg-[#A14B40] text-white',
    dot: 'bg-[#B85C50]',
    excelArgb: 'FFF8E7E4',
    excelTextArgb: 'FF8A3B31',
  },
  slate: {
    label: 'Paper / Off',
    cell: 'bg-[#F2ECE0] text-[#5F6878] border-[#E0D6C3] dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700',
    badge: 'bg-[#7A7467] text-white',
    dot: 'bg-[#8E8677]',
    excelArgb: 'FFF2ECE0',
    excelTextArgb: 'FF5F6878',
  },
};

export const DAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DAY_NAMES_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function createId(prefix = 'sc'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(dateKey: string, delta: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return toDateKey(d);
}

export function getMondayOfWeek(dateKey: string): string {
  const d = parseDateKey(dateKey);
  const day = d.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return toDateKey(d);
}

export function getVisibleDates(anchorDate: string, mode: RosterViewMode): string[] {
  if (mode === 'week') {
    const start = getMondayOfWeek(anchorDate);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }
  if (mode === 'fortnight') {
    const start = getMondayOfWeek(anchorDate);
    return Array.from({ length: 14 }, (_, i) => addDays(start, i));
  }
  const d = parseDateKey(anchorDate);
  const year = d.getFullYear();
  const month = d.getMonth();
  const totalDays = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: totalDays }, (_, i) => toDateKey(new Date(year, month, i + 1)));
}

export function shiftAnchorDate(anchorDate: string, mode: RosterViewMode, dir: -1 | 1): string {
  if (mode === 'week') return addDays(anchorDate, dir * 7);
  if (mode === 'fortnight') return addDays(anchorDate, dir * 14);
  const d = parseDateKey(anchorDate);
  d.setDate(1);
  d.setMonth(d.getMonth() + dir);
  return toDateKey(d);
}

export function formatPeriodLabel(dates: string[], mode: RosterViewMode): string {
  if (dates.length === 0) return '';
  if (mode === 'month') {
    const d = parseDateKey(dates[0]);
    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }
  const s = parseDateKey(dates[0]);
  const e = parseDateKey(dates[dates.length - 1]);
  const sameYear = s.getFullYear() === e.getFullYear();
  const startTxt = s.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
  const endTxt = e.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return `${startTxt} – ${endTxt}`;
}

export function computePaidHours(startTime: string, endTime: string, breakMinutes: number, isOff: boolean): number {
  if (isOff) return 0;
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  if (!Number.isFinite(sh) || !Number.isFinite(eh)) return 0;
  let startMin = sh * 60 + (sm || 0);
  let endMin = eh * 60 + (em || 0);
  if (endMin <= startMin) endMin += 24 * 60; // overnight shift
  const worked = Math.max(0, endMin - startMin - Math.max(0, breakMinutes || 0));
  return Math.round((worked / 60) * 100) / 100;
}

export function assignmentKey(employeeId: string, dateKey: string): string {
  return `${employeeId}::${dateKey}`;
}

export function countDaysInclusive(startDate: string, endDate: string): number {
  const s = parseDateKey(startDate).getTime();
  const e = parseDateKey(endDate).getTime();
  if (e < s) return 0;
  return Math.floor((e - s) / 86400000) + 1;
}

export function getApprovedLeaveForDate(leaves: LeaveRequest[], employeeId: string, dateKey: string): LeaveRequest | undefined {
  return leaves.find(
    (l) =>
      l.employeeId === employeeId &&
      l.status === 'approved' &&
      dateKey >= l.startDate &&
      dateKey <= l.endDate,
  );
}

export function getEmployeeLeaveUsed(leaves: LeaveRequest[], employeeId: string, type: LeaveRequest['type']): number {
  return leaves
    .filter((l) => l.employeeId === employeeId && l.status === 'approved' && l.type === type)
    .reduce((sum, l) => sum + countDaysInclusive(l.startDate, l.endDate), 0);
}

export function isOvernightShift(tpl: ShiftTemplate | undefined): boolean {
  if (!tpl || tpl.isOff) return false;
  const [sh, sm] = tpl.startTime.split(':').map(Number);
  const [eh, em] = tpl.endTime.split(':').map(Number);
  return eh * 60 + (em || 0) <= sh * 60 + (sm || 0);
}

export function isMorningShift(tpl: ShiftTemplate | undefined): boolean {
  if (!tpl || tpl.isOff) return false;
  const [sh] = tpl.startTime.split(':').map(Number);
  return sh < 10;
}

export const DEFAULT_SHIFT_TEMPLATES: ShiftTemplate[] = [
  {
    id: 'tpl_morning',
    code: 'M',
    name: 'Morning',
    startTime: '06:00',
    endTime: '14:00',
    breakMinutes: 30,
    paidHours: 7.5,
    color: 'teal',
    isOff: false,
    minStaffPerDay: 1,
  },
  {
    id: 'tpl_afternoon',
    code: 'A',
    name: 'Afternoon',
    startTime: '14:00',
    endTime: '22:00',
    breakMinutes: 30,
    paidHours: 7.5,
    color: 'amber',
    isOff: false,
    minStaffPerDay: 1,
  },
  {
    id: 'tpl_night',
    code: 'N',
    name: 'Night',
    startTime: '22:00',
    endTime: '06:00',
    breakMinutes: 30,
    paidHours: 7.5,
    color: 'navy',
    isOff: false,
    minStaffPerDay: 1,
  },
  {
    id: 'tpl_fullday',
    code: 'FD',
    name: 'Clinic Day',
    startTime: '08:00',
    endTime: '17:00',
    breakMinutes: 60,
    paidHours: 8,
    color: 'sage',
    isOff: false,
    minStaffPerDay: 0,
  },
  {
    id: 'tpl_off',
    code: 'OFF',
    name: 'Rest Day',
    startTime: '00:00',
    endTime: '00:00',
    breakMinutes: 0,
    paidHours: 0,
    color: 'slate',
    isOff: true,
    minStaffPerDay: 0,
  },
];

export function createEmptyState(): ShiftCraftState {
  const today = toDateKey(new Date());
  return {
    workspaceName: 'My Team Duty Roster',
    viewMode: 'week',
    anchorDate: today,
    shiftTemplates: DEFAULT_SHIFT_TEMPLATES,
    employees: [],
    assignments: {},
    leaves: [],
    dailyNotes: {},
    rotationPattern: ['tpl_morning', 'tpl_morning', 'tpl_afternoon', 'tpl_afternoon', 'tpl_night', 'tpl_off', 'tpl_off'],
    restAfterNightRequired: true,
    maxConsecutiveDays: 6,
    updatedAt: new Date().toISOString(),
  };
}

export function createClinicSampleState(): ShiftCraftState {
  const today = toDateKey(new Date());
  const monday = getMondayOfWeek(today);
  const templates = DEFAULT_SHIFT_TEMPLATES;
  const employees: Employee[] = [
    {
      id: 'emp_s1',
      name: 'Sample — Nurse Elena Santos',
      role: 'Staff Nurse',
      department: 'Nursing',
      weeklyTargetHours: 40,
      preferredOffDay: 0,
      annualLeaveAllowance: 12,
      sickLeaveAllowance: 10,
      hourlyRatePhp: 195,
      active: true,
      notes: 'Sample record for previewing rotating duty rosters.',
    },
    {
      id: 'emp_s2',
      name: 'Sample — Nurse Carlo Reyes',
      role: 'Charge Nurse',
      department: 'Nursing',
      weeklyTargetHours: 40,
      preferredOffDay: 6,
      annualLeaveAllowance: 12,
      sickLeaveAllowance: 10,
      hourlyRatePhp: 230,
      active: true,
    },
    {
      id: 'emp_s3',
      name: 'Sample — RadTech Mia Lim',
      role: 'Radiologic Technologist',
      department: 'Imaging',
      weeklyTargetHours: 40,
      preferredOffDay: 3,
      annualLeaveAllowance: 12,
      sickLeaveAllowance: 10,
      hourlyRatePhp: 205,
      active: true,
    },
    {
      id: 'emp_s4',
      name: 'Sample — RadTech Paolo Cruz',
      role: 'Radiologic Technologist',
      department: 'Imaging',
      weeklyTargetHours: 40,
      preferredOffDay: 2,
      annualLeaveAllowance: 12,
      sickLeaveAllowance: 10,
      hourlyRatePhp: 205,
      active: true,
    },
    {
      id: 'emp_s5',
      name: 'Sample — Ana Mendoza',
      role: 'Front Desk Coordinator',
      department: 'Admin',
      weeklyTargetHours: 40,
      preferredOffDay: 0,
      annualLeaveAllowance: 10,
      sickLeaveAllowance: 8,
      hourlyRatePhp: 145,
      active: true,
    },
    {
      id: 'emp_s6',
      name: 'Sample — Mark Villanueva',
      role: 'Utility / Support Staff',
      department: 'Admin',
      weeklyTargetHours: 40,
      preferredOffDay: 1,
      annualLeaveAllowance: 10,
      sickLeaveAllowance: 8,
      hourlyRatePhp: 120,
      active: true,
    },
  ];

  const pattern = ['tpl_morning', 'tpl_morning', 'tpl_afternoon', 'tpl_afternoon', 'tpl_night', 'tpl_off', 'tpl_off'];
  const assignments: Record<string, string> = {};
  const leaveDate = addDays(monday, 4);

  const leaves: LeaveRequest[] = [
    {
      id: 'lv_s1',
      employeeId: 'emp_s3',
      type: 'Annual',
      startDate: leaveDate,
      endDate: addDays(monday, 5),
      status: 'approved',
      reason: 'Sample approved leave entry',
      createdAt: new Date().toISOString(),
    },
  ];

  for (let i = 0; i < 14; i++) {
    const dk = addDays(monday, i);
    employees.forEach((emp, idx) => {
      if (emp.department === 'Admin') {
        const dow = parseDateKey(dk).getDay();
        if (dow === emp.preferredOffDay) {
          assignments[assignmentKey(emp.id, dk)] = 'tpl_off';
        } else {
          assignments[assignmentKey(emp.id, dk)] = 'tpl_fullday';
        }
        return;
      }
      if (getApprovedLeaveForDate(leaves, emp.id, dk)) return;
      const tplId = pattern[(i + idx * 2) % pattern.length];
      assignments[assignmentKey(emp.id, dk)] = tplId;
    });
  }

  return {
    workspaceName: 'Sample Clinic Duty Roster',
    viewMode: 'week',
    anchorDate: today,
    shiftTemplates: templates,
    employees,
    assignments,
    leaves,
    dailyNotes: {
      [monday]: 'Sample note: Monday team endorsement at 07:45 AM.',
    },
    rotationPattern: pattern,
    restAfterNightRequired: true,
    maxConsecutiveDays: 6,
    updatedAt: new Date().toISOString(),
  };
}

export function createSmallBizSampleState(): ShiftCraftState {
  const today = toDateKey(new Date());
  const monday = getMondayOfWeek(today);
  const templates: ShiftTemplate[] = [
    {
      id: 'tpl_open',
      code: 'OP',
      name: 'Opening',
      startTime: '07:00',
      endTime: '15:00',
      breakMinutes: 60,
      paidHours: 7,
      color: 'teal',
      isOff: false,
      minStaffPerDay: 1,
    },
    {
      id: 'tpl_mid',
      code: 'MD',
      name: 'Mid Shift',
      startTime: '11:00',
      endTime: '19:00',
      breakMinutes: 60,
      paidHours: 7,
      color: 'sage',
      isOff: false,
      minStaffPerDay: 1,
    },
    {
      id: 'tpl_close',
      code: 'CL',
      name: 'Closing',
      startTime: '14:00',
      endTime: '22:00',
      breakMinutes: 60,
      paidHours: 7,
      color: 'amber',
      isOff: false,
      minStaffPerDay: 1,
    },
    {
      id: 'tpl_off',
      code: 'OFF',
      name: 'Rest Day',
      startTime: '00:00',
      endTime: '00:00',
      breakMinutes: 0,
      paidHours: 0,
      color: 'slate',
      isOff: true,
      minStaffPerDay: 0,
    },
  ];
  const employees: Employee[] = [
    {
      id: 'emp_b1',
      name: 'Sample — Joy Bautista',
      role: 'Store Lead',
      department: 'Floor',
      weeklyTargetHours: 42,
      preferredOffDay: 2,
      annualLeaveAllowance: 10,
      sickLeaveAllowance: 7,
      hourlyRatePhp: 135,
      active: true,
    },
    {
      id: 'emp_b2',
      name: 'Sample — Miguel Tan',
      role: 'Barista',
      department: 'Counter',
      weeklyTargetHours: 35,
      preferredOffDay: 1,
      annualLeaveAllowance: 8,
      sickLeaveAllowance: 7,
      hourlyRatePhp: 105,
      active: true,
    },
    {
      id: 'emp_b3',
      name: 'Sample — Bea Navarro',
      role: 'Barista / Cashier',
      department: 'Counter',
      weeklyTargetHours: 35,
      preferredOffDay: 3,
      annualLeaveAllowance: 8,
      sickLeaveAllowance: 7,
      hourlyRatePhp: 105,
      active: true,
    },
    {
      id: 'emp_b4',
      name: 'Sample — Leo Dizon',
      role: 'Kitchen Prep',
      department: 'Kitchen',
      weeklyTargetHours: 42,
      preferredOffDay: 4,
      annualLeaveAllowance: 8,
      sickLeaveAllowance: 7,
      hourlyRatePhp: 110,
      active: true,
    },
  ];
  const pattern = ['tpl_open', 'tpl_open', 'tpl_mid', 'tpl_close', 'tpl_close', 'tpl_off'];
  const assignments: Record<string, string> = {};
  for (let i = 0; i < 14; i++) {
    const dk = addDays(monday, i);
    employees.forEach((emp, idx) => {
      assignments[assignmentKey(emp.id, dk)] = pattern[(i + idx * 2) % pattern.length];
    });
  }
  return {
    workspaceName: 'Sample Café / Retail Roster',
    viewMode: 'week',
    anchorDate: today,
    shiftTemplates: templates,
    employees,
    assignments,
    leaves: [],
    dailyNotes: {},
    rotationPattern: pattern,
    restAfterNightRequired: false,
    maxConsecutiveDays: 6,
    updatedAt: new Date().toISOString(),
  };
}

export function loadShiftCraftState(): ShiftCraftState {
  try {
    const raw = localStorage.getItem(SHIFTCRAFT_STORAGE_KEY);
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw) as Partial<ShiftCraftState>;
    if (!parsed || !Array.isArray(parsed.shiftTemplates) || !Array.isArray(parsed.employees)) {
      return createEmptyState();
    }
    return {
      ...createEmptyState(),
      ...parsed,
    };
  } catch {
    return createEmptyState();
  }
}

export function saveShiftCraftState(state: ShiftCraftState): void {
  try {
    localStorage.setItem(SHIFTCRAFT_STORAGE_KEY, JSON.stringify({ ...state, updatedAt: new Date().toISOString() }));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function generateRotationAssignments(
  state: ShiftCraftState,
  targetDates: string[],
  targetEmployees: Employee[],
  overwriteExisting: boolean,
): Record<string, string> {
  const validPattern = state.rotationPattern.filter((id) => state.shiftTemplates.some((t) => t.id === id));
  if (validPattern.length === 0) return state.assignments;

  const next = { ...state.assignments };
  targetEmployees.forEach((emp, idx) => {
    targetDates.forEach((dk, dayIdx) => {
      const key = assignmentKey(emp.id, dk);
      if (!overwriteExisting && next[key]) return;
      if (getApprovedLeaveForDate(state.leaves, emp.id, dk)) {
        delete next[key];
        return;
      }
      const step = (dayIdx + idx) % validPattern.length;
      next[key] = validPattern[step];
    });
  });
  return next;
}

export function analyzeRosterConflicts(state: ShiftCraftState, visibleDates: string[]): RosterConflict[] {
  const conflicts: RosterConflict[] = [];
  const tplMap = new Map(state.shiftTemplates.map((t) => [t.id, t]));
  const activeEmployees = state.employees.filter((e) => e.active);
  const weeksMultiplier = Math.max(1, visibleDates.length / 7);

  for (const emp of activeEmployees) {
    let consecutive = 0;
    let totalHours = 0;
    let prevTpl: ShiftTemplate | undefined;

    for (let i = 0; i < visibleDates.length; i++) {
      const dk = visibleDates[i];
      const tplId = state.assignments[assignmentKey(emp.id, dk)];
      const tpl = tplId ? tplMap.get(tplId) : undefined;
      const leave = getApprovedLeaveForDate(state.leaves, emp.id, dk);

      if (leave && tpl && !tpl.isOff) {
        conflicts.push({
          id: `lv_${emp.id}_${dk}`,
          severity: 'error',
          kind: 'leave_overlap',
          employeeId: emp.id,
          date: dk,
          message: `${emp.name} is scheduled (${tpl.code}) on ${dk} despite approved ${leave.type} leave.`,
        });
      }

      if (tpl && !tpl.isOff) {
        totalHours += tpl.paidHours;
        consecutive += 1;
        if (consecutive > state.maxConsecutiveDays && consecutive === state.maxConsecutiveDays + 1) {
          conflicts.push({
            id: `con_${emp.id}_${dk}`,
            severity: 'warning',
            kind: 'consecutive',
            employeeId: emp.id,
            date: dk,
            message: `${emp.name} reaches ${consecutive} consecutive work days on ${dk} (limit: ${state.maxConsecutiveDays}).`,
          });
        }
        if (state.restAfterNightRequired && isOvernightShift(prevTpl) && isMorningShift(tpl)) {
          conflicts.push({
            id: `trn_${emp.id}_${dk}`,
            severity: 'error',
            kind: 'turnaround',
            employeeId: emp.id,
            date: dk,
            message: `${emp.name} has an overnight shift (${prevTpl?.code}) directly before morning shift (${tpl.code}) on ${dk}.`,
          });
        }
      } else {
        consecutive = 0;
      }
      prevTpl = tpl;
    }

    const periodTarget = emp.weeklyTargetHours * weeksMultiplier;
    if (periodTarget > 0 && totalHours > periodTarget + 0.01) {
      const ot = Math.round((totalHours - periodTarget) * 10) / 10;
      conflicts.push({
        id: `ot_${emp.id}`,
        severity: 'warning',
        kind: 'overtime',
        employeeId: emp.id,
        message: `${emp.name} is over target hours by +${ot}h (${totalHours.toFixed(1)}h / ${periodTarget.toFixed(1)}h).`,
      });
    }
  }

  for (const dk of visibleDates) {
    for (const tpl of state.shiftTemplates) {
      if (tpl.isOff || tpl.minStaffPerDay <= 0) continue;
      let count = 0;
      for (const emp of activeEmployees) {
        if (state.assignments[assignmentKey(emp.id, dk)] === tpl.id && !getApprovedLeaveForDate(state.leaves, emp.id, dk)) {
          count += 1;
        }
      }
      if (count < tpl.minStaffPerDay) {
        conflicts.push({
          id: `cov_${tpl.id}_${dk}`,
          severity: 'warning',
          kind: 'understaffed',
          date: dk,
          message: `${tpl.name} (${tpl.code}) on ${dk} has ${count}/${tpl.minStaffPerDay} staff assigned.`,
        });
      }
    }
  }

  return conflicts;
}
