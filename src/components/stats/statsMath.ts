// Pure TypeScript statistical computation engine.
// Uses Lanczos log-gamma, regularized incomplete gamma, and regularized incomplete beta
// for accurate textbook p-values and exact critical t values.

const EPS = 1e-12;
const FPMIN = 1e-30;
const MAX_ITER = 200;

export function logGamma(z: number): number {
  const p = [
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const zz = z - 1;
  let x = 0.99999999999980993;
  for (let i = 0; i < p.length; i++) {
    x += p[i] / (zz + i + 1);
  }
  const t = zz + p.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (zz + 0.5) * Math.log(t) - t + Math.log(x);
}

function gammaincSeries(a: number, x: number): number {
  const gln = logGamma(a);
  if (x <= 0) return 0;
  let ap = a;
  let sum = 1 / a;
  let del = sum;
  for (let n = 1; n <= MAX_ITER; n++) {
    ap += 1;
    del *= x / ap;
    sum += del;
    if (Math.abs(del) < Math.abs(sum) * EPS) {
      return sum * Math.exp(-x + a * Math.log(x) - gln);
    }
  }
  return sum * Math.exp(-x + a * Math.log(x) - gln);
}

function gammaincCF(a: number, x: number): number {
  const gln = logGamma(a);
  let b = x + 1 - a;
  let c = 1 / FPMIN;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i <= MAX_ITER; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = b + an / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return Math.exp(-x + a * Math.log(x) - gln) * h;
}

export function gammaincQ(a: number, x: number): number {
  if (x <= 0) return 1;
  if (a <= 0) return 0;
  if (x < a + 1) return Math.max(0, Math.min(1, 1 - gammaincSeries(a, x)));
  return Math.max(0, Math.min(1, gammaincCF(a, x)));
}

export function gammaincP(a: number, x: number): number {
  if (x <= 0) return 0;
  if (a <= 0) return 1;
  if (x < a + 1) return Math.max(0, Math.min(1, gammaincSeries(a, x)));
  return Math.max(0, Math.min(1, 1 - gammaincCF(a, x)));
}

function betacf(x: number, a: number, b: number): number {
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAX_ITER; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

export function betai(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x),
  );
  if (x < (a + 1) / (a + b + 2)) {
    return Math.max(0, Math.min(1, (bt * betacf(x, a, b)) / a));
  }
  return Math.max(0, Math.min(1, 1 - (bt * betacf(1 - x, b, a)) / b));
}

export function normalCdf(z: number): number {
  const p = gammaincP(0.5, (z * z) / 2);
  return z >= 0 ? 0.5 * (1 + p) : 0.5 * (1 - p);
}

export function normalPValueTwoTailed(z: number): number {
  return Math.max(0, Math.min(1, 2 * (1 - normalCdf(Math.abs(z)))));
}

export function tPValueTwoTailed(t: number, df: number): number {
  if (!Number.isFinite(t) || !Number.isFinite(df) || df <= 0) return NaN;
  const x = df / (df + t * t);
  return Math.max(0, Math.min(1, betai(x, df / 2, 0.5)));
}

export function tCriticalTwoTailed(df: number, alpha = 0.05): number {
  if (!Number.isFinite(df) || df <= 0) return 1.95996;
  let lo = 0;
  let hi = 200;
  for (let i = 0; i < 64; i++) {
    const mid = (lo + hi) / 2;
    const p = tPValueTwoTailed(mid, df);
    if (p > alpha) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export function fPValue(f: number, df1: number, df2: number): number {
  if (!Number.isFinite(f) || f < 0 || df1 <= 0 || df2 <= 0) return NaN;
  if (f === 0) return 1;
  const x = df2 / (df2 + df1 * f);
  return Math.max(0, Math.min(1, betai(x, df2 / 2, df1 / 2)));
}

export function chiSquarePValue(chiSq: number, df: number): number {
  if (!Number.isFinite(chiSq) || chiSq < 0 || df <= 0) return NaN;
  return gammaincQ(df / 2, chiSq / 2);
}

export function formatP(p: number): string {
  if (!Number.isFinite(p)) return '—';
  if (p < 0.0001) return '< .0001';
  if (p < 0.001) return '< .001';
  return p.toFixed(4);
}

export function formatNum(n: number, digits = 3): string {
  if (!Number.isFinite(n)) return '—';
  return n.toFixed(digits);
}

export function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return NaN;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const next = sorted[base + 1];
  return next !== undefined ? sorted[base] + rest * (next - sorted[base]) : sorted[base];
}

export function parseNumberList(input: string): number[] {
  return input
    .split(/[\s,;|\t]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s) => Number(s))
    .filter((n) => Number.isFinite(n));
}

export interface CsvTable {
  headers: string[];
  rows: string[][];
}

export function parseCsvText(raw: string): CsvTable {
  const lines = raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };

  const delimiter = lines[0].includes('\t') ? '\t' : lines[0].includes(';') ? ';' : ',';
  const splitLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const firstRow = splitLine(lines[0]);
  const hasHeader = firstRow.some((cell) => cell !== '' && !Number.isFinite(Number(cell)));
  const headers = hasHeader ? firstRow : firstRow.map((_, idx) => `Col_${idx + 1}`);
  const rows = (hasHeader ? lines.slice(1) : lines).map((l) => splitLine(l));
  return { headers, rows };
}

export interface DescriptiveResult {
  n: number;
  mean: number;
  median: number;
  modes: number[];
  variance: number;
  sd: number;
  se: number;
  min: number;
  max: number;
  range: number;
  q1: number;
  q3: number;
  iqr: number;
  skewness: number;
  excessKurtosis: number;
  ci95Low: number;
  ci95High: number;
}

export function computeDescriptive(values: number[], alpha = 0.05): DescriptiveResult | null {
  const clean = values.filter((n) => Number.isFinite(n));
  const n = clean.length;
  if (n < 1) return null;
  const sorted = [...clean].sort((a, b) => a - b);
  const mean = clean.reduce((s, x) => s + x, 0) / n;
  const median = quantile(sorted, 0.5);
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;
  const min = sorted[0];
  const max = sorted[n - 1];
  const range = max - min;

  const freq = new Map<number, number>();
  let maxFreq = 0;
  for (const v of clean) {
    const rounded = Number(v.toFixed(6));
    const count = (freq.get(rounded) || 0) + 1;
    freq.set(rounded, count);
    if (count > maxFreq) maxFreq = count;
  }
  const modes = maxFreq > 1 ? Array.from(freq.entries()).filter(([, c]) => c === maxFreq).map(([v]) => v).sort((a, b) => a - b) : [];

  const sumSq = clean.reduce((s, x) => s + (x - mean) ** 2, 0);
  const variance = n > 1 ? sumSq / (n - 1) : 0;
  const sd = Math.sqrt(variance);
  const se = n > 1 ? sd / Math.sqrt(n) : 0;

  let skewness = NaN;
  if (n >= 3 && sd > 0) {
    const m3 = clean.reduce((s, x) => s + ((x - mean) / sd) ** 3, 0);
    skewness = (n / ((n - 1) * (n - 2))) * m3;
  }

  let excessKurtosis = NaN;
  if (n >= 4 && sd > 0) {
    const m4 = clean.reduce((s, x) => s + ((x - mean) / sd) ** 4, 0);
    excessKurtosis =
      ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * m4 -
      (3 * (n - 1) ** 2) / ((n - 2) * (n - 3));
  }

  const tCrit = n > 1 ? tCriticalTwoTailed(n - 1, alpha) : 0;
  const ci95Low = mean - tCrit * se;
  const ci95High = mean + tCrit * se;

  return { n, mean, median, modes, variance, sd, se, min, max, range, q1, q3, iqr, skewness, excessKurtosis, ci95Low, ci95High };
}

export interface RegressionResult {
  n: number;
  meanX: number;
  meanY: number;
  sdX: number;
  sdY: number;
  r: number;
  rSquared: number;
  slope: number;
  intercept: number;
  seSlope: number;
  tStat: number;
  df: number;
  pValue: number;
  equation: string;
}

export function computeCorrelationRegression(x: number[], y: number[]): RegressionResult | null {
  const n = Math.min(x.length, y.length);
  if (n < 3) return null;
  const xs = x.slice(0, n);
  const ys = y.slice(0, n);
  const meanX = xs.reduce((s, v) => s + v, 0) / n;
  const meanY = ys.reduce((s, v) => s + v, 0) / n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  if (sxx <= 0 || syy <= 0) return null;
  const sdX = Math.sqrt(sxx / (n - 1));
  const sdY = Math.sqrt(syy / (n - 1));
  const r = Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)));
  const rSquared = r * r;
  const slope = sxy / sxx;
  const intercept = meanY - slope * meanX;
  const df = n - 2;
  const sse = Math.max(0, syy - slope * sxy);
  const mse = sse / df;
  const seSlope = Math.sqrt(mse / sxx);
  const tStat = seSlope > 0 ? slope / seSlope : r >= 0 ? Infinity : -Infinity;
  const pValue = Number.isFinite(tStat) ? tPValueTwoTailed(tStat, df) : 0;
  const sign = intercept >= 0 ? '+' : '−';
  const equation = `ŷ = ${slope.toFixed(3)}x ${sign} ${Math.abs(intercept).toFixed(3)}`;
  return { n, meanX, meanY, sdX, sdY, r, rSquared, slope, intercept, seSlope, tStat, df, pValue, equation };
}

export interface WelchTResult {
  n1: number;
  n2: number;
  mean1: number;
  mean2: number;
  sd1: number;
  sd2: number;
  diff: number;
  se: number;
  tStat: number;
  df: number;
  pValue: number;
  cohensD: number;
  ciLow: number;
  ciHigh: number;
}

export function computeWelchTTest(g1: number[], g2: number[], alpha = 0.05): WelchTResult | null {
  const n1 = g1.length;
  const n2 = g2.length;
  if (n1 < 2 || n2 < 2) return null;
  const mean1 = g1.reduce((s, v) => s + v, 0) / n1;
  const mean2 = g2.reduce((s, v) => s + v, 0) / n2;
  const v1 = g1.reduce((s, v) => s + (v - mean1) ** 2, 0) / (n1 - 1);
  const v2 = g2.reduce((s, v) => s + (v - mean2) ** 2, 0) / (n2 - 1);
  const sd1 = Math.sqrt(v1);
  const sd2 = Math.sqrt(v2);
  const diff = mean1 - mean2;
  const v1n = v1 / n1;
  const v2n = v2 / n2;
  const se = Math.sqrt(v1n + v2n);
  if (se === 0) {
    return { n1, n2, mean1, mean2, sd1, sd2, diff, se: 0, tStat: 0, df: n1 + n2 - 2, pValue: 1, cohensD: 0, ciLow: 0, ciHigh: 0 };
  }
  const df = (v1n + v2n) ** 2 / ((v1n * v1n) / (n1 - 1) + (v2n * v2n) / (n2 - 1));
  const tStat = diff / se;
  const pValue = tPValueTwoTailed(tStat, df);
  const pooledSd = Math.sqrt(((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2));
  const cohensD = pooledSd > 0 ? diff / pooledSd : 0;
  const tCrit = tCriticalTwoTailed(df, alpha);
  return {
    n1,
    n2,
    mean1,
    mean2,
    sd1,
    sd2,
    diff,
    se,
    tStat,
    df,
    pValue,
    cohensD,
    ciLow: diff - tCrit * se,
    ciHigh: diff + tCrit * se,
  };
}

export interface AnovaGroupSummary {
  name: string;
  n: number;
  mean: number;
  sd: number;
}

export interface AnovaResult {
  groups: AnovaGroupSummary[];
  k: number;
  totalN: number;
  grandMean: number;
  dfBetween: number;
  dfWithin: number;
  ssBetween: number;
  ssWithin: number;
  ssTotal: number;
  msBetween: number;
  msWithin: number;
  fStat: number;
  pValue: number;
  etaSquared: number;
}

export function computeOneWayAnova(groups: Array<{ name: string; values: number[] }>): AnovaResult | null {
  const valid = groups.filter((g) => g.values.length >= 2);
  if (valid.length < 2) return null;
  const k = valid.length;
  const totalN = valid.reduce((s, g) => s + g.values.length, 0);
  if (totalN <= k) return null;
  const grandMean = valid.reduce((s, g) => s + g.values.reduce((a, b) => a + b, 0), 0) / totalN;

  let ssBetween = 0;
  let ssWithin = 0;
  const summaries: AnovaGroupSummary[] = valid.map((g) => {
    const n = g.values.length;
    const mean = g.values.reduce((a, b) => a + b, 0) / n;
    const ss = g.values.reduce((a, b) => a + (b - mean) ** 2, 0);
    ssBetween += n * (mean - grandMean) ** 2;
    ssWithin += ss;
    return { name: g.name, n, mean, sd: Math.sqrt(ss / (n - 1)) };
  });

  const ssTotal = ssBetween + ssWithin;
  const dfBetween = k - 1;
  const dfWithin = totalN - k;
  const msBetween = ssBetween / dfBetween;
  const msWithin = ssWithin / dfWithin;
  const fStat = msWithin > 0 ? msBetween / msWithin : 0;
  const pValue = msWithin > 0 ? fPValue(fStat, dfBetween, dfWithin) : 1;
  const etaSquared = ssTotal > 0 ? ssBetween / ssTotal : 0;

  return { groups: summaries, k, totalN, grandMean, dfBetween, dfWithin, ssBetween, ssWithin, ssTotal, msBetween, msWithin, fStat, pValue, etaSquared };
}

export interface ChiSquareResult {
  rowLabels: string[];
  colLabels: string[];
  observed: number[][];
  expected: number[][];
  rowTotals: number[];
  colTotals: number[];
  grandTotal: number;
  chiSquare: number;
  df: number;
  pValue: number;
  cramersV: number;
  minExpected: number;
  lowExpectedCells: number;
}

export function computeChiSquareIndependence(
  rowLabels: string[],
  colLabels: string[],
  observed: number[][],
): ChiSquareResult | null {
  const r = observed.length;
  const c = observed[0]?.length || 0;
  if (r < 2 || c < 2) return null;
  if (observed.some((row) => row.length !== c || row.some((v) => !Number.isFinite(v) || v < 0))) return null;

  const rowTotals = observed.map((row) => row.reduce((s, v) => s + v, 0));
  const colTotals = Array.from({ length: c }, (_, j) => observed.reduce((s, row) => s + row[j], 0));
  const grandTotal = rowTotals.reduce((s, v) => s + v, 0);
  if (grandTotal <= 0 || rowTotals.some((t) => t === 0) || colTotals.some((t) => t === 0)) return null;

  const expected: number[][] = [];
  let chiSquare = 0;
  let minExpected = Infinity;
  let lowExpectedCells = 0;

  for (let i = 0; i < r; i++) {
    const expRow: number[] = [];
    for (let j = 0; j < c; j++) {
      const exp = (rowTotals[i] * colTotals[j]) / grandTotal;
      expRow.push(exp);
      if (exp < minExpected) minExpected = exp;
      if (exp < 5) lowExpectedCells++;
      chiSquare += ((observed[i][j] - exp) ** 2) / exp;
    }
    expected.push(expRow);
  }

  const df = (r - 1) * (c - 1);
  const pValue = chiSquarePValue(chiSquare, df);
  const cramersV = Math.sqrt(chiSquare / (grandTotal * Math.min(r - 1, c - 1)));
  return { rowLabels, colLabels, observed, expected, rowTotals, colTotals, grandTotal, chiSquare, df, pValue, cramersV, minExpected, lowExpectedCells };
}

export interface MannWhitneyResult {
  n1: number;
  n2: number;
  rankSum1: number;
  rankSum2: number;
  median1: number;
  median2: number;
  u1: number;
  u2: number;
  uStat: number;
  zStat: number;
  pValue: number;
  rankBiserialR: number;
}

export function computeMannWhitneyU(g1: number[], g2: number[]): MannWhitneyResult | null {
  const n1 = g1.length;
  const n2 = g2.length;
  if (n1 < 2 || n2 < 2) return null;
  const combined = [
    ...g1.map((value) => ({ value, group: 1 })),
    ...g2.map((value) => ({ value, group: 2 })),
  ].sort((a, b) => a.value - b.value);

  const N = n1 + n2;
  let rankSum1 = 0;
  let rankSum2 = 0;
  let tieCorrection = 0;

  let i = 0;
  while (i < N) {
    let j = i;
    while (j + 1 < N && combined[j + 1].value === combined[i].value) j++;
    const avgRank = (i + j) / 2 + 1;
    const t = j - i + 1;
    if (t > 1) tieCorrection += t ** 3 - t;
    for (let k = i; k <= j; k++) {
      if (combined[k].group === 1) rankSum1 += avgRank;
      else rankSum2 += avgRank;
    }
    i = j + 1;
  }

  const u1 = rankSum1 - (n1 * (n1 + 1)) / 2;
  const u2 = rankSum2 - (n2 * (n2 + 1)) / 2;
  const uStat = Math.min(u1, u2);
  const meanU = (n1 * n2) / 2;
  const varTerm = (N ** 3 - N - tieCorrection) / (N * (N - 1));
  const sdU = Math.sqrt(Math.max(0, (n1 * n2 * varTerm) / 12));
  const zStat = sdU > 0 ? (u1 - meanU) / sdU : 0;
  const pValue = normalPValueTwoTailed(zStat);
  const rankBiserialR = 1 - (2 * u1) / (n1 * n2);

  return {
    n1,
    n2,
    rankSum1,
    rankSum2,
    median1: quantile([...g1].sort((a, b) => a - b), 0.5),
    median2: quantile([...g2].sort((a, b) => a - b), 0.5),
    u1,
    u2,
    uStat,
    zStat,
    pValue,
    rankBiserialR,
  };
}

export interface NormalityGroupCheck {
  name: string;
  n: number;
  skewness: number;
  excessKurtosis: number;
  jarqueBera: number;
  pValue: number;
  normalAt05: boolean;
  note: string;
}

export interface AssumptionsResult {
  normality: NormalityGroupCheck[];
  levene: {
    fStat: number;
    df1: number;
    df2: number;
    pValue: number;
    equalVarianceAt05: boolean;
  } | null;
}

export function computeAssumptions(groups: Array<{ name: string; values: number[] }>): AssumptionsResult {
  const normality: NormalityGroupCheck[] = groups
    .filter((g) => g.values.length >= 4)
    .map((g) => {
      const n = g.values.length;
      const mean = g.values.reduce((s, v) => s + v, 0) / n;
      const m2 = g.values.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
      const m3 = g.values.reduce((s, v) => s + (v - mean) ** 3, 0) / n;
      const m4 = g.values.reduce((s, v) => s + (v - mean) ** 4, 0) / n;
      const skew = m2 > 0 ? m3 / m2 ** 1.5 : 0;
      const exKurt = m2 > 0 ? m4 / (m2 * m2) - 3 : 0;
      const jb = (n / 6) * (skew * skew + (exKurt * exKurt) / 4);
      const pValue = chiSquarePValue(jb, 2);
      const normalAt05 = pValue >= 0.05;
      const note =
        n < 20
          ? 'Small sample (n < 20): Jarque-Bera has low power; inspect histogram / consider Mann-Whitney U.'
          : normalAt05
            ? 'No strong evidence against normality (p ≥ .05).'
            : 'Significant departure from normality (p < .05); consider nonparametric test.';
      return { name: g.name, n, skewness: skew, excessKurtosis: exKurt, jarqueBera: jb, pValue, normalAt05, note };
    });

  // Brown-Forsythe (median-centered Levene's test)
  const validGroups = groups.filter((g) => g.values.length >= 2);
  let levene: AssumptionsResult['levene'] = null;
  if (validGroups.length >= 2) {
    const absDevs = validGroups.map((g) => {
      const med = quantile([...g.values].sort((a, b) => a - b), 0.5);
      return { name: g.name, values: g.values.map((v) => Math.abs(v - med)) };
    });
    const res = computeOneWayAnova(absDevs);
    if (res) {
      levene = {
        fStat: res.fStat,
        df1: res.dfBetween,
        df2: res.dfWithin,
        pValue: res.pValue,
        equalVarianceAt05: res.pValue >= 0.05,
      };
    }
  }

  return { normality, levene };
}

export const SAMPLE_DATASET_CSV = `group,score,hours_studied
Control,72,4.5
Control,68,3.8
Control,74,5.0
Control,70,4.2
Control,76,5.4
Intervention,84,6.2
Intervention,88,7.0
Intervention,81,5.9
Intervention,90,7.4
Intervention,85,6.6
Coaching,79,5.5
Coaching,82,6.1
Coaching,77,5.2
Coaching,83,6.3
Coaching,80,5.8`;

export const SAMPLE_CONTINGENCY_CSV = `Group,Improved,No Change,Worsened
Control,14,18,8
Treatment,29,9,2`;
