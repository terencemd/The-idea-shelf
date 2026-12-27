import { useState, useMemo } from 'react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { Download, Plus, Trash2, Upload } from 'lucide-react';
import type { ToolDefinition } from '../../lib/types';

function php(val: number) {
  return `PHP ${val.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function downloadPdfBytes(bytes: Uint8Array, name: string) {
  const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const blob = new Blob([ab], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Verified reference calculation helpers (with explicit disclaimers to confirm latest circulars)
function calcSSS(monthlySalary: number) {
  const msc = Math.min(35000, Math.max(5000, Math.round(monthlySalary / 500) * 500));
  const empShare = msc * 0.05;
  const erShare = msc * 0.1 + (msc >= 15000 ? 30 : 10);
  return { msc, empShare, erShare };
}

function calcPhilHealth(monthlySalary: number) {
  const base = Math.min(100000, Math.max(10000, monthlySalary));
  const total = base * 0.05;
  return { base, empShare: total / 2, erShare: total / 2, total };
}

function calcPagIbig(monthlySalary: number) {
  const base = Math.min(10000, Math.max(0, monthlySalary));
  const rate = monthlySalary <= 1500 ? 0.01 : 0.02;
  const empShare = Math.min(200, base * rate);
  const erShare = Math.min(200, base * 0.02);
  return { base, empShare, erShare };
}

function calcAnnualTrainTax(annualTaxable: number): number {
  if (annualTaxable <= 250000) return 0;
  if (annualTaxable <= 400000) return (annualTaxable - 250000) * 0.15;
  if (annualTaxable <= 800000) return 22500 + (annualTaxable - 400000) * 0.2;
  if (annualTaxable <= 2000000) return 102500 + (annualTaxable - 800000) * 0.25;
  if (annualTaxable <= 8000000) return 402500 + (annualTaxable - 2000000) * 0.3;
  return 2202500 + (annualTaxable - 8000000) * 0.35;
}

export function CalculatorWorkspace({ tool }: { tool: ToolDefinition }) {
  // Common numeric inputs
  const [a, setA] = useState(tool.id.includes('salary') || tool.id.includes('tax') || tool.id.includes('sss') || tool.id.includes('philhealth') || tool.id.includes('pagibig') || tool.id.includes('13th') ? 35000 : tool.id.includes('loan') || tool.id.includes('housing') || tool.id.includes('car') ? 500000 : 10000);
  const [b, setB] = useState(tool.id.includes('loan') || tool.id.includes('housing') || tool.id.includes('car') ? 7.5 : tool.id.includes('margin') ? 15000 : tool.id.includes('break') ? 200 : 12);
  const [c, setC] = useState(tool.id.includes('housing') ? 20 : tool.id.includes('car') ? 5 : tool.id.includes('loan') ? 3 : tool.id.includes('break') ? 500 : 5);
  const [d, setD] = useState(1000);
  const [textA, setTextA] = useState('2026-01-01');
  const [textB, setTextB] = useState('2026-12-27');
  const [unitType, setUnitType] = useState<'length' | 'weight' | 'temp' | 'volume'>('length');
  const [fxPair, setFxPair] = useState('USD to PHP');
  const [fxRate, setFxRate] = useState(58.0);
  const [otType, setOtType] = useState('1.25');

  // Submeter State
  const [masterBill, setMasterBill] = useState(6500);
  const [masterUsage, setMasterUsage] = useState(450);
  const [fixedFee, setFixedFee] = useState(0);
  const [allocationMode, setAllocationMode] = useState<'proportional' | 'rate'>('proportional');
  const [tenants, setTenants] = useState([
    { name: 'Unit A', prev: 1200, curr: 1340, extra: 0 },
    { name: 'Unit B', prev: 850, curr: 1010, extra: 0 },
    { name: 'Unit C', prev: 410, curr: 560, extra: 0 },
  ]);

  // GWA State
  const [courses, setCourses] = useState([
    { name: 'Subject 1', units: 3, grade: 1.5 },
    { name: 'Subject 2', units: 3, grade: 1.75 },
    { name: 'Subject 3', units: 4, grade: 1.25 },
  ]);

  // Research Statistics State
  const [statInput, setStatInput] = useState('12, 15, 18, 22, 24, 24, 28, 30, 35');
  const [statYInput, setStatYInput] = useState('2, 4, 5, 7, 8, 9, 11, 12, 14');

  const isSubmeter = tool.id === 'electricity-submeter-calculator' || tool.id === 'water-submeter-calculator';
  const unitLabel = tool.id === 'water-submeter-calculator' ? 'm³' : 'kWh';

  // Submeter calculation
  const submeterCalc = useMemo(() => {
    const rows = tenants.map((t) => ({
      ...t,
      usage: Math.max(0, t.curr - t.prev),
    }));
    const totalSub = rows.reduce((s, r) => s + r.usage, 0);
    const rate = masterUsage > 0 ? Math.max(0, masterBill - fixedFee) / masterUsage : 0;
    const sharedDiff = Math.max(0, masterBill - fixedFee - totalSub * rate);
    const perTenantFixed = rows.length > 0 ? (fixedFee + (allocationMode === 'proportional' ? sharedDiff : 0)) / rows.length : 0;

    return {
      totalSub,
      rate,
      sharedDiff,
      rows: rows.map((r) => {
        const energyCost =
          allocationMode === 'proportional' && totalSub > 0
            ? (r.usage / totalSub) * Math.max(0, masterBill - fixedFee - sharedDiff)
            : r.usage * rate;
        return {
          ...r,
          energyCost,
          shared: perTenantFixed,
          total: energyCost + perTenantFixed + r.extra,
        };
      }),
    };
  }, [tenants, masterBill, masterUsage, fixedFee, allocationMode]);

  const exportSubmeterPdf = async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595.28, 841.89]);
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    let y = 790;
    page.drawText(`${tool.name} — Billing Statement`, { x: 48, y, size: 16, font: bold, color: rgb(0.09, 0.14, 0.23) });
    y -= 24;
    page.drawText(`Master Bill: ${php(masterBill)} | Master Reading: ${masterUsage} ${unitLabel} | Computed Rate: ${php(submeterCalc.rate)}/${unitLabel}`, { x: 48, y, size: 9.5, font, color: rgb(0.35, 0.4, 0.48) });
    y -= 18;
    page.drawText(`Shared / Fixed Fee: ${php(fixedFee)} | Allocation: ${allocationMode === 'proportional' ? 'Proportional' : 'Flat master rate'} | Generated: ${new Date().toLocaleDateString('en-PH')}`, { x: 48, y, size: 9, font, color: rgb(0.35, 0.4, 0.48) });
    y -= 32;
    page.drawText('Tenant       Prev      Curr      Usage       Base Cost    Shared/Extra   Total Due', { x: 48, y, size: 9, font: bold });
    y -= 16;
    for (const r of submeterCalc.rows) {
      page.drawText(
        `${r.name.padEnd(12)} ${String(r.prev).padEnd(9)} ${String(r.curr).padEnd(9)} ${`${r.usage.toFixed(1)} ${unitLabel}`.padEnd(11)} ${php(r.energyCost).padEnd(12)} ${php(r.shared + r.extra).padEnd(14)} ${php(r.total)}`,
        { x: 48, y, size: 8.5, font },
      );
      y -= 18;
    }
    const bytes = await doc.save();
    downloadPdfBytes(bytes, `${tool.slug}-statement.pdf`);
  };

  // Statistics Calculation
  const stats = useMemo(() => {
    const parseNums = (s: string) =>
      s
        .split(/[\s,;]+/)
        .map(Number)
        .filter((n) => !Number.isNaN(n) && Number.isFinite(n));
    const xs = parseNums(statInput);
    const ys = parseNums(statYInput);
    if (xs.length === 0) return null;
    const sorted = [...xs].sort((m, n) => m - n);
    const n = xs.length;
    const mean = xs.reduce((s, v) => s + v, 0) / n;
    const mid = Math.floor(n / 2);
    const median = n % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
    const freq: Record<number, number> = {};
    xs.forEach((v) => (freq[v] = (freq[v] || 0) + 1));
    const maxF = Math.max(...Object.values(freq));
    const mode = maxF > 1 ? Object.entries(freq).filter(([, f]) => f === maxF).map(([k]) => k).join(', ') : 'No mode';
    const variance = n > 1 ? xs.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1) : 0;
    const sd = Math.sqrt(variance);
    const se = n > 0 ? sd / Math.sqrt(n) : 0;
    const ciMargin = 1.96 * se;

    let corr: number | null = null;
    let slope: number | null = null;
    let intercept: number | null = null;
    let tStat: number | null = null;
    if (ys.length === n && n > 1) {
      const meanY = ys.reduce((s, v) => s + v, 0) / n;
      let cov = 0, vx = 0, vy = 0;
      for (let i = 0; i < n; i++) {
        cov += (xs[i] - mean) * (ys[i] - meanY);
        vx += (xs[i] - mean) ** 2;
        vy += (ys[i] - meanY) ** 2;
      }
      if (vx > 0 && vy > 0) {
        corr = cov / Math.sqrt(vx * vy);
        slope = cov / vx;
        intercept = meanY - slope * mean;
      }
      const varY = vy / (n - 1);
      const denom = Math.sqrt(variance / n + varY / n);
      if (denom > 0) tStat = (mean - meanY) / denom;
    }

    return { n, mean, median, mode, min: sorted[0], max: sorted[n - 1], variance, sd, se, ciLow: mean - ciMargin, ciHigh: mean + ciMargin, corr, slope, intercept, tStat };
  }, [statInput, statYInput]);

  // SUBMETER RENDER
  if (isSubmeter) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="text-xs font-medium text-[#667085]">Total Master Bill (PHP)</label>
            <input type="number" value={masterBill} onChange={(e) => setMasterBill(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm tabular-nums" />
          </div>
          <div>
            <label className="text-xs font-medium text-[#667085]">Master Consumption ({unitLabel})</label>
            <input type="number" value={masterUsage} onChange={(e) => setMasterUsage(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm tabular-nums" />
          </div>
          <div>
            <label className="text-xs font-medium text-[#667085]">Fixed / Shared Fee (PHP)</label>
            <input type="number" value={fixedFee} onChange={(e) => setFixedFee(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm tabular-nums" />
          </div>
          <div>
            <label className="text-xs font-medium text-[#667085]">Allocation Method</label>
            <select value={allocationMode} onChange={(e) => setAllocationMode(e.target.value as 'proportional' | 'rate')} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm">
              <option value="proportional">Proportional + Equal Shared</option>
              <option value="rate">Master Rate per {unitLabel}</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E7EB] dark:border-slate-800 text-xs text-[#667085]">
              <tr>
                <th className="px-3 py-2.5">Tenant / Unit</th>
                <th className="px-3 py-2.5">Previous</th>
                <th className="px-3 py-2.5">Current</th>
                <th className="px-3 py-2.5 text-right">Usage</th>
                <th className="px-3 py-2.5">Extra (PHP)</th>
                <th className="px-3 py-2.5 text-right">Amount Due</th>
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
              {tenants.map((t, i) => (
                <tr key={i}>
                  <td className="px-3 py-2">
                    <input value={t.name} onChange={(e) => setTenants((p) => p.map((x, idx) => (idx === i ? { ...x, name: e.target.value } : x)))} className="w-28 rounded border border-[#E5E7EB] dark:border-slate-700 bg-transparent px-2 py-1 text-sm" />
                  </td>
                  <td className="px-3 py-2">
                    <input type="number" value={t.prev} onChange={(e) => setTenants((p) => p.map((x, idx) => (idx === i ? { ...x, prev: Number(e.target.value) } : x)))} className="w-24 rounded border border-[#E5E7EB] dark:border-slate-700 bg-transparent px-2 py-1 text-sm tabular-nums" />
                  </td>
                  <td className="px-3 py-2">
                    <input type="number" value={t.curr} onChange={(e) => setTenants((p) => p.map((x, idx) => (idx === i ? { ...x, curr: Number(e.target.value) } : x)))} className="w-24 rounded border border-[#E5E7EB] dark:border-slate-700 bg-transparent px-2 py-1 text-sm tabular-nums" />
                  </td>
                  <td className="px-3 py-2 text-right font-mono text-xs tabular-nums">{submeterCalc.rows[i]?.usage.toFixed(1)} {unitLabel}</td>
                  <td className="px-3 py-2">
                    <input type="number" value={t.extra} onChange={(e) => setTenants((p) => p.map((x, idx) => (idx === i ? { ...x, extra: Number(e.target.value) } : x)))} className="w-24 rounded border border-[#E5E7EB] dark:border-slate-700 bg-transparent px-2 py-1 text-sm tabular-nums" />
                  </td>
                  <td className="px-3 py-2 text-right font-semibold text-[#17243B] dark:text-white tabular-nums">{php(submeterCalc.rows[i]?.total || 0)}</td>
                  <td className="px-3 py-2 text-right">
                    <button type="button" onClick={() => setTenants((p) => p.filter((_, idx) => idx !== i))} className="text-[#667085] hover:text-red-600" aria-label="Remove tenant">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-[#667085] tabular-nums">
            Computed rate: <strong className="text-[#17243B] dark:text-white">{php(submeterCalc.rate)}/{unitLabel}</strong>
            {' · '}Total submeter usage: {submeterCalc.totalSub.toFixed(1)} {unitLabel}
            {' · '}Shared/unmetered difference: {php(submeterCalc.sharedDiff)}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setTenants((p) => [...p, { name: `Unit ${String.fromCharCode(65 + p.length)}`, prev: 0, curr: 0, extra: 0 }])} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-slate-700 px-3.5 py-2 text-sm font-medium">
              <Plus className="h-4 w-4" /> Add Tenant
            </button>
            <button type="button" onClick={exportSubmeterPdf} className="inline-flex items-center gap-1.5 rounded-lg bg-[#147D78] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F5C59]">
              <Download className="h-4 w-4" /> Download PDF Statement
            </button>
          </div>
        </div>
      </div>
    );
  }

  // RESEARCH STATISTICS RENDER
  if (tool.id === 'research-statistics-calculator') {
    const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result || '');
        const lines = text.split(/\r?\n/).filter(Boolean);
        const col1: string[] = [];
        const col2: string[] = [];
        lines.forEach((line) => {
          const parts = line.split(/[,;\t]+/).map((p) => p.trim());
          if (!Number.isNaN(Number(parts[0])) && parts[0] !== '') col1.push(parts[0]);
          if (parts[1] && !Number.isNaN(Number(parts[1]))) col2.push(parts[1]);
        });
        if (col1.length) setStatInput(col1.join(', '));
        if (col2.length) setStatYInput(col2.join(', '));
      };
      reader.readAsText(f);
    };

    return (
      <div className="space-y-5">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Dataset X (comma or space separated)</label>
            <textarea rows={3} value={statInput} onChange={(e) => setStatInput(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] p-3 font-mono text-xs" />
          </div>
          <div>
            <label className="text-sm font-medium">Dataset Y (optional, for correlation / regression / t-test)</label>
            <textarea rows={3} value={statYInput} onChange={(e) => setStatYInput(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] p-3 font-mono text-xs" />
          </div>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#147D78] hover:underline">
          <Upload className="h-3.5 w-3.5" /> Import CSV columns (numeric)
          <input type="file" accept=".csv,.txt" onChange={handleCsvUpload} className="hidden" />
        </label>
        {stats && (
          <div className="grid gap-4 border-t border-[#E5E7EB] dark:border-slate-800 pt-5 sm:grid-cols-3 lg:grid-cols-4">
            {[
              ['Sample Size (n)', stats.n],
              ['Mean (X)', stats.mean.toFixed(4)],
              ['Median', stats.median.toFixed(4)],
              ['Mode', stats.mode],
              ['Std. Deviation (s)', stats.sd.toFixed(4)],
              ['Sample Variance (s²)', stats.variance.toFixed(4)],
              ['95% CI (z=1.96)', `${stats.ciLow.toFixed(2)} – ${stats.ciHigh.toFixed(2)}`],
              ['Min / Max', `${stats.min} / ${stats.max}`],
              ...(stats.corr !== null ? [['Pearson r', stats.corr.toFixed(4)]] : []),
              ...(stats.slope !== null ? [['Linear Regression', `y = ${stats.slope.toFixed(3)}x + ${stats.intercept?.toFixed(3)}`]] : []),
              ...(stats.tStat !== null ? [['Welch t-statistic', stats.tStat.toFixed(4)]] : []),
            ].map(([label, val]) => (
              <div key={String(label)} className="border-b border-[#E5E7EB] dark:border-slate-800 pb-3">
                <p className="text-xs text-[#667085]">{label}</p>
                <p className="mt-1 font-mono text-sm font-medium text-[#17243B] dark:text-white tabular-nums">{val}</p>
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-[#667085]">
          Deterministic client-side calculation. Note: 95% CI uses normal approximation (z = 1.96); for small samples (n &lt; 30) verify critical t-values and normality assumptions before academic publication.
        </p>
      </div>
    );
  }

  // PHILIPPINE GWA CALCULATOR
  if (tool.id === 'philippine-gwa-calculator') {
    const totalUnits = courses.reduce((s, x) => s + x.units, 0);
    const weighted = courses.reduce((s, x) => s + x.units * x.grade, 0);
    const gwa = totalUnits > 0 ? weighted / totalUnits : 0;
    return (
      <div className="space-y-4">
        <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D]">
          {courses.map((row, i) => (
            <div key={i} className="grid grid-cols-12 items-center gap-3 p-3">
              <input value={row.name} onChange={(e) => setCourses((p) => p.map((x, idx) => (idx === i ? { ...x, name: e.target.value } : x)))} className="col-span-5 rounded border border-[#E5E7EB] dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-sm" />
              <input type="number" min={0.5} step={0.5} value={row.units} onChange={(e) => setCourses((p) => p.map((x, idx) => (idx === i ? { ...x, units: Number(e.target.value) } : x)))} className="col-span-3 rounded border border-[#E5E7EB] dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-sm tabular-nums" placeholder="Units" />
              <input type="number" step={0.05} value={row.grade} onChange={(e) => setCourses((p) => p.map((x, idx) => (idx === i ? { ...x, grade: Number(e.target.value) } : x)))} className="col-span-3 rounded border border-[#E5E7EB] dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-sm tabular-nums" placeholder="Grade" />
              <button type="button" onClick={() => setCourses((p) => p.filter((_, idx) => idx !== i))} className="col-span-1 flex justify-center text-[#667085] hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button type="button" onClick={() => setCourses((p) => [...p, { name: `Subject ${p.length + 1}`, units: 3, grade: 1.5 }])} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-slate-700 px-3.5 py-2 text-sm font-medium">
            <Plus className="h-4 w-4" /> Add Subject
          </button>
          <div className="text-right">
            <p className="text-xs text-[#667085]">General Weighted Average ({totalUnits} units)</p>
            <p className="font-mono text-2xl font-semibold text-[#147D78] tabular-nums">{gwa.toFixed(4)}</p>
          </div>
        </div>
      </div>
    );
  }

  // PHILIPPINE SALARY / TAX / CONTRIBUTIONS
  if (['philippine-salary-calculator', 'income-tax-calculator', 'sss-contribution-calculator', 'philhealth-contribution-calculator', 'pagibig-contribution-calculator', 'payroll-calculator'].includes(tool.id)) {
    const monthly = Math.max(0, a);
    const sss = calcSSS(monthly);
    const ph = calcPhilHealth(monthly);
    const hd = calcPagIbig(monthly);
    const nonTax = sss.empShare + ph.empShare + hd.empShare;
    const annualTaxable = Math.max(0, (monthly - nonTax) * 12);
    const annualTax = calcAnnualTrainTax(annualTaxable);
    const monthlyTax = annualTax / 12;
    const netPay = Math.max(0, monthly - nonTax - monthlyTax);

    return (
      <div className="space-y-6">
        <div className="max-w-xs">
          <label className="text-sm font-medium text-[#17243B] dark:text-white">Monthly Gross Basic Salary (PHP)</label>
          <input type="number" min={0} step={500} value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2.5 text-base font-mono tabular-nums" />
        </div>
        <div className="grid gap-4 border-t border-[#E5E7EB] dark:border-slate-800 pt-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['Estimated Net Monthly Pay', php(netPay), true],
            ['BIR Withholding Tax (Monthly)', php(monthlyTax)],
            ['SSS Employee Share (ref 5%)', php(sss.empShare)],
            ['PhilHealth Employee Share (ref 2.5%)', php(ph.empShare)],
            ['Pag-IBIG Employee Share (max 200)', php(hd.empShare)],
            ['Total Deductions', php(nonTax + monthlyTax)],
          ].map(([label, val, highlight]) => (
            <div key={String(label)} className="border-b border-[#E5E7EB] dark:border-slate-800 pb-3">
              <p className="text-xs text-[#667085]">{label}</p>
              <p className={`mt-1 font-mono text-lg font-semibold tabular-nums ${highlight ? 'text-[#147D78]' : 'text-[#17243B] dark:text-white'}`}>{val}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-[#667085]">
          Reference schedule notice: uses BIR TRAIN Law (RA 10963), Pag-IBIG Circular 460 (PHP 10k cap), PhilHealth 5% schedule, and SSS 15% RA 11199 schedule. Always confirm the latest agency circular before official payroll remittances.
        </p>
      </div>
    );
  }

  // GENERIC DETERMINISTIC FORMULA DISPATCH
  let rows: Array<[string, string]> = [];
  let inputs: React.ReactNode = null;

  if (tool.id === '13th-month-pay-calculator') {
    const res = (a * Math.min(12, Math.max(0, b))) / 12;
    const taxable = Math.max(0, res - 90000);
    inputs = (
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="text-sm font-medium">Basic Monthly Salary (PHP)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        <div><label className="text-sm font-medium">Months Worked This Year</label><input type="number" max={12} min={1} value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
      </div>
    );
    rows = [['Estimated 13th Month Pay', php(res)], ['Tax-Exempt Portion (up to PHP 90,000)', php(Math.min(res, 90000))], ['Taxable Excess', php(taxable)]];
  } else if (tool.id === 'overtime-calculator') {
    const hourly = a / 22 / 8;
    const total = hourly * Number(otType) * b;
    inputs = (
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label className="text-sm font-medium">Monthly Basic (PHP)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        <div><label className="text-sm font-medium">Overtime Hours</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        <div><label className="text-sm font-medium">Day Type</label><select value={otType} onChange={(e) => setOtType(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2"><option value="1.25">Ordinary Day (125%)</option><option value="1.69">Rest Day / Special Holiday (169%)</option><option value="2.6">Regular Holiday (260%)</option></select></div>
      </div>
    );
    rows = [['Hourly Rate (22 days × 8 hrs)', php(hourly)], ['Multiplier', `${Math.round(Number(otType) * 100)}%`], ['Estimated Overtime Pay', php(total)]];
  } else if (['loan-amortization-calculator', 'car-loan-calculator', 'housing-loan-calculator'].includes(tool.id)) {
    const principal = Math.max(0, a);
    const r = Math.max(0, b) / 100 / 12;
    const n = Math.max(1, c * 12);
    const monthly = r > 0 ? (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : principal / n;
    const totalPaid = monthly * n;
    inputs = (
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label className="text-sm font-medium">Loan Amount (PHP)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        <div><label className="text-sm font-medium">Annual Interest Rate (%)</label><input type="number" step={0.1} value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        <div><label className="text-sm font-medium">Term (Years)</label><input type="number" min={1} max={35} value={c} onChange={(e) => setC(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
      </div>
    );
    rows = [['Monthly Payment', php(monthly)], ['Total Payments', php(totalPaid)], ['Total Interest Cost', php(totalPaid - principal)]];
  } else if (['savings-calculator', 'compound-interest-calculator', 'retirement-calculator'].includes(tool.id)) {
    const r = Math.max(0, c) / 100 / 12;
    const n = Math.max(1, b * 12);
    const fvPrincipal = a * Math.pow(1 + r, n);
    const fvContrib = r > 0 ? d * ((Math.pow(1 + r, n) - 1) / r) : d * n;
    const total = fvPrincipal + fvContrib;
    inputs = (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div><label className="text-sm font-medium">Starting Amount (PHP)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        <div><label className="text-sm font-medium">Monthly Deposit (PHP)</label><input type="number" value={d} onChange={(e) => setD(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        <div><label className="text-sm font-medium">Years</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        <div><label className="text-sm font-medium">Annual Rate (%)</label><input type="number" step={0.1} value={c} onChange={(e) => setC(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
      </div>
    );
    const contributed = a + d * n;
    rows = [['Projected Value', php(total)], ['Total Contributed', php(contributed)], ['Estimated Interest Earned', php(total - contributed)]];
  } else if (tool.id === 'currency-converter') {
    inputs = (
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label className="text-sm font-medium">Amount</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        <div><label className="text-sm font-medium">Pair</label><input value={fxPair} onChange={(e) => setFxPair(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2" /></div>
        <div><label className="text-sm font-medium">Manual Exchange Rate</label><input type="number" step={0.01} value={fxRate} onChange={(e) => setFxRate(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
      </div>
    );
    rows = [['Converted Value', (a * fxRate).toLocaleString('en-PH', { maximumFractionDigits: 2 })], ['Note', 'User-entered rate (live FX API optional via CURRENCY_API_KEY)']];
  } else if (tool.id === 'profit-margin-calculator') {
    const profit = b - a;
    const margin = b > 0 ? (profit / b) * 100 : 0;
    const markup = a > 0 ? (profit / a) * 100 : 0;
    inputs = (
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="text-sm font-medium">Cost Price (PHP)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        <div><label className="text-sm font-medium">Selling Price (PHP)</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
      </div>
    );
    rows = [['Gross Profit', php(profit)], ['Profit Margin', `${margin.toFixed(2)}%`], ['Markup', `${markup.toFixed(2)}%`]];
  } else if (tool.id === 'break-even-calculator') {
    const contrib = c - b;
    const units = contrib > 0 ? Math.ceil(a / contrib) : 0;
    inputs = (
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label className="text-sm font-medium">Fixed Costs (PHP)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        <div><label className="text-sm font-medium">Variable Cost / Unit</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        <div><label className="text-sm font-medium">Selling Price / Unit</label><input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
      </div>
    );
    rows = [['Break-even Units', units > 0 ? `${units.toLocaleString()} units` : 'Price must exceed variable cost'], ['Break-even Revenue', php(units * c)], ['Contribution Margin / Unit', php(contrib)]];
  } else if (tool.id === 'sample-size-calculator') {
    const eVal = Math.max(0.01, b / 100);
    const slovin = a / (1 + a * eVal * eVal);
    inputs = (
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="text-sm font-medium">Population Size (N)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        <div><label className="text-sm font-medium">Margin of Error (%)</label><input type="number" step={0.5} value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
      </div>
    );
    rows = [["Slovin's Sample Size", `${Math.ceil(slovin).toLocaleString()} respondents`], ['Exact Formula Value', slovin.toFixed(2)]];
  } else if (tool.id === 'age-calculator') {
    const dob = new Date(textA);
    const now = new Date();
    let yrs = now.getFullYear() - dob.getFullYear();
    let mos = now.getMonth() - dob.getMonth();
    let days = now.getDate() - dob.getDate();
    if (days < 0) { mos -= 1; days += 30; }
    if (mos < 0) { yrs -= 1; mos += 12; }
    inputs = (
      <div className="max-w-xs"><label className="text-sm font-medium">Date of Birth</label><input type="date" value={textA} onChange={(e) => setTextA(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2" /></div>
    );
    rows = [['Exact Age', isNaN(yrs) ? 'Select date' : `${yrs} years, ${mos} months, ${days} days`]];
  } else if (tool.id === 'date-calculator') {
    const d1 = new Date(textA).getTime();
    const d2 = new Date(textB).getTime();
    const diffDays = isNaN(d1) || isNaN(d2) ? 0 : Math.round(Math.abs(d2 - d1) / 86400000);
    inputs = (
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="text-sm font-medium">Start Date</label><input type="date" value={textA} onChange={(e) => setTextA(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2" /></div>
        <div><label className="text-sm font-medium">End Date</label><input type="date" value={textB} onChange={(e) => setTextB(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2" /></div>
      </div>
    );
    rows = [['Days Between', `${diffDays.toLocaleString()} days`], ['Weeks Equivalent', `${(diffDays / 7).toFixed(2)} weeks`]];
  } else if (tool.id === 'unit-converter') {
    const conversions: Record<typeof unitType, Array<[string, string]>> = {
      length: [['Meters → Feet', `${(a * 3.28084).toFixed(3)} ft`], ['Meters → Inches', `${(a * 39.3701).toFixed(2)} in`], ['Kilometers → Miles', `${(a * 0.621371).toFixed(3)} mi`]],
      weight: [['Kilograms → Pounds', `${(a * 2.20462).toFixed(3)} lbs`], ['Grams → Ounces', `${(a * 0.035274).toFixed(3)} oz`]],
      temp: [['Celsius → Fahrenheit', `${(a * 1.8 + 32).toFixed(2)} °F`], ['Celsius → Kelvin', `${(a + 273.15).toFixed(2)} K`]],
      volume: [['Liters → US Gallons', `${(a * 0.264172).toFixed(3)} gal`], ['Liters → Milliliters', `${(a * 1000).toLocaleString()} mL`]],
    };
    inputs = (
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="text-sm font-medium">Value</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        <div><label className="text-sm font-medium">Category</label><select value={unitType} onChange={(e) => setUnitType(e.target.value as typeof unitType)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2"><option value="length">Length</option><option value="weight">Weight</option><option value="temp">Temperature</option><option value="volume">Volume</option></select></div>
      </div>
    );
    rows = conversions[unitType];
  } else {
    // Household/Everyday, Aircon, Fuel, Bill Splitter, Rental Yield, Construction, Paint, Tile, Credit Card
    const isAircon = tool.id === 'aircon-consumption-calculator' || tool.id === 'appliance-electricity-calculator';
    const isFuel = tool.id === 'fuel-consumption-calculator';
    const isSplit = tool.id === 'bill-splitter';
    const isYield = tool.id === 'rental-yield-calculator';
    const isPaint = tool.id === 'paint-calculator';
    const isTile = tool.id === 'tile-calculator';

    if (isAircon) {
      const kwhDay = (a / 1000) * b;
      inputs = (
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="text-sm font-medium">Wattage (W)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
          <div><label className="text-sm font-medium">Hours / Day</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
          <div><label className="text-sm font-medium">Rate (PHP / kWh)</label><input type="number" step={0.1} value={c} onChange={(e) => setC(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        </div>
      );
      rows = [['Daily Energy', `${kwhDay.toFixed(2)} kWh`], ['Monthly (30 days)', `${(kwhDay * 30).toFixed(2)} kWh`], ['Estimated Monthly Cost', php(kwhDay * 30 * c)]];
    } else if (isFuel) {
      const liters = b > 0 ? a / b : 0;
      inputs = (
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="text-sm font-medium">Distance (km)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
          <div><label className="text-sm font-medium">Efficiency (km/L)</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
          <div><label className="text-sm font-medium">Fuel Price (PHP/L)</label><input type="number" step={0.5} value={c} onChange={(e) => setC(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        </div>
      );
      rows = [['Fuel Required', `${liters.toFixed(2)} L`], ['Estimated Trip Cost', php(liters * c)]];
    } else if (isSplit) {
      const total = a * (1 + b / 100);
      inputs = (
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="text-sm font-medium">Subtotal (PHP)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
          <div><label className="text-sm font-medium">Service Charge / Tip (%)</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
          <div><label className="text-sm font-medium">People</label><input type="number" min={1} value={c} onChange={(e) => setC(Math.max(1, Number(e.target.value)))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        </div>
      );
      rows = [['Total Bill', php(total)], ['Share Per Person', php(total / Math.max(1, c))]];
    } else if (isYield) {
      const annualRent = b * 12;
      const grossYield = a > 0 ? (annualRent / a) * 100 : 0;
      const netYield = a > 0 ? ((annualRent - d) / a) * 100 : 0;
      inputs = (
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="text-sm font-medium">Property Price (PHP)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
          <div><label className="text-sm font-medium">Monthly Rent (PHP)</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
          <div><label className="text-sm font-medium">Annual Expenses (PHP)</label><input type="number" value={d} onChange={(e) => setD(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        </div>
      );
      rows = [['Gross Annual Yield', `${grossYield.toFixed(2)}%`], ['Net Annual Yield', `${netYield.toFixed(2)}%`], ['Annual Net Cashflow', php(annualRent - d)]];
    } else if (isPaint) {
      const liters = ((a * b) / 25) * 3.785;
      inputs = (
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="text-sm font-medium">Wall Area (sqm)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
          <div><label className="text-sm font-medium">Number of Coats</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        </div>
      );
      rows = [['Estimated Gallons (25 sqm/gal)', `${((a * b) / 25).toFixed(2)} gal`], ['Liters Equivalent', `${liters.toFixed(1)} L`]];
    } else if (isTile) {
      const tileArea = Math.max(0.01, (b / 100) * (c / 100));
      const qty = Math.ceil((a / tileArea) * 1.1);
      inputs = (
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="text-sm font-medium">Floor Area (sqm)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
          <div><label className="text-sm font-medium">Tile Width (cm)</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
          <div><label className="text-sm font-medium">Tile Length (cm)</label><input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        </div>
      );
      rows = [['Recommended Tiles (+10% wastage)', `${qty} pcs`], ['Base Count (exact)', `${Math.ceil(a / tileArea)} pcs`]];
    } else {
      // Credit card payoff / construction materials fallback deterministic math
      const isCard = tool.id === 'credit-card-payoff-calculator';
      if (isCard) {
        const mr = Math.max(0, b) / 100 / 12;
        let bal = a;
        let months = 0;
        let interest = 0;
        while (bal > 0 && months < 360 && c > bal * mr) {
          const intr = bal * mr;
          interest += intr;
          bal = bal + intr - c;
          months += 1;
        }
        inputs = (
          <div className="grid gap-4 sm:grid-cols-3">
            <div><label className="text-sm font-medium">Balance (PHP)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
            <div><label className="text-sm font-medium">Annual APR (%)</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
            <div><label className="text-sm font-medium">Monthly Payment (PHP)</label><input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
          </div>
        );
        rows = [['Months to Payoff', months > 0 && bal <= 0 ? `${months} months` : 'Increase monthly payment'], ['Estimated Interest', php(interest)]];
      } else {
        // Construction Materials Estimator (Class A concrete 1:2:4 + CHB)
        const cementBags = Math.ceil(a * 9);
        const sandCuM = (a * 0.5).toFixed(2);
        const gravelCuM = (a * 1.0).toFixed(2);
        inputs = (
          <div className="max-w-xs"><label className="text-sm font-medium">Concrete Volume (m³)</label><input type="number" step={0.5} value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 tabular-nums" /></div>
        );
        rows = [['Portland Cement (40kg bags, Class A)', `${cementBags} bags`], ['Washed Sand', `${sandCuM} m³`], ['Gravel (3/4")', `${gravelCuM} m³`]];
      }
    }
  }

  return (
    <div className="space-y-6">
      {inputs}
      <div className="grid gap-4 border-t border-[#E5E7EB] dark:border-slate-800 pt-5 sm:grid-cols-3">
        {rows.map(([label, val]) => (
          <div key={label} className="border-b border-[#E5E7EB] dark:border-slate-800 pb-3">
            <p className="text-xs text-[#667085]">{label}</p>
            <p className="mt-1 font-mono text-lg font-semibold text-[#17243B] dark:text-white tabular-nums">{val}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
