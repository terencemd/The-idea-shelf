import { useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import type { Employee, LeaveRequest, LeaveStatus, LeaveType } from './types';
import { countDaysInclusive, createId, getEmployeeLeaveUsed, toDateKey } from './storage';

interface LeavesPanelProps {
  employees: Employee[];
  leaves: LeaveRequest[];
  onChange: (next: LeaveRequest[]) => void;
}

const LEAVE_TYPES: LeaveType[] = ['Annual', 'Sick', 'Emergency', 'Unpaid', 'CTO'];

export function LeavesPanel({ employees, leaves, onChange }: LeavesPanelProps) {
  const today = toDateKey(new Date());
  const [employeeId, setEmployeeId] = useState(employees[0]?.id || '');
  const [type, setType] = useState<LeaveType>('Annual');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [status, setStatus] = useState<LeaveStatus>('approved');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const empMap = new Map(employees.map((e) => [e.id, e]));

  const addLeave = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = employeeId || employees[0]?.id;
    if (!targetId) {
      setError('Add an employee first before logging leave.');
      return;
    }
    if (endDate < startDate) {
      setError('End date cannot be earlier than start date.');
      return;
    }
    setError(null);
    const req: LeaveRequest = {
      id: createId('lv'),
      employeeId: targetId,
      type,
      startDate,
      endDate,
      status,
      reason: reason.trim(),
      createdAt: new Date().toISOString(),
    };
    onChange([req, ...leaves]);
    setReason('');
  };

  const setLeaveStatus = (id: string, nextStatus: LeaveStatus) => {
    onChange(leaves.map((l) => (l.id === id ? { ...l, status: nextStatus } : l)));
  };

  const removeLeave = (id: string) => {
    onChange(leaves.filter((l) => l.id !== id));
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-serif text-xl font-semibold text-[#17243B] dark:text-white">Leave Tracker</h2>
        <p className="text-xs text-[#5F6878] dark:text-slate-400">
          Approved leaves automatically block rotation auto-fill and highlight conflicts on the roster grid.
        </p>
      </div>

      {/* Add Leave Form */}
      <form onSubmit={addLeave} className="rounded-2xl border border-[#E4DAC7] dark:border-slate-700 bg-[#FCF8EF] dark:bg-[#131C2D] p-5 space-y-4">
        <h3 className="text-sm font-semibold text-[#17243B] dark:text-white">Log Time Off / Leave</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <label className="text-xs lg:col-span-2">
            <span className="font-medium">Employee</span>
            <select
              value={employeeId || employees[0]?.id || ''}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm"
            >
              {employees.length === 0 && <option value="">No employees yet</option>}
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.name}</option>
              ))}
            </select>
          </label>
          <label className="text-xs">
            <span className="font-medium">Type</span>
            <select value={type} onChange={(e) => setType(e.target.value as LeaveType)} className="mt-1 w-full rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm">
              {LEAVE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <label className="text-xs">
            <span className="font-medium">Start Date</span>
            <input type="date" value={startDate} onChange={(e) => { setStartDate(e.target.value); if (endDate < e.target.value) setEndDate(e.target.value); }} className="mt-1 w-full rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm" />
          </label>
          <label className="text-xs">
            <span className="font-medium">End Date</span>
            <input type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm" />
          </label>
          <label className="text-xs">
            <span className="font-medium">Status</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as LeaveStatus)} className="mt-1 w-full rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm">
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="declined">Declined</option>
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Optional note / reason"
            className="min-w-[220px] flex-1 rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={employees.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#147D78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F5C59] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Save Leave Entry
          </button>
        </div>
        {error && <p className="text-xs text-rose-600">{error}</p>}
      </form>

      {/* Requests Table */}
      <div className="overflow-x-auto rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-white dark:bg-[#131C2D]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E4DAC7] dark:border-slate-800 bg-[#FCF8EF] dark:bg-[#0E1522]/60 text-[#5F6878]">
            <tr>
              <th className="px-4 py-3 font-semibold">Employee</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Dates</th>
              <th className="px-4 py-3 font-semibold">Days</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Reason</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE8D9] dark:divide-slate-800">
            {leaves.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-[#5F6878]">No leave requests recorded yet.</td>
              </tr>
            ) : (
              leaves.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 font-semibold text-[#17243B] dark:text-white">{empMap.get(l.employeeId)?.name || 'Removed staff'}</td>
                  <td className="px-4 py-3">{l.type}</td>
                  <td className="px-4 py-3 font-mono tabular-nums">{l.startDate}{l.endDate !== l.startDate ? ` → ${l.endDate}` : ''}</td>
                  <td className="px-4 py-3 font-mono tabular-nums">{countDaysInclusive(l.startDate, l.endDate)}</td>
                  <td className="px-4 py-3 capitalize">
                    <span className={
                      l.status === 'approved'
                        ? 'font-semibold text-[#147D78]'
                        : l.status === 'declined'
                          ? 'font-medium text-rose-600 dark:text-rose-400'
                          : 'font-medium text-[#9A6820] dark:text-[#E9A84A]'
                    }>
                      {l.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[#5F6878] dark:text-slate-400">{l.reason || '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      {l.status !== 'approved' && (
                        <button type="button" onClick={() => setLeaveStatus(l.id, 'approved')} title="Approve" className="rounded p-1.5 text-[#147D78] hover:bg-[#E1F3F2] dark:hover:bg-[#147D78]/20">
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {l.status !== 'declined' && (
                        <button type="button" onClick={() => setLeaveStatus(l.id, 'declined')} title="Decline" className="rounded p-1.5 text-[#9A6820] hover:bg-[#FDF0D5] dark:hover:bg-amber-950/30">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button type="button" onClick={() => removeLeave(l.id)} title="Delete" className="rounded p-1.5 text-[#5F6878] hover:text-rose-600">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Balances Summary */}
      {employees.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-[#17243B] dark:text-white">Leave Balance Overview (Approved Entries)</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {employees.filter((e) => e.active).map((emp) => {
              const alUsed = getEmployeeLeaveUsed(leaves, emp.id, 'Annual');
              const slUsed = getEmployeeLeaveUsed(leaves, emp.id, 'Sick');
              return (
                <div key={emp.id} className="rounded-xl border border-[#E4DAC7] dark:border-slate-800 bg-[#FCF8EF] dark:bg-[#131C2D] p-4 text-xs">
                  <p className="font-semibold text-[#17243B] dark:text-white">{emp.name}</p>
                  <div className="mt-2 flex justify-between text-[#5F6878] dark:text-slate-400">
                    <span>Annual left: <strong className="font-mono text-[#17243B] dark:text-white tabular-nums">{emp.annualLeaveAllowance - alUsed}</strong> / {emp.annualLeaveAllowance}</span>
                    <span>Sick left: <strong className="font-mono text-[#17243B] dark:text-white tabular-nums">{emp.sickLeaveAllowance - slUsed}</strong> / {emp.sickLeaveAllowance}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
