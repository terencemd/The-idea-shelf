import { z } from 'zod';
import { createLoadSkillTool } from '../skillLoader.ts';
import type { AgentAction, AgentTool } from '../types.ts';
import type { ProposedChange } from './medledgerTools.ts';

interface StaffItem {
  id: string;
  name: string;
  role?: string;
  department?: string;
  active?: boolean;
}

interface ShiftItem {
  id: string;
  code?: string;
  name: string;
  startTime?: string;
  endTime?: string;
  breakMinutes?: number;
  isOff?: boolean;
}

interface LeaveItem {
  employeeId: string;
  startDate: string;
  endDate: string;
  status?: string;
  type?: string;
}

function parseMinutes(hhmm?: string): number {
  if (!hhmm || !hhmm.includes(':')) return 0;
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function shiftPaidHours(shift: ShiftItem | undefined): number {
  if (!shift || shift.isOff) return 0;
  const start = parseMinutes(shift.startTime);
  const end = parseMinutes(shift.endTime);
  let diff = end - start;
  if (diff <= 0) diff += 24 * 60;
  return Math.max(0, Math.round(((diff - (shift.breakMinutes || 0)) / 60) * 100) / 100);
}

function isNightShift(shift: ShiftItem | undefined): boolean {
  if (!shift || shift.isOff) return false;
  const s = parseMinutes(shift.startTime);
  const e = parseMinutes(shift.endTime);
  return e <= s || s >= 20 * 60;
}

function isMorningShift(shift: ShiftItem | undefined): boolean {
  if (!shift || shift.isOff) return false;
  const s = parseMinutes(shift.startTime);
  return s >= 5 * 60 && s <= 11 * 60;
}

function addDaysKey(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + delta));
  return dt.toISOString().slice(0, 10);
}

function isWeekendKey(dateKey: string): boolean {
  const [y, m, d] = dateKey.split('-').map(Number);
  const day = new Date(Date.UTC(y, (m || 1) - 1, d || 1)).getUTCDay();
  return day === 0 || day === 6;
}

function hasApprovedLeave(leaves: LeaveItem[], employeeId: string, dateKey: string): LeaveItem | undefined {
  return leaves.find(
    (l) =>
      l.employeeId === employeeId &&
      (l.status === undefined || l.status === 'approved') &&
      dateKey >= l.startDate &&
      dateKey <= l.endDate,
  );
}

function normalizeAssignmentsMap(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'string' && v) out[k] = v;
  }
  return out;
}

function resolveShiftCraftData(ws: Record<string, unknown>, args: Record<string, unknown>) {
  const staff = (Array.isArray(args.staff)
    ? args.staff
    : Array.isArray(ws.employees)
      ? ws.employees
      : []) as StaffItem[];
  const shifts = (Array.isArray(args.shifts)
    ? args.shifts
    : Array.isArray(ws.shiftTemplates)
      ? ws.shiftTemplates
      : []) as ShiftItem[];
  const leaves = (Array.isArray(args.leaves)
    ? args.leaves
    : Array.isArray(ws.leaves)
      ? ws.leaves
      : []) as LeaveItem[];
  const assignments = normalizeAssignmentsMap(args.assignments ?? ws.assignments);
  const visibleDates = Array.isArray(ws.visibleDates)
    ? (ws.visibleDates as string[])
    : Array.from(
        new Set(
          Object.keys(assignments)
            .map((k) => k.split('__')[1])
            .filter((d): d is string => Boolean(d)),
        ),
      ).sort();

  return { staff, shifts, leaves, assignments, visibleDates };
}

export function createShiftCraftTools(options: {
  workspaceState: Record<string, unknown>;
  proposedChanges: ProposedChange[];
}): AgentTool<any>[] {
  const AuditSchema = z.object({
    staff: z.array(z.record(z.string(), z.unknown())).optional(),
    shifts: z.array(z.record(z.string(), z.unknown())).optional(),
    leaves: z.array(z.record(z.string(), z.unknown())).optional(),
    assignments: z.record(z.string(), z.string()).optional(),
  });

  const auditRosterConflictsTool: AgentTool<typeof AuditSchema> = {
    name: 'audit_roster_conflicts',
    description: 'Deterministically check ShiftCraft roster for leave collisions, clopening (night-to-morning) rest violations, 4+ consecutive nights, and understaffed days.',
    parameters: AuditSchema,
    async execute(args) {
      const { staff, shifts, leaves, assignments, visibleDates } = resolveShiftCraftData(
        options.workspaceState,
        args,
      );
      const activeStaff = staff.filter((s) => s.active !== false);
      const shiftMap = new Map(shifts.map((s) => [s.id, s]));
      const conflicts: Array<Record<string, unknown>> = [];

      for (const emp of activeStaff) {
        let consecutiveNights = 0;
        for (const dateKey of visibleDates) {
          const shiftId = assignments[`${emp.id}__${dateKey}`];
          const shift = shiftId ? shiftMap.get(shiftId) : undefined;
          const leave = hasApprovedLeave(leaves, emp.id, dateKey);

          if (leave && shift && !shift.isOff) {
            conflicts.push({
              severity: 'error',
              type: 'leave_collision',
              employeeId: emp.id,
              employeeName: emp.name,
              date: dateKey,
              shiftId: shift.id,
              shiftName: shift.name,
              message: `${emp.name} is assigned ${shift.name} on ${dateKey} during approved ${leave.type || 'leave'}.`,
            });
          }

          if (shift && isMorningShift(shift)) {
            const prevShiftId = assignments[`${emp.id}__${addDaysKey(dateKey, -1)}`];
            const prevShift = prevShiftId ? shiftMap.get(prevShiftId) : undefined;
            if (isNightShift(prevShift)) {
              conflicts.push({
                severity: 'warning',
                type: 'clopening_rest_violation',
                employeeId: emp.id,
                employeeName: emp.name,
                date: dateKey,
                shiftId: shift.id,
                message: `${emp.name} moves from overnight (${prevShift?.name}) directly to morning (${shift.name}) on ${dateKey}.`,
              });
            }
          }

          if (isNightShift(shift)) {
            consecutiveNights += 1;
            if (consecutiveNights >= 4) {
              conflicts.push({
                severity: 'warning',
                type: 'consecutive_nights',
                employeeId: emp.id,
                employeeName: emp.name,
                date: dateKey,
                streak: consecutiveNights,
                message: `${emp.name} has ${consecutiveNights} consecutive night shifts ending ${dateKey}.`,
              });
            }
          } else {
            consecutiveNights = 0;
          }
        }
      }

      // Check understaffed dates (zero active working staff assigned)
      for (const dateKey of visibleDates) {
        let workingCount = 0;
        for (const emp of activeStaff) {
          const shift = shiftMap.get(assignments[`${emp.id}__${dateKey}`] || '');
          if (shift && !shift.isOff) workingCount += 1;
        }
        if (activeStaff.length > 0 && workingCount === 0) {
          conflicts.push({
            severity: 'warning',
            type: 'understaffed_day',
            date: dateKey,
            message: `No staff scheduled on ${dateKey}.`,
          });
        }
      }

      return {
        data: {
          activeStaffCount: activeStaff.length,
          datesChecked: visibleDates.length,
          conflictsCount: conflicts.length,
          errorCount: conflicts.filter((c) => c.severity === 'error').length,
          warningCount: conflicts.filter((c) => c.severity === 'warning').length,
          conflicts,
        },
      };
    },
  };

  const FairnessSchema = z.object({
    staff: z.array(z.record(z.string(), z.unknown())).optional(),
    assignments: z.record(z.string(), z.string()).optional(),
  });

  const computeStaffFairnessMetricsTool: AgentTool<typeof FairnessSchema> = {
    name: 'compute_staff_fairness_metrics',
    description: 'Compute total paid hours, working shifts, night shifts, and weekend shifts per staff member to assess schedule fairness.',
    parameters: FairnessSchema,
    async execute(args) {
      const { staff, shifts, assignments, visibleDates } = resolveShiftCraftData(
        options.workspaceState,
        args,
      );
      const activeStaff = staff.filter((s) => s.active !== false);
      const shiftMap = new Map(shifts.map((s) => [s.id, s]));

      const metrics = activeStaff.map((emp) => {
        let totalHours = 0;
        let workingShifts = 0;
        let nightShifts = 0;
        let weekendShifts = 0;

        for (const dateKey of visibleDates) {
          const shift = shiftMap.get(assignments[`${emp.id}__${dateKey}`] || '');
          if (!shift || shift.isOff) continue;
          workingShifts += 1;
          totalHours += shiftPaidHours(shift);
          if (isNightShift(shift)) nightShifts += 1;
          if (isWeekendKey(dateKey)) weekendShifts += 1;
        }

        return {
          employeeId: emp.id,
          name: emp.name,
          role: emp.role || '',
          totalHours: Math.round(totalHours * 10) / 10,
          workingShifts,
          nightShifts,
          weekendShifts,
        };
      });

      const hoursArr = metrics.map((m) => m.totalHours);
      const maxHours = hoursArr.length ? Math.max(...hoursArr) : 0;
      const minHours = hoursArr.length ? Math.min(...hoursArr) : 0;

      return {
        data: {
          datesEvaluated: visibleDates.length,
          hoursSpread: Math.round((maxHours - minHours) * 10) / 10,
          staffMetrics: metrics,
        },
      };
    },
  };

  const SwapSchema = z.object({
    targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe('Target date YYYY-MM-DD needing coverage.'),
    shiftId: z.string().min(1).describe('Shift template ID or code to fill on targetDate.'),
    staff: z.array(z.record(z.string(), z.unknown())).optional(),
    leaves: z.array(z.record(z.string(), z.unknown())).optional(),
    assignments: z.record(z.string(), z.string()).optional(),
  });

  const proposeShiftSwapsTool: AgentTool<typeof SwapSchema> = {
    name: 'propose_shift_swaps',
    description: 'Rank valid replacement staff candidates for a target date and shift with zero leave or rest-period conflicts, emitting a previewable workspace draft.',
    parameters: SwapSchema,
    async execute(args, ctx) {
      const { staff, shifts, leaves, assignments, visibleDates } = resolveShiftCraftData(
        options.workspaceState,
        args,
      );
      const activeStaff = staff.filter((s) => s.active !== false);
      const shiftMap = new Map(shifts.map((s) => [s.id, s]));
      const targetShift =
        shiftMap.get(args.shiftId) ||
        shifts.find((s) => s.code?.toLowerCase() === args.shiftId.toLowerCase() || s.name.toLowerCase() === args.shiftId.toLowerCase());

      if (!targetShift) {
        return { data: { error: 'SHIFT_NOT_FOUND', availableShifts: shifts.map((s) => ({ id: s.id, code: s.code, name: s.name })) } };
      }

      const candidates: Array<{
        employeeId: string;
        name: string;
        role: string;
        currentPeriodHours: number;
        reason: string;
      }> = [];

      for (const emp of activeStaff) {
        if (hasApprovedLeave(leaves, emp.id, args.targetDate)) continue;
        const existingShift = shiftMap.get(assignments[`${emp.id}__${args.targetDate}`] || '');
        if (existingShift && !existingShift.isOff) continue;

        // Avoid clopening with previous or next day
        const prevShift = shiftMap.get(assignments[`${emp.id}__${addDaysKey(args.targetDate, -1)}`] || '');
        const nextShift = shiftMap.get(assignments[`${emp.id}__${addDaysKey(args.targetDate, 1)}`] || '');
        if (isMorningShift(targetShift) && isNightShift(prevShift)) continue;
        if (isNightShift(targetShift) && isMorningShift(nextShift)) continue;

        let hours = 0;
        for (const d of visibleDates) {
          hours += shiftPaidHours(shiftMap.get(assignments[`${emp.id}__${d}`] || ''));
        }

        candidates.push({
          employeeId: emp.id,
          name: emp.name,
          role: emp.role || '',
          currentPeriodHours: Math.round(hours * 10) / 10,
          reason: `Free on ${args.targetDate}, no rest-interval conflict, ${Math.round(hours * 10) / 10}h scheduled so far.`,
        });
      }

      candidates.sort((a, b) => a.currentPeriodHours - b.currentPeriodHours);
      const top = candidates.slice(0, 3);
      const actions: AgentAction[] = [];

      if (top[0]) {
        const change: ProposedChange = {
          id: `sc_swap_${Date.now().toString(36)}`,
          kind: 'assign_shift',
          label: `Assign ${top[0].name} → ${targetShift.code || targetShift.name} (${args.targetDate})`,
          summary: top[0].reason,
          payload: {
            employeeId: top[0].employeeId,
            dateKey: args.targetDate,
            shiftId: targetShift.id,
          },
        };
        options.proposedChanges.push(change);
        const action: AgentAction = {
          type: 'apply_draft',
          label: change.label,
          payload: { changeId: change.id, kind: change.kind, ...change.payload },
        };
        actions.push(action);
        ctx.emitAction(action);
      }

      return {
        data: {
          targetDate: args.targetDate,
          targetShift: { id: targetShift.id, code: targetShift.code, name: targetShift.name },
          candidatesCount: candidates.length,
          topCandidates: top,
        },
        actions,
      };
    },
  };

  return [
    createLoadSkillTool('copilots/shiftcraft'),
    auditRosterConflictsTool,
    computeStaffFairnessMetricsTool,
    proposeShiftSwapsTool,
  ];
}
