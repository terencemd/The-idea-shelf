import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  GraduationCap,
  Lock,
  Play,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { QBANK_SUBJECTS, QBANK_TOTAL_QUESTIONS } from '../data/qbankIndex';
import type { QBankQuestion, QBankSubjectMeta } from './qbank/qbankTypes';

interface PleFunnelViewProps {
  mode: 'hub' | 'subject' | 'daily-quiz';
  subjectId?: string | null;
  onNavigateHome: () => void;
  onNavigatePleHub: () => void;
  onOpenPleSubject: (subjectId: string) => void;
  onOpenDailyQuiz: () => void;
  onLaunchFullQBank: () => void;
  onOpenProductPage: () => void;
  onEmailCaptured?: (source: string) => void;
}

function getManilaDateKey(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function seededHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function getSiblingSubjects(subjectId: string): QBankSubjectMeta[] {
  const idx = QBANK_SUBJECTS.findIndex((s) => s.id === subjectId);
  if (idx < 0) return QBANK_SUBJECTS.slice(0, 2);
  const next1 = QBANK_SUBJECTS[(idx + 1) % QBANK_SUBJECTS.length];
  const next2 = QBANK_SUBJECTS[(idx + 2) % QBANK_SUBJECTS.length];
  return [next1, next2];
}

export function PleFunnelView({
  mode,
  subjectId,
  onNavigateHome,
  onNavigatePleHub,
  onOpenPleSubject,
  onOpenDailyQuiz,
  onLaunchFullQBank,
  onOpenProductPage,
  onEmailCaptured,
}: PleFunnelViewProps) {
  const activeSubject = useMemo(
    () => (subjectId ? QBANK_SUBJECTS.find((s) => s.id === subjectId) || null : null),
    [subjectId],
  );

  // Sample questions for hub (3 from first 3 subjects) or subject (3 from activeSubject)
  const [sampleQuestions, setSampleQuestions] = useState<QBankQuestion[]>([]);
  const [revealedIds, setRevealedIds] = useState<Record<string, number>>({});
  const [loadingSamples, setLoadingSamples] = useState(false);

  // Daily Quiz state (20 seeded questions across subjects)
  const dateKey = useMemo(() => getManilaDateKey(), []);
  const [dailyQuestions, setDailyQuestions] = useState<QBankQuestion[]>([]);
  const [dailyLoading, setDailyLoading] = useState(false);
  const [dailyAnswers, setDailyAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [emailUnlocked, setEmailUnlocked] = useState(false);
  const [emailSubmitting, setEmailSubmitting] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setRevealedIds({});

    if (mode === 'subject' && activeSubject) {
      setLoadingSamples(true);
      fetch(`/qbank/${activeSubject.id}.json`)
        .then((r) => (r.ok ? r.json() : { questions: [] }))
        .then((data) => {
          if (!active) return;
          const list: QBankQuestion[] = Array.isArray(data?.questions) ? data.questions : Array.isArray(data) ? data : [];
          setSampleQuestions(list.slice(0, 3));
        })
        .catch(() => {
          if (active) setSampleQuestions([]);
        })
        .finally(() => {
          if (active) setLoadingSamples(false);
        });
    } else if (mode === 'hub') {
      setLoadingSamples(true);
      Promise.all(
        ['anatomy', 'internal-medicine', 'pediatrics'].map((id) =>
          fetch(`/qbank/${id}.json`)
            .then((r) => (r.ok ? r.json() : { questions: [] }))
            .then((d) => {
              const arr: QBankQuestion[] = Array.isArray(d?.questions) ? d.questions : Array.isArray(d) ? d : [];
              return arr[0] || null;
            })
            .catch(() => null),
        ),
      )
        .then((items) => {
          if (active) setSampleQuestions(items.filter((q): q is QBankQuestion => Boolean(q)));
        })
        .finally(() => {
          if (active) setLoadingSamples(false);
        });
    } else if (mode === 'daily-quiz') {
      setDailyLoading(true);
      setDailyAnswers({});
      setQuizSubmitted(false);
      Promise.all(
        QBANK_SUBJECTS.map((s) =>
          fetch(`/qbank/${s.id}.json`)
            .then((r) => (r.ok ? r.json() : { questions: [] }))
            .then((d) => (Array.isArray(d?.questions) ? d.questions : Array.isArray(d) ? d : []) as QBankQuestion[])
            .catch(() => [] as QBankQuestion[]),
        ),
      )
        .then((perSubject) => {
          if (!active) return;
          const picked: QBankQuestion[] = [];
          const seedBase = seededHash(`ple-daily-${dateKey}`);
          // Pick 1-2 seeded questions per subject until we have 20
          for (let round = 0; round < 2 && picked.length < 20; round++) {
            for (let i = 0; i < perSubject.length && picked.length < 20; i++) {
              const pool = perSubject[i];
              if (!pool.length) continue;
              const idx = (seedBase + i * 31 + round * 97) % pool.length;
              const candidate = pool[idx];
              if (candidate && !picked.some((p) => p.id === candidate.id)) {
                picked.push(candidate);
              }
            }
          }
          setDailyQuestions(picked.slice(0, 20));
        })
        .finally(() => {
          if (active) setDailyLoading(false);
        });
    }

    return () => {
      active = false;
    };
  }, [mode, activeSubject?.id, dateKey]);

  const handleUnlockDailyResults = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = emailInput.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setEmailError('Please enter a valid email address to view your score and rationales.');
      return;
    }
    setEmailSubmitting(true);
    setEmailError(null);
    try {
      await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleaned, source: 'ple_daily_quiz' }),
      }).catch(() => {});
      setEmailUnlocked(true);
      onEmailCaptured?.('ple_daily_quiz');
    } finally {
      setEmailSubmitting(false);
    }
  };

  const renderSampleCard = (q: QBankQuestion, idx: number) => {
    const picked = revealedIds[q.id];
    const hasAnswered = typeof picked === 'number';
    return (
      <div
        key={q.id}
        className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#18181B]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#6B7280] dark:text-[#A1A1AA]">
          <span>
            Sample Question #{idx + 1} · {q.topic}
          </span>
          <span>
            {q.difficulty} · {q.pattern}
          </span>
        </div>
        <p className="mt-2.5 text-[14.5px] font-medium leading-relaxed text-[#111827] dark:text-[#FAFAFA]">
          {q.stem}
        </p>
        <div className="mt-3.5 space-y-2">
          {q.choices.map((choice, cIdx) => {
            const isCorrect = cIdx === q.answerIndex;
            const isPicked = picked === cIdx;
            let cls =
              'border-[#E5E7EB] bg-[#FAF9F6] text-[#111827] hover:border-[#111827] dark:border-[#27272A] dark:bg-[#09090B] dark:text-[#FAFAFA]';
            if (hasAnswered) {
              if (isCorrect) {
                cls = 'border-[#16A34A] bg-[#F0FDF4] text-[#14532D] dark:border-[#22C55E] dark:bg-[#052E16] dark:text-[#BBF7D0]';
              } else if (isPicked) {
                cls = 'border-[#DC2626] bg-[#FEF2F2] text-[#7F1D1D] dark:border-[#EF4444] dark:bg-[#450A0A] dark:text-[#FECACA]';
              }
            }
            return (
              <button
                key={cIdx}
                type="button"
                onClick={() => setRevealedIds((prev) => ({ ...prev, [q.id]: cIdx }))}
                className={`flex w-full items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-left text-[13.5px] transition-colors ${cls}`}
              >
                <span className="font-mono font-semibold">{String.fromCharCode(65 + cIdx)}.</span>
                <span className="flex-1">{choice}</span>
              </button>
            );
          })}
        </div>
        {hasAnswered && (
          <div className="mt-4 rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-4 text-[13px] leading-relaxed text-[#374151] dark:border-[#27272A] dark:bg-[#09090B] dark:text-[#D4D4D8]">
            <p className="font-semibold text-[#111827] dark:text-[#FAFAFA]">
              Correct Answer: {String.fromCharCode(65 + q.answerIndex)} — {q.choices[q.answerIndex]}
            </p>
            <p className="mt-1.5">{q.explanation}</p>
            {q.pearl && (
              <p className="mt-2 font-medium text-[#111827] dark:text-[#FAFAFA]">
                High-Yield Pearl: {q.pearl}
              </p>
            )}
            {q.reference && (
              <p className="mt-1.5 text-[11.5px] text-[#6B7280] dark:text-[#A1A1AA]">Ref: {q.reference}</p>
            )}
          </div>
        )}
      </div>
    );
  };

  // DAILY QUIZ VIEW (/ple/daily-quiz)
  if (mode === 'daily-quiz') {
    const answeredCount = Object.keys(dailyAnswers).length;
    const correctCount = dailyQuestions.reduce(
      (acc, q) => (dailyAnswers[q.id] === q.answerIndex ? acc + 1 : acc),
      0,
    );
    const pct = dailyQuestions.length > 0 ? Math.round((correctCount / dailyQuestions.length) * 100) : 0;

    return (
      <div className="mx-auto max-w-[960px] px-4 py-8 sm:px-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
          <a href="/" onClick={(e) => { if (!e.metaKey && !e.ctrlKey && e.button === 0) { e.preventDefault(); onNavigateHome(); } }} className="hover:text-[#111827] dark:hover:text-[#FAFAFA]">Home</a>
          <ChevronRight className="h-3.5 w-3.5" />
          <a href="/ple" onClick={(e) => { if (!e.metaKey && !e.ctrlKey && e.button === 0) { e.preventDefault(); onNavigatePleHub(); } }} className="hover:text-[#111827] dark:hover:text-[#FAFAFA]">PLE Reviewer</a>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-[#111827] dark:text-[#FAFAFA]" aria-current="page">Daily 20-Item Quiz</span>
        </nav>

        <header className="mt-4 border-b border-[#E5E7EB] pb-6 dark:border-[#27272A]">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-accent-ink dark:text-[#A1A1AA]">
            <Clock className="h-3.5 w-3.5" />
            <span>Daily Seeded Set · {dateKey} (PHT) · 20 Questions Across All 12 PLE Subjects</span>
          </div>
          <h1 className="mt-1.5 text-[26px] sm:text-[32px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
            Free Philippine PLE Daily 20-Question Quiz
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[#4B5563] dark:text-[#D4D4D8]">
            Test your board readiness with 20 high-yield items drawn from our {QBANK_TOTAL_QUESTIONS.toLocaleString()}-question PLE bank. Scored instantly in your browser.
          </p>
        </header>

        {dailyLoading ? (
          <div className="mt-8 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-8 text-center text-[13.5px] text-[#6B7280] dark:border-[#27272A] dark:bg-[#18181B]">
            Loading today’s 20-question PLE set…
          </div>
        ) : !quizSubmitted ? (
          <div className="mt-6 space-y-5">
            {dailyQuestions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#18181B]"
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-[#6B7280] dark:text-[#A1A1AA]">
                  <span>
                    Q{idx + 1} / {dailyQuestions.length} · {q.subjectId} ({q.topic})
                  </span>
                  <span>{q.difficulty}</span>
                </div>
                <p className="mt-2 text-[14.5px] font-medium leading-relaxed text-[#111827] dark:text-[#FAFAFA]">
                  {q.stem}
                </p>
                <div className="mt-3 space-y-2">
                  {q.choices.map((c, cIdx) => {
                    const selected = dailyAnswers[q.id] === cIdx;
                    return (
                      <button
                        key={cIdx}
                        type="button"
                        onClick={() => setDailyAnswers((prev) => ({ ...prev, [q.id]: cIdx }))}
                        className={`flex w-full items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-left text-[13.5px] transition-colors ${
                          selected
                            ? 'border-[#111827] bg-[#111827] text-white dark:border-[#FAFAFA] dark:bg-[#FAFAFA] dark:text-[#09090B]'
                            : 'border-[#E5E7EB] bg-[#FAF9F6] text-[#111827] hover:border-[#111827] dark:border-[#27272A] dark:bg-[#09090B] dark:text-[#FAFAFA]'
                        }`}
                      >
                        <span className="font-mono font-semibold">{String.fromCharCode(65 + cIdx)}.</span>
                        <span>{c}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="sticky bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E5E7EB] bg-[#FFFFFF]/95 p-4 shadow-md backdrop-blur dark:border-[#27272A] dark:bg-[#18181B]/95">
              <span className="text-[13px] font-medium text-[#374151] dark:text-[#D4D4D8]">
                Answered {answeredCount} of {dailyQuestions.length} questions
              </span>
              <button
                type="button"
                onClick={() => {
                  setQuizSubmitted(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                disabled={answeredCount === 0}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#111827] px-5 text-[13px] font-semibold text-white hover:bg-[#1F2937] disabled:opacity-50 dark:bg-[#FAFAFA] dark:text-[#09090B]"
              >
                Submit &amp; Score My Quiz
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : !emailUnlocked ? (
          <div className="mt-8 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-6 sm:p-8 dark:border-[#27272A] dark:bg-[#18181B]">
            <div className="flex items-center gap-2 text-[#111827] dark:text-[#FAFAFA]">
              <Lock className="h-5 w-5" />
              <h2 className="text-[20px] font-semibold">Your 20-Item PLE Quiz Is Scored!</h2>
            </div>
            <p className="mt-2 max-w-[60ch] text-[14px] leading-relaxed text-[#4B5563] dark:text-[#D4D4D8]">
              Enter your email to reveal your exact score, percentile benchmark, and full board-style rationales for all 20 items (plus occasional PLE high-yield study notes).
            </p>
            <form onSubmit={handleUnlockDailyResults} className="mt-5 flex flex-col gap-3 sm:flex-row sm:max-w-md">
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="you@medschool.edu.ph"
                className="h-10 flex-1 rounded-md border border-[#D1D5DB] bg-[#FAF9F6] px-3 text-[13.5px] text-[#111827] outline-none focus:border-[#111827] dark:border-[#3F3F46] dark:bg-[#09090B] dark:text-[#FAFAFA]"
              />
              <button
                type="submit"
                disabled={emailSubmitting}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#111827] px-5 text-[13px] font-semibold text-white hover:bg-[#1F2937] disabled:opacity-50 dark:bg-[#FAFAFA] dark:text-[#09090B]"
              >
                {emailSubmitting ? 'Unlocking…' : 'Reveal My Results'}
              </button>
            </form>
            {emailError && <p className="mt-2 text-[12.5px] text-[#DC2626]">{emailError}</p>}
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            <div className="rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-6 dark:border-[#27272A] dark:bg-[#18181B]">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
                Daily PLE Quiz Score ({dateKey})
              </p>
              <p className="mt-1 text-[32px] font-bold text-[#111827] dark:text-[#FAFAFA]">
                {correctCount} / {dailyQuestions.length} ({pct}%)
              </p>
              <p className="mt-1.5 text-[13.5px] text-[#4B5563] dark:text-[#D4D4D8]">
                {pct >= 75
                  ? 'Strong passing trajectory (75%+ PRC PLE benchmark). Keep drilling weak subtopics daily.'
                  : 'Good diagnostic run. Review the rationales below and target your weakest subjects in the full 1,935-question QBank.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <a
                  href="/products/medical-board-exam-question-bank"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                      e.preventDefault();
                      onOpenProductPage();
                    }
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-[#111827] px-4 text-[13px] font-semibold text-white hover:bg-[#1F2937] dark:bg-[#FAFAFA] dark:text-[#09090B]"
                >
                  Unlock Full {QBANK_TOTAL_QUESTIONS.toLocaleString()}-Question Bank (PHP 990)
                  <ArrowRight className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={onLaunchFullQBank}
                  className="inline-flex h-10 items-center gap-2 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-[13px] font-medium text-[#111827] hover:bg-[#F9FAFB] dark:border-[#3F3F46] dark:bg-[#09090B] dark:text-[#FAFAFA]"
                >
                  Open Interactive QBank Workspace
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {dailyQuestions.map((q, idx) => {
                const picked = dailyAnswers[q.id];
                const isCorrect = picked === q.answerIndex;
                return (
                  <div
                    key={q.id}
                    className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#18181B]"
                  >
                    <div className="flex items-center gap-2 text-[12px] font-semibold">
                      {isCorrect ? (
                        <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                      ) : (
                        <XCircle className="h-4 w-4 text-[#DC2626]" />
                      )}
                      <span className="text-[#111827] dark:text-[#FAFAFA]">
                        Q{idx + 1} · {q.subjectId} ({q.topic})
                      </span>
                    </div>
                    <p className="mt-2 text-[14px] font-medium text-[#111827] dark:text-[#FAFAFA]">{q.stem}</p>
                    <p className="mt-2 text-[13px] text-[#374151] dark:text-[#D4D4D8]">
                      <strong>Correct Answer ({String.fromCharCode(65 + q.answerIndex)}):</strong>{' '}
                      {q.choices[q.answerIndex]}
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#4B5563] dark:text-[#A1A1AA]">
                      {q.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // SUBJECT PAGE (/ple/:subject)
  if (mode === 'subject' && activeSubject) {
    const siblings = getSiblingSubjects(activeSubject.id);
    return (
      <div className="mx-auto max-w-[1040px] px-4 py-8 sm:px-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
          <a href="/" onClick={(e) => { if (!e.metaKey && !e.ctrlKey && e.button === 0) { e.preventDefault(); onNavigateHome(); } }} className="hover:text-[#111827] dark:hover:text-[#FAFAFA]">Home</a>
          <ChevronRight className="h-3.5 w-3.5" />
          <a href="/ple" onClick={(e) => { if (!e.metaKey && !e.ctrlKey && e.button === 0) { e.preventDefault(); onNavigatePleHub(); } }} className="hover:text-[#111827] dark:hover:text-[#FAFAFA]">PLE Reviewer</a>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-[#111827] dark:text-[#FAFAFA]" aria-current="page">{activeSubject.name}</span>
        </nav>

        <header className="mt-4 border-b border-[#E5E7EB] pb-6 dark:border-[#27272A]">
          <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink dark:text-[#A1A1AA]">
            PLE Day {activeSubject.day} · {activeSubject.questionCount} Questions in Full Bank
          </p>
          <h1 className="mt-1.5 text-[26px] sm:text-[32px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
            PLE {activeSubject.name} Practice Questions &amp; Study Outline
          </h1>
          <p className="mt-2.5 max-w-[76ch] text-[14.5px] leading-[1.7] text-[#4B5563] dark:text-[#D4D4D8]">
            {activeSubject.description}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href="/products/medical-board-exam-question-bank"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                  e.preventDefault();
                  onOpenProductPage();
                }
              }}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-[#111827] px-4 text-[13px] font-semibold text-white hover:bg-[#1F2937] dark:bg-[#FAFAFA] dark:text-[#09090B]"
            >
              Unlock All {activeSubject.questionCount} {activeSubject.shortName} Items (PHP 990)
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="/ple/daily-quiz"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                  e.preventDefault();
                  onOpenDailyQuiz();
                }
              }}
              className="inline-flex h-10 items-center gap-2 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-[13px] font-medium text-[#111827] hover:bg-[#F9FAFB] dark:border-[#3F3F46] dark:bg-[#18181B] dark:text-[#FAFAFA]"
            >
              <Play className="h-4 w-4" />
              Take Free 20-Item Daily Quiz
            </a>
          </div>
        </header>

        {/* Subject Study Outline */}
        <section className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#18181B]">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#111827] dark:text-[#FAFAFA]" />
              <h2 className="text-[17px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                High-Yield {activeSubject.shortName} Study Outline
              </h2>
            </div>
            <ul className="mt-3 space-y-2 text-[13.5px] text-[#374151] dark:text-[#D4D4D8]">
              {activeSubject.highYieldFocus.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
              <strong>Primary Textbooks:</strong> {activeSubject.defaultRef}
            </p>
          </div>

          <div className="rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-5 dark:border-[#27272A] dark:bg-[#18181B]">
            <h2 className="text-[17px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
              Topics Covered ({activeSubject.topics.length})
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {activeSubject.topics.map((topic) => (
                <span
                  key={topic}
                  className="rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2.5 py-1 text-[12px] font-medium text-[#374151] dark:border-[#27272A] dark:bg-[#09090B] dark:text-[#D4D4D8]"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* 3 Sample Questions with Rationales */}
        <section className="mt-10">
          <h2 className="text-[20px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
            3 Free {activeSubject.shortName} Sample Questions (Click a Choice to Reveal Rationale)
          </h2>
          {loadingSamples ? (
            <p className="mt-4 text-[13.5px] text-[#6B7280]">Loading sample items…</p>
          ) : (
            <div className="mt-4 space-y-4">{sampleQuestions.map(renderSampleCard)}</div>
          )}
        </section>

        {/* Sibling Subjects + Product CTA */}
        <nav aria-label="Next PLE subjects" className="mt-10 border-t border-[#E5E7EB] pt-8 dark:border-[#27272A]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[17px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
              Continue Reviewing Sibling PLE Subjects
            </h2>
            <a
              href="/ple"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                  e.preventDefault();
                  onNavigatePleHub();
                }
              }}
              className="text-[13px] font-medium text-[#111827] underline dark:text-[#FAFAFA]"
            >
              All 12 PLE Subjects →
            </a>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {siblings.map((s) => (
              <a
                key={s.id}
                href={`/ple/${s.id}`}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                    e.preventDefault();
                    onOpenPleSubject(s.id);
                  }
                }}
                className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-4 hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B]"
              >
                <p className="font-mono text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
                  Day {s.day} · {s.questionCount} Questions
                </p>
                <p className="mt-1 text-[15px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{s.name}</p>
                <p className="mt-1 line-clamp-2 text-[12.5px] text-[#6B7280] dark:text-[#A1A1AA]">{s.description}</p>
              </a>
            ))}
          </div>
        </nav>
      </div>
    );
  }

  // PLE HUB (/ple)
  return (
    <div className="mx-auto max-w-[1120px] px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
        <a href="/" onClick={(e) => { if (!e.metaKey && !e.ctrlKey && e.button === 0) { e.preventDefault(); onNavigateHome(); } }} className="hover:text-[#111827] dark:hover:text-[#FAFAFA]">Home</a>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-[#111827] dark:text-[#FAFAFA]" aria-current="page">Philippine PLE Question Bank</span>
      </nav>

      <header className="mt-4 border-b border-[#E5E7EB] pb-7 dark:border-[#27272A]">
        <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-accent-ink dark:text-[#A1A1AA]">
          <GraduationCap className="h-4 w-4" />
          <span>Philippine Physician Licensure Examination · 12 Subjects · {QBANK_TOTAL_QUESTIONS.toLocaleString()} Items</span>
        </div>
        <h1 className="mt-2 text-[28px] sm:text-[36px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
          Philippine PLE Practice Questions &amp; 12-Subject Question Bank
        </h1>
        <p className="mt-3 max-w-[78ch] text-[15px] leading-[1.7] text-[#4B5563] dark:text-[#D4D4D8]">
          Prepare for all four days of the PRC Physician Licensure Examination with {QBANK_TOTAL_QUESTIONS.toLocaleString()} board-style clinical vignettes, 1.5-step concept drills, Philippine DOH/CPG items, and full rationales. Try our free 20-question Daily Quiz or sample every subject below—then unlock full lifetime access for a one-time PHP 990 payment via QR Ph or PayPal.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href="/ple/daily-quiz"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                e.preventDefault();
                onOpenDailyQuiz();
              }
            }}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-[#111827] px-4 text-[13px] font-semibold text-white hover:bg-[#1F2937] dark:bg-[#FAFAFA] dark:text-[#09090B]"
          >
            <Sparkles className="h-4 w-4" />
            Take Today’s Free 20-Item PLE Quiz
            <ArrowRight className="h-4 w-4" />
          </a>
          <a
            href="/products/medical-board-exam-question-bank"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                e.preventDefault();
                onOpenProductPage();
              }
            }}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-[13px] font-semibold text-[#111827] hover:bg-[#F9FAFB] dark:border-[#3F3F46] dark:bg-[#18181B] dark:text-[#FAFAFA]"
          >
            Buy Full QBank — PHP 990 One-Time
          </a>
          <button
            type="button"
            onClick={onLaunchFullQBank}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-4 text-[13px] font-medium text-[#111827] hover:bg-[#F3F4F6] dark:border-[#3F3F46] dark:bg-[#09090B] dark:text-[#FAFAFA]"
          >
            Open Interactive QBank App
          </button>
        </div>
      </header>

      {/* 12-Subject Breakdown */}
      <section className="mt-8" aria-label="12 PLE Subjects">
        <h2 className="text-[20px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
          12-Subject PRC PLE Breakdown
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {QBANK_SUBJECTS.map((s) => (
            <a
              key={s.id}
              href={`/ple/${s.id}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                  e.preventDefault();
                  onOpenPleSubject(s.id);
                }
              }}
              className="shelf-card flex h-full flex-col rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-5 hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B]"
            >
              <div className="flex items-center justify-between font-mono text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
                <span>Day {s.day}</span>
                <span>{s.questionCount} items</span>
              </div>
              <h3 className="mt-1.5 text-[16px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{s.name}</h3>
              <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                {s.description}
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                3 free samples &amp; outline
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* Free Sample Questions on Hub */}
      <section className="mt-10 border-t border-[#E5E7EB] pt-8 dark:border-[#27272A]">
        <h2 className="text-[20px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
          Try 3 Sample PLE Questions with Full Rationales
        </h2>
        {loadingSamples ? (
          <p className="mt-4 text-[13.5px] text-[#6B7280]">Loading sample questions…</p>
        ) : (
          <div className="mt-4 space-y-4">{sampleQuestions.map(renderSampleCard)}</div>
        )}
      </section>
    </div>
  );
}
