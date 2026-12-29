import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileSearch,
  Info,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

type IntegrityMode = 'both' | 'plagiarism' | 'ai';

interface IntegrityStatus {
  serperConfigured: boolean;
  geminiConfigured: boolean;
  activeIndexes: string[];
  scopeDisclaimer: string;
}

interface AgentTraceStep {
  step: number;
  tool: string;
  status: 'ok' | 'skipped' | 'error';
  summary: string;
  durationMs: number;
}

interface SourceMatch {
  id: string;
  sourceType: 'web' | 'crossref' | 'arxiv' | 'wikipedia' | 'reference_text';
  title: string;
  url: string;
  authors?: string;
  year?: number | string;
  doi?: string;
  excerpt: string;
  similarityPct: number;
  jaccardPct: number;
  matchedPhrases: string[];
}

interface StylometricSignal {
  metric: string;
  value: string;
  interpretation: 'human-typical' | 'mixed' | 'ai-leaning';
  detail: string;
  weightPoints: number;
}

interface FlaggedSentence {
  index: number;
  text: string;
  signalLevel: 'low' | 'moderate' | 'elevated';
  reasons: string[];
}

interface StylometryReport {
  wordCount: number;
  sentenceCount: number;
  paragraphCount: number;
  avgSentenceLength: number;
  sentenceLengthStdDev: number;
  burstiness: number;
  mattr: number;
  trigramRepetitionPct: number;
  aiClicheDensityPer100: number;
  aiClicheMatches: Array<{ phrase: string; count: number }>;
  stylometricIndex: number | null;
  likelihoodBand: 'insufficient_text' | 'low' | 'moderate' | 'elevated';
  signalBreakdown: StylometricSignal[];
  flaggedSentences: FlaggedSentence[];
  caveats: string[];
}

interface IntegrityCheckReport {
  mode: IntegrityMode;
  checkedAt: string;
  wordCount: number;
  skillsLoaded: string[];
  trace: AgentTraceStep[];
  plagiarism: {
    enabled: boolean;
    fullWebSearchEnabled: boolean;
    verifiedPhraseCoveragePct: number;
    highestSourceSimilarityPct: number;
    queriesUsed: string[];
    sourcesChecked: string[];
    matches: SourceMatch[];
    referenceComparison: {
      wordsA: number;
      wordsB: number;
      sharedUniqueWords: number;
      jaccardPct: number;
      containmentPct: number;
      phraseOverlapPct: number;
      matchedPhrases: string[];
    } | null;
    scopeNote: string;
  } | null;
  aiContent: StylometryReport | null;
  synthesis: {
    executiveSummary: string;
    plagiarismAssessment: string;
    aiStyleAssessment: string;
    actionableRecommendations: string[];
    synthesisMode: 'gemini_agent' | 'deterministic_fallback';
  };
  usage: {
    estimatedInputTokens: number;
    estimatedOutputTokens: number;
    estimatedCostPhp: number;
    geminiUsed: boolean;
    fallbackReason?: string;
  };
}

const SAMPLE_AI_STYLE = `In today's rapidly evolving landscape of digital healthcare, artificial intelligence plays a pivotal role in transforming clinical decision-making. Furthermore, it is important to note that automated diagnostic workflows underscore the importance of robust frameworks and seamless integration across hospital departments.

Moreover, navigating the complexities of modern patient records requires a multifaceted approach that fosters a sense of trust among practitioners. In conclusion, harnessing the power of these cutting-edge systems serves as a testament to how technology can pave the way for better outcomes.`;

const SAMPLE_ACADEMIC_QUOTE = `Attention Is All You Need introduced the Transformer, a model architecture eschewing recurrence and instead relying entirely on an attention mechanism to draw global dependencies between input and output. In our local clinic pilot in Cebu, we noticed smaller models actually ran faster on older laptops—though radiologists still double-checked edge cases by hand.`;

function sourceTypeBadge(type: SourceMatch['sourceType']) {
  switch (type) {
    case 'web':
      return { label: 'Web Match', cls: 'bg-indigo-100 text-indigo-900 dark:bg-indigo-900/40 dark:text-indigo-200' };
    case 'crossref':
      return { label: 'Crossref', cls: 'bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-200' };
    case 'arxiv':
      return { label: 'arXiv', cls: 'bg-purple-100 text-purple-900 dark:bg-purple-900/40 dark:text-purple-200' };
    case 'wikipedia':
      return { label: 'Wikipedia', cls: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200' };
    case 'reference_text':
      return { label: 'Comparison Doc', cls: 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200' };
  }
}

function bandBadge(band: StylometryReport['likelihoodBand']) {
  switch (band) {
    case 'elevated':
      return {
        label: 'Elevated AI-Style Signals',
        cls: 'bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200 border-rose-200 dark:border-rose-800',
      };
    case 'moderate':
      return {
        label: 'Moderate / Mixed Signals',
        cls: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200 border-amber-200 dark:border-amber-800',
      };
    case 'low':
      return {
        label: 'Low AI-Style Signals',
        cls: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800',
      };
    default:
      return {
        label: 'Too Short to Score (<45 words)',
        cls: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
      };
  }
}

export function IntegrityCheckerWorkspace({
  defaultMode = 'both',
}: {
  defaultMode?: IntegrityMode;
}) {
  const [mode, setMode] = useState<IntegrityMode>(defaultMode);
  const [text, setText] = useState('');
  const [referenceText, setReferenceText] = useState('');
  const [showReferenceBox, setShowReferenceBox] = useState(defaultMode === 'plagiarism');
  const [includeOpenSources, setIncludeOpenSources] = useState(true);
  const [includeAiReview, setIncludeAiReview] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<IntegrityCheckReport | null>(null);
  const [status, setStatus] = useState<IntegrityStatus | null>(null);
  const [showTrace, setShowTrace] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/agents/integrity-check/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: IntegrityStatus | null) => {
        if (active && data) setStatus(data);
      })
      .catch(() => {
        // Fallback to conservative open-index-only disclaimer if status endpoint unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  const serperLive = Boolean(status?.serperConfigured);

  const liveCounts = useMemo(() => {
    const trimmed = text.trim();
    if (!trimmed) return { words: 0, chars: 0 };
    return {
      words: trimmed.split(/\s+/).filter(Boolean).length,
      chars: trimmed.length,
    };
  }, [text]);

  const runCheck = async () => {
    setError(null);
    if (text.trim().length < 15) {
      setError('Please paste at least 15 characters of text to analyze (45+ words recommended for AI stylometry).');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/agents/integrity-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text.trim(),
          mode,
          referenceText: showReferenceBox && referenceText.trim() ? referenceText.trim() : undefined,
          includeOpenSources,
          includeAiReview,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to run Integrity Checker Agent right now.');
      }
      setReport(data.report as IntegrityCheckReport);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error reaching Integrity Checker Agent.');
    } finally {
      setBusy(false);
    }
  };

  const copySummaryReport = async () => {
    if (!report) return;
    const lines: string[] = [
      `The Idea Shelf — Integrity Checker Agent Report (${new Date(report.checkedAt).toLocaleString()})`,
      `Mode: ${report.mode} | Words: ${report.wordCount} | Synthesis: ${report.synthesis.synthesisMode}`,
      '',
      `Executive Summary: ${report.synthesis.executiveSummary}`,
    ];
    if (report.plagiarism) {
      lines.push(
        '',
        `Plagiarism Screening: ${report.plagiarism.verifiedPhraseCoveragePct}% exact-phrase coverage across ${report.plagiarism.matches.length} matched source(s).`,
        `Scope: ${report.plagiarism.scopeNote}`,
        `Assessment: ${report.synthesis.plagiarismAssessment}`,
      );
      for (const m of report.plagiarism.matches.slice(0, 5)) {
        lines.push(`  - [${m.sourceType}] ${m.title} (${m.similarityPct}%)${m.url ? ` — ${m.url}` : ''}`);
      }
    }
    if (report.aiContent) {
      lines.push(
        '',
        `AI Stylometry: ${report.aiContent.stylometricIndex ?? 'N/A'}/100 (${report.aiContent.likelihoodBand}) | Burstiness: ${report.aiContent.burstiness} | MATTR-50: ${report.aiContent.mattr}`,
        `Assessment: ${report.synthesis.aiStyleAssessment}`,
      );
    }
    if (report.synthesis.actionableRecommendations.length > 0) {
      lines.push('', 'Recommendations:');
      for (const r of report.synthesis.actionableRecommendations) {
        lines.push(`  • ${r}`);
      }
    }
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Honesty & Active Source Scope Disclaimer Banner */}
      <div
        className={`rounded-xl border p-4 text-xs ${
          serperLive
            ? 'border-teal-200/80 bg-teal-50/70 text-[#344054] dark:border-teal-900/60 dark:bg-teal-950/25 dark:text-slate-300'
            : 'border-amber-200 bg-amber-50/80 text-[#475467] dark:border-amber-900/60 dark:bg-amber-950/25 dark:text-slate-200'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {serperLive ? (
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78] dark:text-teal-400" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5E1A] dark:text-amber-400" />
          )}
          <div className="space-y-1">
            {serperLive ? (
              <p>
                <strong>Hybrid Integrity Checker Agent (Live Web + Open Academic Indexes):</strong> Plagiarism checks query{' '}
                <strong>Google Web Search (Serper.dev)</strong>, <strong>Crossref</strong>, <strong>arXiv</strong>, and{' '}
                <strong>Wikipedia</strong> (plus optional Document B comparison) and compute verified n-gram overlap. Does not access paywalled journals or Turnitin student repositories.
              </p>
            ) : (
              <p>
                <strong>Scope Disclaimer — Open Academic &amp; Knowledge Indexes Only:</strong> Currently, plagiarism screening searches{' '}
                <strong>Crossref</strong>, <strong>arXiv</strong>, and <strong>Wikipedia</strong> only (plus any Document B comparison text you paste below). It does{' '}
                <strong>not</strong> yet scan the entire public web, paywalled publisher full text, or private institutional repositories (such as Turnitin).
              </p>
            )}
            <p className="text-[11px] opacity-90">
              AI content checks compute verifiable stylometric signals (burstiness, MATTR-50, stock phrase density) + optional Gemini forensic review and are{' '}
              <strong>probabilistic indicators, never definitive proof of authorship</strong>.
            </p>
          </div>
        </div>
      </div>

      {/* Mode Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] p-1 dark:border-slate-800 dark:bg-[#0E1522]">
          {(
            [
              { id: 'both', label: 'Combined (Plagiarism + AI)' },
              { id: 'plagiarism', label: 'Plagiarism Check' },
              { id: 'ai', label: 'AI Content Check' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === tab.id
                  ? 'bg-[#17243B] text-white dark:bg-teal-600'
                  : 'text-[#475467] hover:text-[#17243B] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#667085]">Try sample:</span>
          <button
            type="button"
            onClick={() => {
              setText(SAMPLE_ACADEMIC_QUOTE);
              setMode('both');
            }}
            className="rounded-lg border border-[#D0D5DD] px-2.5 py-1 font-medium text-[#344054] hover:bg-[#F3F4F8] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Academic Excerpt
          </button>
          <button
            type="button"
            onClick={() => {
              setText(SAMPLE_AI_STYLE);
              setMode('both');
            }}
            className="rounded-lg border border-[#D0D5DD] px-2.5 py-1 font-medium text-[#344054] hover:bg-[#F3F4F8] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            AI-Style Prose
          </button>
        </div>
      </div>

      {/* Main Submission Textarea */}
      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="integrity-source-text" className="text-xs font-semibold text-[#17243B] dark:text-white">
            Submitted Text / Draft
          </label>
          <span className="text-xs text-[#667085] tabular-nums">
            {liveCounts.words} words · {liveCounts.chars.toLocaleString()} / 20,000 chars
          </span>
        </div>
        <textarea
          id="integrity-source-text"
          rows={9}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste an essay, thesis excerpt, blog post, or draft here (45+ words recommended for AI stylometry)…"
          className="mt-1.5 w-full rounded-xl border border-[#D0D5DD] bg-white p-3.5 text-sm leading-relaxed text-[#17243B] focus:border-[#147D78] focus:outline-none dark:border-slate-700 dark:bg-[#0E1522] dark:text-slate-100"
        />
      </div>

      {/* Options & Optional Document B */}
      <div className="space-y-3 rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] p-4 dark:border-slate-800 dark:bg-[#0E1522]">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#344054] dark:text-slate-300">
          {mode !== 'ai' && (
            <>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={includeOpenSources}
                  onChange={(e) => setIncludeOpenSources(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-[#147D78]"
                />
                <span>
                  {serperLive
                    ? 'Search live Google web (Serper.dev) + Crossref, arXiv & Wikipedia'
                    : 'Search open indexes only (Crossref, arXiv & Wikipedia)'}
                </span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={showReferenceBox}
                  onChange={(e) => setShowReferenceBox(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-[#147D78]"
                />
                <span>Compare against a second document (Document B)</span>
              </label>
            </>
          )}
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={includeAiReview}
              onChange={(e) => setIncludeAiReview(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-[#147D78]"
            />
            <span>Include Gemini forensic synthesis (auto-falls back if key unset)</span>
          </label>
        </div>

        {mode !== 'ai' && showReferenceBox && (
          <div className="pt-2">
            <label htmlFor="integrity-ref-text" className="text-xs font-semibold text-[#17243B] dark:text-white">
              Document B — Reference / Comparison Text (optional)
            </label>
            <textarea
              id="integrity-ref-text"
              rows={5}
              value={referenceText}
              onChange={(e) => setReferenceText(e.target.value)}
              placeholder="Paste a source article or second draft here to measure direct overlap…"
              className="mt-1.5 w-full rounded-xl border border-[#D0D5DD] bg-white p-3 text-sm dark:border-slate-700 dark:bg-[#131C2D] dark:text-slate-100"
            />
          </div>
        )}
      </div>

      {/* Action Button & Error */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={runCheck}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-[#17243B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1f3150] disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bot className="h-4 w-4" />}
          {busy ? 'Running Integrity Checker Agent…' : 'Run Integrity Checker Agent'}
        </button>

        {report && (
          <button
            type="button"
            onClick={copySummaryReport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D0D5DD] px-3.5 py-2 text-xs font-semibold text-[#344054] hover:bg-[#F3F4F8] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Copy className="h-3.5 w-3.5" />
            {copied ? 'Copied Report!' : 'Copy Report'}
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Results Dashboard */}
      {report && (
        <div className="space-y-6 pt-2">
          {/* Executive Summary Card */}
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#131C2D]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#147D78]" />
                <h3 className="text-sm font-semibold text-[#17243B] dark:text-white">Agent Forensic Summary</h3>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {report.synthesis.synthesisMode === 'gemini_agent'
                  ? 'Gemini Agent Synthesis'
                  : 'Deterministic Tool Report'}
              </span>
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-[#344054] dark:text-slate-200">
              {report.synthesis.executiveSummary}
            </p>

            {report.usage.fallbackReason && (
              <p className="mt-2 text-[11px] text-[#667085] dark:text-slate-400">
                Note: {report.usage.fallbackReason}
              </p>
            )}

            {report.synthesis.actionableRecommendations.length > 0 && (
              <div className="mt-4 border-t border-[#EAECF0] pt-3 dark:border-slate-800">
                <p className="text-xs font-semibold text-[#17243B] dark:text-white">Recommended Next Steps</p>
                <ul className="mt-1.5 space-y-1 text-xs text-[#475467] dark:text-slate-300">
                  {report.synthesis.actionableRecommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#147D78]" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* KPI Metric Strip */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {report.plagiarism && (
              <>
                <div className="rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] p-4 dark:border-slate-800 dark:bg-[#0E1522]">
                  <p className="text-xs text-[#667085]">Verified Exact-Phrase Overlap</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-[#17243B] tabular-nums dark:text-white">
                    {report.plagiarism.verifiedPhraseCoveragePct.toFixed(1)}%
                  </p>
                  <p className="mt-1 text-[11px] text-[#667085]">
                    {report.plagiarism.matches.length} matched source(s)
                  </p>
                </div>
                <div className="rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] p-4 dark:border-slate-800 dark:bg-[#0E1522]">
                  <p className="text-xs text-[#667085]">Strongest Single Source</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-[#147D78] tabular-nums">
                    {report.plagiarism.highestSourceSimilarityPct.toFixed(1)}%
                  </p>
                  <p className="mt-1 text-[11px] text-[#667085]">
                    Across {report.plagiarism.sourcesChecked.length} source index(es)
                  </p>
                </div>
              </>
            )}

            {report.aiContent && (
              <>
                <div className="rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] p-4 dark:border-slate-800 dark:bg-[#0E1522]">
                  <p className="text-xs text-[#667085]">AI Stylometric Index</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-[#17243B] tabular-nums dark:text-white">
                    {report.aiContent.stylometricIndex !== null ? `${report.aiContent.stylometricIndex}/100` : 'N/A'}
                  </p>
                  <span
                    className={`mt-1.5 inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      bandBadge(report.aiContent.likelihoodBand).cls
                    }`}
                  >
                    {bandBadge(report.aiContent.likelihoodBand).label}
                  </span>
                </div>
                <div className="rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] p-4 dark:border-slate-800 dark:bg-[#0E1522]">
                  <p className="text-xs text-[#667085]">Burstiness / MATTR-50</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-[#17243B] tabular-nums dark:text-white">
                    {report.aiContent.burstiness.toFixed(2)}{' '}
                    <span className="text-base font-normal text-[#667085]">/ {report.aiContent.mattr.toFixed(2)}</span>
                  </p>
                  <p className="mt-1 text-[11px] text-[#667085]">
                    {report.aiContent.sentenceCount} sentences · avg {report.aiContent.avgSentenceLength} words
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Plagiarism Section */}
          {report.plagiarism && (
            <div className="space-y-4 rounded-xl border border-[#E5E7EB] bg-white p-5 dark:border-slate-800 dark:bg-[#131C2D]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileSearch className="h-4 w-4 text-[#147D78]" />
                  <h3 className="text-sm font-semibold text-[#17243B] dark:text-white">
                    Plagiarism & Open-Source Matches
                  </h3>
                </div>
                <span className="text-[11px] text-[#667085]">
                  Checked: {report.plagiarism.sourcesChecked.join(' · ') || 'None'}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-[#475467] dark:text-slate-300">
                {report.synthesis.plagiarismAssessment}
              </p>

              {report.plagiarism.matches.length === 0 ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/25 dark:text-emerald-200">
                  No verified phrase overlap exceeded our relevance threshold across the checked open indexes.
                </div>
              ) : (
                <div className="space-y-3">
                  {report.plagiarism.matches.map((m) => {
                    const badge = sourceTypeBadge(m.sourceType);
                    return (
                      <div
                        key={m.id}
                        className="rounded-xl border border-[#EAECF0] bg-[#FAF9F6] p-4 dark:border-slate-800 dark:bg-[#0E1522]"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}>
                                {badge.label}
                              </span>
                              <span className="text-xs font-semibold text-[#17243B] dark:text-white">{m.title}</span>
                            </div>
                            {(m.authors || m.year || m.doi) && (
                              <p className="text-[11px] text-[#667085]">
                                {[m.authors, m.year, m.doi ? `DOI: ${m.doi}` : null].filter(Boolean).join(' · ')}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-lg bg-amber-100 px-2.5 py-1 font-mono text-xs font-semibold text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
                              {m.similarityPct.toFixed(1)}% overlap
                            </span>
                            {m.url && (
                              <a
                                href={m.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-[#D0D5DD] px-2.5 py-1 text-[11px] font-medium text-[#147D78] hover:bg-white dark:border-slate-700 dark:hover:bg-slate-800"
                              >
                                Source <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </div>

                        {m.excerpt && (
                          <p className="mt-2 text-xs text-[#667085] dark:text-slate-400">“{m.excerpt}…”</p>
                        )}

                        {m.matchedPhrases.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {m.matchedPhrases.slice(0, 8).map((phrase) => (
                              <span
                                key={phrase}
                                className="rounded bg-amber-100/80 px-2 py-0.5 text-[11px] text-[#17243B] dark:bg-amber-900/40 dark:text-amber-100"
                              >
                                “{phrase}”
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <p className="flex items-start gap-2 text-[11px] text-[#667085] dark:text-slate-400">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{report.plagiarism.scopeNote}</span>
              </p>
            </div>
          )}

          {/* AI Stylometry Section */}
          {report.aiContent && (
            <div className="space-y-4 rounded-xl border border-[#E5E7EB] bg-white p-5 dark:border-slate-800 dark:bg-[#131C2D]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bot className="h-4 w-4 text-[#147D78]" />
                  <h3 className="text-sm font-semibold text-[#17243B] dark:text-white">
                    AI Content Stylometry & Signal Breakdown
                  </h3>
                </div>
                <span className="text-[11px] text-[#667085]">Probabilistic indicator — not definitive proof</span>
              </div>

              <p className="text-xs leading-relaxed text-[#475467] dark:text-slate-300">
                {report.synthesis.aiStyleAssessment}
              </p>

              {/* Signal Breakdown Table */}
              <div className="grid gap-3 md:grid-cols-2">
                {report.aiContent.signalBreakdown.map((sig) => (
                  <div
                    key={sig.metric}
                    className="rounded-xl border border-[#EAECF0] bg-[#FAF9F6] p-3.5 dark:border-slate-800 dark:bg-[#0E1522]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#17243B] dark:text-white">{sig.metric}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          sig.interpretation === 'ai-leaning'
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
                            : sig.interpretation === 'mixed'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                        }`}
                      >
                        {sig.interpretation}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs font-medium text-[#147D78]">{sig.value}</p>
                    <p className="mt-1 text-[11px] text-[#667085] dark:text-slate-400">{sig.detail}</p>
                  </div>
                ))}
              </div>

              {/* Matched AI Stock Phrases */}
              {report.aiContent.aiClicheMatches.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#17243B] dark:text-white">
                    Detected Formulaic / Stock LLM Phrases
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {report.aiContent.aiClicheMatches.slice(0, 14).map((m) => (
                      <span
                        key={m.phrase}
                        className="rounded-md bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
                      >
                        “{m.phrase}” ×{m.count}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Flagged Sentences */}
              {report.aiContent.flaggedSentences.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#17243B] dark:text-white">
                    Sentences Flagged for Stylistic Review ({report.aiContent.flaggedSentences.length})
                  </p>
                  {report.aiContent.flaggedSentences.map((fs) => (
                    <div
                      key={fs.index}
                      className="rounded-lg border border-amber-200/80 bg-amber-50/50 p-3 text-xs dark:border-amber-900/50 dark:bg-amber-950/20"
                    >
                      <p className="text-[#17243B] dark:text-slate-100">“{fs.text}”</p>
                      <p className="mt-1 text-[11px] text-[#8B5E1A] dark:text-amber-300">
                        Why flagged: {fs.reasons.join(' · ')}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Caveats */}
              <div className="rounded-lg border border-amber-200/80 bg-amber-50/60 p-3.5 text-[11px] text-[#475467] dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-slate-300">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B5E1A] dark:text-amber-400" />
                  <ul className="space-y-1">
                    {report.aiContent.caveats.map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Collapsible Agent Execution Trace */}
          <div className="rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] dark:border-slate-800 dark:bg-[#0E1522]">
            <button
              type="button"
              onClick={() => setShowTrace((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-[#17243B] dark:text-white"
            >
              <span>
                Agent Tool Execution Trace ({report.trace.length} steps · skills: {report.skillsLoaded.join(', ') || 'none'})
              </span>
              {showTrace ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {showTrace && (
              <div className="space-y-2 border-t border-[#EAECF0] px-4 py-3 dark:border-slate-800">
                {report.trace.map((step) => (
                  <div
                    key={`${step.step}-${step.tool}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs dark:bg-[#131C2D]"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-[#667085]">#{step.step}</span>
                      <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-[#17243B] dark:bg-slate-800 dark:text-slate-200">
                        {step.tool}
                      </code>
                      <span className="text-[#475467] dark:text-slate-300">{step.summary}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          step.status === 'ok'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                            : step.status === 'skipped'
                              ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
                        }`}
                      >
                        {step.status}
                      </span>
                      <span className="font-mono text-[11px] text-[#667085] tabular-nums">{step.durationMs}ms</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
