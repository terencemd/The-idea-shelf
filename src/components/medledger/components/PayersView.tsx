import React, { useMemo, useState } from 'react';
import { ChevronRight, Download } from 'lucide-react';
import { IncomeEntry } from '../types/tax';
import { groupIncomeByField } from '../lib/pfHelpers';
import { csvEscape, downloadTextFile, formatPHP, getYearFromDate } from '../lib/formatters';
import { BrandLogo } from './BrandLogo';

interface PayersViewProps {
  income: IncomeEntry[];
  taxYear: number;
  onDrillDown: (filter: { hospital?: string; hmo?: string }) => void;
}

export const PayersView: React.FC<PayersViewProps> = ({ income, taxYear, onDrillDown }) => {
  const [mode, setMode] = useState<'hmo' | 'hospital'>('hmo');

  const yearEntries = useMemo(
    () => income.filter((i) => getYearFromDate(i.date) === taxYear),
    [income, taxYear]
  );

  const groups = useMemo(
    () => groupIncomeByField(yearEntries, mode === 'hospital' ? 'facilityName' : 'payorName'),
    [yearEntries, mode]
  );

  const totals = useMemo(() => {
    return groups.reduce(
      (acc, g) => ({
        gross: acc.gross + g.gross,
        deductions: acc.deductions + g.taxWithheld + g.hospitalDeduction,
        received: acc.received + g.received,
        outstanding: acc.outstanding + g.outstanding,
        discrepancy: acc.discrepancy + g.discrepancy,
      }),
      { gross: 0, deductions: 0, received: 0, outstanding: 0, discrepancy: 0 }
    );
  }, [groups]);

  function handleExportCsv() {
    const header = [
      mode === 'hospital' ? 'Hospital / Facility' : 'HMO / Payer',
      'Fee Count',
      'Gross Billed (PHP)',
      'Withholding Tax (PHP)',
      'Hospital Deductions (PHP)',
      'Net Received (PHP)',
      'Outstanding (PHP)',
      'Discrepancies (PHP)',
    ].join(',');
    const rows = groups.map((g) =>
      [
        csvEscape(g.name),
        g.items.length,
        g.gross.toFixed(2),
        g.taxWithheld.toFixed(2),
        g.hospitalDeduction.toFixed(2),
        g.received.toFixed(2),
        g.outstanding.toFixed(2),
        g.discrepancy.toFixed(2),
      ].join(',')
    );
    downloadTextFile(`MedLedger_${mode === 'hospital' ? 'Hospitals' : 'HMOs'}_${taxYear}.csv`, [header, ...rows].join('\n'));
  }

  return (
    <div className="space-y-6">
      {/* Mode Switcher + Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-[#E5E7EB] bg-white p-1">
          <button
            type="button"
            onClick={() => setMode('hmo')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'hmo'
                ? 'bg-accent-fill text-white'
                : 'text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            HMOs &amp; Payers
          </button>
          <button
            type="button"
            onClick={() => setMode('hospital')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'hospital'
                ? 'bg-accent-fill text-white'
                : 'text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            Hospitals &amp; Clinics
          </button>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#F6F5F1] transition-colors cursor-pointer"
        >
          <Download className="h-3.5 w-3.5 text-[#6B7280]" aria-hidden="true" />
          Export Summary CSV
        </button>
      </div>

      {/* Summary Strip */}
      <section className="rounded-md border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB]">
          <div className="p-4 sm:p-5 min-w-0">
            <p className="text-xs font-medium text-[#6B7280]">Gross Billed ({taxYear})</p>
            <p className="mt-1.5 font-mono text-base sm:text-xl font-semibold text-[#111827] tabular-nums truncate">
              {formatPHP(totals.gross)}
            </p>
          </div>
          <div className="p-4 sm:p-5 border-l border-[#E5E7EB] lg:border-l-0 min-w-0">
            <p className="text-xs font-medium text-[#6B7280]">Net Received</p>
            <p className="mt-1.5 font-mono text-base sm:text-xl font-semibold text-[#136F46] tabular-nums truncate">
              {formatPHP(totals.received)}
            </p>
          </div>
          <div className="p-4 sm:p-5 min-w-0">
            <p className="text-xs font-medium text-[#6B7280]">Tax &amp; Hospital Deductions</p>
            <p className="mt-1.5 font-mono text-base sm:text-xl font-semibold text-[#111827] tabular-nums truncate">
              {formatPHP(totals.deductions)}
            </p>
          </div>
          <div className="p-4 sm:p-5 border-l border-[#E5E7EB] lg:border-l-0 min-w-0">
            <p className="text-xs font-medium text-[#6B7280]">Outstanding / Discrepancies</p>
            <p className="mt-1.5 font-mono text-base sm:text-xl font-semibold text-[#B42318] tabular-nums truncate">
              {formatPHP(totals.outstanding)}
            </p>
          </div>
        </div>
      </section>

      {/* Rollup Table */}
      <section className="rounded-md border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#111827]">
              {mode === 'hospital' ? 'Earnings by Hospital / Facility' : 'Collections by HMO / Payer'}
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Select any {mode === 'hospital' ? 'hospital' : 'payer'} to inspect individual PF entries and record payments.
            </p>
          </div>
          <span className="text-xs font-mono text-[#6B7280] tabular-nums">
            {groups.length} {mode === 'hospital' ? 'facilities' : 'payers'}
          </span>
        </div>

        {groups.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#6B7280]">
            No professional fee entries recorded for {taxYear}.
          </div>
        ) : (
          <div className="divide-y divide-[#E5E7EB]">
            {/* Desktop Header */}
            <div className="hidden md:grid md:grid-cols-[minmax(0,2.4fr)_1fr_1fr_1fr_1fr_24px] gap-4 px-5 py-2.5 bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
              <span>{mode === 'hospital' ? 'Hospital / Clinic' : 'HMO / Payer'}</span>
              <span className="text-right">Gross</span>
              <span className="text-right">Deductions</span>
              <span className="text-right">Net Received</span>
              <span className="text-right">Outstanding</span>
              <span />
            </div>

            {groups.map((g) => (
              <button
                key={g.name}
                type="button"
                onClick={() =>
                  onDrillDown(mode === 'hospital' ? { hospital: g.name } : { hmo: g.name })
                }
                className="w-full text-left px-5 py-4 hover:bg-[#FAF9F6] transition-colors cursor-pointer grid grid-cols-1 md:grid-cols-[minmax(0,2.4fr)_1fr_1fr_1fr_1fr_24px] gap-3 md:gap-4 items-center"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <BrandLogo name={g.name} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#111827] truncate">{g.name}</p>
                    <p className="text-xs text-[#6B7280] tabular-nums">
                      {g.items.length} {g.items.length === 1 ? 'entry' : 'entries'}
                      {g.discrepancy > 0 && (
                        <span className="ml-2 inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold bg-[#FEF0EE] text-[#B42318]">
                          {formatPHP(g.discrepancy)} discrepancy
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                {/* Mobile 2x2 metrics, Desktop inline columns */}
                <div className="grid grid-cols-2 gap-2 md:contents text-xs md:text-sm tabular-nums font-mono">
                  <div className="md:text-right">
                    <span className="block md:hidden text-[11px] font-sans text-[#6B7280]">Gross</span>
                    <span className="text-[#111827]">{formatPHP(g.gross)}</span>
                  </div>
                  <div className="md:text-right">
                    <span className="block md:hidden text-[11px] font-sans text-[#6B7280]">Deductions</span>
                    <span className="text-[#6B7280]">{formatPHP(g.taxWithheld + g.hospitalDeduction)}</span>
                  </div>
                  <div className="md:text-right">
                    <span className="block md:hidden text-[11px] font-sans text-[#6B7280]">Received</span>
                    <span className="font-semibold text-[#136F46]">{formatPHP(g.received)}</span>
                  </div>
                  <div className="md:text-right">
                    <span className="block md:hidden text-[11px] font-sans text-[#6B7280]">Outstanding</span>
                    <span className={g.outstanding > 0 ? 'font-semibold text-[#B42318]' : 'text-[#6B7280]'}>
                      {formatPHP(g.outstanding)}
                    </span>
                  </div>
                </div>

                <ChevronRight className="hidden md:block h-4 w-4 text-[#9AA1AE] justify-self-end" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
