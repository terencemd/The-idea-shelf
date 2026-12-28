import React, { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { ExpenseCategory, ExpenseEntry, Quarter } from '../types/tax';
import { EXPENSE_CATEGORY_LABELS, OSD_RATE, VAT_RATE, computeInputVatForExpense } from '../lib/taxEngine';
import {
  csvEscape,
  downloadTextFile,
  formatDateShort,
  formatPHP,
  formatTinInput,
  generateId,
  getQuarterFromDate,
  getYearFromDate,
} from '../lib/formatters';
import { ConfirmDialog } from './ConfirmDialog';

interface ExpensesViewProps {
  expenses: ExpenseEntry[];
  grossBusinessYear: number;
  isVatRegistered: boolean;
  taxYear: number;
  onSave: (entry: ExpenseEntry) => void;
  onDelete: (id: string) => void;
  canCreateNew?: boolean;
  canExport?: boolean;
  onRequireUpgrade?: (reason: string) => void;
}

const emptyDraft = (taxYear: number): Omit<ExpenseEntry, 'id'> => ({
  date: `${taxYear}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`,
  invoiceNumber: '',
  vendorName: '',
  vendorTin: '',
  category: 'clinic_rent',
  description: '',
  amount: 0,
  deductible: true,
  hasVatInvoice: false,
  inputVatAmount: undefined,
});

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  expenses,
  grossBusinessYear,
  isVatRegistered,
  taxYear,
  onSave,
  onDelete,
  canCreateNew = true,
  canExport = true,
  onRequireUpgrade,
}) => {
  const [search, setSearch] = useState('');
  const [quarterFilter, setQuarterFilter] = useState<'ALL' | Quarter>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ExpenseCategory>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Omit<ExpenseEntry, 'id'>>(() => emptyDraft(taxYear));
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ExpenseEntry | null>(null);

  const yearEntries = useMemo(
    () =>
      expenses
        .filter((e) => getYearFromDate(e.date) === taxYear)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [expenses, taxYear]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return yearEntries.filter((entry) => {
      if (quarterFilter !== 'ALL' && getQuarterFromDate(entry.date) !== quarterFilter) return false;
      if (categoryFilter !== 'ALL' && entry.category !== categoryFilter) return false;
      if (
        q &&
        !`${entry.vendorName} ${entry.invoiceNumber} ${entry.description} ${EXPENSE_CATEGORY_LABELS[entry.category]}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [yearEntries, search, quarterFilter, categoryFilter]);

  const yearDeductibleTotal = useMemo(
    () => yearEntries.filter((e) => e.deductible).reduce((s, e) => s + e.amount, 0),
    [yearEntries]
  );
  const filteredDeductibleTotal = useMemo(
    () => filtered.filter((e) => e.deductible).reduce((s, e) => s + e.amount, 0),
    [filtered]
  );
  const osdBenchmark = grossBusinessYear * OSD_RATE;

  function openNew() {
    if (!canCreateNew) {
      onRequireUpgrade?.(
        'Free trial includes up to 5 custom clinic expenses. Unlock MedLedger once via QR Ph (PHP 1,199) for unlimited deductions tracking.'
      );
      return;
    }
    setEditingId(null);
    setDraft(emptyDraft(taxYear));
    setError('');
    setModalOpen(true);
  }

  function openEdit(entry: ExpenseEntry) {
    setEditingId(entry.id);
    setDraft({
      date: entry.date,
      invoiceNumber: entry.invoiceNumber,
      vendorName: entry.vendorName,
      vendorTin: entry.vendorTin || '',
      category: entry.category,
      description: entry.description,
      amount: entry.amount,
      deductible: entry.deductible,
      hasVatInvoice: entry.hasVatInvoice || false,
      inputVatAmount: entry.inputVatAmount,
    });
    setError('');
    setModalOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.date) return setError('Please enter an expense date.');
    if (!draft.vendorName.trim()) return setError('Please enter the vendor or supplier name.');
    if (!Number.isFinite(draft.amount) || draft.amount <= 0) {
      return setError('Amount must be greater than ₱0.');
    }
    onSave({
      ...draft,
      id: editingId || generateId('exp'),
      vendorName: draft.vendorName.trim(),
      vendorTin: draft.vendorTin?.trim() || '',
      invoiceNumber: draft.invoiceNumber.trim(),
      description: draft.description.trim(),
    });
    setModalOpen(false);
  }

  function handleExportCsv() {
    if (!canExport) {
      onRequireUpgrade?.(
        'Expense CSV exports require a full MedLedger license (PHP 1,199 one-time via QR Ph).'
      );
      return;
    }
    const header = ['Date', 'Quarter', 'Invoice / Ref #', 'Vendor', 'Vendor TIN', 'Category', 'Description', 'Amount (PHP)', 'BIR Deductible'].join(',');
    const rows = filtered.map((e) =>
      [
        e.date,
        `Q${getQuarterFromDate(e.date)}`,
        csvEscape(e.invoiceNumber),
        csvEscape(e.vendorName),
        csvEscape(e.vendorTin || ''),
        csvEscape(EXPENSE_CATEGORY_LABELS[e.category]),
        csvEscape(e.description),
        e.amount.toFixed(2),
        e.deductible ? 'Yes' : 'No',
      ].join(',')
    );
    downloadTextFile(`MedLedger_Expenses_${taxYear}.csv`, [header, ...rows].join('\n'));
  }

  return (
    <div className="space-y-6">
      {/* Summary Strip comparing Itemized vs 40% OSD */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Deductible Expenses (Filtered)</p>
            <p className="mt-1.5 font-mono text-xl font-semibold text-slate-900 tabular-nums">
              {formatPHP(filteredDeductibleTotal)}
            </p>
            <p className="mt-1 text-xs text-slate-500">{filtered.length} receipt / invoice rows</p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">40% OSD Benchmark ({taxYear})</p>
            <p className="mt-1.5 font-mono text-xl font-semibold text-slate-900 tabular-nums">
              {formatPHP(osdBenchmark)}
            </p>
            <p className="mt-1 text-xs text-slate-500">No receipts required under OSD</p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Deduction Advantage</p>
            <p className="mt-1.5 text-base font-semibold text-teal-700">
              {yearDeductibleTotal > osdBenchmark ? 'Itemized Deductions' : '40% OSD'}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {yearDeductibleTotal > osdBenchmark
                ? `Expenses exceed OSD by ${formatPHP(yearDeductibleTotal - osdBenchmark, false)}`
                : `OSD exceeds logged expenses by ${formatPHP(osdBenchmark - yearDeductibleTotal, false)}`}
            </p>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search vendor, invoice #, details"
              className="w-64 rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            />
          </div>

          <div className="inline-flex items-center rounded-lg bg-slate-100 p-1">
            {(['ALL', 1, 2, 3, 4] as const).map((q) => (
              <button
                key={String(q)}
                type="button"
                onClick={() => setQuarterFilter(q)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  quarterFilter === q ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {q === 'ALL' ? 'All Qtrs' : `Q${q}`}
              </button>
            ))}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | ExpenseCategory)}
            aria-label="Filter by expense category"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
          >
            <option value="ALL">All categories</option>
            {Object.entries(EXPENSE_CATEGORY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>{label}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Expense
          </button>
        </div>
      </div>

      {/* Table */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-900">No clinic expenses logged for {taxYear}</p>
            <p className="mt-1 text-xs text-slate-500">
              Log clinic rent, secretary payroll, medical supplies, PRC/PMA dues, and CME conferences to see if Itemized beats 40% OSD.
            </p>
            <button
              type="button"
              onClick={openNew}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Log First Expense
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-4 py-3">Ref / Invoice #</th>
                  <th className="px-4 py-3">Vendor &amp; Description</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Tax Status</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                      {formatDateShort(entry.date)}
                      <span className="ml-1.5 text-slate-400">Q{getQuarterFromDate(entry.date)}</span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {entry.invoiceNumber || '—'}
                    </td>
                    <td className="px-4 py-3.5 min-w-[200px]">
                      <p className="font-medium text-slate-900">{entry.vendorName}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {entry.description || 'Clinic operating expense'}
                        {entry.vendorTin ? ` · TIN ${entry.vendorTin}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                      {EXPENSE_CATEGORY_LABELS[entry.category]}
                    </td>
                    <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                      <span className={entry.deductible ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                        {entry.deductible ? 'Deductible' : 'Non-deductible'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-medium text-slate-900 whitespace-nowrap tabular-nums">
                      {formatPHP(entry.amount)}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(entry)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          aria-label={`Edit ${entry.vendorName}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(entry)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                          aria-label={`Delete ${entry.vendorName}`}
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
      </section>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" role="dialog" aria-modal="true" aria-labelledby="expense-modal-title">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 id="expense-modal-title" className="text-base font-semibold text-slate-900">
                {editingId ? 'Edit Expense' : 'Log Clinic Expense'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Invoice / Receipt #</label>
                  <input
                    type="text"
                    value={draft.invoiceNumber}
                    onChange={(e) => setDraft({ ...draft, invoiceNumber: e.target.value })}
                    placeholder="e.g. INV-9921"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Vendor / Payee</label>
                  <input
                    type="text"
                    value={draft.vendorName}
                    onChange={(e) => setDraft({ ...draft, vendorName: e.target.value })}
                    placeholder="e.g. Medical Plaza Corp."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Vendor TIN (Optional)</label>
                  <input
                    type="text"
                    value={draft.vendorTin || ''}
                    onChange={(e) => setDraft({ ...draft, vendorTin: formatTinInput(e.target.value) })}
                    placeholder="000-000-000-000"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value as ExpenseCategory })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                  >
                    {Object.entries(EXPENSE_CATEGORY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Amount (PHP)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={draft.amount || ''}
                    onChange={(e) => setDraft({ ...draft, amount: Number(e.target.value) })}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  placeholder="Purpose related to medical practice"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                />
              </div>

              <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.deductible}
                  onChange={(e) => setDraft({ ...draft, deductible: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                />
                <span>
                  <span className="font-medium text-slate-900">Allowable BIR Itemized Deduction</span>
                  <span className="block text-xs text-slate-500">Supported by a registered invoice/receipt issued under your name and TIN.</span>
                </span>
              </label>

              {isVatRegistered && (
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                  <label className="flex items-start gap-2 text-xs text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!draft.hasVatInvoice}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        const autoVat =
                          checked && draft.amount > 0
                            ? Math.round((draft.amount - draft.amount / (1 + VAT_RATE)) * 100) / 100
                            : undefined;
                        setDraft({ ...draft, hasVatInvoice: checked, inputVatAmount: autoVat });
                      }}
                      className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                    />
                    <span>
                      <span className="font-medium text-slate-900">Supplier issued a VAT Invoice (claim 12% Input VAT)</span>
                      <span className="block text-[11px] text-slate-500">Input VAT offsets Form 2550Q; net-of-VAT amount is deducted for income tax.</span>
                    </span>
                  </label>

                  {draft.hasVatInvoice && (
                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200/70 items-end">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700 mb-1">Input VAT Amount (PHP)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={draft.inputVatAmount ?? ''}
                          onChange={(e) =>
                            setDraft({ ...draft, inputVatAmount: e.target.value === '' ? undefined : Number(e.target.value) })
                          }
                          placeholder={
                            draft.amount > 0
                              ? (draft.amount - draft.amount / (1 + VAT_RATE)).toFixed(2)
                              : '0.00'
                          }
                          className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900"
                        />
                      </div>
                      <div className="text-right text-xs font-mono tabular-nums text-slate-600 pb-1.5">
                        <span className="block text-[11px] font-sans text-slate-500">Net Deductible</span>
                        <span className="font-semibold text-slate-900">
                          {formatPHP(computeInputVatForExpense(draft, true).netExpense)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 cursor-pointer"
                >
                  {editingId ? 'Save Changes' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete expense entry?"
        message={`This will permanently remove "${deleteTarget?.vendorName}" (${formatPHP(deleteTarget?.amount || 0)}) from your local ledger.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDelete(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
