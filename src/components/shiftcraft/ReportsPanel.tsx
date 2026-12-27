import { useRef, useState } from 'react';
import { Download, FileCode, FileSpreadsheet, Lock, Printer, Upload } from 'lucide-react';
import type { User } from '../../lib/firebase';
import type { ShiftCraftState } from './types';
import { assignmentKey, formatPeriodLabel, getApprovedLeaveForDate } from './storage';
import {
  downloadLicensedShiftCraftHtmlFromServer,
  exportRosterCsv,
  exportRosterExcel,
  exportWorkspaceJson,
} from './exports';

interface ReportsPanelProps {
  user: User | null;
  isLicensed: boolean;
  onRequestUnlock: (reason: string) => void;
  state: ShiftCraftState;
  visibleDates: string[];
  onImportState: (next: ShiftCraftState) => void;
  onResetAll: () => void;
}

export function ReportsPanel({
  user,
  isLicensed,
  onRequestUnlock,
  state,
  visibleDates,
  onImportState,
  onResetAll,
}: ReportsPanelProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busyExcel, setBusyExcel] = useState(false);
  const [busyHtml, setBusyHtml] = useState(false);

  const tplMap = new Map(state.shiftTemplates.map((t) => [t.id, t]));
  const activeEmployees = state.employees.filter((e) => e.active);
  const weeks = Math.max(1, visibleDates.length / 7);

  const summary = activeEmployees.map((emp) => {
    let totalHours = 0;
    let workDays = 0;
    let offDays = 0;
    let leaveDays = 0;
    const counts: Record<string, number> = {};
    visibleDates.forEach((dk) => {
      const lv = getApprovedLeaveForDate(state.leaves, emp.id, dk);
      if (lv) {
        leaveDays += 1;
        return;
      }
      const tpl = tplMap.get(state.assignments[assignmentKey(emp.id, dk)] || '');
      if (!tpl) return;
      counts[tpl.code] = (counts[tpl.code] || 0) + 1;
      if (tpl.isOff) {
        offDays += 1;
      } else {
        workDays += 1;
        totalHours += tpl.paidHours;
      }
    });
    const target = Math.round(emp.weeklyTargetHours * weeks * 10) / 10;
    const delta = Math.round((totalHours - target) * 10) / 10;
    const estPay = Math.round(totalHours * (emp.hourlyRatePhp || 0) * 100) / 100;
    return { emp, totalHours, workDays, offDays, leaveDays, target, delta, estPay, counts };
  });

  const totalScheduledHours = summary.reduce((s, r) => s + r.totalHours, 0);
  const totalEstPay = summary.reduce((s, r) => s + r.estPay, 0);
  const totalLeaveDays = summary.reduce((s, r) => s + r.leaveDays, 0);

  const handleExcel = async () => {
    if (!isLicensed) {
      onRequestUnlock('Excel (.xlsx) export requires the full ShiftCraft license (PHP 1,290 one-time).');
      return;
    }
    setBusyExcel(true);
    try {
      await exportRosterExcel(state, visibleDates);
      setStatusMsg('Excel workbook (.xlsx) exported with formatted Duty Roster and Leave Tracker sheets.');
    } catch {
      setStatusMsg('Could not generate Excel file. Please try CSV export instead.');
    } finally {
      setBusyExcel(false);
    }
  };

  const handleLicensedHtml = async () => {
    if (!isLicensed) {
      onRequestUnlock('The standalone offline HTML download is restricted strictly to verified buyers and stamped with your licensed email and order ID.');
      return;
    }
    setBusyHtml(true);
    setStatusMsg(null);
    const res = await downloadLicensedShiftCraftHtmlFromServer(user, state, visibleDates);
    setBusyHtml(false);
    if (res.ok) {
      setStatusMsg('Downloaded your licensed offline ShiftCraft copy stamped with your email and order ID.');
    } else {
      setStatusMsg(res.error || 'Could not download licensed copy.');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ShiftCraftState;
      if (!parsed || !Array.isArray(parsed.employees) || !Array.isArray(parsed.shiftTemplates)) {
        setStatusMsg('Invalid backup file. Choose a ShiftCraft JSON export.');
        return;
      }
      onImportState({ ...state, ...parsed, updatedAt: new Date().toISOString() });
      setStatusMsg(`Imported "${parsed.workspaceName || 'workspace'}" (${parsed.employees.length} employees).`);
    } catch {
      setStatusMsg('Could not read JSON backup file.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-serif text-xl font-semibold text-[#17243B] dark:text-white">Reports, Exports &amp; Backups</h2>
        <p className="text-xs text-[#5F6878] dark:text-slate-400">
          Period: {formatPeriodLabel(visibleDates, state.viewMode)} ({visibleDates.length} days). All exports run locally in your browser — employee data never leaves this device.
        </p>
      </div>

      {/* Totals Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-[#FCF8EF] dark:bg-[#131C2D] p-5">
          <p className="text-xs text-[#5F6878] dark:text-slate-400">Total Scheduled Hours</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#17243B] dark:text-white tabular-nums">{totalScheduledHours.toFixed(1)}h</p>
        </div>
        <div className="rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-[#FCF8EF] dark:bg-[#131C2D] p-5">
          <p className="text-xs text-[#5F6878] dark:text-slate-400">Est. Gross Labor (PHP rates)</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#147D78] tabular-nums">
            ₱{totalEstPay.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-[#FCF8EF] dark:bg-[#131C2D] p-5">
          <p className="text-xs text-[#5F6878] dark:text-slate-400">Approved Leave Days in Period</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#17243B] dark:text-white tabular-nums">{totalLeaveDays}</p>
        </div>
      </div>

      {/* Export Action Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={handleExcel}
          disabled={busyExcel}
          className="flex flex-col items-start gap-2 rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-white dark:bg-[#131C2D] p-4 text-left hover:border-[#147D78] disabled:opacity-50"
        >
          <div className="flex w-full items-center justify-between">
            <FileSpreadsheet className="h-5 w-5 text-[#147D78]" />
            {!isLicensed && <Lock className="h-3.5 w-3.5 text-[#9A6820]" />}
          </div>
          <div>
            <p className="text-sm font-semibold text-[#17243B] dark:text-white">{busyExcel ? 'Building .xlsx…' : 'Export Excel (.xlsx)'}</p>
            <p className="text-xs text-[#5F6878] dark:text-slate-400">
              {isLicensed ? 'Color-coded roster + Leave Tracker sheets.' : 'Locked in free trial — unlock full license.'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            if (!isLicensed) {
              onRequestUnlock('CSV export requires the full ShiftCraft license (PHP 1,290 one-time).');
              return;
            }
            exportRosterCsv(state, visibleDates);
            setStatusMsg('CSV duty roster downloaded.');
          }}
          className="flex flex-col items-start gap-2 rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-white dark:bg-[#131C2D] p-4 text-left hover:border-[#147D78]"
        >
          <div className="flex w-full items-center justify-between">
            <Download className="h-5 w-5 text-[#17243B] dark:text-white" />
            {!isLicensed && <Lock className="h-3.5 w-3.5 text-[#9A6820]" />}
          </div>
          <div>
            <p className="text-sm font-semibold text-[#17243B] dark:text-white">Export CSV</p>
            <p className="text-xs text-[#5F6878] dark:text-slate-400">
              {isLicensed ? 'For payroll imports or Google Sheets.' : 'Locked in free trial — unlock full license.'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={handleLicensedHtml}
          disabled={busyHtml}
          className="flex flex-col items-start gap-2 rounded-2xl border border-[#147D78]/60 bg-[#E1F3F2]/50 dark:bg-[#147D78]/15 p-4 text-left hover:border-[#147D78] disabled:opacity-50"
        >
          <div className="flex w-full items-center justify-between">
            <FileCode className="h-5 w-5 text-[#147D78]" />
            {!isLicensed && <Lock className="h-3.5 w-3.5 text-[#9A6820]" />}
          </div>
          <div>
            <p className="text-sm font-semibold text-[#17243B] dark:text-white">{busyHtml ? 'Verifying license…' : 'Download Licensed HTML'}</p>
            <p className="text-xs text-[#5F6878] dark:text-slate-300">
              {isLicensed ? 'Watermarked offline copy tied to your order ID.' : 'Verified buyers only — watermarked with email.'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="flex flex-col items-start gap-2 rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-white dark:bg-[#131C2D] p-4 text-left hover:border-[#147D78]"
        >
          <Printer className="h-5 w-5 text-[#17243B] dark:text-white" />
          <div>
            <p className="text-sm font-semibold text-[#17243B] dark:text-white">Print / Save as PDF</p>
            <p className="text-xs text-[#5F6878] dark:text-slate-400">
              {isLicensed ? 'Clean landscape wall print.' : 'Free trial prints include a trial watermark.'}
            </p>
          </div>
        </button>
      </div>

      {statusMsg && <p className="text-xs font-medium text-[#147D78]">{statusMsg}</p>}

      {/* Hours Summary Table */}
      <div className="overflow-x-auto rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-white dark:bg-[#131C2D]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E4DAC7] dark:border-slate-800 bg-[#FCF8EF] dark:bg-[#0E1522]/60 text-[#5F6878]">
            <tr>
              <th className="px-4 py-3 font-semibold">Employee</th>
              <th className="px-4 py-3 font-semibold">Work / Off / Leave</th>
              <th className="px-4 py-3 font-semibold">Shift Breakdown</th>
              <th className="px-4 py-3 text-right font-semibold">Hours</th>
              <th className="px-4 py-3 text-right font-semibold">Target</th>
              <th className="px-4 py-3 text-right font-semibold">Variance</th>
              <th className="px-4 py-3 text-right font-semibold">Est. Pay (PHP)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE8D9] dark:divide-slate-800">
            {summary.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-[#5F6878]">No active staff to summarize.</td>
              </tr>
            ) : (
              summary.map((r) => (
                <tr key={r.emp.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#17243B] dark:text-white">{r.emp.name}</p>
                    <p className="text-[11px] text-[#5F6878]">{r.emp.department} · {r.emp.role}</p>
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums">{r.workDays}d / {r.offDays} off / {r.leaveDays} lv</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#5F6878] dark:text-slate-400">
                    {Object.entries(r.counts).map(([k, v]) => `${k}:${v}`).join('  ') || '—'}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">{r.totalHours.toFixed(1)}h</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#5F6878]">{r.target.toFixed(1)}h</td>
                  <td className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${r.delta > 0.01 ? 'text-[#9A6820] dark:text-[#E9A84A]' : r.delta < -0.01 ? 'text-[#5F6878]' : 'text-[#147D78]'}`}>
                    {r.delta > 0 ? `+${r.delta.toFixed(1)}h` : `${r.delta.toFixed(1)}h`}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {r.estPay > 0 ? `₱${r.estPay.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Backup / Restore / Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-[#FCF8EF] dark:bg-[#131C2D] p-5">
        <div>
          <p className="text-sm font-semibold text-[#17243B] dark:text-white">Workspace Backup (JSON)</p>
          <p className="text-xs text-[#5F6878] dark:text-slate-400">Save or transfer your entire ShiftCraft roster, staff list, shift codes, and leaves between devices.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              if (!isLicensed) {
                onRequestUnlock('JSON backup export requires the full ShiftCraft license.');
                return;
              }
              exportWorkspaceJson(state);
              setStatusMsg('JSON backup downloaded.');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3.5 py-2 text-xs font-semibold"
          >
            {isLicensed ? <Download className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5 text-[#9A6820]" />}
            Export Backup
          </button>
          <button
            type="button"
            onClick={() => {
              if (!isLicensed) {
                onRequestUnlock('JSON backup restore requires the full ShiftCraft license.');
                return;
              }
              fileRef.current?.click();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3.5 py-2 text-xs font-semibold"
          >
            {isLicensed ? <Upload className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5 text-[#9A6820]" />}
            Restore Backup
          </button>
          <input ref={fileRef} type="file" accept=".json,application/json" onChange={handleImport} className="hidden" />
          <button
            type="button"
            onClick={() => {
              onResetAll();
              setStatusMsg('Workspace cleared.');
            }}
            className="rounded-lg border border-rose-300 dark:border-rose-900 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            Reset All Data
          </button>
        </div>
      </div>
    </div>
  );
}
