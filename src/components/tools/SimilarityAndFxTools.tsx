import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Info, RefreshCw } from 'lucide-react';

const COMMON_CURRENCIES = ['PHP', 'USD', 'EUR', 'GBP', 'JPY', 'SGD', 'AUD', 'CAD', 'HKD', 'KRW', 'CNY', 'AED', 'SAR', 'MYR', 'THB', 'TWD'];

interface LiveFxPayload {
  base: string;
  rates: Record<string, number>;
  updatedAt: string;
  source: string;
  sourceUrl: string;
}

export function LiveCurrencyConverter() {
  const [amount, setAmount] = useState(1000);
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('PHP');
  const [useManual, setUseManual] = useState(false);
  const [manualRate, setManualRate] = useState(56);
  const [fxData, setFxData] = useState<LiveFxPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRates = (base: string) => {
    setLoading(true);
    setError(null);
    fetch(`/api/tools/currency-rates?base=${encodeURIComponent(base)}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Could not load live rates.');
        return d as LiveFxPayload;
      })
      .then((d) => setFxData(d))
      .catch((err) => {
        setFxData(null);
        setError(err instanceof Error ? err.message : 'Live rates unavailable.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchRates(fromCurrency);
  }, [fromCurrency]);

  const currencyList = useMemo(() => {
    const keys = fxData?.rates ? Object.keys(fxData.rates) : [];
    const merged = Array.from(new Set([...COMMON_CURRENCIES, ...keys]));
    return merged.sort((a, b) => {
      const ia = COMMON_CURRENCIES.indexOf(a);
      const ib = COMMON_CURRENCIES.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [fxData]);

  const liveRate = fxData?.rates?.[toCurrency];
  const activeRate = useManual ? manualRate : typeof liveRate === 'number' ? liveRate : null;
  const converted = activeRate !== null ? amount * activeRate : null;

  const swapCurrencies = () => {
    const nextFrom = toCurrency;
    const nextTo = fromCurrency;
    setFromCurrency(nextFrom);
    setToCurrency(nextTo);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-4">
          <label className="text-sm font-medium text-[#17243B] dark:text-white">Amount</label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm tabular-nums"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="text-sm font-medium text-[#17243B] dark:text-white">From</label>
          <select
            value={fromCurrency}
            onChange={(e) => setFromCurrency(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm"
          >
            {currencyList.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>
        <div className="flex justify-center sm:col-span-2">
          <button
            type="button"
            onClick={swapCurrencies}
            aria-label="Swap currencies"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E7EB] dark:border-slate-700 hover:border-[#147D78]"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>
        </div>
        <div className="sm:col-span-3">
          <label className="text-sm font-medium text-[#17243B] dark:text-white">To</label>
          <select
            value={toCurrency}
            onChange={(e) => setToCurrency(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm"
          >
            {currencyList.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <label className="flex cursor-pointer items-center gap-2 text-[#475467] dark:text-slate-300">
          <input
            type="checkbox"
            checked={useManual}
            onChange={(e) => setUseManual(e.target.checked)}
            className="accent-[#147D78]"
          />
          Use manual exchange rate override
        </label>
        {!useManual && (
          <button
            type="button"
            onClick={() => fetchRates(fromCurrency)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 font-medium text-[#147D78] hover:underline disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh live rate
          </button>
        )}
      </div>

      {useManual && (
        <div className="max-w-xs">
          <label className="text-xs font-medium text-[#667085]">1 {fromCurrency} = ? {toCurrency}</label>
          <input
            type="number"
            step={0.0001}
            value={manualRate}
            onChange={(e) => setManualRate(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm tabular-nums"
          />
        </div>
      )}

      {error && !useManual && (
        <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
      )}

      <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#FAF9F6] dark:bg-[#0E1522]">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-4">
          <span className="text-xs text-[#667085]">Converted Amount</span>
          <span className="font-mono text-2xl font-semibold text-[#17243B] dark:text-white tabular-nums">
            {converted !== null
              ? `${toCurrency} ${converted.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`
              : loading
                ? 'Loading…'
                : '—'}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs">
          <span className="text-[#667085]">Rate Used</span>
          <span className="font-mono text-[#17243B] dark:text-white tabular-nums">
            {activeRate !== null ? `1 ${fromCurrency} = ${activeRate.toFixed(6)} ${toCurrency}` : '—'}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs">
          <span className="text-[#667085]">Source</span>
          <span className="text-[#475467] dark:text-slate-300">
            {useManual ? (
              'Manual user-entered rate'
            ) : fxData ? (
              <>
                <a href={fxData.sourceUrl} target="_blank" rel="noreferrer" className="text-[#147D78] hover:underline">
                  {fxData.source}
                </a>{' '}
                · Updated {fxData.updatedAt}
              </>
            ) : (
              'Pending rate load'
            )}
          </span>
        </div>
      </div>
    </div>
  );
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

export function LocalSimilarityWorkspace() {
  const [textA, setTextA] = useState('');
  const [textB, setTextB] = useState('');

  const analysis = useMemo(() => {
    const wordsA = tokenize(textA);
    const wordsB = tokenize(textB);
    if (wordsA.length === 0 || wordsB.length === 0) return null;

    const setA = new Set(wordsA);
    const setB = new Set(wordsB);
    let intersectionCount = 0;
    for (const w of setA) {
      if (setB.has(w)) intersectionCount += 1;
    }
    const unionCount = new Set([...setA, ...setB]).size;
    const jaccardPct = unionCount > 0 ? (intersectionCount / unionCount) * 100 : 0;
    const containmentPct = setA.size > 0 ? (intersectionCount / setA.size) * 100 : 0;

    // 4-word exact matching phrase shingles
    const n = 4;
    const shinglesB = new Set<string>();
    for (let i = 0; i <= wordsB.length - n; i += 1) {
      shinglesB.add(wordsB.slice(i, i + n).join(' '));
    }
    const matchedPhrases = new Set<string>();
    for (let i = 0; i <= wordsA.length - n; i += 1) {
      const phrase = wordsA.slice(i, i + n).join(' ');
      if (shinglesB.has(phrase)) matchedPhrases.add(phrase);
    }

    return {
      wordsA: wordsA.length,
      wordsB: wordsB.length,
      sharedUniqueWords: intersectionCount,
      jaccardPct,
      containmentPct,
      matchedPhrases: Array.from(matchedPhrases).slice(0, 20),
    };
  }, [textA, textB]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 p-4 text-xs text-[#475467] dark:text-slate-300">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5E1A] dark:text-[#E9A84A]" />
          <p>
            <strong>Full-web / academic plagiarism screening is disabled</strong> until a licensed provider key (<code>PLAGIARISM_API_KEY</code> — Copyleaks, Copyscape, or Turnitin API) is configured. Below is a <strong>free, honest local Text-vs-Text Similarity Check</strong> that compares two passages you paste directly in your browser. It does not search the web.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="text-xs font-semibold text-[#17243B] dark:text-white">Document A (Source / Draft)</label>
          <textarea
            rows={8}
            value={textA}
            onChange={(e) => setTextA(e.target.value)}
            placeholder="Paste the first passage here…"
            className="mt-1.5 w-full rounded-xl border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] p-3 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-[#17243B] dark:text-white">Document B (Comparison Text)</label>
          <textarea
            rows={8}
            value={textB}
            onChange={(e) => setTextB(e.target.value)}
            placeholder="Paste the second passage here to measure overlap…"
            className="mt-1.5 w-full rounded-xl border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] p-3 text-sm"
          />
        </div>
      </div>

      {analysis && (
        <div className="space-y-4 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#FAF9F6] dark:bg-[#0E1522] p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-[#667085]">Vocabulary Overlap (Jaccard)</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#17243B] dark:text-white tabular-nums">
                {analysis.jaccardPct.toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-xs text-[#667085]">Doc A Words Found in Doc B</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#147D78] tabular-nums">
                {analysis.containmentPct.toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-xs text-[#667085]">Shared 4-Word Phrases</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#17243B] dark:text-white tabular-nums">
                {analysis.matchedPhrases.length}
              </p>
            </div>
          </div>

          <p className="text-xs text-[#667085] tabular-nums">
            Doc A: {analysis.wordsA} words · Doc B: {analysis.wordsB} words · Shared unique words: {analysis.sharedUniqueWords}
          </p>

          {analysis.matchedPhrases.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-[#17243B] dark:text-white">Exact Matching 4-Word Phrases</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {analysis.matchedPhrases.map((phrase) => (
                  <span key={phrase} className="rounded bg-amber-100/80 dark:bg-amber-900/40 px-2.5 py-1 text-xs text-[#17243B] dark:text-amber-100">
                    “{phrase}”
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
