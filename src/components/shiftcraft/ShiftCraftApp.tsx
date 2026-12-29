import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eraser,
  FileCode,
  FileSpreadsheet,
  Lock,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { ADMIN_EMAIL, db, doc, getDoc, type User } from '../../lib/firebase';
import type { ProductEntitlement } from '../../lib/types';
import { getProductImage } from '../../data/productImages';
import type { RosterViewMode, ShiftCraftState, ShiftCraftTab } from './types';
import {
  DAY_NAMES_SHORT,
  SHIFT_COLOR_STYLES,
  addDays,
  analyzeRosterConflicts,
  assignmentKey,
  createClinicSampleState,
  createEmptyState,
  createSmallBizSampleState,
  formatPeriodLabel,
  generateRotationAssignments,
  getApprovedLeaveForDate,
  getVisibleDates,
  loadShiftCraftState,
  parseDateKey,
  saveShiftCraftState,
  shiftAnchorDate,
  toDateKey,
} from './storage';
import { downloadLicensedShiftCraftHtmlFromServer, exportRosterExcel } from './exports';
import { ShiftCraftLicenseModal } from './ShiftCraftLicenseModal';
import { AppCopilotDrawer } from '../AppCopilotDrawer';
import { StaffPanel } from './StaffPanel';
import { ShiftsAndRotationPanel } from './ShiftsAndRotationPanel';
import { LeavesPanel } from './LeavesPanel';
import { ReportsPanel } from './ReportsPanel';

const MAX_TRIAL_EMPLOYEES = 4;

interface ShiftCraftAppProps {
  user: User | null;
  onSignIn: () => void;
  onBack: () => void;
}

export function ShiftCraftApp({ user, onSignIn, onBack }: ShiftCraftAppProps) {
  const [state, setState] = useState<ShiftCraftState>(() => loadShiftCraftState());
  const [tab, setTab] = useState<ShiftCraftTab>('roster');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [activeBrush, setActiveBrush] = useState<string>(() => loadShiftCraftState().shiftTemplates[0]?.id || '');
  const [isPainting, setIsPainting] = useState(false);
  const [selectedNoteDate, setSelectedNoteDate] = useState<string | null>(null);
  const [showConflicts, setShowConflicts] = useState(false);
  const [overwriteOnRotate, setOverwriteOnRotate] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmClearPeriod, setConfirmClearPeriod] = useState(false);
  const [entitlement, setEntitlement] = useState<ProductEntitlement | null>(null);
  const [licenseModalOpen, setLicenseModalOpen] = useState(false);
  const [unlockReason, setUnlockReason] = useState<string | undefined>(undefined);
  const [busyHtml, setBusyHtml] = useState(false);
  const [ownerPreviewTrial, setOwnerPreviewTrial] = useState(false);

  const shiftcraftImg = getProductImage('shiftcraft', 'ShiftCraft');
  const todayKey = toDateKey(new Date());
  const isAdmin = Boolean(user && user.email?.toLowerCase() === ADMIN_EMAIL);
  const isLicensed = !ownerPreviewTrial && (isAdmin || Boolean(entitlement && entitlement.status === 'active'));

  // Check Firestore entitlement for signed-in buyer
  useEffect(() => {
    if (!user) {
      setEntitlement(null);
      return;
    }
    let cancelled = false;
    getDoc(doc(db, 'productEntitlements', `${user.uid}_shiftcraft`))
      .then((snap) => {
        if (!cancelled) {
          setEntitlement(snap.exists() ? (snap.data() as ProductEntitlement) : null);
        }
      })
      .catch(() => {
        if (!cancelled) setEntitlement(null);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Force 1-week view when in free trial mode
  useEffect(() => {
    if (!isLicensed && state.viewMode !== 'week') {
      setState((prev) => ({ ...prev, viewMode: 'week' }));
    }
  }, [isLicensed, state.viewMode]);

  const requestUnlock = (reason?: string) => {
    setUnlockReason(reason);
    setLicenseModalOpen(true);
  };

  // Persist locally on every change
  useEffect(() => {
    saveShiftCraftState(state);
  }, [state]);

  // Stop drag painting on pointer up anywhere
  useEffect(() => {
    const end = () => setIsPainting(false);
    window.addEventListener('pointerup', end);
    return () => window.removeEventListener('pointerup', end);
  }, []);

  // Ensure activeBrush stays valid if templates are edited/deleted
  useEffect(() => {
    if (activeBrush !== '' && !state.shiftTemplates.some((t) => t.id === activeBrush)) {
      setActiveBrush(state.shiftTemplates[0]?.id || '');
    }
  }, [state.shiftTemplates, activeBrush]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((curr) => (curr === msg ? null : curr)), 3200);
  };

  const visibleDates = useMemo(
    () => getVisibleDates(state.anchorDate, state.viewMode),
    [state.anchorDate, state.viewMode],
  );

  const departments = useMemo(() => {
    const set = new Set<string>();
    state.employees.forEach((e) => {
      if (e.active && e.department) set.add(e.department);
    });
    return Array.from(set).sort();
  }, [state.employees]);

  const visibleEmployees = useMemo(() => {
    return state.employees.filter(
      (e) => e.active && (departmentFilter === 'all' || e.department === departmentFilter),
    );
  }, [state.employees, departmentFilter]);

  const tplMap = useMemo(
    () => new Map(state.shiftTemplates.map((t) => [t.id, t])),
    [state.shiftTemplates],
  );

  const conflicts = useMemo(
    () => analyzeRosterConflicts(state, visibleDates),
    [state, visibleDates],
  );

  const conflictCellSet = useMemo(() => {
    const set = new Set<string>();
    conflicts.forEach((c) => {
      if (c.employeeId && c.date) set.add(assignmentKey(c.employeeId, c.date));
    });
    return set;
  }, [conflicts]);

  const pendingLeavesCount = useMemo(
    () => state.leaves.filter((l) => l.status === 'pending').length,
    [state.leaves],
  );

  const applyCell = (empId: string, dk: string, toggleIfSame: boolean) => {
    const leave = getApprovedLeaveForDate(state.leaves, empId, dk);
    if (leave) {
      showNotice(`Approved ${leave.type} leave blocks scheduling on ${dk}.`);
      return;
    }
    const key = assignmentKey(empId, dk);
    setState((prev) => {
      const next = { ...prev.assignments };
      if (activeBrush === '' || (toggleIfSame && next[key] === activeBrush)) {
        delete next[key];
      } else {
        next[key] = activeBrush;
      }
      return { ...prev, assignments: next };
    });
  };

  const handleAutoRotate = () => {
    if (visibleEmployees.length === 0) {
      showNotice('Add employees first before generating a rotation.');
      return;
    }
    if (state.rotationPattern.length === 0) {
      showNotice('Set a rotation pattern in Shifts & Rotation first.');
      setTab('shifts');
      return;
    }
    const nextAssignments = generateRotationAssignments(state, visibleDates, visibleEmployees, overwriteOnRotate);
    setState((prev) => ({ ...prev, assignments: nextAssignments }));
    setTab('roster');
    showNotice(overwriteOnRotate ? 'Rotating roster applied across all visible dates.' : 'Rotation filled empty slots while respecting approved leaves.');
  };

  const handleCopyPreviousPeriod = () => {
    const stepDays = visibleDates.length;
    const next = { ...state.assignments };
    let copied = 0;
    visibleEmployees.forEach((emp) => {
      visibleDates.forEach((dk) => {
        if (getApprovedLeaveForDate(state.leaves, emp.id, dk)) return;
        const prevDate = addDays(dk, -stepDays);
        const prevVal = state.assignments[assignmentKey(emp.id, prevDate)];
        if (prevVal) {
          next[assignmentKey(emp.id, dk)] = prevVal;
          copied += 1;
        }
      });
    });
    setState((prev) => ({ ...prev, assignments: next }));
    showNotice(copied > 0 ? `Copied ${copied} shift assignments from previous period.` : 'No assignments found in the previous period.');
  };

  const handleClearPeriod = () => {
    const next = { ...state.assignments };
    visibleEmployees.forEach((emp) => {
      visibleDates.forEach((dk) => {
        delete next[assignmentKey(emp.id, dk)];
      });
    });
    setState((prev) => ({ ...prev, assignments: next }));
    setConfirmClearPeriod(false);
    showNotice('Cleared visible roster assignments.');
  };

  const loadSample = (kind: 'clinic' | 'retail') => {
    const raw = kind === 'clinic' ? createClinicSampleState() : createSmallBizSampleState();
    const next: ShiftCraftState = !isLicensed && raw.employees.length > MAX_TRIAL_EMPLOYEES
      ? { ...raw, employees: raw.employees.slice(0, MAX_TRIAL_EMPLOYEES) }
      : raw;
    setState(next);
    setDepartmentFilter('all');
    setActiveBrush(next.shiftTemplates[0]?.id || '');
    setTab('roster');
    showNotice(
      kind === 'clinic'
        ? !isLicensed
          ? 'Loaded sample clinic team (capped at 4 staff in free trial).'
          : 'Loaded sample clinic team (6 staff).'
        : 'Loaded sample café/retail team (4 staff).',
    );
  };

  const handleHeaderHtmlDownload = async () => {
    if (!isLicensed) {
      requestUnlock('Offline standalone HTML download is restricted strictly to verified buyers and stamped with your licensed email & order ID.');
      return;
    }
    setBusyHtml(true);
    const res = await downloadLicensedShiftCraftHtmlFromServer(user, state, visibleDates);
    setBusyHtml(false);
    showNotice(res.ok ? 'Licensed offline HTML downloaded.' : res.error || 'Could not download licensed copy.');
  };

  const handleHeaderExcel = () => {
    if (!isLicensed) {
      requestUnlock('Excel (.xlsx) export requires the full ShiftCraft license (PHP 1,290 one-time).');
      return;
    }
    exportRosterExcel(state, visibleDates)
      .then(() => showNotice('Excel workbook (.xlsx) downloaded.'))
      .catch(() => showNotice('Could not export Excel right now.'));
  };

  const weeksMultiplier = Math.max(1, visibleDates.length / 7);
  const trackedShiftTemplates = state.shiftTemplates.filter((t) => !t.isOff && t.minStaffPerDay > 0);
  const errorCount = conflicts.filter((c) => c.severity === 'error').length;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
      {/* Workspace Header */}
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-gray-800 pb-5">
        <div className="flex items-center gap-4 min-w-0">
          <div className="hidden h-[64px] w-[64px] shrink-0 items-center justify-center rounded-md bg-[#F4F4F5] p-1.5 sm:flex dark:bg-[#1F1F23]">
            <img src={shiftcraftImg.src} alt={shiftcraftImg.alt} className="h-full w-full object-contain" />
          </div>
          <div className="min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#6B7280] hover:text-[#111827] dark:text-gray-400 dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to The Idea Shelf
            </button>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="font-serif text-xs font-semibold tracking-wide text-accent-ink uppercase">ShiftCraft</span>
              <span className="text-[#E5E7EB]">·</span>
              <input
                type="text"
                value={state.workspaceName}
                onChange={(e) => setState((prev) => ({ ...prev, workspaceName: e.target.value }))}
                aria-label="Workspace title"
                className="min-w-[180px] rounded-md border border-transparent bg-transparent px-1 font-serif text-xl sm:text-2xl font-semibold text-[#111827] dark:text-white hover:border-[#E5E7EB] focus:border-accent-ink focus:bg-white dark:focus:bg-[#18181B] focus:outline-none"
              />
            </div>
            <p className="mt-0.5 inline-flex flex-wrap items-center gap-1.5 text-[11px] text-[#6B7280] dark:text-gray-400">
              <ShieldCheck className="h-3.5 w-3.5 text-accent-ink" />
              {isLicensed ? (
                <span>
                  {entitlement?.status === 'active'
                    ? `Licensed to ${entitlement.userEmail} (${entitlement.orderRef})`
                    : 'Owner full access mode'}
                </span>
              ) : (
                <span>Free web trial — up to {MAX_TRIAL_EMPLOYEES} staff · 1-week view · local browser storage</span>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setOwnerPreviewTrial((v) => !v)}
              className="rounded-lg border border-dashed border-[#E5E7EB] dark:border-gray-700 px-2.5 py-1.5 text-[11px] font-medium text-[#6B7280] hover:text-[#111827] dark:hover:text-white"
            >
              {ownerPreviewTrial ? 'Exit Trial Preview' : 'Preview Trial Limits'}
            </button>
          )}
          {!isLicensed && (
            <button
              type="button"
              onClick={() => requestUnlock('Unlock unlimited staff, 2-Week & Month views, Excel/CSV exports, clean printing, and watermarked offline HTML.')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D69232] px-3 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              <Lock className="h-3.5 w-3.5" />
              Unlock Full (₱1,290)
            </button>
          )}
          <button
            type="button"
            disabled={busyHtml}
            onClick={handleHeaderHtmlDownload}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line-hover bg-[#F4F4F5]/60 dark:bg-[#27272A] px-3 py-2 text-xs font-semibold text-accent-ink dark:text-[#7AD4CE] hover:border-line-hover disabled:opacity-50"
          >
            {isLicensed ? <FileCode className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
            {busyHtml ? 'Verifying…' : 'Save HTML'}
          </button>
          <button
            type="button"
            onClick={handleHeaderExcel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#18181B] px-3 py-2 text-xs font-semibold text-[#111827] dark:text-white hover:border-line-hover"
          >
            {isLicensed ? <FileSpreadsheet className="h-3.5 w-3.5 text-accent-ink" /> : <Lock className="h-3.5 w-3.5 text-[#9A6820]" />}
            Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] dark:bg-accent-fill px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            <Printer className="h-3.5 w-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* Print-Only Header */}
      <div className="hidden print:block mb-4 border-b border-black pb-2">
        <h1 className="font-serif text-xl font-bold text-black">{state.workspaceName}</h1>
        <p className="text-xs text-neutral-700">
          Duty Roster · {formatPeriodLabel(visibleDates, state.viewMode)} ·{' '}
          {isLicensed
            ? entitlement?.status === 'active'
              ? `Licensed to ${entitlement.userEmail} (${entitlement.orderRef})`
              : 'ShiftCraft (The Idea Shelf)'
            : 'SHIFTCRAFT FREE TRIAL PREVIEW — UNLICENSED COPY (Upgrade at The Idea Shelf for clean printouts)'}
        </p>
      </div>

      {/* Navigation Tabs */}
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-1">
          {[
            { id: 'roster', label: 'Duty Roster' },
            { id: 'staff', label: `Staff (${state.employees.filter((e) => e.active).length})` },
            { id: 'shifts', label: 'Shifts & Rotation' },
            { id: 'leaves', label: pendingLeavesCount > 0 ? `Leaves (${pendingLeavesCount} pending)` : 'Leaves' },
            { id: 'reports', label: 'Reports & Export' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as ShiftCraftTab)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'bg-[#111827] text-white dark:bg-accent-fill'
                  : 'text-[#6B7280] dark:text-gray-300 hover:bg-[#F4F4F5] dark:hover:bg-gray-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        {notice && (
          <p className="text-xs font-medium text-accent-ink">{notice}</p>
        )}
      </div>

      {/* TAB: ROSTER */}
      {tab === 'roster' && (
        <div className="space-y-4">
          {/* Controls Row */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B]">
                <button
                  type="button"
                  onClick={() => setState((p) => ({ ...p, anchorDate: shiftAnchorDate(p.anchorDate, p.viewMode, -1) }))}
                  className="p-2 text-[#6B7280] hover:text-[#111827] dark:text-gray-300"
                  aria-label="Previous period"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setState((p) => ({ ...p, anchorDate: todayKey }))}
                  className="border-x border-[#E5E7EB] dark:border-gray-700 px-2.5 py-1.5 text-xs font-semibold text-[#111827] dark:text-white"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setState((p) => ({ ...p, anchorDate: shiftAnchorDate(p.anchorDate, p.viewMode, 1) }))}
                  className="p-2 text-[#6B7280] hover:text-[#111827] dark:text-gray-300"
                  aria-label="Next period"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2 text-sm font-semibold text-[#111827] dark:text-white">
                <Calendar className="h-4 w-4 text-accent-ink" />
                {formatPeriodLabel(visibleDates, state.viewMode)}
              </span>

              <div className="flex rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] p-0.5 text-xs">
                {(['week', 'fortnight', 'month'] as RosterViewMode[]).map((mode) => {
                  const locked = !isLicensed && mode !== 'week';
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        if (locked) {
                          requestUnlock(`2-Week and Month views require the full ShiftCraft license (PHP 1,290 one-time).`);
                          return;
                        }
                        setState((p) => ({ ...p, viewMode: mode }));
                      }}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium capitalize ${
                        state.viewMode === mode ? 'bg-accent-fill text-white' : 'text-[#6B7280] dark:text-gray-300'
                      }`}
                    >
                      {locked && <Lock className="h-3 w-3 text-[#9A6820]" />}
                      {mode === 'fortnight' ? '2 Wks' : mode}
                    </button>
                  );
                })}
              </div>

              {departments.length > 0 && (
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-2.5 py-1.5 text-xs font-medium"
                >
                  <option value="all">All Departments</option>
                  {departments.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-[11px] text-[#6B7280] dark:text-gray-400">
                <input
                  type="checkbox"
                  checked={overwriteOnRotate}
                  onChange={(e) => setOverwriteOnRotate(e.target.checked)}
                  className="accent-accent-ink"
                />
                Overwrite
              </label>
              <button
                type="button"
                onClick={handleAutoRotate}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent-fill px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-fill-hover"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Auto-Rotate
              </button>
              <button
                type="button"
                onClick={handleCopyPreviousPeriod}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-1.5 text-xs font-semibold text-[#111827] dark:text-white hover:border-line-hover"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Prev
              </button>
              {!confirmClearPeriod ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearPeriod(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] dark:border-gray-700 px-2.5 py-1.5 text-xs font-medium text-[#6B7280] hover:text-rose-600"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 dark:bg-rose-950/30 px-2 py-1 text-xs">
                  <span className="text-rose-700 dark:text-rose-300">Clear view?</span>
                  <button type="button" onClick={handleClearPeriod} className="font-bold text-rose-700 dark:text-rose-300 underline">Yes</button>
                  <button type="button" onClick={() => setConfirmClearPeriod(false)} className="text-[#6B7280]">No</button>
                </div>
              )}
            </div>
          </div>

          {/* Paint Brush Bar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-[#6B7280] dark:text-gray-400">Shift brush:</span>
              {state.shiftTemplates.map((tpl) => {
                const st = SHIFT_COLOR_STYLES[tpl.color];
                const isActive = activeBrush === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setActiveBrush(tpl.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-all ${st.cell} ${
                      isActive ? 'ring-2 ring-[#111827] dark:ring-white ring-offset-1' : 'opacity-85 hover:opacity-100'
                    }`}
                  >
                    <span>{tpl.code}</span>
                    <span className="font-normal opacity-80 hidden sm:inline">
                      {tpl.name}{tpl.isOff ? '' : ` · ${tpl.paidHours}h`}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setActiveBrush('')}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                  activeBrush === ''
                    ? 'border-[#111827] bg-[#111827] text-white dark:bg-white dark:text-[#111827]'
                    : 'border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#18181B] text-[#6B7280]'
                }`}
              >
                <Eraser className="h-3.5 w-3.5" />
                Erase
              </button>
            </div>

            {conflicts.length > 0 && (
              <button
                type="button"
                onClick={() => setShowConflicts((s) => !s)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  errorCount > 0
                    ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300'
                    : 'border-amber-300 bg-[#FDF0D5] text-[#8B5E1A] dark:border-amber-800 dark:bg-amber-950/30 dark:text-[#E9A84A]'
                }`}
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {conflicts.length} alert{conflicts.length === 1 ? '' : 's'}
                {showConflicts ? ' (hide)' : ' (review)'}
              </button>
            )}
          </div>

          {/* Conflict Drawer */}
          {showConflicts && conflicts.length > 0 && (
            <div className="no-print rounded-lg border border-amber-200 dark:border-amber-900/60 bg-[#FDF7E8] dark:bg-amber-950/20 p-4 space-y-1.5 max-h-48 overflow-y-auto">
              {conflicts.map((c) => (
                <p
                  key={c.id}
                  className={`text-xs ${c.severity === 'error' ? 'font-semibold text-rose-700 dark:text-rose-300' : 'text-[#8B5E1A] dark:text-[#E9A84A]'}`}
                >
                  • {c.message}
                </p>
              ))}
            </div>
          )}

          {/* Empty Team Callout */}
          {state.employees.filter((e) => e.active).length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E5E7EB] dark:border-gray-700 bg-[#FAF9F6] dark:bg-[#18181B] p-10 text-center">
              <Users className="mx-auto h-8 w-8 text-accent-ink" />
              <h2 className="mt-3 font-serif text-2xl font-semibold text-[#111827] dark:text-white">Start your duty roster</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#6B7280] dark:text-gray-400">
                Add your real staff under the <strong>Staff</strong> tab, or load a clearly labeled sample roster to explore rotating schedules, leave tracking, and Excel/HTML exports.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setTab('staff')}
                  className="rounded-lg bg-[#111827] dark:bg-accent-fill px-4 py-2.5 text-xs font-semibold text-white"
                >
                  Add First Employee
                </button>
                <button
                  type="button"
                  onClick={() => loadSample('clinic')}
                  className="rounded-lg border border-accent-ink px-4 py-2.5 text-xs font-semibold text-accent-ink hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]"
                >
                  Load Sample Clinic Roster (6 staff)
                </button>
                <button
                  type="button"
                  onClick={() => loadSample('retail')}
                  className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 px-4 py-2.5 text-xs font-semibold text-[#111827] dark:text-white hover:border-line-hover"
                >
                  Load Sample Café Roster (4 staff)
                </button>
              </div>
            </div>
          ) : (
            /* Roster Matrix */
            <div className="overflow-x-auto rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B]">
              <table className="w-full border-collapse text-xs select-none">
                <thead>
                  <tr className="bg-[#111827] text-white">
                    <th className="sticky left-0 z-20 min-w-[190px] border-r border-[#2B3B58] bg-[#111827] px-3.5 py-2.5 text-left font-semibold">
                      Employee
                    </th>
                    {visibleDates.map((dk) => {
                      const d = parseDateKey(dk);
                      const isToday = dk === todayKey;
                      const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                      const hasNote = Boolean(state.dailyNotes[dk]?.trim());
                      return (
                        <th
                          key={dk}
                          onClick={() => setSelectedNoteDate(selectedNoteDate === dk ? null : dk)}
                          title="Click to add or view a daily note"
                          className={`cursor-pointer border-r border-[#2B3B58] px-1.5 py-2 text-center font-medium transition-colors hover:bg-[#223453] ${
                            visibleDates.length > 14 ? 'min-w-[38px]' : 'min-w-[68px]'
                          } ${isToday ? 'bg-accent-fill' : isWeekend ? 'bg-[#20304C]' : ''}`}
                        >
                          <div className="text-[10px] opacity-80">{DAY_NAMES_SHORT[d.getDay()]}</div>
                          <div className="font-mono text-xs font-bold tabular-nums">{d.getDate()}</div>
                          {hasNote && <div className="mx-auto mt-0.5 h-1.5 w-1.5 rounded-full bg-[#E9A84A]" />}
                        </th>
                      );
                    })}
                    <th className="min-w-[82px] px-2.5 py-2 text-right font-semibold">Hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] dark:divide-gray-800">
                  {visibleEmployees.map((emp) => {
                    let totalHours = 0;
                    const target = emp.weeklyTargetHours * weeksMultiplier;
                    return (
                      <tr key={emp.id} className="hover:bg-[#F4F4F5]/40 dark:hover:bg-gray-800/30">
                        <td className="sticky left-0 z-10 border-r border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] px-3.5 py-2">
                          <p className="font-semibold text-[#111827] dark:text-white leading-tight truncate max-w-[170px]" title={emp.name}>{emp.name}</p>
                          <p className="text-[10px] text-[#6B7280] dark:text-gray-400 truncate max-w-[170px]">{emp.role} · {emp.department}</p>
                        </td>
                        {visibleDates.map((dk) => {
                          const key = assignmentKey(emp.id, dk);
                          const lv = getApprovedLeaveForDate(state.leaves, emp.id, dk);
                          const tpl = tplMap.get(state.assignments[key] || '');
                          const isConflict = conflictCellSet.has(key);
                          if (tpl && !lv) totalHours += tpl.paidHours;

                          if (lv) {
                            return (
                              <td
                                key={dk}
                                title={`${emp.name}: Approved ${lv.type} leave (${lv.startDate} to ${lv.endDate})`}
                                className={`border-r border-[#E5E7EB] dark:border-gray-800 px-1 py-1.5 text-center ${isConflict ? 'ring-2 ring-inset ring-rose-500' : ''}`}
                              >
                                <span className="inline-flex w-full items-center justify-center rounded-md border border-[#E7C2BC] bg-[#F8E7E4] px-1 py-1 text-[10px] font-bold text-[#8A3B31] dark:bg-[#9E473D]/30 dark:text-[#F0B3AB]">
                                  {visibleDates.length > 14 ? lv.type[0] : lv.type.slice(0, 3).toUpperCase()}
                                </span>
                              </td>
                            );
                          }

                          return (
                            <td
                              key={dk}
                              onPointerDown={() => {
                                setIsPainting(true);
                                applyCell(emp.id, dk, true);
                              }}
                              onPointerEnter={() => {
                                if (isPainting) applyCell(emp.id, dk, false);
                              }}
                              className={`cursor-pointer border-r border-[#E5E7EB] dark:border-gray-800 p-1 text-center transition-colors hover:bg-[#F4F4F5] dark:hover:bg-gray-800/70 ${
                                isConflict ? 'ring-2 ring-inset ring-rose-500' : ''
                              }`}
                            >
                              {tpl ? (
                                <span
                                  title={`${tpl.name}${tpl.isOff ? '' : ` (${tpl.startTime}–${tpl.endTime}, ${tpl.paidHours}h)`}`}
                                  className={`inline-flex w-full items-center justify-center rounded-md border px-1 py-1 text-[10px] font-bold ${SHIFT_COLOR_STYLES[tpl.color].cell}`}
                                >
                                  {tpl.code}
                                </span>
                              ) : (
                                <span className="inline-block h-6 w-full" />
                              )}
                            </td>
                          );
                        })}
                        <td className="px-2.5 py-2 text-right font-mono tabular-nums">
                          <div className={`font-semibold ${target > 0 && totalHours > target + 0.01 ? 'text-[#9A6820] dark:text-[#E9A84A]' : 'text-[#111827] dark:text-white'}`}>
                            {totalHours.toFixed(1)}h
                          </div>
                          {target > 0 && (
                            <div className="text-[10px] text-[#6B7280]">/ {target.toFixed(0)}h</div>
                          )}
                        </td>
                      </tr>
                    );
                  })}

                  {/* Daily Coverage Footer Rows */}
                  {trackedShiftTemplates.map((tpl) => (
                    <tr key={`cov_${tpl.id}`} className="bg-[#FAF9F6] dark:bg-[#09090B]/60 text-[10px]">
                      <td className="sticky left-0 z-10 border-r border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#09090B] px-3.5 py-1.5 font-semibold text-[#6B7280] dark:text-gray-400">
                        {tpl.code} coverage (min {tpl.minStaffPerDay})
                      </td>
                      {visibleDates.map((dk) => {
                        let count = 0;
                        visibleEmployees.forEach((emp) => {
                          if (state.assignments[assignmentKey(emp.id, dk)] === tpl.id && !getApprovedLeaveForDate(state.leaves, emp.id, dk)) {
                            count += 1;
                          }
                        });
                        const low = count < tpl.minStaffPerDay;
                        return (
                          <td
                            key={dk}
                            className={`border-r border-[#E5E7EB] dark:border-gray-800 py-1.5 text-center font-mono font-semibold tabular-nums ${
                              low ? 'text-[#9A6820] dark:text-[#E9A84A]' : 'text-accent-ink'
                            }`}
                          >
                            {count}
                          </td>
                        );
                      })}
                      <td className="px-2.5 py-1.5 text-right text-[#6B7280]">headcount</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Daily Note Drawer */}
          {selectedNoteDate && (
            <div className="no-print rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-[#FAF9F6] dark:bg-[#18181B] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#111827] dark:text-white">Daily Note — {selectedNoteDate}</p>
                <button type="button" onClick={() => setSelectedNoteDate(null)} className="text-xs text-[#6B7280] hover:underline">Close</button>
              </div>
              <input
                value={state.dailyNotes[selectedNoteDate] || ''}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    dailyNotes: { ...prev.dailyNotes, [selectedNoteDate]: e.target.value },
                  }))
                }
                placeholder="Endorsement reminder, holiday note, clinic event, or special coverage instruction…"
                className="w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-xs"
              />
            </div>
          )}

          {/* Shift Legend */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {state.shiftTemplates.map((tpl) => (
              <span
                key={tpl.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] px-2.5 py-1 text-[11px] text-[#6B7280] dark:text-gray-300"
              >
                <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${SHIFT_COLOR_STYLES[tpl.color].cell}`}>{tpl.code}</span>
                <span>{tpl.name}</span>
                {!tpl.isOff && <span className="font-mono text-[#6B7280]">({tpl.startTime}–{tpl.endTime}, {tpl.paidHours}h)</span>}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] px-2.5 py-1 text-[11px] text-[#6B7280] dark:text-gray-300">
              <span className="rounded border border-[#E7C2BC] bg-[#F8E7E4] px-1.5 py-0.5 text-[10px] font-bold text-[#8A3B31]">LV</span>
              <span>Approved Leave</span>
            </span>
          </div>
          <p className="no-print text-[11px] text-[#6B7280] dark:text-gray-400">
            Tip: Pick a shift brush above, then click or drag across cells to paint quickly. Click any date column header to add a daily note.
          </p>
        </div>
      )}

      {/* TAB: STAFF */}
      {tab === 'staff' && (
        <StaffPanel
          employees={state.employees}
          isLicensed={isLicensed}
          maxTrialEmployees={MAX_TRIAL_EMPLOYEES}
          onRequestUnlock={requestUnlock}
          onChange={(employees) => setState((prev) => ({ ...prev, employees }))}
          onLoadClinicSample={() => loadSample('clinic')}
          onLoadRetailSample={() => loadSample('retail')}
        />
      )}

      {/* TAB: SHIFTS & ROTATION */}
      {tab === 'shifts' && (
        <ShiftsAndRotationPanel
          state={state}
          onUpdateTemplates={(shiftTemplates) => setState((prev) => ({ ...prev, shiftTemplates }))}
          onUpdateRotation={(rotationPattern) => setState((prev) => ({ ...prev, rotationPattern }))}
          onUpdateRules={(restAfterNightRequired, maxConsecutiveDays) =>
            setState((prev) => ({ ...prev, restAfterNightRequired, maxConsecutiveDays }))
          }
          onApplyRotationNow={handleAutoRotate}
        />
      )}

      {/* TAB: LEAVES */}
      {tab === 'leaves' && (
        <LeavesPanel
          employees={state.employees}
          leaves={state.leaves}
          onChange={(leaves) => setState((prev) => ({ ...prev, leaves }))}
        />
      )}

      {/* TAB: REPORTS & EXPORT */}
      {tab === 'reports' && (
        <ReportsPanel
          user={user}
          isLicensed={isLicensed}
          onRequestUnlock={requestUnlock}
          state={state}
          visibleDates={visibleDates}
          onImportState={(next) => setState(next)}
          onResetAll={() => {
            setState(createEmptyState());
            setDepartmentFilter('all');
          }}
        />
      )}

      {/* Subtle Print Watermark in Trial Mode */}
      {!isLicensed && (
        <div className="hidden print:block mt-4 border-t border-neutral-400 pt-2 text-center text-[10px] font-mono text-neutral-600">
          SHIFTCRAFT FREE TRIAL PREVIEW · UNLICENSED COPY · Upgrade to Full License (PHP 1,290) at The Idea Shelf for clean prints and offline HTML downloads.
        </div>
      )}

      <AppCopilotDrawer
        appId="shiftcraft"
        title="ShiftCraft Roster Copilot"
        subtitle="Conflict Audit · Fairness · Safe Shift Swaps"
        user={user}
        quickPrompts={[
          'Audit roster conflicts',
          'Compare staff fairness & night shifts',
          'Suggest a coverage swap for an open slot',
        ]}
        getWorkspaceState={() => ({
          periodLabel: formatPeriodLabel(getVisibleDates(state.anchorDate, state.viewMode), state.viewMode),
          visibleDates: getVisibleDates(state.anchorDate, state.viewMode),
          employees: state.employees,
          shiftTemplates: state.shiftTemplates,
          leaves: state.leaves,
          assignments: state.assignments,
        })}
        onApplyProposedChange={(change) => {
          if (change.kind === 'assign_shift') {
            const employeeId = typeof change.payload.employeeId === 'string' ? change.payload.employeeId : '';
            const dateKey = typeof change.payload.dateKey === 'string' ? change.payload.dateKey : '';
            const shiftId = typeof change.payload.shiftId === 'string' ? change.payload.shiftId : '';
            if (employeeId && dateKey && shiftId) {
              setState((prev) => ({
                ...prev,
                assignments: {
                  ...prev.assignments,
                  [assignmentKey(employeeId, dateKey)]: shiftId,
                },
              }));
              setNotice(`Applied shift assignment on ${dateKey}.`);
            }
          }
        }}
        onRequestUnlock={(reason) => requestUnlock(reason)}
      />

      <ShiftCraftLicenseModal
        open={licenseModalOpen}
        onClose={() => setLicenseModalOpen(false)}
        user={user}
        onSignIn={onSignIn}
        reason={unlockReason}
      />
    </div>
  );
}
