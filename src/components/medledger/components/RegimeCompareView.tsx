import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Check } from 'lucide-react';
import { AppState, TaxRegime, TaxpayerType } from '../types/tax';
import {
  REGIME_LABELS,
  REGIME_SHORT_LABELS,
  VAT_THRESHOLD,
  computeAnnualSummary,
  computeRegimeScenario,
  getGraduatedBracketInfo,
} from '../lib/taxEngine';
import { formatPHP, formatPercent } from '../lib/formatters';

interface RegimeCompareViewProps {
  state: AppState;
  taxYear: number;
  onApplyRegime: (regime: TaxRegime, taxpayerType: TaxpayerType, isVatRegistered?: boolean) => void;
}

const TRAIN_BRACKETS = [
  { range: '₱250,000 and below', rate: '0%', rule: 'Exempt', min: 0, max: 250_000 },
  { range: 'Over ₱250,000 to ₱400,000', rate: '15%', rule: '15% of excess over ₱250k', min: 250_000.01, max: 400_000 },
  { range: 'Over ₱400,000 to ₱800,000', rate: '20%', rule: '₱22,500 + 20% over ₱400k', min: 400_000.01, max: 800_000 },
  { range: 'Over ₱800,000 to ₱2,000,000', rate: '25%', rule: '₱102,500 + 25% over ₱800k', min: 800_000.01, max: 2_000_000 },
  { range: 'Over ₱2,000,000 to ₱8,000,000', rate: '30%', rule: '₱402,500 + 30% over ₱2M', min: 2_000_000.01, max: 8_000_000 },
  { range: 'Over ₱8,000,000', rate: '35%', rule: '₱2,202,500 + 35% over ₱8M', min: 8_000_000.01, max: Infinity },
];

export const RegimeCompareView: React.FC<RegimeCompareViewProps> = ({
  state,
  taxYear,
  onApplyRegime,
}) => {
  const annual = useMemo(() => computeAnnualSummary(state, taxYear), [state, taxYear]);

  const [mode, setMode] = useState<'ledger' | 'simulator'>('ledger');
  const [simGross, setSimGross] = useState(() => Math.round(annual.grossBusiness || 1_200_000));
  const [simExpenses, setSimExpenses] = useState(() => Math.round(annual.deductibleExpenses || 360_000));
  const [simComp, setSimComp] = useState(() => Math.round(annual.compInfo.taxable || 0));
  const [simType, setSimType] = useState<TaxpayerType>(state.profile.taxpayerType);
  const [simVat, setSimVat] = useState<boolean>(state.profile.isVatRegistered);
  const [simCreditRate, setSimCreditRate] = useState(0.05);
  const [appliedNotice, setAppliedNotice] = useState('');

  const gross = mode === 'ledger' ? annual.grossBusiness : simGross;
  const expenses = mode === 'ledger' ? annual.deductibleExpenses : simExpenses;
  const taxpayerType = mode === 'ledger' ? state.profile.taxpayerType : simType;
  const isVatActive = mode === 'ledger' ? state.profile.isVatRegistered : simVat;
  const taxableComp = mode === 'ledger' ? annual.compInfo.taxable : simComp;
  const credits2307 = mode === 'ledger' ? annual.totalCredits2307 : gross * simCreditRate;
  const taxWithheld2316 = mode === 'ledger' ? annual.compInfo.taxWithheld : 0;

  const scenarios = useMemo(
    () =>
      (['8_percent', 'graduated_osd', 'graduated_itemized'] as TaxRegime[]).map((regime) =>
        computeRegimeScenario({
          regime,
          taxpayerType,
          grossBusiness: gross,
          deductibleExpenses: expenses,
          taxableCompensation: taxableComp,
          credits2307,
          taxWithheld2316,
          isVatRegistered: isVatActive,
          has2551QExemption: state.profile.has2551QExemption,
        })
      ),
    [taxpayerType, gross, expenses, taxableComp, credits2307, taxWithheld2316, isVatActive, state.profile.has2551QExemption]
  );

  const eligibleScenarios = scenarios.filter((s) => s.eligible);
  const bestScenario = [...eligibleScenarios].sort((a, b) => a.totalTaxLiability - b.totalTaxLiability)[0] || scenarios[0];

  const chartData = scenarios.map((s) => ({
    name: REGIME_SHORT_LABELS[s.regime],
    incomeTax: s.eligible ? Math.round(s.totalIncomeTaxDue) : 0,
    percentageTax: s.eligible ? Math.round(s.percentageTax2551Q) : 0,
    takeHome: s.eligible ? Math.round(Math.max(0, s.takeHomeAfterTax)) : 0,
  }));

  const refTaxable = scenarios.find((s) => s.regime === 'graduated_osd')?.totalTaxableIncome ?? 0;
  const bracketInfo = getGraduatedBracketInfo(refTaxable);

  function handleApply(regime: TaxRegime) {
    onApplyRegime(regime, taxpayerType, isVatActive);
    setAppliedNotice(`Updated active tax regime to ${REGIME_LABELS[regime]}${isVatActive ? ' (VAT-Registered 12%)' : ''}.`);
    setTimeout(() => setAppliedNotice(''), 3500);
  }

  return (
    <div className="space-y-6">
      {/* Mode Switch + Quick VAT Status Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode('ledger')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'ledger' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Use My {taxYear} Ledger
            </button>
            <button
              type="button"
              onClick={() => setMode('simulator')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'simulator' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              What-If Simulator
            </button>
          </div>

          <div className="inline-flex items-center rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                if (mode === 'ledger') {
                  onApplyRegime(state.profile.regime, state.profile.taxpayerType, false);
                } else {
                  setSimVat(false);
                }
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                !isVatActive ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Non-VAT
            </button>
            <button
              type="button"
              onClick={() => {
                if (mode === 'ledger') {
                  const nextRegime: TaxRegime =
                    state.profile.regime === '8_percent' ? 'graduated_itemized' : state.profile.regime;
                  onApplyRegime(nextRegime, state.profile.taxpayerType, true);
                } else {
                  setSimVat(true);
                }
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                isVatActive ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              VAT-Registered (12%)
            </button>
          </div>
        </div>

        {appliedNotice && (
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            {appliedNotice}
          </p>
        )}
      </div>

      {/* Simulator Controls */}
      {mode === 'simulator' && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Adjust Practice Projections</h2>
              <p className="text-xs text-slate-500 mt-0.5">Slide to test break-even points between 8% Flat, 40% OSD, and Itemized Deductions.</p>
            </div>
            <div className="inline-flex items-center rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setSimType('purely_professional')}
                className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                  simType === 'purely_professional' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Purely Professional
              </button>
              <button
                type="button"
                onClick={() => setSimType('mixed_income')}
                className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                  simType === 'mixed_income' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Mixed Income
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="flex justify-between text-xs mb-2">
                <label htmlFor="sim-gross" className="font-medium text-slate-700">Annual Gross PF</label>
                <span className="font-mono text-slate-900 tabular-nums">{formatPHP(simGross, false)}</span>
              </div>
              <input
                id="sim-gross"
                type="range"
                min={100_000}
                max={6_000_000}
                step={25_000}
                value={simGross}
                onChange={(e) => setSimGross(Number(e.target.value))}
                className="w-full accent-teal-700 cursor-pointer"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                {simGross > VAT_THRESHOLD ? 'Exceeds ₱3M VAT threshold' : 'Within Non-VAT ₱3M limit'}
              </p>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <label htmlFor="sim-exp" className="font-medium text-slate-700">Actual Clinic Expenses</label>
                <span className="font-mono text-slate-900 tabular-nums">{formatPHP(simExpenses, false)}</span>
              </div>
              <input
                id="sim-exp"
                type="range"
                min={0}
                max={Math.max(1_000_000, simGross)}
                step={10_000}
                value={Math.min(simExpenses, Math.max(1_000_000, simGross))}
                onChange={(e) => setSimExpenses(Number(e.target.value))}
                className="w-full accent-teal-700 cursor-pointer"
              />
              <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                {simGross > 0 ? `${Math.round((simExpenses / simGross) * 100)}% of gross PF` : '0%'}
              </p>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <label htmlFor="sim-comp" className="font-medium text-slate-700">
                  Taxable Hospital Salary
                </label>
                <span className="font-mono text-slate-900 tabular-nums">
                  {simType === 'mixed_income' ? formatPHP(simComp, false) : '—'}
                </span>
              </div>
              <input
                id="sim-comp"
                type="range"
                min={0}
                max={3_000_000}
                step={25_000}
                disabled={simType !== 'mixed_income'}
                value={simComp}
                onChange={(e) => setSimComp(Number(e.target.value))}
                className="w-full accent-teal-700 disabled:opacity-40 cursor-pointer"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                {simType === 'mixed_income' ? '₱250k shield applies to salary' : 'Switch to Mixed Income to model'}
              </p>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <label htmlFor="sim-cwt" className="font-medium text-slate-700">Avg. 2307 Withholding</label>
                <span className="font-mono text-slate-900 tabular-nums">{Math.round(simCreditRate * 100)}%</span>
              </div>
              <input
                id="sim-cwt"
                type="range"
                min={0}
                max={0.1}
                step={0.01}
                value={simCreditRate}
                onChange={(e) => setSimCreditRate(Number(e.target.value))}
                className="w-full accent-teal-700 cursor-pointer"
              />
              <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                Est. credits: {formatPHP(simGross * simCreditRate, false)}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Comparison Matrix */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Side-by-Side Tax Regime Comparison</h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Based on {formatPHP(gross, false)} gross PF · {formatPHP(expenses, false)} clinic expenses ·{' '}
              {taxpayerType === 'mixed_income' ? `Mixed Income (${formatPHP(taxableComp, false)} salary)` : 'Purely Professional'}
            </p>
          </div>
          <span className="text-xs font-medium text-teal-700">
            Lowest tax: {REGIME_LABELS[bestScenario.regime]}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3">Computation Line</th>
                {scenarios.map((s) => (
                  <th key={s.regime} className="px-5 py-3 text-right whitespace-nowrap">
                    <span className="block text-slate-900 font-semibold">{REGIME_SHORT_LABELS[s.regime]}</span>
                    <span className="font-normal text-[11px] text-slate-500">
                      {!s.eligible
                        ? 'Ineligible (> ₱3M)'
                        : s.regime === bestScenario.regime
                          ? 'Recommended'
                          : s.regime === state.profile.regime
                            ? 'Active election'
                            : 'Eligible'}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="px-6 py-3 text-slate-700">Gross Professional Receipts</td>
                {scenarios.map((s) => (
                  <td key={s.regime} className="px-5 py-3 text-right font-mono text-xs tabular-nums text-slate-900">
                    {formatPHP(s.grossBusiness)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-6 py-3 text-slate-700">Allowable Reduction / Deduction</td>
                {scenarios.map((s) => (
                  <td key={s.regime} className="px-5 py-3 text-right font-mono text-xs tabular-nums text-slate-600">
                    {s.eligible ? `(${formatPHP(s.deductionAmount)})` : '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-6 py-3 text-slate-700">Taxable Business Income</td>
                {scenarios.map((s) => (
                  <td key={s.regime} className="px-5 py-3 text-right font-mono text-xs tabular-nums text-slate-900">
                    {s.eligible ? formatPHP(s.taxableBusiness) : '—'}
                  </td>
                ))}
              </tr>
              {taxpayerType === 'mixed_income' && (
                <tr>
                  <td className="px-6 py-3 text-slate-700">Taxable Compensation (Salary)</td>
                  {scenarios.map((s) => (
                    <td key={s.regime} className="px-5 py-3 text-right font-mono text-xs tabular-nums text-slate-900">
                      {s.eligible ? formatPHP(s.taxableCompensation) : '—'}
                    </td>
                  ))}
                </tr>
              )}
              <tr>
                <td className="px-6 py-3 text-slate-700">Annual Income Tax Due</td>
                {scenarios.map((s) => (
                  <td key={s.regime} className="px-5 py-3 text-right font-mono text-xs tabular-nums text-slate-900">
                    {s.eligible ? formatPHP(s.totalIncomeTaxDue) : '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-6 py-3 text-slate-700">3% Percentage Tax (BIR Form 2551Q)</td>
                {scenarios.map((s) => (
                  <td key={s.regime} className="px-5 py-3 text-right font-mono text-xs tabular-nums text-slate-900">
                    {s.eligible ? (s.percentageTax2551Q > 0 ? formatPHP(s.percentageTax2551Q) : '₱0.00 (Waived)') : '—'}
                  </td>
                ))}
              </tr>
              <tr className="bg-slate-50/70 font-semibold">
                <td className="px-6 py-3.5 text-slate-900">Total Tax Liability (IT + 2551Q)</td>
                {scenarios.map((s) => (
                  <td
                    key={s.regime}
                    className={`px-5 py-3.5 text-right font-mono text-sm tabular-nums ${
                      s.eligible && s.regime === bestScenario.regime ? 'text-teal-700' : 'text-slate-900'
                    }`}
                  >
                    {s.eligible ? formatPHP(s.totalTaxLiability) : 'Ineligible'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-6 py-3 text-slate-700">Effective Tax Rate</td>
                {scenarios.map((s) => (
                  <td key={s.regime} className="px-5 py-3 text-right font-mono text-xs tabular-nums text-slate-700">
                    {s.eligible ? formatPercent(s.effectiveRate) : '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-6 py-3 text-slate-700">Net Take-Home (After Expenses &amp; Tax)</td>
                {scenarios.map((s) => (
                  <td key={s.regime} className="px-5 py-3 text-right font-mono text-xs font-medium tabular-nums text-slate-900">
                    {s.eligible ? formatPHP(s.takeHomeAfterTax) : '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-6 py-3.5 text-xs text-slate-500">Election Lock-in: 1st Quarter 1701Q</td>
                {scenarios.map((s) => {
                  const isCurrent = s.regime === state.profile.regime && taxpayerType === state.profile.taxpayerType;
                  return (
                    <td key={s.regime} className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={!s.eligible || isCurrent}
                        onClick={() => handleApply(s.regime)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer disabled:cursor-default ${
                          isCurrent
                            ? 'bg-slate-100 text-slate-500'
                            : s.eligible && s.regime === bestScenario.regime
                              ? 'bg-teal-700 text-white hover:bg-teal-800'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40'
                        }`}
                      >
                        {isCurrent ? 'Active' : s.eligible ? 'Apply Regime' : 'Unavailable'}
                      </button>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Chart + TRAIN Brackets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">Tax Breakdown by Regime</h2>
          <p className="mt-0.5 text-xs text-slate-500">Income tax vs 3% quarterly percentage tax (Form 2551Q)</p>
          <div className="mt-5 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 12 }} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={60}
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
                  tickFormatter={(v) => `₱${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    formatPHP(Number(value)),
                    name === 'incomeTax' ? 'Income Tax' : '3% Percentage Tax',
                  ]}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                />
                <Bar dataKey="incomeTax" stackId="a" fill="#0F766E" radius={[0, 0, 0, 0]} maxBarSize={52} />
                <Bar dataKey="percentageTax" stackId="a" fill="#F59E0B" radius={[4, 4, 0, 0]} maxBarSize={52} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-teal-700" aria-hidden="true" />
              Income Tax
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" aria-hidden="true" />
              3% Percentage Tax (2551Q)
            </span>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">TRAIN Law Graduated Tax Table (2023+)</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Current OSD taxable base ({formatPHP(refTaxable, false)}) falls in the{' '}
              <strong className="font-medium text-slate-900">{Math.round(bracketInfo.marginalRate * 100)}%</strong> marginal bracket.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Annual Taxable Income</th>
                  <th className="px-3 py-2.5 font-medium text-right">Rate</th>
                  <th className="px-5 py-2.5 font-medium">Computation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {TRAIN_BRACKETS.map((b) => {
                  const active = refTaxable >= b.min && refTaxable <= b.max;
                  return (
                    <tr key={b.range} className={active ? 'bg-teal-50/70' : ''}>
                      <td className="px-5 py-2.5 font-medium text-slate-900">{b.range}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900">{b.rate}</td>
                      <td className="px-5 py-2.5 text-slate-600">{b.rule}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
