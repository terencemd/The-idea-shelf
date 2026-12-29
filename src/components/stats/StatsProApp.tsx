import { useEffect, useMemo, useState } from 'react';
import ExcelJS from 'exceljs';
import {
  ArrowLeft,
  BarChart3,
  Download,
  FileCode,
  FileSpreadsheet,
  Lock,
  Printer,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { ADMIN_EMAIL, db, doc, getDoc, type User } from '../../lib/firebase';
import type { ProductEntitlement } from '../../lib/types';
import { getProductImage } from '../../data/productImages';
import { SoftwareLicenseModal } from '../SoftwareLicenseModal';
import { AppCopilotDrawer } from '../AppCopilotDrawer';
import {
  SAMPLE_CONTINGENCY_CSV,
  SAMPLE_DATASET_CSV,
  computeAssumptions,
  computeChiSquareIndependence,
  computeCorrelationRegression,
  computeDescriptive,
  computeMannWhitneyU,
  computeOneWayAnova,
  computeWelchTTest,
  formatNum,
  formatP,
  parseCsvText,
} from './statsMath';

const STATS_PRODUCT_ID = 'research-stats-pro' as const;
const STATS_PRICE_PHP = 499;
const MAX_TRIAL_ROWS = 15;

type StatsTab = 'data' | 'basic' | 'anova' | 'chisquare' | 'nonparametric' | 'exports';

interface StatsBlock {
  heading: string;
  subtitle: string;
  rows: Array<{ label: string; value: string }>;
  interpretation?: string;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const STORAGE_KEY = 'idea_shelf_stats_pro_v1';

interface SavedStatsState {
  studyTitle: string;
  alpha: number;
  csvText: string;
  contingencyText: string;
  groupCol: string;
  valueCol: string;
  xCol: string;
  yCol: string;
  tGroupA: string;
  tGroupB: string;
}

function loadSavedState(): SavedStatsState {
  const fallback: SavedStatsState = {
    studyTitle: 'Study Evaluation Dataset',
    alpha: 0.05,
    csvText: SAMPLE_DATASET_CSV,
    contingencyText: SAMPLE_CONTINGENCY_CSV,
    groupCol: 'group',
    valueCol: 'score',
    xCol: 'hours_studied',
    yCol: 'score',
    tGroupA: 'Control',
    tGroupB: 'Intervention',
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SavedStatsState>;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

export function StatsProApp({
  user,
  onSignIn,
  onBack,
}: {
  user: User | null;
  onSignIn: () => void;
  onBack: () => void;
}) {
  const [saved, setSaved] = useState<SavedStatsState>(() => loadSavedState());
  const [tab, setTab] = useState<StatsTab>('basic');
  const [entitlement, setEntitlement] = useState<ProductEntitlement | null>(null);
  const [ownerPreviewTrial, setOwnerPreviewTrial] = useState(false);
  const [licenseModalOpen, setLicenseModalOpen] = useState(false);
  const [unlockReason, setUnlockReason] = useState<string | undefined>(undefined);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyHtml, setBusyHtml] = useState(false);

  const statsImg = getProductImage(STATS_PRODUCT_ID, 'Research Statistics Calculator');
  const isAdmin = Boolean(user && user.email?.toLowerCase() === ADMIN_EMAIL);
  const isLicensed = !ownerPreviewTrial && (isAdmin || Boolean(entitlement && entitlement.status === 'active'));

  useEffect(() => {
    if (!user) {
      setEntitlement(null);
      return;
    }
    let cancelled = false;
    getDoc(doc(db, 'productEntitlements', `${user.uid}_${STATS_PRODUCT_ID}`))
      .then((snap) => {
        if (!cancelled) setEntitlement(snap.exists() ? (snap.data() as ProductEntitlement) : null);
      })
      .catch(() => {
        if (!cancelled) setEntitlement(null);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // Ignore storage quota issues
    }
  }, [saved]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((curr) => (curr === msg ? null : curr)), 4000);
  };

  const requestUnlock = (reason?: string) => {
    setUnlockReason(reason);
    setLicenseModalOpen(true);
  };

  // Parse CSV & enforce free trial row cap
  const parsedTable = useMemo(() => parseCsvText(saved.csvText), [saved.csvText]);
  const totalRawRows = parsedTable.rows.length;
  const trialTruncated = !isLicensed && totalRawRows > MAX_TRIAL_ROWS;
  const activeRows = useMemo(
    () => (isLicensed ? parsedTable.rows : parsedTable.rows.slice(0, MAX_TRIAL_ROWS)),
    [parsedTable.rows, isLicensed],
  );

  // Sync column selections when CSV headers change
  useEffect(() => {
    if (parsedTable.headers.length === 0) return;
    setSaved((prev) => {
      const has = (h: string) => parsedTable.headers.includes(h);
      const nextGroup = has(prev.groupCol) ? prev.groupCol : parsedTable.headers[0];
      const numericCols = parsedTable.headers.filter((h, idx) =>
        activeRows.some((r) => r[idx] !== '' && Number.isFinite(Number(r[idx]))),
      );
      const nextVal = has(prev.valueCol) ? prev.valueCol : numericCols[0] || parsedTable.headers[0];
      const nextX = has(prev.xCol) ? prev.xCol : numericCols[1] || numericCols[0] || parsedTable.headers[0];
      const nextY = has(prev.yCol) ? prev.yCol : numericCols[0] || parsedTable.headers[0];
      if (
        nextGroup === prev.groupCol &&
        nextVal === prev.valueCol &&
        nextX === prev.xCol &&
        nextY === prev.yCol
      ) {
        return prev;
      }
      return { ...prev, groupCol: nextGroup, valueCol: nextVal, xCol: nextX, yCol: nextY };
    });
  }, [parsedTable.headers, activeRows]);

  const colIndex = (name: string) => parsedTable.headers.indexOf(name);

  // Extract grouped numeric values
  const groupedData = useMemo(() => {
    const gIdx = colIndex(saved.groupCol);
    const vIdx = colIndex(saved.valueCol);
    const map = new Map<string, number[]>();
    if (vIdx < 0) return [];
    for (const r of activeRows) {
      const num = Number(r[vIdx]);
      if (!Number.isFinite(num)) continue;
      const key = gIdx >= 0 && r[gIdx] ? r[gIdx] : 'All';
      const arr = map.get(key) || [];
      arr.push(num);
      map.set(key, arr);
    }
    return Array.from(map.entries()).map(([name, values]) => ({ name, values }));
  }, [activeRows, saved.groupCol, saved.valueCol, parsedTable.headers]);

  const groupNames = useMemo(() => groupedData.map((g) => g.name), [groupedData]);

  useEffect(() => {
    if (groupNames.length === 0) return;
    setSaved((prev) => {
      const a = groupNames.includes(prev.tGroupA) ? prev.tGroupA : groupNames[0];
      const b = groupNames.includes(prev.tGroupB) && prev.tGroupB !== a ? prev.tGroupB : groupNames[1] || groupNames[0];
      if (a === prev.tGroupA && b === prev.tGroupB) return prev;
      return { ...prev, tGroupA: a, tGroupB: b };
    });
  }, [groupNames]);

  const allNumericValues = useMemo(() => {
    const vIdx = colIndex(saved.valueCol);
    if (vIdx < 0) return [];
    return activeRows.map((r) => Number(r[vIdx])).filter((n) => Number.isFinite(n));
  }, [activeRows, saved.valueCol, parsedTable.headers]);

  const pairedXY = useMemo(() => {
    const xIdx = colIndex(saved.xCol);
    const yIdx = colIndex(saved.yCol);
    const xs: number[] = [];
    const ys: number[] = [];
    if (xIdx < 0 || yIdx < 0) return { xs, ys };
    for (const r of activeRows) {
      const x = Number(r[xIdx]);
      const y = Number(r[yIdx]);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        xs.push(x);
        ys.push(y);
      }
    }
    return { xs, ys };
  }, [activeRows, saved.xCol, saved.yCol, parsedTable.headers]);

  const gAValues = useMemo(
    () => groupedData.find((g) => g.name === saved.tGroupA)?.values || [],
    [groupedData, saved.tGroupA],
  );
  const gBValues = useMemo(
    () => groupedData.find((g) => g.name === saved.tGroupB)?.values || [],
    [groupedData, saved.tGroupB],
  );

  // Statistical results
  const descriptive = useMemo(() => computeDescriptive(allNumericValues, saved.alpha), [allNumericValues, saved.alpha]);
  const regression = useMemo(() => computeCorrelationRegression(pairedXY.xs, pairedXY.ys), [pairedXY]);
  const welch = useMemo(
    () => (saved.tGroupA !== saved.tGroupB ? computeWelchTTest(gAValues, gBValues, saved.alpha) : null),
    [gAValues, gBValues, saved.tGroupA, saved.tGroupB, saved.alpha],
  );
  const anova = useMemo(() => computeOneWayAnova(groupedData), [groupedData]);
  const mannWhitney = useMemo(
    () => (saved.tGroupA !== saved.tGroupB ? computeMannWhitneyU(gAValues, gBValues) : null),
    [gAValues, gBValues, saved.tGroupA, saved.tGroupB],
  );
  const assumptions = useMemo(() => computeAssumptions(groupedData), [groupedData]);

  // Contingency table parsing for Chi-Square
  const chiSquare = useMemo(() => {
    const t = parseCsvText(saved.contingencyText);
    if (t.headers.length < 3 || t.rows.length < 2) return null;
    const colLabels = t.headers.slice(1);
    const rowLabels: string[] = [];
    const observed: number[][] = [];
    for (const r of t.rows) {
      if (r.length < t.headers.length) continue;
      rowLabels.push(r[0]);
      observed.push(colLabels.map((_, j) => Math.max(0, Number(r[j + 1]) || 0)));
    }
    return computeChiSquareIndependence(rowLabels, colLabels, observed);
  }, [saved.contingencyText]);

  // Build APA-style export summary blocks
  const summaryBlocks = useMemo<StatsBlock[]>(() => {
    const blocks: StatsBlock[] = [];
    if (descriptive) {
      blocks.push({
        heading: `Descriptive Statistics — ${saved.valueCol}`,
        subtitle: `n = ${descriptive.n} · α = ${saved.alpha}`,
        rows: [
          { label: 'Mean ± SD', value: `${formatNum(descriptive.mean)} ± ${formatNum(descriptive.sd)}` },
          { label: 'Median (IQR)', value: `${formatNum(descriptive.median)} (${formatNum(descriptive.iqr)})` },
          { label: 'Range (Min – Max)', value: `${formatNum(descriptive.min)} – ${formatNum(descriptive.max)}` },
          { label: 'Q1 / Q3', value: `${formatNum(descriptive.q1)} / ${formatNum(descriptive.q3)}` },
          { label: 'Sample Variance (s²)', value: formatNum(descriptive.variance) },
          { label: 'Standard Error (SE)', value: formatNum(descriptive.se) },
          { label: `${Math.round((1 - saved.alpha) * 100)}% CI for Mean`, value: `[${formatNum(descriptive.ci95Low)}, ${formatNum(descriptive.ci95High)}]` },
          { label: 'Skewness / Excess Kurtosis', value: `${formatNum(descriptive.skewness)} / ${formatNum(descriptive.excessKurtosis)}` },
        ],
        interpretation: `APA summary: M = ${descriptive.mean.toFixed(2)}, SD = ${descriptive.sd.toFixed(2)}, Mdn = ${descriptive.median.toFixed(2)}, IQR = ${descriptive.iqr.toFixed(2)} (n = ${descriptive.n}).`,
      });
    }
    if (regression) {
      blocks.push({
        heading: `Pearson Correlation & Regression (${saved.xCol} → ${saved.yCol})`,
        subtitle: `n = ${regression.n} pairs · df = ${regression.df}`,
        rows: [
          { label: 'Pearson r', value: formatNum(regression.r, 4) },
          { label: 'R² (Variance Explained)', value: `${(regression.rSquared * 100).toFixed(2)}%` },
          { label: 'Regression Equation', value: regression.equation },
          { label: 't-statistic (df)', value: `${formatNum(regression.tStat)} (${regression.df})` },
          { label: 'Two-tailed p-value', value: formatP(regression.pValue) },
        ],
        interpretation: `There was a ${regression.pValue < saved.alpha ? 'statistically significant' : 'non-significant'} linear relationship between ${saved.xCol} and ${saved.yCol}, r(${regression.df}) = ${regression.r.toFixed(2)}, p ${regression.pValue < 0.001 ? '< .001' : `= ${regression.pValue.toFixed(3)}`}, R² = ${regression.rSquared.toFixed(3)}.`,
      });
    }
    if (welch) {
      blocks.push({
        heading: `Welch's Two-Sample t-Test (${saved.tGroupA} vs ${saved.tGroupB})`,
        subtitle: `Unequal-variances t-test · α = ${saved.alpha}`,
        rows: [
          { label: `${saved.tGroupA} (n=${welch.n1})`, value: `${formatNum(welch.mean1)} ± ${formatNum(welch.sd1)}` },
          { label: `${saved.tGroupB} (n=${welch.n2})`, value: `${formatNum(welch.mean2)} ± ${formatNum(welch.sd2)}` },
          { label: 'Mean Difference', value: `${formatNum(welch.diff)} [${formatNum(welch.ciLow)}, ${formatNum(welch.ciHigh)}]` },
          { label: 't (Welch df)', value: `${formatNum(welch.tStat)} (${welch.df.toFixed(2)})` },
          { label: 'Two-tailed p-value', value: formatP(welch.pValue) },
          { label: "Cohen's d", value: formatNum(welch.cohensD) },
        ],
        interpretation: `Welch's t-test indicated a ${welch.pValue < saved.alpha ? 'statistically significant' : 'non-significant'} difference between ${saved.tGroupA} (M = ${welch.mean1.toFixed(2)}, SD = ${welch.sd1.toFixed(2)}) and ${saved.tGroupB} (M = ${welch.mean2.toFixed(2)}, SD = ${welch.sd2.toFixed(2)}), t(${welch.df.toFixed(2)}) = ${welch.tStat.toFixed(2)}, p ${welch.pValue < 0.001 ? '< .001' : `= ${welch.pValue.toFixed(3)}`}, d = ${welch.cohensD.toFixed(2)}.`,
      });
    }
    if (isLicensed && anova) {
      blocks.push({
        heading: `One-Way ANOVA — ${saved.valueCol} by ${saved.groupCol}`,
        subtitle: `${anova.k} groups · Total N = ${anova.totalN}`,
        rows: [
          { label: 'F (df₁, df₂)', value: `${formatNum(anova.fStat)} (${anova.dfBetween}, ${anova.dfWithin})` },
          { label: 'p-value', value: formatP(anova.pValue) },
          { label: 'Eta Squared (η²)', value: formatNum(anova.etaSquared, 4) },
          { label: 'SS Between / Within', value: `${formatNum(anova.ssBetween, 2)} / ${formatNum(anova.ssWithin, 2)}` },
        ],
        interpretation: `One-way ANOVA showed a ${anova.pValue < saved.alpha ? 'statistically significant' : 'non-significant'} effect of ${saved.groupCol} on ${saved.valueCol}, F(${anova.dfBetween}, ${anova.dfWithin}) = ${anova.fStat.toFixed(2)}, p ${anova.pValue < 0.001 ? '< .001' : `= ${anova.pValue.toFixed(3)}`}, η² = ${anova.etaSquared.toFixed(3)}.`,
      });
    }
    if (isLicensed && chiSquare) {
      blocks.push({
        heading: 'Chi-Square Test of Independence',
        subtitle: `Total N = ${chiSquare.grandTotal} · df = ${chiSquare.df}`,
        rows: [
          { label: 'χ² Statistic', value: formatNum(chiSquare.chiSquare) },
          { label: 'p-value', value: formatP(chiSquare.pValue) },
          { label: "Cramér's V", value: formatNum(chiSquare.cramersV, 4) },
          { label: 'Minimum Expected Cell Count', value: formatNum(chiSquare.minExpected, 2) },
        ],
        interpretation: `Chi-square test of independence yielded χ²(${chiSquare.df}, N = ${chiSquare.grandTotal}) = ${chiSquare.chiSquare.toFixed(2)}, p ${chiSquare.pValue < 0.001 ? '< .001' : `= ${chiSquare.pValue.toFixed(3)}`}, V = ${chiSquare.cramersV.toFixed(2)}.`,
      });
    }
    if (isLicensed && mannWhitney) {
      blocks.push({
        heading: `Mann-Whitney U Test (${saved.tGroupA} vs ${saved.tGroupB})`,
        subtitle: 'Nonparametric rank-sum comparison (tie-corrected)',
        rows: [
          { label: 'U Statistic', value: formatNum(mannWhitney.uStat, 1) },
          { label: 'z-statistic (tie-adjusted)', value: formatNum(mannWhitney.zStat) },
          { label: 'Two-tailed p-value', value: formatP(mannWhitney.pValue) },
          { label: 'Rank-Biserial Correlation (r)', value: formatNum(mannWhitney.rankBiserialR) },
        ],
      });
    }
    return blocks;
  }, [descriptive, regression, welch, anova, chiSquare, mannWhitney, saved, isLicensed]);

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const parsed = parseCsvText(text);
      if (!isLicensed && parsed.rows.length > MAX_TRIAL_ROWS) {
        showNotice(`Loaded CSV (${parsed.rows.length} rows). Free trial analyzes the first ${MAX_TRIAL_ROWS} rows — unlock Pro for unlimited rows.`);
      } else {
        showNotice(`Loaded ${parsed.rows.length} rows from ${file.name}.`);
      }
      setSaved((prev) => ({ ...prev, csvText: text }));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportExcel = async () => {
    if (!isLicensed) {
      requestUnlock('Multi-sheet Excel (.xlsx) statistical report requires Research Stats Pro.');
      return;
    }
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Research Statistics Calculator Pro by The Idea Shelf';
    const ws = wb.addWorksheet('Statistical Summary');
    ws.columns = [
      { header: 'Analysis / Metric', key: 'label', width: 42 },
      { header: 'Result', key: 'value', width: 34 },
    ];
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF17243B' } };
    summaryBlocks.forEach((b) => {
      const headerRow = ws.addRow({ label: b.heading, value: b.subtitle });
      headerRow.font = { bold: true };
      headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF4E8' } };
      b.rows.forEach((r) => ws.addRow(r));
      if (b.interpretation) ws.addRow({ label: 'APA Interpretation', value: b.interpretation });
      ws.addRow({ label: '', value: '' });
    });

    const rawWs = wb.addWorksheet('Dataset');
    if (parsedTable.headers.length > 0) {
      rawWs.addRow(parsedTable.headers).font = { bold: true };
      activeRows.forEach((r) => rawWs.addRow(r));
    }

    const buf = await wb.xlsx.writeBuffer();
    triggerDownload(
      new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      'research-stats-report.xlsx',
    );
    showNotice('Excel statistical report downloaded.');
  };

  const handleExportCsv = () => {
    if (!isLicensed) {
      requestUnlock('CSV summary export requires Research Stats Pro.');
      return;
    }
    const rows: string[][] = [['Section', 'Metric', 'Value']];
    summaryBlocks.forEach((b) => {
      b.rows.forEach((r) => rows.push([b.heading, r.label, r.value]));
      if (b.interpretation) rows.push([b.heading, 'APA Interpretation', b.interpretation]);
    });
    const csv = rows.map((arr) => arr.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'research-stats-summary.csv');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isLicensed) {
      requestUnlock('JSON workspace restore requires Research Stats Pro.');
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<SavedStatsState>;
        setSaved((prev) => ({ ...prev, ...parsed }));
        showNotice('Research workspace restored.');
      } catch {
        showNotice('Invalid JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadLicensedHtml = async () => {
    if (!isLicensed) {
      requestUnlock('Watermarked offline HTML APA report requires Research Stats Pro.');
      return;
    }
    if (!user) {
      onSignIn();
      return;
    }
    setBusyHtml(true);
    try {
      const idToken = await user.getIdToken(true);
      const res = await fetch('/api/stats-pro/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({
          studyTitle: saved.studyTitle,
          alpha: saved.alpha,
          summaryBlocks,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showNotice(err.error || 'Could not verify license for offline download.');
        return;
      }
      const html = await res.text();
      const disp = res.headers.get('content-disposition') || '';
      const fn = disp.match(/filename="([^"]+)"/)?.[1] || 'research-stats-licensed.html';
      triggerDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), fn);
      showNotice('Watermarked licensed APA report HTML downloaded.');
    } catch {
      showNotice('Network error while preparing licensed report.');
    } finally {
      setBusyHtml(false);
    }
  };

  const renderProLockCard = (title: string, desc: string) => (
    <div className="mt-6 rounded-lg border border-[#E9A84A]/60 bg-[#FDF0D5]/60 dark:bg-[#E9A84A]/10 p-6 sm:p-8 text-center">
      <Lock className="mx-auto h-7 w-7 text-[#9A6820] dark:text-[#E9A84A]" />
      <h3 className="mt-3 font-serif text-2xl font-semibold text-[#111827] dark:text-white">{title}</h3>
      <p className="mx-auto mt-2 max-w-lg text-sm text-[#6B7280] dark:text-gray-300">{desc}</p>
      <button
        type="button"
        onClick={() => requestUnlock(`${title} is included in Research Stats Pro (PHP ${STATS_PRICE_PHP}).`)}
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-accent-fill px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-fill-hover"
      >
        Unlock Research Stats Pro (PHP {STATS_PRICE_PHP})
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {!isLicensed && (
        <div className="hidden print:block mb-4 border-b-2 border-[#8B5E1A] pb-2 text-center text-xs font-bold uppercase tracking-widest text-[#8B5E1A]">
          Trial Version — Research Statistics Calculator Pro by The Idea Shelf
        </div>
      )}

      {/* Header */}
      <div className="no-print flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] dark:border-gray-800 pb-6">
        <div className="flex items-start gap-4 min-w-0">
          <div className="hidden h-[68px] w-[68px] shrink-0 items-center justify-center rounded-md bg-[#F4F4F5] p-1.5 sm:flex dark:bg-[#1F1F23]">
            <img src={statsImg.src} alt={statsImg.alt} className="h-full w-full object-contain" />
          </div>
          <div className="min-w-0">
            <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-xs text-[#6B7280] hover:text-[#111827] dark:hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to StudyShelf
            </button>
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <h1 className="font-serif text-3xl font-semibold text-[#111827] dark:text-white">Research Statistics Pro</h1>
              {isLicensed ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-line-hover bg-[#F4F4F5] dark:bg-[#27272A] px-2 py-0.5 text-[11px] font-semibold text-accent-ink dark:text-[#E4E4E7]">
                  <ShieldCheck className="h-3 w-3" />
                  {ownerPreviewTrial ? 'Trial Preview' : isAdmin ? 'Owner Full Access' : 'Licensed Full Edition'}
                </span>
              ) : (
                <span className="rounded-md border border-[#E9A84A]/60 bg-[#FDF0D5] dark:bg-[#E9A84A]/15 px-2 py-0.5 text-[11px] font-semibold text-[#8B5E1A] dark:text-[#F4C97D]">
                  Free Web Trial ({Math.min(activeRows.length, MAX_TRIAL_ROWS)}/{MAX_TRIAL_ROWS} rows)
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[#6B7280] dark:text-gray-400">
              Exact browser-computed Descriptive, Pearson r &amp; Regression, Welch&apos;s t-test, One-Way ANOVA, Chi-Square, Mann-Whitney U, and Assumption Checks.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setOwnerPreviewTrial((p) => !p)}
              className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#18181B] px-3 py-2 text-xs font-medium text-[#6B7280] dark:text-gray-300"
            >
              {ownerPreviewTrial ? 'Exit Trial Preview' : 'Preview Trial Limits'}
            </button>
          )}
          {!isLicensed && (
            <button
              type="button"
              onClick={() => requestUnlock()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent-fill px-4 py-2 text-xs font-semibold text-white hover:bg-accent-fill-hover"
            >
              <Lock className="h-3.5 w-3.5" />
              Unlock Full (PHP {STATS_PRICE_PHP})
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setSaved((prev) => ({
                ...prev,
                csvText: SAMPLE_DATASET_CSV,
                contingencyText: SAMPLE_CONTINGENCY_CSV,
                groupCol: 'group',
                valueCol: 'score',
                xCol: 'hours_studied',
                yCol: 'score',
              }));
              showNotice('Loaded sample 3-group study dataset (15 rows).');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-[#FAF9F6] dark:bg-[#18181B] px-3 py-2 text-xs font-medium hover:border-line-hover"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Sample
          </button>
        </div>
      </div>

      {trialTruncated && (
        <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E9A84A]/60 bg-[#FDF0D5]/70 dark:bg-[#E9A84A]/15 px-4 py-2.5 text-xs text-[#8B5E1A] dark:text-[#F4C97D]">
          <span>
            Free trial analyzes the first <strong>{MAX_TRIAL_ROWS}</strong> of {totalRawRows} rows in your dataset.
          </span>
          <button type="button" onClick={() => requestUnlock(`Unlock unlimited CSV rows for PHP ${STATS_PRICE_PHP}.`)} className="font-semibold underline">
            Unlock unlimited rows
          </button>
        </div>
      )}

      {notice && (
        <div className="no-print mt-3 rounded-md border border-line-hover bg-[#F4F4F5]/70 dark:bg-[#27272A] px-4 py-2.5 text-xs font-medium text-accent-ink dark:text-[#E4E4E7]">
          {notice}
        </div>
      )}

      {/* Column Mapping & Alpha Bar */}
      <div className="no-print mt-5 grid gap-3 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-[11px]">
          <span className="text-[#6B7280]">Outcome / Value Column</span>
          <select
            value={saved.valueCol}
            onChange={(e) => setSaved((p) => ({ ...p, valueCol: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-2.5 py-1.5 text-xs"
          >
            {parsedTable.headers.map((h) => (
              <option key={h} value={h}>{h}</option>
            ))}
          </select>
        </label>
        <label className="text-[11px]">
          <span className="text-[#6B7280]">Group Column</span>
          <select
            value={saved.groupCol}
            onChange={(e) => setSaved((p) => ({ ...p, groupCol: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-2.5 py-1.5 text-xs"
          >
            {parsedTable.headers.map((h) => (
              <option key={h} value={h}>{h}</option>
            ))}
          </select>
        </label>
        <label className="text-[11px]">
          <span className="text-[#6B7280]">Predictor X (Correlation)</span>
          <select
            value={saved.xCol}
            onChange={(e) => setSaved((p) => ({ ...p, xCol: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-2.5 py-1.5 text-xs"
          >
            {parsedTable.headers.map((h) => (
              <option key={h} value={h}>{h}</option>
            ))}
          </select>
        </label>
        <label className="text-[11px]">
          <span className="text-[#6B7280]">Response Y (Correlation)</span>
          <select
            value={saved.yCol}
            onChange={(e) => setSaved((p) => ({ ...p, yCol: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-2.5 py-1.5 text-xs"
          >
            {parsedTable.headers.map((h) => (
              <option key={h} value={h}>{h}</option>
            ))}
          </select>
        </label>
        <label className="text-[11px]">
          <span className="text-[#6B7280]">Alpha (α) Level</span>
          <select
            value={saved.alpha}
            onChange={(e) => setSaved((p) => ({ ...p, alpha: Number(e.target.value) }))}
            className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-2.5 py-1.5 font-mono text-xs"
          >
            <option value={0.05}>0.05 (95% CI)</option>
            <option value={0.01}>0.01 (99% CI)</option>
            <option value={0.1}>0.10 (90% CI)</option>
          </select>
        </label>
      </div>

      {/* Tabs */}
      <div className="no-print mt-5 flex flex-wrap gap-2 border-b border-[#E5E7EB] dark:border-gray-800 pb-3">
        {(
          [
            ['data', `Dataset (${activeRows.length} rows)`],
            ['basic', 'Descriptive, r & t-Test'],
            ['anova', 'One-Way ANOVA'],
            ['chisquare', 'Chi-Square'],
            ['nonparametric', 'Mann-Whitney & Checks'],
            ['exports', 'APA Report & Exports'],
          ] as Array<[StatsTab, string]>
        ).map(([id, label]) => {
          const locked = !isLicensed && (id === 'anova' || id === 'chisquare' || id === 'nonparametric');
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
                tab === id
                  ? 'bg-[#111827] text-white dark:bg-accent-fill'
                  : 'border border-[#E5E7EB] dark:border-gray-700 bg-[#FAF9F6] dark:bg-[#18181B] text-[#6B7280] dark:text-gray-300 hover:border-line-hover'
              }`}
            >
              <span>{label}</span>
              {locked && <Lock className="h-3 w-3 shrink-0 opacity-70" />}
            </button>
          );
        })}
      </div>

      {/* TAB: DATASET */}
      {tab === 'data' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              value={saved.studyTitle}
              onChange={(e) => setSaved((p) => ({ ...p, studyTitle: e.target.value }))}
              placeholder="Study / Report Title"
              className="w-full max-w-md rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#18181B] px-3 py-2 text-sm"
            />
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-[#FAF9F6] dark:bg-[#18181B] px-3.5 py-2 text-xs font-semibold hover:border-line-hover">
              <Upload className="h-3.5 w-3.5 text-accent-ink" />
              Upload CSV / TSV
              <input type="file" accept=".csv,.tsv,.txt" onChange={handleCsvUpload} className="hidden" />
            </label>
          </div>
          <textarea
            rows={10}
            value={saved.csvText}
            onChange={(e) => setSaved((p) => ({ ...p, csvText: e.target.value }))}
            className="w-full rounded-md border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] p-3 font-mono text-xs leading-relaxed"
            placeholder="Paste CSV/TSV data with headers..."
          />
          <p className="text-[11px] text-[#6B7280]">
            Parsed {parsedTable.headers.length} columns ({parsedTable.headers.join(', ')}) and {totalRawRows} rows. All calculations run locally in your browser.
          </p>
        </div>
      )}

      {/* TAB: FREE BASIC TESTS */}
      {tab === 'basic' && (
        <div className="mt-6 space-y-6">
          {/* Descriptive */}
          <section className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-5">
            <h2 className="font-serif text-xl font-semibold text-[#111827] dark:text-white">
              Descriptive Statistics — {saved.valueCol}
            </h2>
            {descriptive ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                {[
                  ['n', String(descriptive.n)],
                  ['Mean', formatNum(descriptive.mean)],
                  ['Std. Deviation (SD)', formatNum(descriptive.sd)],
                  ['Median', formatNum(descriptive.median)],
                  ['Variance (s²)', formatNum(descriptive.variance)],
                  ['IQR (Q3 − Q1)', `${formatNum(descriptive.iqr)} (${formatNum(descriptive.q1)}–${formatNum(descriptive.q3)})`],
                  ['Min – Max', `${formatNum(descriptive.min)} – ${formatNum(descriptive.max)}`],
                  [`${Math.round((1 - saved.alpha) * 100)}% CI`, `[${formatNum(descriptive.ci95Low)}, ${formatNum(descriptive.ci95High)}]`],
                  ['Skewness (G1)', formatNum(descriptive.skewness)],
                  ['Excess Kurtosis (G2)', formatNum(descriptive.excessKurtosis)],
                  ['Standard Error', formatNum(descriptive.se)],
                  ['Mode(s)', descriptive.modes.length ? descriptive.modes.join(', ') : 'None'],
                ].map(([label, val]) => (
                  <div key={label} className="rounded-md border border-[#E5E7EB]/70 dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#09090B] p-3">
                    <p className="text-[#6B7280]">{label}</p>
                    <p className="mt-1 font-mono text-sm font-semibold text-[#111827] dark:text-white tabular-nums">{val}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-[#6B7280]">Select a numeric outcome column with at least 1 valid number.</p>
            )}
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Correlation & Regression */}
            <section className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-5">
              <h2 className="font-serif text-xl font-semibold text-[#111827] dark:text-white">
                Pearson r &amp; Linear Regression
              </h2>
              <p className="text-xs text-[#6B7280]">{saved.xCol} → {saved.yCol}</p>
              {regression ? (
                <div className="mt-4 space-y-2 text-xs">
                  <div className="flex justify-between border-b border-[#E5E7EB] dark:border-gray-800 py-1.5"><span>Pearson r</span><span className="font-mono font-semibold">{formatNum(regression.r, 4)}</span></div>
                  <div className="flex justify-between border-b border-[#E5E7EB] dark:border-gray-800 py-1.5"><span>R²</span><span className="font-mono font-semibold">{(regression.rSquared * 100).toFixed(2)}%</span></div>
                  <div className="flex justify-between border-b border-[#E5E7EB] dark:border-gray-800 py-1.5"><span>Equation</span><span className="font-mono font-semibold">{regression.equation}</span></div>
                  <div className="flex justify-between border-b border-[#E5E7EB] dark:border-gray-800 py-1.5"><span>t (df = {regression.df})</span><span className="font-mono">{formatNum(regression.tStat)}</span></div>
                  <div className="flex justify-between py-1.5"><span>Two-tailed p-value</span><span className="font-mono font-semibold text-accent-ink">{formatP(regression.pValue)}</span></div>
                </div>
              ) : (
                <p className="mt-3 text-xs text-[#6B7280]">Choose two distinct numeric columns with at least 3 paired observations.</p>
              )}
            </section>

            {/* Welch's t-test */}
            <section className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-[#111827] dark:text-white">Welch&apos;s t-Test</h2>
                {groupNames.length >= 2 && (
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <select
                      value={saved.tGroupA}
                      onChange={(e) => setSaved((p) => ({ ...p, tGroupA: e.target.value }))}
                      className="rounded border border-[#E5E7EB] dark:border-gray-700 bg-[#FAF9F6] dark:bg-[#09090B] px-2 py-1"
                    >
                      {groupNames.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                    <span>vs</span>
                    <select
                      value={saved.tGroupB}
                      onChange={(e) => setSaved((p) => ({ ...p, tGroupB: e.target.value }))}
                      className="rounded border border-[#E5E7EB] dark:border-gray-700 bg-[#FAF9F6] dark:bg-[#09090B] px-2 py-1"
                    >
                      {groupNames.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                )}
              </div>
              {welch ? (
                <div className="mt-4 space-y-2 text-xs">
                  <div className="flex justify-between border-b border-[#E5E7EB] dark:border-gray-800 py-1.5"><span>{saved.tGroupA} (n={welch.n1})</span><span className="font-mono">{formatNum(welch.mean1)} ± {formatNum(welch.sd1)}</span></div>
                  <div className="flex justify-between border-b border-[#E5E7EB] dark:border-gray-800 py-1.5"><span>{saved.tGroupB} (n={welch.n2})</span><span className="font-mono">{formatNum(welch.mean2)} ± {formatNum(welch.sd2)}</span></div>
                  <div className="flex justify-between border-b border-[#E5E7EB] dark:border-gray-800 py-1.5"><span>Mean Diff (CI)</span><span className="font-mono">{formatNum(welch.diff)} [{formatNum(welch.ciLow)}, {formatNum(welch.ciHigh)}]</span></div>
                  <div className="flex justify-between border-b border-[#E5E7EB] dark:border-gray-800 py-1.5"><span>t (df = {welch.df.toFixed(2)})</span><span className="font-mono">{formatNum(welch.tStat)}</span></div>
                  <div className="flex justify-between border-b border-[#E5E7EB] dark:border-gray-800 py-1.5"><span>Two-tailed p-value</span><span className="font-mono font-semibold text-accent-ink">{formatP(welch.pValue)}</span></div>
                  <div className="flex justify-between py-1.5"><span>Cohen&apos;s d</span><span className="font-mono">{formatNum(welch.cohensD)}</span></div>
                </div>
              ) : (
                <p className="mt-3 text-xs text-[#6B7280]">Select two different groups with at least 2 observations each.</p>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB: ONE-WAY ANOVA (PRO) */}
      {tab === 'anova' && (
        !isLicensed ? (
          renderProLockCard(
            'One-Way ANOVA',
            'Compare 3+ study groups simultaneously with SSB/SSW/MSB/MSW tables, exact F-distribution p-values, and η² effect size.',
          )
        ) : anova ? (
          <div className="mt-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-4">
              {[
                ['F Statistic', formatNum(anova.fStat)],
                ['df (Between, Within)', `${anova.dfBetween}, ${anova.dfWithin}`],
                ['p-value', formatP(anova.pValue)],
                ['Eta Squared (η²)', formatNum(anova.etaSquared, 4)],
              ].map(([l, v]) => (
                <div key={l} className="rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-4">
                  <p className="text-xs text-[#6B7280]">{l}</p>
                  <p className="mt-1 font-mono text-xl font-semibold text-accent-ink tabular-nums">{v}</p>
                </div>
              ))}
            </div>
            <div className="overflow-x-auto rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#111827] text-white">
                  <tr>
                    <th className="px-4 py-2.5">Source</th>
                    <th className="px-4 py-2.5 text-right">SS</th>
                    <th className="px-4 py-2.5 text-right">df</th>
                    <th className="px-4 py-2.5 text-right">MS</th>
                    <th className="px-4 py-2.5 text-right">F</th>
                    <th className="px-4 py-2.5 text-right">p</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] dark:divide-gray-800 font-mono">
                  <tr>
                    <td className="px-4 py-2.5 font-sans font-semibold">Between Groups</td>
                    <td className="px-4 py-2.5 text-right">{formatNum(anova.ssBetween)}</td>
                    <td className="px-4 py-2.5 text-right">{anova.dfBetween}</td>
                    <td className="px-4 py-2.5 text-right">{formatNum(anova.msBetween)}</td>
                    <td className="px-4 py-2.5 text-right font-semibold">{formatNum(anova.fStat)}</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-accent-ink">{formatP(anova.pValue)}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-sans">Within Groups (Error)</td>
                    <td className="px-4 py-2.5 text-right">{formatNum(anova.ssWithin)}</td>
                    <td className="px-4 py-2.5 text-right">{anova.dfWithin}</td>
                    <td className="px-4 py-2.5 text-right">{formatNum(anova.msWithin)}</td>
                    <td className="px-4 py-2.5 text-right">—</td>
                    <td className="px-4 py-2.5 text-right">—</td>
                  </tr>
                  <tr className="bg-[#FAF9F6] dark:bg-[#09090B] font-semibold">
                    <td className="px-4 py-2.5 font-sans">Total</td>
                    <td className="px-4 py-2.5 text-right">{formatNum(anova.ssTotal)}</td>
                    <td className="px-4 py-2.5 text-right">{anova.totalN - 1}</td>
                    <td colSpan={3} />
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              {anova.groups.map((g) => (
                <div key={g.name} className="rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-4">
                  <p className="font-semibold text-[#111827] dark:text-white">{g.name}</p>
                  <p className="mt-1 font-mono text-[#6B7280]">n = {g.n} · M = {formatNum(g.mean)} · SD = {formatNum(g.sd)}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="mt-6 text-xs text-[#6B7280]">Provide at least 2 groups with 2+ numeric values each.</p>
        )
      )}

      {/* TAB: CHI-SQUARE (PRO) */}
      {tab === 'chisquare' && (
        !isLicensed ? (
          renderProLockCard(
            'Chi-Square Test of Independence',
            'Analyze contingency tables of any size with expected frequencies, low-count warnings, exact χ² p-values, and Cramér’s V.',
          )
        ) : (
          <div className="mt-6 space-y-5">
            <div>
              <label className="text-xs font-semibold text-[#111827] dark:text-white">Contingency Table (CSV / TSV)</label>
              <textarea
                rows={4}
                value={saved.contingencyText}
                onChange={(e) => setSaved((p) => ({ ...p, contingencyText: e.target.value }))}
                className="mt-1.5 w-full rounded-md border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] p-3 font-mono text-xs"
              />
            </div>
            {chiSquare ? (
              <>
                <div className="grid gap-4 sm:grid-cols-4">
                  {[
                    ['χ² Statistic', formatNum(chiSquare.chiSquare)],
                    ['df', String(chiSquare.df)],
                    ['p-value', formatP(chiSquare.pValue)],
                    ["Cramér's V", formatNum(chiSquare.cramersV, 4)],
                  ].map(([l, v]) => (
                    <div key={l} className="rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-4">
                      <p className="text-xs text-[#6B7280]">{l}</p>
                      <p className="mt-1 font-mono text-xl font-semibold text-accent-ink tabular-nums">{v}</p>
                    </div>
                  ))}
                </div>
                {chiSquare.lowExpectedCells > 0 && (
                  <p className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/80 dark:bg-amber-950/20 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
                    Warning: {chiSquare.lowExpectedCells} cell(s) have expected count &lt; 5 (min expected = {chiSquare.minExpected.toFixed(2)}). Consider Fisher&apos;s exact test for small 2×2 tables.
                  </p>
                )}
                <div className="overflow-x-auto rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#111827] text-white">
                      <tr>
                        <th className="px-4 py-2.5">Row</th>
                        {chiSquare.colLabels.map((c) => <th key={c} className="px-4 py-2.5 text-right">{c} (Obs / Exp)</th>)}
                        <th className="px-4 py-2.5 text-right">Row Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB] dark:divide-gray-800 font-mono">
                      {chiSquare.rowLabels.map((rl, i) => (
                        <tr key={rl}>
                          <td className="px-4 py-2.5 font-sans font-semibold">{rl}</td>
                          {chiSquare.observed[i].map((obs, j) => (
                            <td key={j} className="px-4 py-2.5 text-right">
                              {obs} <span className="text-[#6B7280]">/ {chiSquare.expected[i][j].toFixed(1)}</span>
                            </td>
                          ))}
                          <td className="px-4 py-2.5 text-right font-semibold">{chiSquare.rowTotals[i]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#6B7280]">Enter a valid 2×2 or larger contingency table with non-negative counts.</p>
            )}
          </div>
        )
      )}

      {/* TAB: MANN-WHITNEY & ASSUMPTIONS (PRO) */}
      {tab === 'nonparametric' && (
        !isLicensed ? (
          renderProLockCard(
            'Mann-Whitney U & Assumption Checks',
            'Includes tie-corrected Mann-Whitney U with rank-biserial effect size, Jarque-Bera normality diagnostics, and Brown-Forsythe (Levene) variance homogeneity tests.',
          )
        ) : (
          <div className="mt-6 space-y-6">
            <section className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-[#111827] dark:text-white">Mann-Whitney U Test (Tie-Corrected)</h2>
                {groupNames.length >= 2 && (
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <select value={saved.tGroupA} onChange={(e) => setSaved((p) => ({ ...p, tGroupA: e.target.value }))} className="rounded border border-[#E5E7EB] dark:border-gray-700 bg-[#FAF9F6] dark:bg-[#09090B] px-2 py-1">
                      {groupNames.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                    <span>vs</span>
                    <select value={saved.tGroupB} onChange={(e) => setSaved((p) => ({ ...p, tGroupB: e.target.value }))} className="rounded border border-[#E5E7EB] dark:border-gray-700 bg-[#FAF9F6] dark:bg-[#09090B] px-2 py-1">
                      {groupNames.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                )}
              </div>
              {mannWhitney ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                  <div className="rounded-md bg-[#FAF9F6] dark:bg-[#09090B] p-3"><p className="text-[#6B7280]">U Statistic</p><p className="mt-1 font-mono text-lg font-semibold">{mannWhitney.uStat.toFixed(1)}</p></div>
                  <div className="rounded-md bg-[#FAF9F6] dark:bg-[#09090B] p-3"><p className="text-[#6B7280]">z-score</p><p className="mt-1 font-mono text-lg font-semibold">{formatNum(mannWhitney.zStat)}</p></div>
                  <div className="rounded-md bg-[#FAF9F6] dark:bg-[#09090B] p-3"><p className="text-[#6B7280]">Two-tailed p</p><p className="mt-1 font-mono text-lg font-semibold text-accent-ink">{formatP(mannWhitney.pValue)}</p></div>
                  <div className="rounded-md bg-[#FAF9F6] dark:bg-[#09090B] p-3"><p className="text-[#6B7280]">Rank-Biserial r</p><p className="mt-1 font-mono text-lg font-semibold">{formatNum(mannWhitney.rankBiserialR)}</p></div>
                </div>
              ) : (
                <p className="mt-3 text-xs text-[#6B7280]">Select two distinct groups with at least 2 observations each.</p>
              )}
            </section>

            <section className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-5 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-[#111827] dark:text-white">Assumption Checks (Normality &amp; Equal Variance)</h2>
              {assumptions.levene && (
                <div className="rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#09090B] p-4 text-xs">
                  <p className="font-semibold text-[#111827] dark:text-white">Brown-Forsythe (Median-Centered Levene&apos;s Test)</p>
                  <p className="mt-1 font-mono">
                    F({assumptions.levene.df1}, {assumptions.levene.df2}) = {formatNum(assumptions.levene.fStat)}, p = {formatP(assumptions.levene.pValue)} —{' '}
                    <span className={assumptions.levene.equalVarianceAt05 ? 'text-accent-ink' : 'text-[#9A6820]'}>
                      {assumptions.levene.equalVarianceAt05 ? 'Equal variances assumption plausible' : 'Unequal variances detected (use Welch’s test)'}
                    </span>
                  </p>
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5E7EB] dark:border-gray-800 text-[#6B7280]">
                    <tr>
                      <th className="py-2 pr-3">Group</th>
                      <th className="py-2 pr-3">n</th>
                      <th className="py-2 pr-3">Skew</th>
                      <th className="py-2 pr-3">Ex. Kurt</th>
                      <th className="py-2 pr-3">Jarque-Bera</th>
                      <th className="py-2 pr-3">p</th>
                      <th className="py-2">Guidance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB] dark:divide-gray-800">
                    {assumptions.normality.map((g) => (
                      <tr key={g.name}>
                        <td className="py-2 pr-3 font-semibold">{g.name}</td>
                        <td className="py-2 pr-3 font-mono">{g.n}</td>
                        <td className="py-2 pr-3 font-mono">{formatNum(g.skewness)}</td>
                        <td className="py-2 pr-3 font-mono">{formatNum(g.excessKurtosis)}</td>
                        <td className="py-2 pr-3 font-mono">{formatNum(g.jarqueBera)}</td>
                        <td className="py-2 pr-3 font-mono font-semibold">{formatP(g.pValue)}</td>
                        <td className="py-2 text-[#6B7280]">{g.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )
      )}

      {/* TAB: APA REPORT & EXPORTS */}
      {tab === 'exports' && (
        <div className="mt-6 space-y-6">
          <div className="no-print grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <button type="button" onClick={handleExportExcel} className="flex flex-col items-start gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-5 text-left hover:border-line-hover">
              <div className="flex w-full items-center justify-between">
                <FileSpreadsheet className="h-5 w-5 text-accent-ink" />
                {!isLicensed && <Lock className="h-3.5 w-3.5 text-[#9A6820]" />}
              </div>
              <span className="text-sm font-semibold text-[#111827] dark:text-white">Export Excel (.xlsx)</span>
              <span className="text-[11px] text-[#6B7280]">Summary tables &amp; raw dataset sheets</span>
            </button>

            <button type="button" onClick={handleExportCsv} className="flex flex-col items-start gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-5 text-left hover:border-line-hover">
              <div className="flex w-full items-center justify-between">
                <Download className="h-5 w-5 text-accent-ink" />
                {!isLicensed && <Lock className="h-3.5 w-3.5 text-[#9A6820]" />}
              </div>
              <span className="text-sm font-semibold text-[#111827] dark:text-white">Export Summary CSV</span>
              <span className="text-[11px] text-[#6B7280]">All computed metrics &amp; APA lines</span>
            </button>

            <div className="flex flex-col items-start gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-5">
              <div className="flex w-full items-center justify-between">
                <Upload className="h-5 w-5 text-accent-ink" />
                {!isLicensed && <Lock className="h-3.5 w-3.5 text-[#9A6820]" />}
              </div>
              <span className="text-sm font-semibold text-[#111827] dark:text-white">JSON Backup / Restore</span>
              <div className="mt-1 flex gap-3 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    if (!isLicensed) {
                      requestUnlock('JSON backup requires Research Stats Pro.');
                      return;
                    }
                    triggerDownload(new Blob([JSON.stringify(saved, null, 2)], { type: 'application/json' }), 'research-stats-backup.json');
                  }}
                  className="font-semibold text-accent-ink hover:underline"
                >
                  Download
                </button>
                <label className="cursor-pointer font-semibold text-[#6B7280] dark:text-gray-300 hover:underline">
                  Restore
                  <input type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
                </label>
              </div>
            </div>

            <button
              type="button"
              disabled={busyHtml}
              onClick={handleDownloadLicensedHtml}
              className="flex flex-col items-start gap-1.5 rounded-lg border border-line-hover bg-[#F4F4F5]/55 dark:bg-[#27272A] p-5 text-left hover:border-line-hover disabled:opacity-60"
            >
              <div className="flex w-full items-center justify-between">
                <FileCode className="h-5 w-5 text-accent-ink" />
                {!isLicensed && <Lock className="h-3.5 w-3.5 text-[#9A6820]" />}
              </div>
              <span className="text-sm font-semibold text-[#111827] dark:text-white">
                {busyHtml ? 'Preparing Copy…' : 'Offline HTML Report'}
              </span>
              <span className="text-[11px] text-accent-ink dark:text-[#E4E4E7]">
                Watermarked APA report stamped with your email &amp; order ID
              </span>
            </button>
          </div>

          {/* Printable APA Preview */}
          <div className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-6 space-y-5">
            <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] dark:border-gray-800 pb-4">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#111827] dark:text-white">{saved.studyTitle}</h2>
                <p className="text-xs text-[#6B7280]">Printable APA-style statistical summary preview</p>
              </div>
              <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] dark:bg-accent-fill px-4 py-2 text-xs font-semibold text-white">
                <Printer className="h-3.5 w-3.5" />
                Print / Save PDF
              </button>
            </div>
            {summaryBlocks.map((b) => (
              <div key={b.heading} className="border-b border-[#E5E7EB] dark:border-gray-800 pb-4 last:border-b-0 break-inside-avoid">
                <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-white">{b.heading}</h3>
                <p className="text-[11px] text-[#6B7280]">{b.subtitle}</p>
                <div className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2 text-xs">
                  {b.rows.map((r) => (
                    <div key={r.label} className="flex justify-between border-b border-dashed border-[#E5E7EB] dark:border-gray-800 py-1">
                      <span className="text-[#6B7280] dark:text-gray-300">{r.label}</span>
                      <span className="font-mono font-semibold text-[#111827] dark:text-white">{r.value}</span>
                    </div>
                  ))}
                </div>
                {b.interpretation && (
                  <p className="mt-3 border-l-2 border-accent-ink bg-[#F1F8F7] dark:bg-[#27272A] px-3 py-2 text-xs leading-relaxed text-accent-ink dark:text-[#E4E4E7]">
                    {b.interpretation}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="no-print mt-8 flex items-center gap-1.5 text-[11px] text-[#6B7280]">
        <BarChart3 className="h-3.5 w-3.5" />
        All datasets and statistical computations run privately in your browser.
      </p>

      <AppCopilotDrawer
        appId="stats-pro"
        title="Biostats Copilot"
        subtitle="Test Selection · Verified p-values & APA Summaries"
        user={user}
        quickPrompts={[
          'Which statistical test fits my study design?',
          'Run a Welch t-test comparing two numeric groups',
          'Run a Chi-Square test on a 2x2 table',
        ]}
        getWorkspaceState={() => ({
          activeTab: tab,
          rowCount: activeRows.length,
          columns: parsedTable.headers,
        })}
        onRequestUnlock={(reason) => requestUnlock(reason)}
      />

      <SoftwareLicenseModal
        open={licenseModalOpen}
        onClose={() => setLicenseModalOpen(false)}
        user={user}
        onSignIn={onSignIn}
        productId={STATS_PRODUCT_ID}
        productTitle="Research Statistics Calculator Pro"
        packageName="Research Stats Pro"
        pricePhp={STATS_PRICE_PHP}
        reason={unlockReason}
        perks={[
          'Unlimited CSV/TSV rows (no 15-row trial cap)',
          'One-Way ANOVA with F-table & η² effect size',
          'Chi-Square Test of Independence & Cramér’s V',
          'Tie-corrected Mann-Whitney U, Jarque-Bera & Levene checks',
          'Excel (.xlsx), CSV, JSON backup & clean unwatermarked APA printouts',
          'Server-verified offline HTML report stamped with your email & order ID',
        ]}
      />
    </div>
  );
}
