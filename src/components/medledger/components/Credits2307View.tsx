import React, { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Trash2, X } from 'lucide-react';
import { AtcCode, Quarter, Withholding2307 } from '../types/tax';
import { ATC_OPTIONS, generateSawtCsv } from '../lib/taxEngine';
import {
  downloadTextFile,
  formatPHP,
  formatPercent,
  formatTinInput,
  generateId,
  getQuarterRange,
} from '../lib/formatters';
import { ConfirmDialog } from './ConfirmDialog';

interface Credits2307ViewProps {
  certificates: Withholding2307[];
  taxpayerTin: string;
  taxYear: number;
  onSave: (cert: Withholding2307) => void;
  onDelete: (id: string) => void;
  canCreateNew?: boolean;
  canExport?: boolean;
  onRequireUpgrade?: (reason: string) => void;
}

const emptyDraft = (taxYear: number): Omit<Withholding2307, 'id'> => {
  const q: Quarter = 1;
  const range = getQuarterRange(taxYear, q);
  return {
    quarter: q,
    taxYear,
    periodFrom: range.from,
    periodTo: range.to,
    payorName: '',
    payorTin: '',
    atcCode: 'WI150',
    incomePayment: 0,
    taxRate: 0.05,
    taxWithheld: 0,
    notes: '',
  };
};

export const Credits2307View: React.FC<Credits2307ViewProps> = ({
  certificates,
  taxpayerTin,
  taxYear,
  onSave,
  onDelete,
  canCreateNew = true,
  canExport = true,
  onRequireUpgrade,
}) => {
  const [quarterFilter, setQuarterFilter] = useState<'ALL' | Quarter>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Omit<Withholding2307, 'id'>>(() => emptyDraft(taxYear));
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Withholding2307 | null>(null);

  const yearCerts = useMemo(
    () =>
      certificates
        .filter((c) => c.taxYear === taxYear)
        .sort((a, b) => a.quarter - b.quarter || a.payorName.localeCompare(b.payorName)),
    [certificates, taxYear]
  );

  const filtered = useMemo(
    () => (quarterFilter === 'ALL' ? yearCerts : yearCerts.filter((c) => c.quarter === quarterFilter)),
    [yearCerts, quarterFilter]
  );

  const totals = useMemo(() => {
    const payment = filtered.reduce((s, c) => s + c.incomePayment, 0);
    const withheld = filtered.reduce((s, c) => s + c.taxWithheld, 0);
    return { payment, withheld };
  }, [filtered]);

  const byPayor = useMemo(() => {
    const map = new Map<string, { name: string; tin: string; payment: number; withheld: number; count: number }>();
    for (const c of filtered) {
      const key = `${c.payorTin}|${c.payorName}`;
      const existing = map.get(key) || { name: c.payorName, tin: c.payorTin, payment: 0, withheld: 0, count: 0 };
      existing.payment += c.incomePayment;
      existing.withheld += c.taxWithheld;
      existing.count += 1;
      map.set(key, existing);
    }
    return [...map.values()].sort((a, b) => b.withheld - a.withheld);
  }, [filtered]);

  function openNew() {
    if (!canCreateNew) {
      onRequireUpgrade?.(
        'Free trial includes up to 3 custom Form 2307 certificates. Unlock MedLedger once via QR Ph (PHP 1,199) for unlimited SAWT & 2307 tracking.'
      );
      return;
    }
    setEditingId(null);
    setDraft(emptyDraft(taxYear));
    setError('');
    setModalOpen(true);
  }

  function openEdit(c: Withholding2307) {
    setEditingId(c.id);
    setDraft({
      quarter: c.quarter,
      taxYear: c.taxYear,
      periodFrom: c.periodFrom,
      periodTo: c.periodTo,
      payorName: c.payorName,
      payorTin: c.payorTin,
      atcCode: c.atcCode,
      incomePayment: c.incomePayment,
      taxRate: c.taxRate,
      taxWithheld: c.taxWithheld,
      notes: c.notes || '',
    });
    setError('');
    setModalOpen(true);
  }

  function handleQuarterChange(q: Quarter) {
    const range = getQuarterRange(draft.taxYear, q);
    setDraft({ ...draft, quarter: q, periodFrom: range.from, periodTo: range.to });
  }

  function handleAtcChange(code: AtcCode) {
    const opt = ATC_OPTIONS.find((o) => o.code === code);
    const rate = opt ? opt.defaultRate : draft.taxRate;
    setDraft({
      ...draft,
      atcCode: code,
      taxRate: rate,
      taxWithheld: Math.round(draft.incomePayment * rate * 100) / 100,
    });
  }

  function handlePaymentChange(val: number) {
    setDraft({
      ...draft,
      incomePayment: val,
      taxWithheld: Math.round(val * draft.taxRate * 100) / 100,
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.payorName.trim()) return setError('Please enter the hospital, clinic, or HMO name.');
    if (!draft.payorTin.trim() || draft.payorTin.replace(/\D/g, '').length < 9) {
      return setError('Please enter a valid 9- to 12-digit Payor TIN from the 2307 form.');
    }
    if (!Number.isFinite(draft.incomePayment) || draft.incomePayment <= 0) {
      return setError('Income payment must be greater than ₱0.');
    }
    if (!Number.isFinite(draft.taxWithheld) || draft.taxWithheld < 0) {
      return setError('Tax withheld must be ₱0 or greater.');
    }

    onSave({
      ...draft,
      id: editingId || generateId('c2307'),
      payorName: draft.payorName.trim(),
      payorTin: draft.payorTin.trim(),
      notes: draft.notes?.trim() || '',
    });
    setModalOpen(false);
  }

  function handleExportSawt() {
    if (!canExport) {
      onRequireUpgrade?.(
        'SAWT CSV exports require a full MedLedger license (PHP 1,199 one-time via QR Ph).'
      );
      return;
    }
    const csv = generateSawtCsv(certificates, taxpayerTin, taxYear, quarterFilter);
    const qLabel = quarterFilter === 'ALL' ? 'Annual' : `Q${quarterFilter}`;
    downloadTextFile(`MedLedger_SAWT_2307_${taxYear}_${qLabel}.csv`, csv);
  }

  return (
    <div className="space-y-6">
      {/* Totals */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Total Creditable Tax Withheld</p>
            <p className="mt-1.5 font-mono text-xl font-semibold text-teal-700 tabular-nums">
              {formatPHP(totals.withheld)}
            </p>
            <p className="mt-1 text-xs text-slate-500">Directly deducted from 1701Q / 1701A tax due</p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Gross Payments Covered</p>
            <p className="mt-1.5 font-mono text-xl font-semibold text-slate-900 tabular-nums">
              {formatPHP(totals.payment)}
            </p>
            <p className="mt-1 text-xs text-slate-500">{filtered.length} Form 2307 certificates</p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Unique Payors / Institutions</p>
            <p className="mt-1.5 font-mono text-xl font-semibold text-slate-900 tabular-nums">
              {byPayor.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">Ready for SAWT schedule export</p>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-lg bg-slate-100 p-1">
          {(['ALL', 1, 2, 3, 4] as const).map((q) => (
            <button
              key={String(q)}
              type="button"
              onClick={() => setQuarterFilter(q)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                quarterFilter === q ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {q === 'ALL' ? 'All Quarters' : `Q${q}`}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportSawt}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export SAWT CSV
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Form 2307
          </button>
        </div>
      </div>

      {/* Main table */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-900">No BIR Form 2307 certificates recorded</p>
            <p className="mt-1 text-xs text-slate-500">
              Add signed Form 2307 certificates issued by hospitals and HMOs. Every peso withheld reduces your income tax payable.
            </p>
            <button
              type="button"
              onClick={openNew}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Log First Form 2307
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Period</th>
                  <th className="px-4 py-3">Payor &amp; TIN</th>
                  <th className="px-4 py-3">ATC</th>
                  <th className="px-4 py-3 text-right">Income Payment</th>
                  <th className="px-4 py-3 text-right">Rate</th>
                  <th className="px-4 py-3 text-right">Tax Withheld</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700 whitespace-nowrap">
                      Q{c.quarter} · {c.taxYear}
                    </td>
                    <td className="px-4 py-3.5 min-w-[210px]">
                      <p className="font-medium text-slate-900">{c.payorName}</p>
                      <p className="font-mono text-xs text-slate-500 mt-0.5">TIN {c.payorTin}</p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {c.atcCode}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-900 whitespace-nowrap tabular-nums">
                      {formatPHP(c.incomePayment)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                      {formatPercent(c.taxRate, 0)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-teal-700 whitespace-nowrap tabular-nums">
                      {formatPHP(c.taxWithheld)}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          aria-label={`Edit 2307 from ${c.payorName}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(c)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                          aria-label={`Delete 2307 from ${c.payorName}`}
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

      {/* Payor summary */}
      {byPayor.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Summary by Withholding Agent</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {byPayor.map((p) => (
              <div key={`${p.tin}|${p.name}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
                <div>
                  <p className="font-medium text-slate-900">{p.name}</p>
                  <p className="text-xs text-slate-500 font-mono">TIN {p.tin} · {p.count} cert{p.count > 1 ? 's' : ''}</p>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <p className="text-xs font-semibold text-teal-700">{formatPHP(p.withheld)}</p>
                  <p className="text-xs text-slate-500">on {formatPHP(p.payment, false)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" role="dialog" aria-modal="true" aria-labelledby="c2307-modal-title">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 id="c2307-modal-title" className="text-base font-semibold text-slate-900">
                {editingId ? 'Edit Form 2307 Certificate' : 'Add BIR Form 2307'}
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Quarter</label>
                  <select
                    value={draft.quarter}
                    onChange={(e) => handleQuarterChange(Number(e.target.value) as Quarter)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                  >
                    <option value={1}>Q1 (Jan – Mar)</option>
                    <option value={2}>Q2 (Apr – Jun)</option>
                    <option value={3}>Q3 (Jul – Sep)</option>
                    <option value={4}>Q4 (Oct – Dec)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ATC Code</label>
                  <select
                    value={draft.atcCode}
                    onChange={(e) => handleAtcChange(e.target.value as AtcCode)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                  >
                    {ATC_OPTIONS.map((o) => (
                      <option key={o.code} value={o.code}>{o.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Payor Registered Name (Hospital / HMO)</label>
                <input
                  type="text"
                  value={draft.payorName}
                  onChange={(e) => setDraft({ ...draft, payorName: e.target.value })}
                  placeholder="e.g. Maxicare Healthcare Corp."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Payor TIN (from Form 2307 Item 6)</label>
                <input
                  type="text"
                  value={draft.payorTin}
                  onChange={(e) => setDraft({ ...draft, payorTin: formatTinInput(e.target.value) })}
                  placeholder="000-000-000-000"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Income Payment (PHP)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={draft.incomePayment || ''}
                    onChange={(e) => handlePaymentChange(Number(e.target.value))}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tax Withheld (PHP)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={draft.taxWithheld || ''}
                    onChange={(e) => setDraft({ ...draft, taxWithheld: Number(e.target.value) })}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Notes (Optional)</label>
                <input
                  type="text"
                  value={draft.notes || ''}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  placeholder="Where the signed PDF copy is archived"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                />
              </div>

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
                  {editingId ? 'Save Changes' : 'Save 2307'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Form 2307 certificate?"
        message={`Remove the ${formatPHP(deleteTarget?.taxWithheld || 0)} withholding credit from "${deleteTarget?.payorName}"?`}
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
