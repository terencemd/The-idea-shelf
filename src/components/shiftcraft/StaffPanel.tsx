import { useState } from 'react';
import { Pencil, Plus, Trash2, UserCheck, UserMinus, X } from 'lucide-react';
import type { Employee } from './types';
import { DAY_NAMES_FULL, createId } from './storage';

interface StaffPanelProps {
  employees: Employee[];
  isLicensed: boolean;
  maxTrialEmployees: number;
  onRequestUnlock: (reason: string) => void;
  onChange: (next: Employee[]) => void;
  onLoadClinicSample: () => void;
  onLoadRetailSample: () => void;
}

const EMPTY_FORM = {
  name: '',
  role: '',
  department: 'General',
  weeklyTargetHours: 40,
  preferredOffDay: 0,
  annualLeaveAllowance: 12,
  sickLeaveAllowance: 10,
  hourlyRatePhp: 0,
  notes: '',
};

export function StaffPanel({
  employees,
  isLicensed,
  maxTrialEmployees,
  onRequestUnlock,
  onChange,
  onLoadClinicSample,
  onLoadRetailSample,
}: StaffPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);

  const activeCount = employees.filter((e) => e.active).length;

  const openAdd = () => {
    if (!isLicensed && activeCount >= maxTrialEmployees) {
      onRequestUnlock(`Free trial includes up to ${maxTrialEmployees} active employees. Unlock the full license (PHP 1,290) for unlimited staff.`);
      return;
    }
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (emp: Employee) => {
    setEditingId(emp.id);
    setForm({
      name: emp.name,
      role: emp.role,
      department: emp.department,
      weeklyTargetHours: emp.weeklyTargetHours,
      preferredOffDay: emp.preferredOffDay,
      annualLeaveAllowance: emp.annualLeaveAllowance,
      sickLeaveAllowance: emp.sickLeaveAllowance,
      hourlyRatePhp: emp.hourlyRatePhp || 0,
      notes: emp.notes || '',
    });
    setError(null);
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Please enter an employee name.');
      return;
    }
    if (editingId) {
      onChange(
        employees.map((emp) =>
          emp.id === editingId
            ? {
                ...emp,
                name: form.name.trim(),
                role: form.role.trim() || 'Staff',
                department: form.department.trim() || 'General',
                weeklyTargetHours: Math.max(0, Number(form.weeklyTargetHours) || 0),
                preferredOffDay: Number(form.preferredOffDay),
                annualLeaveAllowance: Math.max(0, Number(form.annualLeaveAllowance) || 0),
                sickLeaveAllowance: Math.max(0, Number(form.sickLeaveAllowance) || 0),
                hourlyRatePhp: Math.max(0, Number(form.hourlyRatePhp) || 0),
                notes: form.notes.trim(),
              }
            : emp,
        ),
      );
    } else {
      const next: Employee = {
        id: createId('emp'),
        name: form.name.trim(),
        role: form.role.trim() || 'Staff',
        department: form.department.trim() || 'General',
        weeklyTargetHours: Math.max(0, Number(form.weeklyTargetHours) || 0),
        preferredOffDay: Number(form.preferredOffDay),
        annualLeaveAllowance: Math.max(0, Number(form.annualLeaveAllowance) || 0),
        sickLeaveAllowance: Math.max(0, Number(form.sickLeaveAllowance) || 0),
        hourlyRatePhp: Math.max(0, Number(form.hourlyRatePhp) || 0),
        active: true,
        notes: form.notes.trim(),
      };
      onChange([...employees, next]);
    }
    setFormOpen(false);
    setEditingId(null);
  };

  const toggleActive = (id: string) => {
    const target = employees.find((e) => e.id === id);
    if (target && !target.active && !isLicensed && activeCount >= maxTrialEmployees) {
      onRequestUnlock(`Free trial includes up to ${maxTrialEmployees} active employees. Unlock the full license to reactivate more staff.`);
      return;
    }
    onChange(employees.map((e) => (e.id === id ? { ...e, active: !e.active } : e)));
  };

  const removeEmployee = (id: string) => {
    onChange(employees.filter((e) => e.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[#111827] dark:text-white">Team Directory</h2>
          <p className="text-xs text-[#6B7280] dark:text-gray-400">
            {activeCount}{!isLicensed ? ` / ${maxTrialEmployees} trial limit` : ''} active staff · {employees.length - activeCount} archived. Hourly rates are optional and only used for rough PHP labor estimates.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 rounded-lg bg-accent-fill px-4 py-2 text-xs font-semibold text-white hover:bg-accent-fill-hover"
        >
          <Plus className="h-4 w-4" />
          Add Employee
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSave}
          className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-[#FAF9F6] dark:bg-[#18181B] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#111827] dark:text-white">
              {editingId ? 'Edit Employee' : 'New Employee'}
            </h3>
            <button type="button" onClick={() => setFormOpen(false)} className="text-[#6B7280] hover:text-[#111827] dark:hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs">
              <span className="font-medium text-[#6B7280] dark:text-gray-300">Full Name *</span>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Elena Santos"
                className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm text-[#111827] dark:text-white"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-[#6B7280] dark:text-gray-300">Role / Position</span>
              <input
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                placeholder="e.g. Staff Nurse"
                className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm text-[#111827] dark:text-white"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-[#6B7280] dark:text-gray-300">Department / Group</span>
              <input
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                placeholder="e.g. Nursing"
                className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm text-[#111827] dark:text-white"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-[#6B7280] dark:text-gray-300">Weekly Target Hours</span>
              <input
                type="number"
                min={0}
                max={84}
                step={0.5}
                value={form.weeklyTargetHours}
                onChange={(e) => setForm({ ...form, weeklyTargetHours: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm tabular-nums text-[#111827] dark:text-white"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-[#6B7280] dark:text-gray-300">Preferred Off Day</span>
              <select
                value={form.preferredOffDay}
                onChange={(e) => setForm({ ...form, preferredOffDay: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm text-[#111827] dark:text-white"
              >
                <option value={-1}>No preference</option>
                {DAY_NAMES_FULL.map((d, i) => (
                  <option key={d} value={i}>{d}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs">
              <span className="font-medium text-[#6B7280] dark:text-gray-300">Hourly Rate (PHP, optional)</span>
              <input
                type="number"
                min={0}
                step={1}
                value={form.hourlyRatePhp}
                onChange={(e) => setForm({ ...form, hourlyRatePhp: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm tabular-nums text-[#111827] dark:text-white"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-[#6B7280] dark:text-gray-300">Annual Leave Days / Yr</span>
              <input
                type="number"
                min={0}
                max={60}
                value={form.annualLeaveAllowance}
                onChange={(e) => setForm({ ...form, annualLeaveAllowance: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm tabular-nums text-[#111827] dark:text-white"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-[#6B7280] dark:text-gray-300">Sick Leave Days / Yr</span>
              <input
                type="number"
                min={0}
                max={60}
                value={form.sickLeaveAllowance}
                onChange={(e) => setForm({ ...form, sickLeaveAllowance: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm tabular-nums text-[#111827] dark:text-white"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-[#6B7280] dark:text-gray-300">Notes</span>
              <input
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Skills, restrictions, contact note"
                className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm text-[#111827] dark:text-white"
              />
            </label>
          </div>
          {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 px-4 py-2 text-xs font-medium text-[#6B7280] dark:text-gray-300"
            >
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#111827] dark:bg-accent-fill px-4 py-2 text-xs font-semibold text-white">
              {editingId ? 'Save Changes' : 'Add to Team'}
            </button>
          </div>
        </form>
      )}

      {employees.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#E5E7EB] dark:border-gray-700 bg-[#FAF9F6] dark:bg-[#18181B] p-8 text-center">
          <p className="font-serif text-lg font-semibold text-[#111827] dark:text-white">No employees added yet</p>
          <p className="mt-1 text-xs text-[#6B7280] dark:text-gray-400">
            Add your real team above, or load a clearly labeled sample roster to test rotating shifts immediately.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={onLoadClinicSample} className="rounded-lg border border-accent-ink px-3.5 py-2 text-xs font-semibold text-accent-ink hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]">
              Load Sample Clinic Team (6)
            </button>
            <button type="button" onClick={onLoadRetailSample} className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 px-3.5 py-2 text-xs font-semibold text-[#111827] dark:text-white hover:border-line-hover">
              Load Sample Café Team (4)
            </button>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#09090B]/60 text-[#6B7280] dark:text-gray-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Employee</th>
                <th className="px-4 py-3 font-semibold">Department</th>
                <th className="px-4 py-3 font-semibold">Target Hrs/Wk</th>
                <th className="px-4 py-3 font-semibold">Pref. Off</th>
                <th className="px-4 py-3 font-semibold">Leave Quota</th>
                <th className="px-4 py-3 font-semibold">Rate (PHP/h)</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] dark:divide-gray-800">
              {employees.map((emp) => (
                <tr key={emp.id} className={emp.active ? '' : 'opacity-60'}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#111827] dark:text-white">{emp.name}</p>
                    <p className="text-[11px] text-[#6B7280] dark:text-gray-400">{emp.role}</p>
                  </td>
                  <td className="px-4 py-3 text-[#6B7280] dark:text-gray-300">{emp.department}</td>
                  <td className="px-4 py-3 font-mono tabular-nums">{emp.weeklyTargetHours}h</td>
                  <td className="px-4 py-3">{emp.preferredOffDay >= 0 ? DAY_NAMES_FULL[emp.preferredOffDay] : '—'}</td>
                  <td className="px-4 py-3 font-mono tabular-nums">{emp.annualLeaveAllowance} AL / {emp.sickLeaveAllowance} SL</td>
                  <td className="px-4 py-3 font-mono tabular-nums">{emp.hourlyRatePhp > 0 ? `₱${emp.hourlyRatePhp}` : '—'}</td>
                  <td className="px-4 py-3">
                    <span className={emp.active ? 'font-medium text-accent-ink' : 'text-[#6B7280]'}>
                      {emp.active ? 'Active' : 'Archived'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(emp)}
                        title="Edit"
                        className="rounded-md p-1.5 text-[#6B7280] hover:bg-[#F4F4F5] hover:text-[#111827] dark:hover:bg-gray-800 dark:hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleActive(emp.id)}
                        title={emp.active ? 'Archive' : 'Restore'}
                        className="rounded-md p-1.5 text-[#6B7280] hover:bg-[#F4F4F5] hover:text-accent-ink dark:hover:bg-gray-800"
                      >
                        {emp.active ? <UserMinus className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeEmployee(emp.id)}
                        title="Delete"
                        className="rounded-md p-1.5 text-[#6B7280] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
