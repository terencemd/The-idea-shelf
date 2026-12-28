import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { AppState, BirFormType, NavSection, PfPaymentStatus } from '../types/tax';
import {
  REGIME_LABELS,
  computeAnnualSummary,
  computeYearQuarterlyBreakdown,
  getTaxYearDeadlines,
} from '../lib/taxEngine';
import {
  getExpectedNet,
  getPfDiscrepancy,
  getPfDue,
  getPfStatus,
  getReceivedAmount,
  groupIncomeByField,
} from '../lib/pfHelpers';
import { formatDateShort, formatPHP, formatPercent, getYearFromDate } from '../lib/formatters';
import { BrandLogo } from './BrandLogo';

interface OverviewViewProps {
  state: AppState;
  taxYear: number;
  onNavigate: (section: NavSection, filter?: { hospital?: string; hmo?: string; status?: 'ALL' | 'Outstanding' | 'Flagged' | PfPaymentStatus }) => void;
  onOpenReturn: (form: BirFormType, period: 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'ANNUAL') => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  state,
  taxYear,
  onNavigate,
  onOpenReturn,
}) => {
  const annual = useMemo(() => computeAnnualSummary(state, taxYear), [state, taxYear]);
  const quarterly = useMemo(() => computeYearQuarterlyBreakdown(state, taxYear), [state, taxYear]);
  const deadlines = useMemo(() => getTaxYearDeadlines(state.profile, taxYear), [state.profile, taxYear]);

  const yearIncome = useMemo(
    () =>
      state.income
        .filter((i) => getYearFromDate(i.date) === taxYear)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.income, taxYear]
  );

  const pfSummary = useMemo(() => {
    const gross = yearIncome.reduce((s, i) => s + i.grossAmount, 0);
    const received = yearIncome.reduce((s, i) => s + getReceivedAmount(i), 0);
    const due = yearIncome.reduce((s, i) => s + getPfDue(i), 0);
    const discrepancy = yearIncome.reduce((s, i) => s + getPfDiscrepancy(i), 0);
    const openCount = yearIncome.filter((i) => getPfDue(i) > 0).length;
    const flaggedCount = yearIncome.filter((i) => getPfDiscrepancy(i) > 0).length;
    return { gross, received, due, discrepancy, openCount, flaggedCount };
  }, [yearIncome]);

  const topFacilities = useMemo(
    () => groupIncomeByField(yearIncome, 'facilityName').slice(0, 4),
    [yearIncome]
  );

  const chartData = useMemo(() => {
    return quarterly.map((q) => {
      const qEntries = yearIncome.filter((e) => {
        const m = Number(e.date.slice(5, 7));
        const eq = Math.ceil(m / 3);
        return eq === q.quarter;
      });
      const rec = qEntries.reduce((s, e) => s + getReceivedAmount(e), 0);
      return {
        period: `Q${q.quarter}`,
        billed: Math.round(q.qBusinessGross),
        received: Math.round(rec),
        credits: Math.round(q.qCredits2307),
      };
    });
  }, [quarterly, yearIncome]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const upcomingDeadlines = deadlines
    .filter((d) => d.applicable)
    .map((d) => {
      const filing = state.filings.find((f) => f.id === d.id);
      const status = filing?.status || 'upcoming';
      const isOverdue = status !== 'paid' && status !== 'filed' && d.dueDate < todayIso;
      return { ...d, status, isOverdue };
    })
    .slice(0, 4);

  return (
    <div className="space-y-6">
      {state.isSampleData && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E2DC] pb-3 text-xs text-[#5A6270]">
          <span>
            Sample practice ledger for{' '}
            <strong className="font-semibold text-[#14191F]">
              {state.profile.fullName || 'Physician'}
            </strong>
            . Edit entries or start blank in Settings.
          </span>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="font-semibold text-[#0B4F4A] hover:underline cursor-pointer"
          >
            Manage data
          </button>
        </div>
      )}

      {/* Primary KPI Strip */}
      <section aria-label="Practice and tax summary" className="rounded-xl border border-[#E4E2DC] bg-white overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E4E2DC]">
          <button
            type="button"
            onClick={() => onNavigate('income')}
            className="p-5 text-left hover:bg-[#FAF9F6] transition-colors cursor-pointer"
          >
            <p className="text-xs font-medium text-[#5A6270]">Net PF Received ({taxYear})</p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-[#136F46] tabular-nums">
              {formatPHP(pfSummary.received)}
            </p>
            <p className="mt-1.5 text-xs text-[#5A6270] tabular-nums">
              of {formatPHP(pfSummary.gross, false)} gross billed
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('income', { status: 'Outstanding' })}
            className="p-5 text-left hover:bg-[#FAF9F6] transition-colors cursor-pointer"
          >
            <p className="text-xs font-medium text-[#5A6270]">Outstanding &amp; Discrepancies</p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-[#B42318] tabular-nums">
              {formatPHP(pfSummary.due)}
            </p>
            <p className="mt-1.5 text-xs text-[#5A6270] tabular-nums">
              {pfSummary.openCount} open · {pfSummary.flaggedCount} flagged
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('credits')}
            className="p-5 text-left hover:bg-[#FAF9F6] transition-colors cursor-pointer"
          >
            <p className="text-xs font-medium text-[#5A6270]">Form 2307 Credits</p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-[#0B4F4A] tabular-nums">
              {formatPHP(annual.totalCredits2307)}
            </p>
            <p className="mt-1.5 text-xs text-[#5A6270] tabular-nums">
              {state.certificates2307.filter((c) => c.taxYear === taxYear).length} certs · {formatPHP(annual.prior1701QPayments, false)} 1701Q paid
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('returns')}
            className="p-5 text-left hover:bg-[#FAF9F6] transition-colors cursor-pointer"
          >
            <p className="text-xs font-medium text-[#5A6270]">
              Est. Payable ({annual.recommendedAnnualForm})
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-[#14191F] tabular-nums">
              {formatPHP(annual.finalAnnualIncomeTaxPayable)}
            </p>
            <p className="mt-1.5 text-xs text-[#5A6270] tabular-nums">
              {REGIME_LABELS[state.profile.regime]} · {formatPercent(annual.activeRegimeResult.effectiveRate)}
            </p>
          </button>
        </div>
      </section>

      {/* Chart + Hospital Rollup */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        <section className="lg:col-span-2 rounded-xl border border-[#E4E2DC] bg-white p-5 sm:p-6 flex flex-col">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#E4E2DC]">
            <div>
              <h2 className="text-base font-semibold text-[#14191F]">Quarterly Billed vs. Received</h2>
              <p className="mt-0.5 text-xs text-[#5A6270]">
                Gross professional fees, cash received, and Form 2307 tax credits for {taxYear}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#5A6270]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#0B4F4A]" aria-hidden="true" />
                Billed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#2A9D8F]" aria-hidden="true" />
                Received
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#D4A373]" aria-hidden="true" />
                2307 Credits
              </span>
            </div>
          </div>

          <div className="mt-5 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E2DC" vertical={false} />
                <XAxis
                  dataKey="period"
                  tick={{ fill: '#5A6270', fontSize: 12 }}
                  axisLine={{ stroke: '#E4E2DC' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#5A6270', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `₱${Math.round(v / 1000)}k` : `₱${v}`)}
                />
                <Tooltip
                  formatter={(value) => formatPHP(Number(value) || 0, false)}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E4E2DC',
                    fontSize: '12px',
                    backgroundColor: '#FFFFFF',
                  }}
                />
                <Bar dataKey="billed" name="Billed" fill="#0B4F4A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="received" name="Received" fill="#2A9D8F" radius={[4, 4, 0, 0]} />
                <Bar dataKey="credits" name="2307 Credits" fill="#D4A373" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Hospital & Facility Earnings */}
        <section className="rounded-xl border border-[#E4E2DC] bg-white p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-[#E4E2DC]">
            <h2 className="text-base font-semibold text-[#14191F]">Hospital Earnings</h2>
            <button
              type="button"
              onClick={() => onNavigate('payers')}
              className="text-xs font-semibold text-[#0B4F4A] hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>

          <div className="mt-3 flex-1 divide-y divide-[#E4E2DC]">
            {topFacilities.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#5A6270]">No facility earnings yet.</p>
            ) : (
              topFacilities.map((f) => (
                <button
                  key={f.name}
                  type="button"
                  onClick={() => onNavigate('income', { hospital: f.name })}
                  className="w-full py-3 px-2 flex items-center justify-between gap-3 text-left hover:bg-[#FAF9F6] rounded-lg transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BrandLogo name={f.name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#14191F] truncate">{f.name}</p>
                      <p className="text-[11px] text-[#5A6270]">{f.items.length} entries</p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#14191F] tabular-nums shrink-0">
                    {formatPHP(f.received)}
                  </span>
                </button>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('compare')}
            className="mt-4 w-full inline-flex items-center justify-between rounded-lg border border-[#E4E2DC] bg-[#FAF9F6] px-3.5 py-2.5 text-xs font-semibold text-[#14191F] hover:bg-[#EFECE4] transition-colors cursor-pointer"
          >
            <span>Compare Tax Regimes (8% vs OSD vs Itemized)</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#0B4F4A]" aria-hidden="true" />
          </button>
        </section>
      </div>

      {/* Bottom Split: Recent HMO/Hospital PFs + BIR Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 rounded-xl border border-[#E4E2DC] bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E4E2DC] flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#14191F]">Recent HMO &amp; Hospital Fees</h2>
            <button
              type="button"
              onClick={() => onNavigate('income')}
              className="text-xs font-semibold text-[#0B4F4A] hover:underline cursor-pointer"
            >
              Open ledger
            </button>
          </div>
          <div className="divide-y divide-[#E4E2DC]">
            {yearIncome.slice(0, 5).map((entry) => {
              const st = getPfStatus(entry);
              const exp = getExpectedNet(entry);
              const rec = getReceivedAmount(entry);
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onNavigate('income')}
                  className="w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <BrandLogo name={entry.payorName} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#14191F] truncate">{entry.payorName}</p>
                      <p className="text-xs text-[#5A6270] truncate">
                        {formatDateShort(entry.date)} · {entry.facilityName || entry.description}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-semibold text-[#14191F] tabular-nums">
                      {formatPHP(rec)}
                    </p>
                    <p
                      className={`text-[11px] font-medium ${
                        st === 'Paid'
                          ? 'text-[#136F46]'
                          : st === 'Pending'
                          ? 'text-[#9A5B00]'
                          : 'text-[#B42318]'
                      }`}
                    >
                      {st} {st !== 'Paid' ? `(${formatPHP(exp)} net)` : ''}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-[#E4E2DC] bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E4E2DC] flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#14191F]">BIR Filing Calendar</h2>
            <button
              type="button"
              onClick={() => onNavigate('returns')}
              className="text-xs font-semibold text-[#0B4F4A] hover:underline cursor-pointer"
            >
              All returns
            </button>
          </div>
          <div className="divide-y divide-[#E4E2DC]">
            {upcomingDeadlines.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onOpenReturn(d.form, d.period)}
                className="w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#FAF9F6] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#14191F]">
                    BIR {d.form} · {d.period}
                  </p>
                  <p className="text-[11px] text-[#5A6270] truncate">Due {formatDateShort(d.dueDate)}</p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    d.status === 'paid' || d.status === 'filed'
                      ? 'bg-[#EAF7F0] text-[#136F46]'
                      : d.isOverdue
                      ? 'bg-[#FEF0EE] text-[#B42318]'
                      : 'bg-[#FEF5E7] text-[#9A5B00]'
                  }`}
                >
                  {d.status === 'paid' || d.status === 'filed' ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : d.isOverdue ? (
                    <AlertTriangle className="h-3 w-3" />
                  ) : (
                    <Clock className="h-3 w-3" />
                  )}
                  {d.status === 'paid' ? 'Paid' : d.status === 'filed' ? 'Filed' : d.isOverdue ? 'Due' : 'Upcoming'}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
