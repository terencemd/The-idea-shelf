import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Download,
  HandCoins,
  MessageSquarePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  DoctorProfile,
  IncomeCategory,
  IncomeEntry,
  PfPaymentStatus,
  Quarter,
} from '../types/tax';
import { INCOME_CATEGORY_LABELS, computeVatForIncome } from '../lib/taxEngine';
import {
  KNOWN_PH_HMOS,
  KNOWN_PH_HOSPITALS,
  getExpectedNet,
  getPfBalance,
  getPfDiscrepancy,
  getPfDue,
  getPfStatus,
  getReceivedAmount,
} from '../lib/pfHelpers';
import {
  csvEscape,
  downloadTextFile,
  formatDateShort,
  formatPHP,
  generateId,
  getQuarterFromDate,
  getYearFromDate,
} from '../lib/formatters';
import { BrandLogo } from './BrandLogo';
import { ConfirmDialog } from './ConfirmDialog';

interface IncomeViewProps {
  income: IncomeEntry[];
  profile: DoctorProfile;
  taxYear: number;
  onSave: (entry: IncomeEntry) => void;
  onDelete: (id: string) => void;
  triggerNewCounter: number;
  initialHospitalFilter?: string;
  initialHmoFilter?: string;
  initialStatusFilter?: 'ALL' | 'Outstanding' | 'Flagged' | PfPaymentStatus;
  canCreateNew?: boolean;
  canExport?: boolean;
  onRequireUpgrade?: (reason: string) => void;
}

type StatusFilter = 'ALL' | 'Outstanding' | 'Flagged' | PfPaymentStatus;
type SortOrder = 'newest' | 'oldest' | 'highest_balance' | 'highest_gross';

const emptyDraft = (taxYear: number, profile: DoctorProfile): Omit<IncomeEntry, 'id'> => ({
  date: `${taxYear}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`,
  invoiceNumber: '',
  payorName: profile.defaultHmo || '',
  facilityName: profile.defaultHospital || '',
  category: 'hmo_payout',
  description: '',
  grossAmount: 0,
  taxWithheldAtSource: 0,
  hospitalDeduction: 0,
  receivedAmount: 0,
  followUps: [],
  isNonTaxableComp: false,
  isVatExempt: false,
});

function StatusPill({ status }: { status: PfPaymentStatus }) {
  if (status === 'Paid') {
    return (
      <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#EAF7F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#136F46] whitespace-nowrap">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        Paid
      </span>
    );
  }
  if (status === 'Pending') {
    return (
      <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#FEF5E7] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A5B00] whitespace-nowrap">
        <Clock3 className="h-3 w-3" aria-hidden="true" />
        Pending
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#FEF0EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#B42318] whitespace-nowrap">
      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
      {status}
    </span>
  );
}

export const IncomeView: React.FC<IncomeViewProps> = ({
  income,
  profile,
  taxYear,
  onSave,
  onDelete,
  triggerNewCounter,
  initialHospitalFilter = '',
  initialHmoFilter = '',
  initialStatusFilter = 'ALL',
  canCreateNew = true,
  canExport = true,
  onRequireUpgrade,
}) => {
  const [search, setSearch] = useState('');
  const [quarterFilter, setQuarterFilter] = useState<'ALL' | Quarter>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialStatusFilter);
  const [hospitalFilter, setHospitalFilter] = useState<string>(initialHospitalFilter);
  const [hmoFilter, setHmoFilter] = useState<string>(initialHmoFilter);
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Omit<IncomeEntry, 'id'>>(() => emptyDraft(taxYear, profile));
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<IncomeEntry | null>(null);

  // Payment & follow-up modals
  const [paymentTarget, setPaymentTarget] = useState<IncomeEntry | null>(null);
  const [paymentAddAmount, setPaymentAddAmount] = useState<number>(0);
  const [followUpText, setFollowUpText] = useState('');

  React.useEffect(() => {
    setHospitalFilter(initialHospitalFilter);
    setHmoFilter(initialHmoFilter);
    setStatusFilter(initialStatusFilter);
  }, [initialHospitalFilter, initialHmoFilter, initialStatusFilter]);

  const lastTriggerRef = React.useRef(triggerNewCounter);
  React.useEffect(() => {
    if (triggerNewCounter !== lastTriggerRef.current) {
      lastTriggerRef.current = triggerNewCounter;
      openNew();
    }
  });

  const yearEntries = useMemo(
    () =>
      income
        .filter((i) => getYearFromDate(i.date) === taxYear)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [income, taxYear]
  );

  const hospitalOptions = useMemo(() => {
    const set = new Set<string>(KNOWN_PH_HOSPITALS);
    yearEntries.forEach((e) => {
      if (e.facilityName) set.add(e.facilityName);
    });
    return Array.from(set);
  }, [yearEntries]);

  const hmoOptions = useMemo(() => {
    const set = new Set<string>(KNOWN_PH_HMOS);
    yearEntries.forEach((e) => {
      if (e.payorName) set.add(e.payorName);
    });
    return Array.from(set);
  }, [yearEntries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = yearEntries.filter((entry) => {
      if (quarterFilter !== 'ALL' && getQuarterFromDate(entry.date) !== quarterFilter) return false;
      if (hospitalFilter && (entry.facilityName || entry.payorName) !== hospitalFilter) return false;
      if (hmoFilter && entry.payorName !== hmoFilter) return false;

      if (statusFilter !== 'ALL') {
        const st = getPfStatus(entry);
        if (statusFilter === 'Outstanding' && getPfDue(entry) <= 0) return false;
        if (statusFilter === 'Flagged' && getPfDiscrepancy(entry) <= 0) return false;
        if (['Paid', 'Pending', 'Short paid', 'Overpaid'].includes(statusFilter) && st !== statusFilter) {
          return false;
        }
      }

      if (
        q &&
        !`${entry.payorName} ${entry.facilityName || ''} ${entry.invoiceNumber} ${entry.description} ${INCOME_CATEGORY_LABELS[entry.category]} ${getPfStatus(entry)}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortOrder === 'oldest') return [...list].reverse();
    if (sortOrder === 'highest_balance') return [...list].sort((a, b) => getPfDue(b) - getPfDue(a));
    if (sortOrder === 'highest_gross') return [...list].sort((a, b) => b.grossAmount - a.grossAmount);
    return list;
  }, [yearEntries, quarterFilter, hospitalFilter, hmoFilter, statusFilter, search, sortOrder]);

  const selectedEntry = useMemo(
    () => filtered.find((f) => f.id === selectedId) || null,
    [filtered, selectedId]
  );

  const totals = useMemo(() => {
    const gross = filtered.reduce((s, i) => s + i.grossAmount, 0);
    const received = filtered.reduce((s, i) => s + getReceivedAmount(i), 0);
    const due = filtered.reduce((s, i) => s + getPfDue(i), 0);
    const deductions = filtered.reduce(
      (s, i) => s + (i.taxWithheldAtSource || 0) + (i.hospitalDeduction || 0),
      0
    );
    const discrepancies = filtered.reduce((s, i) => s + getPfDiscrepancy(i), 0);
    return { gross, received, due, deductions, discrepancies };
  }, [filtered]);

  function openNew() {
    if (!canCreateNew) {
      onRequireUpgrade?.(
        'Free trial includes up to 5 custom PF entries. Unlock MedLedger once via QR Ph (PHP 1,199) for unlimited hospital & HMO records.'
      );
      return;
    }
    setEditingId(null);
    setDraft(emptyDraft(taxYear, profile));
    setError('');
    setModalOpen(true);
  }

  function openEdit(entry: IncomeEntry) {
    setEditingId(entry.id);
    setDraft({
      date: entry.date,
      invoiceNumber: entry.invoiceNumber,
      payorName: entry.payorName,
      facilityName: entry.facilityName || '',
      category: entry.category,
      description: entry.description,
      grossAmount: entry.grossAmount,
      taxWithheldAtSource: entry.taxWithheldAtSource || 0,
      hospitalDeduction: entry.hospitalDeduction || 0,
      receivedAmount: getReceivedAmount(entry),
      followUps: entry.followUps || [],
      isNonTaxableComp: entry.isNonTaxableComp || false,
      isVatExempt: entry.isVatExempt || false,
    });
    setError('');
    setModalOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.date) return setError('Please enter a service or invoice date.');
    if (!draft.payorName.trim()) return setError('Please enter the HMO, payor, or patient group.');
    if (!Number.isFinite(draft.grossAmount) || draft.grossAmount <= 0) {
      return setError('Gross fee must be greater than ₱0.');
    }
    const tax = Math.max(0, Number(draft.taxWithheldAtSource) || 0);
    const hospDed = Math.max(0, Number(draft.hospitalDeduction) || 0);
    if (tax + hospDed > draft.grossAmount) {
      return setError('Tax and hospital deductions cannot exceed the gross fee.');
    }
    const saved: IncomeEntry = {
      ...draft,
      id: editingId || generateId('inc'),
      payorName: draft.payorName.trim(),
      facilityName: draft.facilityName?.trim() || '',
      invoiceNumber: draft.invoiceNumber.trim() || `PF-${Math.floor(1000 + Math.random() * 9000)}`,
      description: draft.description.trim(),
      taxWithheldAtSource: tax,
      hospitalDeduction: hospDed,
      receivedAmount: Math.max(0, Number(draft.receivedAmount) || 0),
      followUps: draft.followUps || [],
    };
    onSave(saved);
    setSelectedId(saved.id);
    setModalOpen(false);
  }

  function handleRecordPaymentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!paymentTarget) return;
    const add = Math.max(0, Number(paymentAddAmount) || 0);
    if (add <= 0) return;
    const nextReceived = getReceivedAmount(paymentTarget) + add;
    const updated: IncomeEntry = {
      ...paymentTarget,
      receivedAmount: nextReceived,
    };
    onSave(updated);
    setPaymentTarget(null);
  }

  function handleAddFollowUp(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEntry || !followUpText.trim()) return;
    const todayIso = new Date().toISOString().slice(0, 10);
    const updated: IncomeEntry = {
      ...selectedEntry,
      followUps: [
        ...(selectedEntry.followUps || []),
        { id: generateId('fu'), date: todayIso, body: followUpText.trim() },
      ],
    };
    onSave(updated);
    setFollowUpText('');
  }

  function handleExportCsv() {
    if (!canExport) {
      onRequireUpgrade?.(
        'CSV ledger exports require a full MedLedger license (PHP 1,199 one-time via QR Ph).'
      );
      return;
    }
    const header = [
      'Reference',
      'Service Date',
      'Quarter',
      'HMO / Payer',
      'Hospital / Facility',
      'Category',
      'Description',
      'Gross PHP',
      'Withholding Tax PHP',
      'Hospital Deduction PHP',
      'Expected Net PHP',
      'Received PHP',
      'Outstanding PHP',
      'Discrepancy PHP',
      'Status',
    ].join(',');
    const rows = filtered.map((e) =>
      [
        csvEscape(e.invoiceNumber || e.id),
        e.date,
        `Q${getQuarterFromDate(e.date)}`,
        csvEscape(e.payorName),
        csvEscape(e.facilityName || ''),
        csvEscape(INCOME_CATEGORY_LABELS[e.category]),
        csvEscape(e.description),
        e.grossAmount.toFixed(2),
        (e.taxWithheldAtSource || 0).toFixed(2),
        (e.hospitalDeduction || 0).toFixed(2),
        getExpectedNet(e).toFixed(2),
        getReceivedAmount(e).toFixed(2),
        getPfDue(e).toFixed(2),
        getPfDiscrepancy(e).toFixed(2),
        getPfStatus(e),
      ].join(',')
    );
    downloadTextFile(`MedLedger_PF_Ledger_${taxYear}.csv`, [header, ...rows].join('\n'));
  }

  const draftExpectedNet = getExpectedNet(draft);
  const draftBalance = getPfBalance(draft);

  return (
    <div className="space-y-6">
      {/* Reconciliation KPI Strip */}
      <section className="rounded-md border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB]">
          <div className="p-4 sm:p-5 min-w-0">
            <p className="text-xs font-medium text-[#6B7280]">Net Received ({taxYear})</p>
            <p className="mt-1.5 font-mono text-base sm:text-xl font-semibold text-[#136F46] tabular-nums truncate">
              {formatPHP(totals.received)}
            </p>
            <p className="mt-1 text-xs text-[#6B7280] tabular-nums truncate">
              of {formatPHP(totals.gross)} gross billed
            </p>
          </div>
          <div className="p-4 sm:p-5 border-l border-[#E5E7EB] lg:border-l-0 min-w-0">
            <p className="text-xs font-medium text-[#6B7280]">Outstanding / Unpaid</p>
            <p className="mt-1.5 font-mono text-base sm:text-xl font-semibold text-[#9A5B00] tabular-nums truncate">
              {formatPHP(totals.due)}
            </p>
            <p className="mt-1 text-xs text-[#6B7280] tabular-nums truncate">
              {filtered.filter((f) => getPfDue(f) > 0).length} open entries
            </p>
          </div>
          <div className="p-4 sm:p-5 min-w-0">
            <p className="text-xs font-medium text-[#6B7280]">Tax &amp; Hospital Deductions</p>
            <p className="mt-1.5 font-mono text-base sm:text-xl font-semibold text-[#111827] tabular-nums truncate">
              {formatPHP(totals.deductions)}
            </p>
            <p className="mt-1 text-xs text-[#6B7280] truncate">EWT (2307) + admin fees</p>
          </div>
          <div className="p-4 sm:p-5 border-l border-[#E5E7EB] lg:border-l-0 min-w-0">
            <p className="text-xs font-medium text-[#6B7280]">Discrepancies</p>
            <p className="mt-1.5 font-mono text-base sm:text-xl font-semibold text-[#B42318] tabular-nums truncate">
              {formatPHP(totals.discrepancies)}
            </p>
            <p className="mt-1 text-xs text-[#6B7280] tabular-nums truncate">
              {filtered.filter((f) => getPfDiscrepancy(f) > 0).length} flagged payments
            </p>
          </div>
        </div>
      </section>

      {/* Filter & Action Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8C93A0]" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search PF #, HMO, hospital, notes..."
                aria-label="Search professional fees"
                className="w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-3 py-2 text-sm text-[#111827] placeholder:text-[#8C93A0] focus:border-accent-ink focus:outline-none focus:ring-2 focus:ring-line-hover"
              />
            </div>

            <select
              value={hospitalFilter}
              onChange={(e) => setHospitalFilter(e.target.value)}
              aria-label="Filter by hospital"
              className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-[#111827] focus:border-accent-ink focus:outline-none cursor-pointer max-w-[190px]"
            >
              <option value="">All hospitals</option>
              {hospitalOptions.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>

            <select
              value={hmoFilter}
              onChange={(e) => setHmoFilter(e.target.value)}
              aria-label="Filter by HMO"
              className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-[#111827] focus:border-accent-ink focus:outline-none cursor-pointer max-w-[190px]"
            >
              <option value="">All HMOs / payers</option>
              {hmoOptions.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>

            <select
              value={quarterFilter}
              onChange={(e) => setQuarterFilter(e.target.value === 'ALL' ? 'ALL' : (Number(e.target.value) as Quarter))}
              aria-label="Filter by quarter"
              className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-[#111827] focus:border-accent-ink focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Quarters</option>
              <option value="1">Q1</option>
              <option value="2">Q2</option>
              <option value="3">Q3</option>
              <option value="4">Q4</option>
            </select>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-[#111827] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#6B7280]" aria-hidden="true" />
              CSV
            </button>
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent-fill px-3.5 py-2 text-xs font-semibold text-white hover:bg-accent-fill-hover transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add PF Entry
            </button>
          </div>
        </div>

        {/* Status Tabs + Sort */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-2">
          <div className="flex items-center gap-1 overflow-x-auto">
            {(['ALL', 'Outstanding', 'Flagged', 'Paid', 'Pending'] as StatusFilter[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  statusFilter === tab
                    ? 'bg-[#F4F4F5] text-accent-ink'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                {tab === 'ALL' ? 'All entries' : tab === 'Flagged' ? 'Discrepancies' : tab}
              </button>
            ))}
            {(hospitalFilter || hmoFilter || statusFilter !== 'ALL' || quarterFilter !== 'ALL' || search) && (
              <button
                type="button"
                onClick={() => {
                  setHospitalFilter('');
                  setHmoFilter('');
                  setStatusFilter('ALL');
                  setQuarterFilter('ALL');
                  setSearch('');
                }}
                className="ml-2 text-xs font-medium text-[#B42318] hover:underline cursor-pointer whitespace-nowrap"
              >
                Reset
              </button>
            )}
          </div>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as SortOrder)}
            aria-label="Sort entries"
            className="rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#6B7280] focus:outline-none cursor-pointer"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="highest_balance">Highest balance</option>
            <option value="highest_gross">Highest gross fee</option>
          </select>
        </div>
      </div>

      {/* Main Split: Ledger List + Inspector */}
      <div className={`grid grid-cols-1 gap-6 items-start ${selectedEntry ? 'lg:grid-cols-[minmax(0,1fr)_340px]' : ''}`}>
        <section className="rounded-md border border-[#E5E7EB] bg-white overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#6B7280]">
              No professional fee entries match your filters for {taxYear}.
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {/* Desktop Header */}
              <div
                className={`hidden md:grid gap-3 px-5 py-2.5 bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] ${
                  selectedEntry
                    ? 'md:grid-cols-[minmax(0,2fr)_96px_96px_96px]'
                    : 'md:grid-cols-[minmax(0,2fr)_110px_110px_110px_110px]'
                }`}
              >
                <span>HMO / Hospital</span>
                <span>Service Date</span>
                {!selectedEntry && <span className="text-right">Expected Net</span>}
                <span className="text-right">Received</span>
                <span className="text-right">Status</span>
              </div>

              {filtered.map((entry) => {
                const expNet = getExpectedNet(entry);
                const rec = getReceivedAmount(entry);
                const st = getPfStatus(entry);
                const isSelected = selectedEntry?.id === entry.id;

                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedId(isSelected ? null : entry.id)}
                    className={`w-full text-left px-5 py-3.5 transition-colors cursor-pointer grid grid-cols-1 gap-2 md:gap-3 items-center ${
                      selectedEntry
                        ? 'md:grid-cols-[minmax(0,2fr)_96px_96px_96px]'
                        : 'md:grid-cols-[minmax(0,2fr)_110px_110px_110px_110px]'
                    } ${
                      isSelected ? 'bg-[#F4F4F5] ring-1 ring-inset ring-line-hover' : 'hover:bg-[#FAF9F6]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <BrandLogo name={entry.payorName} size="md" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111827] truncate">{entry.payorName}</p>
                        <p className="text-xs text-[#6B7280] truncate">
                          {entry.facilityName || INCOME_CATEGORY_LABELS[entry.category]}
                          {entry.description ? ` · ${entry.description}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:block text-xs">
                      <span className="font-medium text-[#111827]">{formatDateShort(entry.date)}</span>
                      <span className="md:block font-mono text-[11px] text-[#6B7280]">
                        {entry.invoiceNumber || '—'}
                      </span>
                    </div>

                    {!selectedEntry && (
                      <div className="hidden md:block text-right font-mono text-sm text-[#111827] tabular-nums">
                        {formatPHP(expNet)}
                      </div>
                    )}

                    <div className="hidden md:block text-right font-mono text-sm font-semibold text-[#136F46] tabular-nums">
                      {formatPHP(rec)}
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-2">
                      <span className="md:hidden font-mono text-xs text-[#111827] tabular-nums">
                        Rec: <strong>{formatPHP(rec)}</strong> / {formatPHP(expNet)}
                      </span>
                      <StatusPill status={st} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Fee Breakdown Inspector */}
        {selectedEntry && (
          <aside className="rounded-md border border-[#E5E7EB] bg-white p-5 space-y-4 lg:sticky lg:top-20">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <BrandLogo name={selectedEntry.payorName} size="lg" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#111827] truncate">{selectedEntry.payorName}</p>
                  <p className="text-xs text-[#6B7280] truncate">
                    {selectedEntry.facilityName || INCOME_CATEGORY_LABELS[selectedEntry.category]}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="rounded-md p-1 text-[#6B7280] hover:bg-[#F4F4F5] cursor-pointer"
                aria-label="Close fee details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between text-xs text-[#6B7280]">
              <span className="font-mono">{selectedEntry.invoiceNumber} · {formatDateShort(selectedEntry.date)}</span>
              <StatusPill status={getPfStatus(selectedEntry)} />
            </div>

            {selectedEntry.description && (
              <p className="text-xs text-[#111827] bg-[#FAF9F6] rounded-lg px-3 py-2 border border-[#E5E7EB]">
                {selectedEntry.description}
              </p>
            )}

            <div className="space-y-2 text-xs border-t border-[#E5E7EB] pt-3 tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Gross fee</span>
                <span className="font-mono font-medium text-[#111827]">{formatPHP(selectedEntry.grossAmount, true)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Withholding tax (2307)</span>
                <span className="font-mono text-[#6B7280]">−{formatPHP(selectedEntry.taxWithheldAtSource || 0, true)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Hospital deduction</span>
                <span className="font-mono text-[#6B7280]">−{formatPHP(selectedEntry.hospitalDeduction || 0, true)}</span>
              </div>
              <div className="flex justify-between border-t border-[#E5E7EB] pt-2 font-semibold">
                <span className="text-[#111827]">Expected net</span>
                <span className="font-mono text-[#111827]">{formatPHP(getExpectedNet(selectedEntry), true)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Received to date</span>
                <span className="font-mono font-semibold text-[#136F46]">{formatPHP(getReceivedAmount(selectedEntry), true)}</span>
              </div>
            </div>

            {(() => {
              const bal = getPfBalance(selectedEntry);
              const isSettled = Math.abs(bal) < 0.01;
              const isPending = getReceivedAmount(selectedEntry) === 0 && bal > 0;
              return (
                <div
                  className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-xs font-semibold ${
                    isSettled
                      ? 'bg-[#EAF7F0] text-[#136F46]'
                      : isPending
                      ? 'bg-[#FEF5E7] text-[#9A5B00]'
                      : 'bg-[#FEF0EE] text-[#B42318]'
                  }`}
                >
                  <span>{isSettled ? 'Settled' : bal < 0 ? 'Overpayment' : isPending ? 'Outstanding' : 'Shortfall'}</span>
                  <span className="font-mono tabular-nums">{formatPHP(Math.abs(bal), true)}</span>
                </div>
              );
            })()}

            <div className="flex flex-wrap gap-2">
              {getPfDue(selectedEntry) > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setPaymentTarget(selectedEntry);
                    setPaymentAddAmount(Number(getPfDue(selectedEntry).toFixed(2)));
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent-fill px-3 py-2 text-xs font-semibold text-white hover:bg-accent-fill-hover cursor-pointer"
                >
                  <HandCoins className="h-3.5 w-3.5" aria-hidden="true" />
                  Record Payment
                </button>
              )}
              <button
                type="button"
                onClick={() => openEdit(selectedEntry)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-semibold text-[#111827] hover:bg-[#FAF9F6] cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedEntry)}
                className="inline-flex items-center justify-center rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-2 text-xs text-[#B42318] hover:bg-[#FEF0EE] cursor-pointer"
                aria-label="Delete entry"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Follow-up Notes */}
            <div className="border-t border-[#E5E7EB] pt-3 space-y-2.5">
              <p className="text-xs font-semibold text-[#111827]">
                Follow-up History ({selectedEntry.followUps?.length || 0})
              </p>
              {selectedEntry.followUps && selectedEntry.followUps.length > 0 && (
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {[...selectedEntry.followUps].reverse().map((note) => (
                    <div key={note.id} className="border-l-2 border-accent-ink pl-2.5 text-xs">
                      <span className="font-mono text-[10px] text-[#6B7280]">{formatDateShort(note.date)}</span>
                      <p className="text-[#111827] mt-0.5">{note.body}</p>
                    </div>
                  ))}
                </div>
              )}
              <form onSubmit={handleAddFollowUp} className="flex gap-1.5">
                <input
                  type="text"
                  value={followUpText}
                  onChange={(e) => setFollowUpText(e.target.value)}
                  placeholder="Add billing follow-up note..."
                  className="flex-1 rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs text-[#111827] focus:border-accent-ink focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#EFECE4] cursor-pointer"
                  aria-label="Save follow-up note"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5 text-accent-ink" />
                </button>
              </form>
            </div>
          </aside>
        )}
      </div>

      {/* Add / Edit PF Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111827]/40 p-0 sm:p-4">
          <div className="w-full max-w-xl rounded-t-lg sm:rounded-lg border border-[#E5E7EB] bg-white shadow-sm max-h-[92dvh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5E7EB] sticky top-0 bg-white z-10">
              <h2 className="text-base font-bold text-[#111827]">
                {editingId ? 'Edit Professional Fee' : 'Add Professional Fee'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1.5 text-[#6B7280] hover:bg-[#F4F4F5] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {error && (
                <div className="rounded-lg bg-[#FEF0EE] border border-[#B42318]/20 px-3 py-2 text-xs font-medium text-[#B42318]">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block text-xs font-semibold text-[#111827]">
                  Service Date
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                    required
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm font-normal focus:border-accent-ink focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-semibold text-[#111827]">
                  Reference / Invoice #
                  <input
                    type="text"
                    value={draft.invoiceNumber}
                    onChange={(e) => setDraft({ ...draft, invoiceNumber: e.target.value })}
                    placeholder="e.g. PF-1044 or SI-00115"
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm font-normal focus:border-accent-ink focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-semibold text-[#111827]">
                  HMO / Payer
                  <input
                    list="hmo-datalist"
                    value={draft.payorName}
                    onChange={(e) => setDraft({ ...draft, payorName: e.target.value })}
                    placeholder="e.g. Maxicare Healthcare Corp."
                    required
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm font-normal focus:border-accent-ink focus:outline-none"
                  />
                  <datalist id="hmo-datalist">
                    {hmoOptions.map((h) => <option key={h} value={h} />)}
                  </datalist>
                </label>

                <label className="block text-xs font-semibold text-[#111827]">
                  Hospital / Clinic
                  <input
                    list="hospital-datalist"
                    value={draft.facilityName || ''}
                    onChange={(e) => setDraft({ ...draft, facilityName: e.target.value })}
                    placeholder="e.g. St. Luke’s Medical Center - Ermita"
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm font-normal focus:border-accent-ink focus:outline-none"
                  />
                  <datalist id="hospital-datalist">
                    {hospitalOptions.map((h) => <option key={h} value={h} />)}
                  </datalist>
                </label>

                <label className="block text-xs font-semibold text-[#111827]">
                  Category (BIR Classification)
                  <select
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value as IncomeCategory })}
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm font-normal focus:border-accent-ink focus:outline-none"
                  >
                    {Object.entries(INCOME_CATEGORY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>{label}</option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-semibold text-[#111827]">
                  Service / Procedure Description
                  <input
                    type="text"
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    placeholder="e.g. CT reading fees"
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm font-normal focus:border-accent-ink focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-semibold text-[#111827]">
                  Gross Fee (₱)
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={draft.grossAmount || ''}
                    onChange={(e) => setDraft({ ...draft, grossAmount: Number(e.target.value) })}
                    required
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-2 font-mono text-sm font-normal focus:border-accent-ink focus:outline-none"
                  />
                </label>

                <div className="block text-xs font-semibold text-[#111827]">
                  <div className="flex items-center justify-between">
                    <span>Withholding Tax (₱)</span>
                    <span className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, taxWithheldAtSource: Math.round(draft.grossAmount * 0.05 * 100) / 100 })}
                        className="text-[10px] font-mono text-accent-ink hover:underline cursor-pointer"
                      >
                        5%
                      </button>
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, taxWithheldAtSource: Math.round(draft.grossAmount * 0.1 * 100) / 100 })}
                        className="text-[10px] font-mono text-accent-ink hover:underline cursor-pointer"
                      >
                        10%
                      </button>
                    </span>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={draft.taxWithheldAtSource || ''}
                    onChange={(e) => setDraft({ ...draft, taxWithheldAtSource: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-2 font-mono text-sm font-normal focus:border-accent-ink focus:outline-none"
                  />
                </div>

                <label className="block text-xs font-semibold text-[#111827]">
                  Hospital Deduction (₱)
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={draft.hospitalDeduction || ''}
                    onChange={(e) => setDraft({ ...draft, hospitalDeduction: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-2 font-mono text-sm font-normal focus:border-accent-ink focus:outline-none"
                  />
                </label>

                <div className="block text-xs font-semibold text-[#111827]">
                  <div className="flex items-center justify-between">
                    <span>Received to Date (₱)</span>
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, receivedAmount: draftExpectedNet })}
                      className="text-[10px] font-semibold text-accent-ink hover:underline cursor-pointer"
                    >
                      Match Net
                    </button>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={draft.receivedAmount ?? ''}
                    onChange={(e) => setDraft({ ...draft, receivedAmount: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-2 font-mono text-sm font-normal focus:border-accent-ink focus:outline-none"
                  />
                </div>
              </div>

              {/* Live Calculation Preview */}
              <div className="rounded-lg bg-[#F4F4F5] border border-line-hover px-4 py-3 text-xs space-y-1 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Expected Net</span>
                  <span className="font-mono font-semibold text-[#111827]">{formatPHP(draftExpectedNet, true)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">
                    {draftBalance < 0 ? 'Overpayment' : (draft.receivedAmount || 0) > 0 && draftBalance > 0 ? 'Shortfall' : 'Outstanding'}
                  </span>
                  <span className="font-mono font-bold text-accent-ink">{formatPHP(Math.abs(draftBalance), true)}</span>
                </div>
                {profile.isVatRegistered && draft.category !== 'compensation_salary' && (
                  <div className="flex justify-between border-t border-line-hover pt-1">
                    <span className="text-[#6B7280]">Output VAT (12%)</span>
                    <span className="font-mono text-[#111827]">
                      {formatPHP(computeVatForIncome(draft, profile).outputVat, true)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-[#FAF9F6] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-accent-fill px-4 py-2 text-xs font-semibold text-white hover:bg-accent-fill-hover cursor-pointer"
                >
                  {editingId ? 'Save Changes' : 'Save PF Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {paymentTarget && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111827]/40 p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-lg sm:rounded-lg border border-[#E5E7EB] bg-white shadow-sm">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5E7EB]">
              <h2 className="text-base font-bold text-[#111827]">Record Payment</h2>
              <button
                type="button"
                onClick={() => setPaymentTarget(null)}
                className="rounded-md p-1.5 text-[#6B7280] hover:bg-[#F4F4F5] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleRecordPaymentSubmit} className="p-5 space-y-4">
              <div className="flex items-center gap-3">
                <BrandLogo name={paymentTarget.payorName} size="md" />
                <div>
                  <p className="text-sm font-semibold text-[#111827]">{paymentTarget.payorName}</p>
                  <p className="text-xs text-[#6B7280] font-mono">
                    {paymentTarget.invoiceNumber} · Expected Net {formatPHP(getExpectedNet(paymentTarget), true)}
                  </p>
                </div>
              </div>

              <label className="block text-xs font-semibold text-[#111827]">
                Additional Amount Received (₱)
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={paymentAddAmount || ''}
                  onChange={(e) => setPaymentAddAmount(Number(e.target.value))}
                  required
                  className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-2 font-mono text-sm focus:border-accent-ink focus:outline-none"
                />
              </label>

              {(() => {
                const nextBal = getPfBalance(paymentTarget) - (Number(paymentAddAmount) || 0);
                return (
                  <p className="text-xs text-[#6B7280] tabular-nums">
                    {Math.abs(nextBal) < 0.01
                      ? 'This payment will settle the fee in full.'
                      : nextBal < 0
                      ? `This will flag an overpayment of ${formatPHP(Math.abs(nextBal), true)}.`
                      : `Remaining balance after payment: ${formatPHP(nextBal, true)}.`}
                  </p>
                );
              })()}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentTarget(null)}
                  className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#111827] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-accent-fill px-4 py-2 text-xs font-semibold text-white hover:bg-accent-fill-hover cursor-pointer"
                >
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Professional Fee?"
        message={
          deleteTarget
            ? `Remove ${deleteTarget.invoiceNumber || 'this entry'} (${deleteTarget.payorName}, ${formatPHP(deleteTarget.grossAmount)})?`
            : ''
        }
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteTarget) {
            onDelete(deleteTarget.id);
            if (selectedId === deleteTarget.id) setSelectedId(null);
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
