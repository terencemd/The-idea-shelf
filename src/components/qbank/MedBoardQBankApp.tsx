import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  Download,
  Flag,
  Layers,
  Lock,
  Pause,
  Play,
  Printer,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Target,
  Upload,
  XCircle,
} from 'lucide-react';
import { ADMIN_EMAIL, db, doc, getDoc, type User } from '../../lib/firebase';
import type { ProductEntitlement } from '../../lib/types';
import { getProductImage } from '../../data/productImages';
import { QBANK_SUBJECTS, QBANK_TOTAL_QUESTIONS } from '../../data/qbankIndex';
import { SoftwareLicenseModal } from '../SoftwareLicenseModal';
import type {
  MockExamResult,
  QBankPattern,
  QBankProgressState,
  QBankQuestion,
  QBankSubjectMeta,
  QBankSubjectPayload,
} from './qbankTypes';

const QBank_PRODUCT_ID = 'med-board-qbank' as const;
const QBANK_PRICE_PHP = 990;
const FREE_QUESTIONS_PER_SUBJECT = 15;
const STORAGE_KEY = 'idea_shelf_med_board_qbank_v1';

type QBankTab = 'dashboard' | 'practice' | 'mock' | 'pearls' | 'review';
type StatusFilter = 'all' | 'unanswered' | 'missed' | 'bookmarked';

const subjectPayloadCache = new Map<string, QBankSubjectPayload>();

async function fetchSubjectPayload(subjectId: string): Promise<QBankSubjectPayload> {
  const cached = subjectPayloadCache.get(subjectId);
  if (cached) return cached;
  const res = await fetch(`/qbank/${encodeURIComponent(subjectId)}.json`);
  if (!res.ok) throw new Error(`Could not load ${subjectId} question bank.`);
  const data = (await res.json()) as QBankSubjectPayload;
  subjectPayloadCache.set(subjectId, data);
  return data;
}

const DEFAULT_PROGRESS: QBankProgressState = {
  answers: {},
  bookmarks: [],
  masteredPearls: [],
  mockHistory: [],
  lastSubjectId: 'anatomy',
};

function loadProgress(): QBankProgressState {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<QBankProgressState>;
    return {
      answers: parsed.answers && typeof parsed.answers === 'object' ? parsed.answers : {},
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      masteredPearls: Array.isArray(parsed.masteredPearls) ? parsed.masteredPearls : [],
      mockHistory: Array.isArray(parsed.mockHistory) ? parsed.mockHistory : [],
      lastSubjectId:
        typeof parsed.lastSubjectId === 'string' &&
        QBANK_SUBJECTS.some((s) => s.id === parsed.lastSubjectId)
          ? parsed.lastSubjectId
          : 'anatomy',
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function formatTimer(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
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

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const CHOICE_LETTERS = ['A', 'B', 'C', 'D'] as const;

const DAY_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: 'Day 1 · Basic Sciences',
  2: 'Day 2 · Physiology, Legal Med & Path',
  3: 'Day 3 · Pharma, Surgery & IM',
  4: 'Day 4 · OB-GYN, Peds & Prev Med',
};

const PATTERN_COLORS: Record<QBankPattern, string> = {
  'Clinical Vignette':
    'bg-[#EEF1FF] text-[#4338CA] dark:bg-[#282B47] dark:text-[#B4B0FF]',
  '1.5-Step Concept':
    'bg-[#EAF7F2] text-[#17694A] dark:bg-[#1E332B] dark:text-[#86DFB9]',
  'Recall Pattern':
    'bg-[#F3F4F8] text-[#4B5063] dark:bg-[#2B2F38] dark:text-[#C5CAD6]',
  'PH Guideline':
    'bg-[#FFF3E9] text-[#A44A14] dark:bg-[#3A291F] dark:text-[#FFC092]',
};

interface ActiveMockSession {
  title: string;
  subjectIds: string[];
  questions: QBankQuestion[];
  responses: Record<string, number>;
  flagged: string[];
  currentIndex: number;
  remainingSec: number;
  totalSec: number;
  paused: boolean;
  submitted: boolean;
  result?: MockExamResult;
  reviewFilter: 'all' | 'missed' | 'flagged';
}

export function MedBoardQBankApp({
  user,
  onSignIn,
  onBack,
}: {
  user: User | null;
  onSignIn: () => void;
  onBack: () => void;
}) {
  const [progress, setProgress] = useState<QBankProgressState>(() => loadProgress());
  const [tab, setTab] = useState<QBankTab>('dashboard');
  const [activeSubjectId, setActiveSubjectId] = useState<string>(progress.lastSubjectId || 'anatomy');
  const [loadedPayloads, setLoadedPayloads] = useState<Record<string, QBankSubjectPayload>>({});
  const [loadingSubject, setLoadingSubject] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Licensing
  const [entitlement, setEntitlement] = useState<ProductEntitlement | null>(null);
  const [ownerPreviewTrial, setOwnerPreviewTrial] = useState(false);
  const [licenseModalOpen, setLicenseModalOpen] = useState(false);
  const [unlockReason, setUnlockReason] = useState<string | undefined>(undefined);
  const [notice, setNotice] = useState<string | null>(null);

  // Tutor mode filters & cursor
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [patternFilter, setPatternFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [sessionReveal, setSessionReveal] = useState<Record<string, number>>({});

  // Pearls flashcard state
  const [pearlIdx, setPearlIdx] = useState(0);
  const [pearlFlipped, setPearlFlipped] = useState(false);
  const [pearlOrder, setPearlOrder] = useState<number[] | null>(null);

  // Mock exam configurator + active session
  const [mockScope, setMockScope] = useState<'single' | 'mixed'>('single');
  const [mockSubjectId, setMockSubjectId] = useState<string>('internal-medicine');
  const [mockCount, setMockCount] = useState<number>(15);
  const [mockBuilding, setMockBuilding] = useState(false);
  const [mockSession, setMockSession] = useState<ActiveMockSession | null>(null);

  // Review queue state
  const [reviewMode, setReviewMode] = useState<'missed' | 'bookmarked'>('missed');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const productImg = getProductImage(QBank_PRODUCT_ID, 'Medical Board Exam Question Bank');
  const isAdmin = Boolean(user && user.email?.toLowerCase() === ADMIN_EMAIL);
  const isLicensed =
    !ownerPreviewTrial && (isAdmin || Boolean(entitlement && entitlement.status === 'active'));

  // Persist progress
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota issues
    }
  }, [progress]);

  // Flash notice auto-dismiss
  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [notice]);

  // Load Firestore entitlement
  useEffect(() => {
    if (!user) {
      setEntitlement(null);
      return;
    }
    let cancelled = false;
    getDoc(doc(db, 'productEntitlements', `${user.uid}_${QBank_PRODUCT_ID}`))
      .then((snap) => {
        if (!cancelled) {
          setEntitlement(snap.exists() ? (snap.data() as ProductEntitlement) : null);
        }
      })
      .catch(() => {
        if (!cancelled) setEntitlement(null);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Load active subject JSON lazily
  const ensureSubjectLoaded = useCallback(
    async (subjectId: string): Promise<QBankSubjectPayload | null> => {
      if (loadedPayloads[subjectId]) return loadedPayloads[subjectId];
      if (subjectPayloadCache.has(subjectId)) {
        const p = subjectPayloadCache.get(subjectId)!;
        setLoadedPayloads((prev) => (prev[subjectId] ? prev : { ...prev, [subjectId]: p }));
        return p;
      }
      setLoadingSubject(true);
      setLoadError(null);
      try {
        const data = await fetchSubjectPayload(subjectId);
        setLoadedPayloads((prev) => ({ ...prev, [subjectId]: data }));
        return data;
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Unable to load subject bank.');
        return null;
      } finally {
        setLoadingSubject(false);
      }
    },
    [loadedPayloads],
  );

  useEffect(() => {
    ensureSubjectLoaded(activeSubjectId);
  }, [activeSubjectId, ensureSubjectLoaded]);

  // Preload subjects that have missed or bookmarked questions when visiting Review tab
  useEffect(() => {
    if (tab !== 'review') return;
    const needed = new Set<string>();
    for (const [qid, rec] of Object.entries(progress.answers)) {
      if (!rec.correct) needed.add(rec.subjectId);
      if (progress.bookmarks.includes(qid)) needed.add(rec.subjectId);
    }
    for (const bqid of progress.bookmarks) {
      const match = QBANK_SUBJECTS.find((s) => bqid.startsWith(`${s.id}-`));
      if (match) needed.add(match.id);
    }
    needed.forEach((sid) => {
      if (!loadedPayloads[sid]) {
        fetchSubjectPayload(sid)
          .then((data) => {
            setLoadedPayloads((prev) => (prev[sid] ? prev : { ...prev, [sid]: data }));
          })
          .catch(() => {});
      }
    });
  }, [tab, progress.answers, progress.bookmarks, loadedPayloads]);

  // Mock exam timer
  useEffect(() => {
    if (!mockSession || mockSession.paused || mockSession.submitted) return;
    const id = window.setInterval(() => {
      setMockSession((prev) => {
        if (!prev || prev.paused || prev.submitted) return prev;
        if (prev.remainingSec <= 1) {
          return { ...prev, remainingSec: 0 };
        }
        return { ...prev, remainingSec: prev.remainingSec - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mockSession?.submitted, mockSession?.paused]);

  const activeSubjectMeta: QBankSubjectMeta = useMemo(
    () => QBANK_SUBJECTS.find((s) => s.id === activeSubjectId) || QBANK_SUBJECTS[0],
    [activeSubjectId],
  );

  const activePayload = loadedPayloads[activeSubjectId] || null;

  // Map questionId -> index within subject (for free trial cap of first 15/subject)
  const subjectQuestionIndex = useMemo(() => {
    const map = new Map<string, number>();
    if (activePayload) {
      activePayload.questions.forEach((q, idx) => map.set(q.id, idx));
    }
    return map;
  }, [activePayload]);

  // Filtered tutor list
  const filteredQuestions = useMemo(() => {
    if (!activePayload) return [];
    return activePayload.questions.filter((q) => {
      if (topicFilter !== 'all' && q.topic !== topicFilter) return false;
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
      if (patternFilter !== 'all' && q.pattern !== patternFilter) return false;
      const rec = progress.answers[q.id];
      if (statusFilter === 'unanswered' && rec) return false;
      if (statusFilter === 'missed' && (!rec || rec.correct)) return false;
      if (statusFilter === 'bookmarked' && !progress.bookmarks.includes(q.id)) return false;
      return true;
    });
  }, [activePayload, topicFilter, difficultyFilter, patternFilter, statusFilter, progress.answers, progress.bookmarks]);

  useEffect(() => {
    setCurrentIdx(0);
  }, [activeSubjectId, topicFilter, difficultyFilter, patternFilter, statusFilter]);

  const currentQuestion = filteredQuestions[currentIdx] || null;
  const currentOriginalIndex = currentQuestion
    ? (subjectQuestionIndex.get(currentQuestion.id) ?? 0)
    : 0;
  const isCurrentLocked = !isLicensed && currentOriginalIndex >= FREE_QUESTIONS_PER_SUBJECT;

  // Overall stats
  const overallStats = useMemo(() => {
    const entries = Object.values(progress.answers);
    const totalAnswered = entries.length;
    const totalCorrect = entries.filter((e) => e.correct).length;
    const missedCount = totalAnswered - totalCorrect;
    const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

    const bySubject: Record<string, { answered: number; correct: number; missed: number }> = {};
    for (const s of QBANK_SUBJECTS) {
      bySubject[s.id] = { answered: 0, correct: 0, missed: 0 };
    }
    for (const rec of entries) {
      if (!bySubject[rec.subjectId]) bySubject[rec.subjectId] = { answered: 0, correct: 0, missed: 0 };
      bySubject[rec.subjectId].answered += 1;
      if (rec.correct) bySubject[rec.subjectId].correct += 1;
      else bySubject[rec.subjectId].missed += 1;
    }

    return {
      totalAnswered,
      totalCorrect,
      missedCount,
      accuracy,
      bookmarkedCount: progress.bookmarks.length,
      bySubject,
    };
  }, [progress]);

  const openUpgrade = (reason?: string) => {
    setUnlockReason(reason);
    setLicenseModalOpen(true);
  };

  const openSubject = (subjectId: string, targetTab: QBankTab = 'practice') => {
    setActiveSubjectId(subjectId);
    setTopicFilter('all');
    setDifficultyFilter('all');
    setPatternFilter('all');
    setStatusFilter('all');
    setPearlIdx(0);
    setPearlFlipped(false);
    setPearlOrder(null);
    setProgress((prev) => ({ ...prev, lastSubjectId: subjectId }));
    setTab(targetTab);
  };

  const handleAnswerTutor = useCallback(
    (q: QBankQuestion, choiceIdx: number) => {
      const origIdx = subjectQuestionIndex.get(q.id) ?? 0;
      if (!isLicensed && origIdx >= FREE_QUESTIONS_PER_SUBJECT) {
        openUpgrade(
          `Free trial includes the first ${FREE_QUESTIONS_PER_SUBJECT} questions per subject (180 free). Unlock all ${QBANK_TOTAL_QUESTIONS.toLocaleString()} questions with a one-time license.`,
        );
        return;
      }
      const isCorrect = choiceIdx === q.answerIndex;
      setSessionReveal((prev) => ({ ...prev, [q.id]: choiceIdx }));
      setProgress((prev) => ({
        ...prev,
        answers: {
          ...prev.answers,
          [q.id]: {
            selectedIndex: choiceIdx,
            correct: isCorrect,
            subjectId: q.subjectId,
            topic: q.topic,
            answeredAt: new Date().toISOString(),
            confidence: prev.answers[q.id]?.confidence,
          },
        },
      }));
    },
    [isLicensed, subjectQuestionIndex],
  );

  const toggleBookmark = useCallback((qid: string) => {
    setProgress((prev) => {
      const exists = prev.bookmarks.includes(qid);
      return {
        ...prev,
        bookmarks: exists ? prev.bookmarks.filter((id) => id !== qid) : [...prev.bookmarks, qid],
      };
    });
  }, []);

  const setConfidence = useCallback((qid: string, conf: 'sure' | 'guess') => {
    setProgress((prev) => {
      const existing = prev.answers[qid];
      if (!existing) return prev;
      return {
        ...prev,
        answers: {
          ...prev.answers,
          [qid]: { ...existing, confidence: conf },
        },
      };
    });
  }, []);

  const clearAnswerForQuestion = useCallback((qid: string) => {
    setSessionReveal((prev) => {
      const copy = { ...prev };
      delete copy[qid];
      return copy;
    });
    setProgress((prev) => {
      const copy = { ...prev.answers };
      delete copy[qid];
      return { ...prev, answers: copy };
    });
  }, []);

  // Keyboard shortcuts for Tutor Practice
  useEffect(() => {
    if (tab !== 'practice' || !currentQuestion || licenseModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const key = e.key.toLowerCase();
      if (['a', 'b', 'c', 'd'].includes(key) && !e.metaKey && !e.ctrlKey) {
        if (key === 'b' && e.shiftKey) {
          e.preventDefault();
          toggleBookmark(currentQuestion.id);
          return;
        }
        const idx = key.charCodeAt(0) - 97;
        if (sessionReveal[currentQuestion.id] === undefined && !isCurrentLocked) {
          e.preventDefault();
          handleAnswerTutor(currentQuestion, idx);
        }
      } else if (['1', '2', '3', '4'].includes(key) && !e.metaKey && !e.ctrlKey) {
        const idx = Number(key) - 1;
        if (sessionReveal[currentQuestion.id] === undefined && !isCurrentLocked) {
          e.preventDefault();
          handleAnswerTutor(currentQuestion, idx);
        }
      } else if (key === 'arrowright' || (key === 'enter' && sessionReveal[currentQuestion.id] !== undefined)) {
        if (currentIdx < filteredQuestions.length - 1) {
          e.preventDefault();
          setCurrentIdx((i) => i + 1);
        }
      } else if (key === 'arrowleft') {
        if (currentIdx > 0) {
          e.preventDefault();
          setCurrentIdx((i) => i - 1);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, currentQuestion, currentIdx, filteredQuestions.length, sessionReveal, isCurrentLocked, licenseModalOpen, handleAnswerTutor, toggleBookmark]);

  // Pearls list for active subject
  const subjectPearls = useMemo(() => {
    if (!activePayload) return [];
    const seen = new Set<string>();
    const list: Array<{
      id: string;
      topic: string;
      pattern: QBankPattern;
      front: string;
      back: string;
      ref: string;
      origIdx: number;
    }> = [];
    activePayload.questions.forEach((q, idx) => {
      const pearlText = (q.pearl || q.explanation).trim();
      const key = pearlText.toLowerCase().slice(0, 120);
      if (pearlText.length < 18 || seen.has(key)) return;
      seen.add(key);
      list.push({
        id: q.id,
        topic: q.topic,
        pattern: q.pattern,
        front: q.stem.length > 220 ? `${q.stem.slice(0, 217)}…` : q.stem,
        back: `${q.choices[q.answerIndex]}\n\nHigh-yield pearl: ${pearlText}`,
        ref: q.reference,
        origIdx: idx,
      });
    });
    return list;
  }, [activePayload]);

  const orderedPearls = useMemo(() => {
    if (!pearlOrder) return subjectPearls;
    return pearlOrder.map((i) => subjectPearls[i]).filter(Boolean);
  }, [subjectPearls, pearlOrder]);

  const currentPearl = orderedPearls[pearlIdx] || null;
  const isPearlLocked = currentPearl ? !isLicensed && currentPearl.origIdx >= FREE_QUESTIONS_PER_SUBJECT : false;

  // Start mock exam
  const startMockExam = async () => {
    if (!isLicensed && mockCount > 15) {
      openUpgrade(
        'Free trial supports 15-item mock exams. Unlock 25, 50, and 100-item timed PLE simulations with a one-time license.',
      );
      return;
    }
    setMockBuilding(true);
    try {
      const targetIds =
        mockScope === 'single' ? [mockSubjectId] : QBANK_SUBJECTS.map((s) => s.id);
      const payloads = await Promise.all(targetIds.map((id) => fetchSubjectPayload(id)));
      const newCacheEntries: Record<string, QBankSubjectPayload> = {};
      payloads.forEach((p) => {
        newCacheEntries[p.id] = p;
      });
      setLoadedPayloads((prev) => ({ ...prev, ...newCacheEntries }));

      let pool: QBankQuestion[] = [];
      for (const p of payloads) {
        const subset = isLicensed ? p.questions : p.questions.slice(0, FREE_QUESTIONS_PER_SUBJECT);
        pool = pool.concat(subset);
      }
      const chosen = shuffleArray(pool).slice(0, Math.min(mockCount, pool.length));
      if (chosen.length === 0) {
        setNotice('No questions available for that selection.');
        return;
      }
      const totalSec = chosen.length * 72; // 1.2 min/item (2 hrs per 100 items, PRC PLE pacing)
      const label =
        mockScope === 'single'
          ? `${QBANK_SUBJECTS.find((s) => s.id === mockSubjectId)?.shortName || mockSubjectId} Mock (${chosen.length})`
          : `Mixed PLE Simulation (${chosen.length})`;

      setMockSession({
        title: label,
        subjectIds: targetIds,
        questions: chosen,
        responses: {},
        flagged: [],
        currentIndex: 0,
        remainingSec: totalSec,
        totalSec,
        paused: false,
        submitted: false,
        reviewFilter: 'all',
      });
    } catch {
      setNotice('Could not load mock exam questions. Please try again.');
    } finally {
      setMockBuilding(false);
    }
  };

  const submitMockExam = () => {
    setMockSession((prev) => {
      if (!prev || prev.submitted) return prev;
      let correct = 0;
      const bySubject: Record<string, { total: number; correct: number }> = {};
      const answerUpdates: QBankProgressState['answers'] = {};
      const nowIso = new Date().toISOString();

      for (const q of prev.questions) {
        if (!bySubject[q.subjectId]) bySubject[q.subjectId] = { total: 0, correct: 0 };
        bySubject[q.subjectId].total += 1;
        const sel = prev.responses[q.id];
        const ok = sel === q.answerIndex;
        if (ok) {
          correct += 1;
          bySubject[q.subjectId].correct += 1;
        }
        if (sel !== undefined) {
          answerUpdates[q.id] = {
            selectedIndex: sel,
            correct: ok,
            subjectId: q.subjectId,
            topic: q.topic,
            answeredAt: nowIso,
          };
        }
      }

      const result: MockExamResult = {
        id: `mock-${Date.now()}`,
        title: prev.title,
        subjectIds: prev.subjectIds,
        total: prev.questions.length,
        correct,
        percent: Math.round((correct / prev.questions.length) * 100),
        durationSec: Math.max(1, prev.totalSec - prev.remainingSec),
        completedAt: nowIso,
        bySubject,
      };

      setProgress((p) => ({
        ...p,
        answers: { ...p.answers, ...answerUpdates },
        mockHistory: [result, ...p.mockHistory].slice(0, 25),
      }));

      return { ...prev, submitted: true, paused: true, result };
    });
  };

  // Auto-submit when timer expires
  useEffect(() => {
    if (mockSession && !mockSession.submitted && mockSession.remainingSec === 0) {
      submitMockExam();
      setNotice('Time is up — your mock exam has been submitted.');
    }
  }, [mockSession?.remainingSec, mockSession?.submitted]);

  // Review queue items
  const reviewItems = useMemo(() => {
    const ids =
      reviewMode === 'missed'
        ? Object.entries(progress.answers)
            .filter(([, rec]) => !rec.correct)
            .map(([qid]) => qid)
        : progress.bookmarks;

    const results: QBankQuestion[] = [];
    const wanted = new Set(ids);
    for (const payload of Object.values(loadedPayloads)) {
      for (const q of payload.questions) {
        if (wanted.has(q.id)) results.push(q);
      }
    }
    return results;
  }, [reviewMode, progress.answers, progress.bookmarks, loadedPayloads]);

  // Backup Export / Import
  const exportBackupJson = () => {
    if (!isLicensed) {
      openUpgrade('Exporting progress backups requires a full Question Bank license.');
      return;
    }
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
    triggerDownload(blob, `med-board-qbank-progress-${new Date().toISOString().slice(0, 10)}.json`);
    setNotice('Progress backup downloaded.');
  };

  const importBackupJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<QBankProgressState>;
      if (!parsed.answers || typeof parsed.answers !== 'object') {
        setNotice('Invalid backup file.');
        return;
      }
      setProgress({
        answers: parsed.answers,
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
        masteredPearls: Array.isArray(parsed.masteredPearls) ? parsed.masteredPearls : [],
        mockHistory: Array.isArray(parsed.mockHistory) ? parsed.mockHistory : [],
        lastSubjectId:
          typeof parsed.lastSubjectId === 'string' ? parsed.lastSubjectId : 'anatomy',
      });
      setNotice('Progress backup restored.');
    } catch {
      setNotice('Could not read JSON backup.');
    }
  };

  const exportStudySheetHtml = async () => {
    if (!isLicensed) {
      openUpgrade('Printable offline study sheets are included with the full license.');
      return;
    }
    const payload = await ensureSubjectLoaded(activeSubjectId);
    if (!payload) return;
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const itemsHtml = payload.questions
      .map(
        (q, i) => `
      <div class="q">
        <div class="meta">#${i + 1} · ${esc(q.topic)} · ${esc(q.pattern)} · ${esc(q.difficulty)}</div>
        <p class="stem">${esc(q.stem)}</p>
        <ol type="A">${q.choices
          .map((c, ci) => `<li${ci === q.answerIndex ? ' class="ans"' : ''}>${esc(c)}</li>`)
          .join('')}</ol>
        <p class="exp"><strong>Rationale:</strong> ${esc(q.explanation)}${
          q.pearl ? `<br/><strong>Pearl:</strong> ${esc(q.pearl)}` : ''
        }</p>
      </div>`,
      )
      .join('');
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"/>
<title>${esc(payload.name)} — Medical Board Exam Question Bank</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #202339; max-width: 820px; margin: 32px auto; padding: 0 20px; line-height: 1.5; }
  h1 { font-size: 24px; margin: 0 0 4px; }
  .sub { color: #62677A; font-size: 13px; margin-bottom: 20px; }
  .q { border-top: 1px solid #E8E9F0; padding: 16px 0; page-break-inside: avoid; }
  .meta { font-size: 11px; color: #5146D8; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; }
  .stem { font-weight: 600; margin: 6px 0 8px; }
  ol { margin: 4px 0 8px 20px; padding: 0; font-size: 14px; }
  li.ans { font-weight: 700; color: #17694A; }
  .exp { background: #F5F6FA; padding: 10px 12px; border-radius: 8px; font-size: 13px; margin: 8px 0 0; }
  @media print { body { margin: 12px; } }
</style></head><body>
<h1>${esc(payload.name)}</h1>
<div class="sub">Licensed to: ${esc(user?.email || 'Owner')} · ${payload.questions.length} original board-style questions modeled on PLE topics & PH guidelines · The Idea Shelf</div>
${itemsHtml}
</body></html>`;
    triggerDownload(
      new Blob([html], { type: 'text/html;charset=utf-8' }),
      `ple-study-sheet-${payload.id}.html`,
    );
    setNotice(`Downloaded ${payload.shortName} printable study sheet.`);
  };

  const resetSubjectProgress = (subjectId: string) => {
    setProgress((prev) => {
      const nextAnswers: QBankProgressState['answers'] = {};
      for (const [k, v] of Object.entries(prev.answers)) {
        if (v.subjectId !== subjectId) nextAnswers[k] = v;
      }
      return { ...prev, answers: nextAnswers };
    });
    setSessionReveal({});
    setNotice(`Cleared saved answers for ${QBANK_SUBJECTS.find((s) => s.id === subjectId)?.shortName || subjectId}.`);
  };

  const tabItems: Array<{ id: QBankTab; label: string; icon: typeof BookOpen; badge?: number }> = [
    { id: 'dashboard', label: 'Subjects', icon: Target },
    { id: 'practice', label: 'Tutor Mode', icon: BookOpen },
    { id: 'mock', label: 'Mock Exam', icon: Clock },
    { id: 'pearls', label: 'Pearls', icon: Sparkles },
    {
      id: 'review',
      label: 'Review',
      icon: Layers,
      badge: overallStats.missedCount + overallStats.bookmarkedCount || undefined,
    },
  ];

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E8E9F0] pb-6 dark:border-[#353842]">
        <div className="flex items-start gap-4">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to StudyShelf"
            className="mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#E8E9F0] bg-[#FFFFFF] text-[#202339] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-3.5">
            <img
              src={productImg.src}
              alt={productImg.alt}
              className="hidden h-14 w-14 rounded-[14px] bg-[#F3F4F8] object-contain p-1.5 sm:block dark:bg-[#292C33]"
            />
            <div>
              <p className="text-[12px] font-semibold text-[#5146D8] dark:text-[#A7A2FF]">
                StudyShelf · Philippine Physician Licensure Exam Prep
              </p>
              <h1 className="mt-0.5 text-[24px] font-bold tracking-[-0.025em] text-[#202339] sm:text-[28px] dark:text-[#F4F5F8]">
                Medical Board Exam Question Bank
              </h1>
              <p className="mt-1 text-[13px] text-[#62677A] dark:text-[#B8BDCA]">
                <span className="font-mono font-medium text-[#202339] tabular-nums dark:text-[#F4F5F8]">
                  {QBANK_TOTAL_QUESTIONS.toLocaleString()}
                </span>{' '}
                original board-style questions across all 12 official PLE subjects (152–187 per subject).
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setOwnerPreviewTrial((v) => !v)}
              className="h-9 rounded-[10px] border border-[#E8E9F0] bg-[#FFFFFF] px-3 text-[12px] font-medium text-[#62677A] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#B8BDCA]"
            >
              {ownerPreviewTrial ? 'Viewing as Free Trial' : 'Owner Full Access'}
            </button>
          )}
          {isLicensed ? (
            <span className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[#EAF9F1] px-3 text-[12px] font-semibold text-[#1C7450] dark:bg-[#1E312A] dark:text-[#8EE0BA]">
              <ShieldCheck className="h-4 w-4" />
              Full Bank Unlocked
            </span>
          ) : (
            <button
              type="button"
              onClick={() =>
                openUpgrade(
                  `Unlock all ${QBANK_TOTAL_QUESTIONS.toLocaleString()} questions, 25–100 item timed mock exams, offline printable study sheets, and progress backups.`,
                )
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[#5146D8] px-4 text-[12px] font-semibold text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C]"
            >
              <Lock className="h-3.5 w-3.5" />
              Unlock Full Bank · PHP {QBANK_PRICE_PHP}
            </button>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 rounded-[12px] border border-[#E8E9F0] bg-[#F3F4F8] p-1 dark:border-[#353842] dark:bg-[#22242A]">
          {tabItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-[9px] px-3.5 text-[13px] font-medium transition ${
                  active
                    ? 'bg-[#FFFFFF] text-[#202339] shadow-xs dark:bg-[#2F333C] dark:text-[#F4F5F8]'
                    : 'text-[#62677A] hover:text-[#202339] dark:text-[#B8BDCA] dark:hover:text-[#F4F5F8]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="ml-0.5 font-mono text-[11px] font-semibold text-[#5146D8] tabular-nums dark:text-[#A7A2FF]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {notice && (
          <p className="rounded-[8px] bg-[#EEF1FF] px-3 py-1.5 text-[12px] font-medium text-[#4338CA] dark:bg-[#282B47] dark:text-[#C5C2FF]">
            {notice}
          </p>
        )}
      </div>

      {/* ===================== DASHBOARD TAB ===================== */}
      {tab === 'dashboard' && (
        <div className="mt-6 space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              {
                label: 'Answered',
                value: `${overallStats.totalAnswered} / ${QBANK_TOTAL_QUESTIONS.toLocaleString()}`,
                sub: `${Math.round((overallStats.totalAnswered / QBANK_TOTAL_QUESTIONS) * 100)}% completed`,
              },
              {
                label: 'Overall Accuracy',
                value: overallStats.totalAnswered > 0 ? `${overallStats.accuracy}%` : '—',
                sub:
                  overallStats.totalAnswered > 0
                    ? `${overallStats.totalCorrect} correct · 75% PLE benchmark`
                    : 'Answer questions to track',
              },
              {
                label: 'Missed Queue',
                value: String(overallStats.missedCount),
                sub: 'Ready for targeted review',
              },
              {
                label: 'Mock Exams',
                value: String(progress.mockHistory.length),
                sub:
                  progress.mockHistory.length > 0
                    ? `Latest: ${progress.mockHistory[0].percent}%`
                    : 'Try a timed simulation',
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-[14px] border border-[#E8E9F0] bg-[#FFFFFF] p-4 dark:border-[#353842] dark:bg-[#22242A]"
              >
                <p className="text-[12px] font-medium text-[#62677A] dark:text-[#B8BDCA]">{kpi.label}</p>
                <p className="mt-1 font-mono text-[22px] font-semibold tracking-tight text-[#202339] tabular-nums dark:text-[#F4F5F8]">
                  {kpi.value}
                </p>
                <p className="mt-0.5 text-[11px] text-[#62677A] dark:text-[#9CA3B3]">{kpi.sub}</p>
              </div>
            ))}
          </div>

          {/* Transparent sourcing & license note */}
          <div className="rounded-[14px] border border-[#E8E9F0] bg-[#F6F7FB] px-4 py-3 text-[12.5px] leading-relaxed text-[#4F5468] dark:border-[#353842] dark:bg-[#1E2026] dark:text-[#B8BDCA]">
            <strong className="text-[#202339] dark:text-[#F4F5F8]">About this bank:</strong> All{' '}
            {QBANK_TOTAL_QUESTIONS.toLocaleString()} MCQs are <em>original, clinically reviewed board-style questions</em> modeled on publicly discussed recurring PRC PLE recall themes, 1.5-step clinical vignettes, and Philippine guidelines (DOH NIP/EPI, NTP TB, Dengue, IMNCI, RA 2382, RA 9165, RA 11223) — not verbatim copyrighted exam leaks.
            {!isLicensed && (
              <span>
                {' '}
                Your free trial unlocks the first <strong>{FREE_QUESTIONS_PER_SUBJECT} questions per subject (180 free)</strong> plus 15-item mock exams.
              </span>
            )}
          </div>

          {/* Day 1–4 12-Subject Mastery Grid */}
          {([1, 2, 3, 4] as const).map((day) => {
            const subjects = QBANK_SUBJECTS.filter((s) => s.day === day);
            return (
              <section key={day} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                    {DAY_LABELS[day]}
                  </h2>
                  <span className="font-mono text-[12px] text-[#62677A] tabular-nums dark:text-[#9CA3B3]">
                    {subjects.reduce((acc, s) => acc + s.questionCount, 0)} questions
                  </span>
                </div>
                <div className="grid gap-3 md:grid-cols-3">
                  {subjects.map((sub) => {
                    const st = overallStats.bySubject[sub.id] || { answered: 0, correct: 0, missed: 0 };
                    const pctDone = Math.round((st.answered / sub.questionCount) * 100);
                    const acc = st.answered > 0 ? Math.round((st.correct / st.answered) * 100) : null;
                    return (
                      <div
                        key={sub.id}
                        className="flex flex-col rounded-[16px] border border-[#E8E9F0] bg-[#FFFFFF] p-4 transition hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#22242A]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-[15px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                              {sub.name}
                            </h3>
                            <p className="mt-0.5 font-mono text-[11px] text-[#62677A] tabular-nums dark:text-[#9CA3B3]">
                              {sub.questionCount} Qs · {sub.topics.length} topics
                            </p>
                          </div>
                          {acc !== null && (
                            <span
                              className={`shrink-0 rounded-[7px] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                                acc >= 75
                                  ? 'bg-[#EAF9F1] text-[#1C7450] dark:bg-[#1E312A] dark:text-[#8EE0BA]'
                                  : acc >= 55
                                  ? 'bg-[#FFF3E9] text-[#9A4B16] dark:bg-[#3A291F] dark:text-[#FFC092]'
                                  : 'bg-[#FDEEEE] text-[#B03931] dark:bg-[#3C2222] dark:text-[#FFA39D]'
                              }`}
                            >
                              {acc}%
                            </span>
                          )}
                        </div>
                        <p className="mt-2 line-clamp-2 flex-1 text-[12.5px] leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">
                          {sub.description}
                        </p>
                        <div className="mt-3">
                          <div className="flex justify-between text-[11px] text-[#62677A] dark:text-[#9CA3B3]">
                            <span>
                              {st.answered} / {sub.questionCount} done
                            </span>
                            <span className="font-mono tabular-nums">{pctDone}%</span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#ECEEF5] dark:bg-[#30343E]">
                            <div
                              className="h-full rounded-full bg-[#5146D8] transition-all dark:bg-[#A7A2FF]"
                              style={{ width: `${Math.min(100, pctDone)}%` }}
                            />
                          </div>
                        </div>
                        <div className="mt-3.5 flex gap-2">
                          <button
                            type="button"
                            onClick={() => openSubject(sub.id, 'practice')}
                            className="flex-1 rounded-[9px] bg-[#5146D8] px-3 py-2 text-[12px] font-semibold text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C]"
                          >
                            Practice
                          </button>
                          <button
                            type="button"
                            onClick={() => openSubject(sub.id, 'pearls')}
                            className="rounded-[9px] border border-[#E8E9F0] bg-[#FAFAFC] px-3 py-2 text-[12px] font-medium text-[#202339] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
                          >
                            Pearls
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMockScope('single');
                              setMockSubjectId(sub.id);
                              setMockSession(null);
                              setTab('mock');
                            }}
                            className="rounded-[9px] border border-[#E8E9F0] bg-[#FAFAFC] px-3 py-2 text-[12px] font-medium text-[#202339] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
                          >
                            Mock
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {/* Recent Mock Exams */}
          {progress.mockHistory.length > 0 && (
            <section className="rounded-[16px] border border-[#E8E9F0] bg-[#FFFFFF] p-5 dark:border-[#353842] dark:bg-[#22242A]">
              <h2 className="text-[15px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                Recent Mock Exam Results
              </h2>
              <div className="mt-3 divide-y divide-[#E8E9F0] text-[13px] dark:divide-[#353842]">
                {progress.mockHistory.slice(0, 6).map((m) => (
                  <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div>
                      <p className="font-medium text-[#202339] dark:text-[#F4F5F8]">{m.title}</p>
                      <p className="text-[11px] text-[#62677A] dark:text-[#9CA3B3]">
                        {new Date(m.completedAt).toLocaleString()} · {formatTimer(m.durationSec)} elapsed
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[12px] text-[#62677A] tabular-nums dark:text-[#B8BDCA]">
                        {m.correct}/{m.total}
                      </span>
                      <span
                        className={`rounded-[7px] px-2 py-0.5 font-mono text-[12px] font-semibold tabular-nums ${
                          m.percent >= 75
                            ? 'bg-[#EAF9F1] text-[#1C7450] dark:bg-[#1E312A] dark:text-[#8EE0BA]'
                            : 'bg-[#FDEEEE] text-[#B03931] dark:bg-[#3C2222] dark:text-[#FFA39D]'
                        }`}
                      >
                        {m.percent}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ===================== TUTOR PRACTICE TAB ===================== */}
      {tab === 'practice' && (
        <div className="mt-6 space-y-4">
          {/* Controls bar */}
          <div className="grid gap-2.5 rounded-[14px] border border-[#E8E9F0] bg-[#FFFFFF] p-3.5 sm:grid-cols-2 lg:grid-cols-5 dark:border-[#353842] dark:bg-[#22242A]">
            <select
              value={activeSubjectId}
              onChange={(e) => openSubject(e.target.value, 'practice')}
              aria-label="Subject"
              className="h-9 rounded-[9px] border border-[#E8E9F0] bg-[#FAFAFC] px-2.5 text-[12.5px] font-medium text-[#202339] outline-none focus:border-[#5146D8] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
            >
              {QBANK_SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  Day {s.day} · {s.shortName} ({s.questionCount})
                </option>
              ))}
            </select>
            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              aria-label="Topic filter"
              className="h-9 rounded-[9px] border border-[#E8E9F0] bg-[#FAFAFC] px-2.5 text-[12.5px] text-[#202339] outline-none focus:border-[#5146D8] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
            >
              <option value="all">All Topics ({activeSubjectMeta.topics.length})</option>
              {activeSubjectMeta.topics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <select
              value={patternFilter}
              onChange={(e) => setPatternFilter(e.target.value)}
              aria-label="Pattern filter"
              className="h-9 rounded-[9px] border border-[#E8E9F0] bg-[#FAFAFC] px-2.5 text-[12.5px] text-[#202339] outline-none focus:border-[#5146D8] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
            >
              <option value="all">All Patterns</option>
              {(['Clinical Vignette', '1.5-Step Concept', 'Recall Pattern', 'PH Guideline'] as QBankPattern[]).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              aria-label="Difficulty filter"
              className="h-9 rounded-[9px] border border-[#E8E9F0] bg-[#FAFAFC] px-2.5 text-[12.5px] text-[#202339] outline-none focus:border-[#5146D8] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
            >
              <option value="all">All Difficulties</option>
              <option value="Foundational">Foundational</option>
              <option value="Core">Core</option>
              <option value="Hard">Hard</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              aria-label="Status filter"
              className="h-9 rounded-[9px] border border-[#E8E9F0] bg-[#FAFAFC] px-2.5 text-[12.5px] text-[#202339] outline-none focus:border-[#5146D8] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
            >
              <option value="all">All Statuses</option>
              <option value="unanswered">Unanswered</option>
              <option value="missed">Missed</option>
              <option value="bookmarked">Bookmarked</option>
            </select>
          </div>

          {loadingSubject && !activePayload ? (
            <div className="rounded-[16px] border border-[#E8E9F0] bg-[#FFFFFF] p-12 text-center text-[13px] text-[#62677A] dark:border-[#353842] dark:bg-[#22242A] dark:text-[#B8BDCA]">
              Loading {activeSubjectMeta.name} question bank…
            </div>
          ) : loadError ? (
            <div className="rounded-[16px] border border-[#F5CACA] bg-[#FDEEEE] p-8 text-center text-[13px] text-[#B03931]">
              {loadError}
            </div>
          ) : !currentQuestion ? (
            <div className="rounded-[16px] border border-[#E8E9F0] bg-[#FFFFFF] p-10 text-center dark:border-[#353842] dark:bg-[#22242A]">
              <p className="text-[14px] font-medium text-[#202339] dark:text-[#F4F5F8]">
                No questions match the current filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setTopicFilter('all');
                  setDifficultyFilter('all');
                  setPatternFilter('all');
                  setStatusFilter('all');
                }}
                className="mt-3 h-9 rounded-[9px] bg-[#5146D8] px-4 text-[12px] font-semibold text-white dark:bg-[#A7A2FF] dark:text-[#17181C]"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Main question card */}
              <div className="rounded-[18px] border border-[#E8E9F0] bg-[#FFFFFF] p-5 sm:p-7 lg:col-span-8 dark:border-[#353842] dark:bg-[#22242A]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12px] font-semibold text-[#5146D8] tabular-nums dark:text-[#A7A2FF]">
                      Q{currentIdx + 1} / {filteredQuestions.length}
                    </span>
                    <span className={`rounded-[6px] px-2 py-0.5 text-[11px] font-semibold ${PATTERN_COLORS[currentQuestion.pattern]}`}>
                      {currentQuestion.pattern}
                    </span>
                    <span className="rounded-[6px] bg-[#F3F4F8] px-2 py-0.5 text-[11px] font-medium text-[#62677A] dark:bg-[#292C33] dark:text-[#B8BDCA]">
                      {currentQuestion.topic} · {currentQuestion.difficulty}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleBookmark(currentQuestion.id)}
                      title="Bookmark question"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#E8E9F0] bg-[#FAFAFC] text-[#62677A] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#292C33] dark:text-[#B8BDCA]"
                    >
                      {progress.bookmarks.includes(currentQuestion.id) ? (
                        <BookmarkCheck className="h-4 w-4 text-[#5146D8] dark:text-[#A7A2FF]" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {isCurrentLocked ? (
                  <div className="mt-6 rounded-[14px] border border-[#E8E9F0] bg-[#FAFAFC] p-8 text-center dark:border-[#353842] dark:bg-[#1E2026]">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF1FF] text-[#5146D8] dark:bg-[#2A2D45] dark:text-[#A7A2FF]">
                      <Lock className="h-5 w-5" />
                    </div>
                    <h3 className="mt-3 text-[17px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                      Item #{currentOriginalIndex + 1} is part of the Full Bank
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">
                      Your free trial covers the first {FREE_QUESTIONS_PER_SUBJECT} questions in every subject (180 free). Unlock all {QBANK_TOTAL_QUESTIONS.toLocaleString()} MCQs, 25–100 item mock exams, and printable study sheets with a one-time license.
                    </p>
                    <button
                      type="button"
                      onClick={() => openUpgrade()}
                      className="mt-4 inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#5146D8] px-5 text-[13px] font-semibold text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C]"
                    >
                      Unlock Full Bank · PHP {QBANK_PRICE_PHP}
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="mt-5 text-[16px] leading-[1.65] font-medium text-[#202339] sm:text-[17px] dark:text-[#F4F5F8]">
                      {currentQuestion.stem}
                    </p>

                    <div className="mt-5 space-y-2.5">
                      {currentQuestion.choices.map((choice, idx) => {
                        const revealedChoice =
                          sessionReveal[currentQuestion.id] ??
                          (statusFilter === 'missed' || statusFilter === 'bookmarked'
                            ? undefined
                            : progress.answers[currentQuestion.id]?.selectedIndex);
                        const isAnswered = revealedChoice !== undefined;
                        const isCorrectChoice = idx === currentQuestion.answerIndex;
                        const isSelected = idx === revealedChoice;

                        let style =
                          'border-[#E8E9F0] bg-[#FAFAFC] hover:border-[#5146D8]/50 text-[#202339] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]';
                        if (isAnswered) {
                          if (isCorrectChoice) {
                            style =
                              'border-[#2E9D6F] bg-[#EAF9F1] text-[#144B34] dark:border-[#3E9E75] dark:bg-[#1C3229] dark:text-[#A4E9C9]';
                          } else if (isSelected) {
                            style =
                              'border-[#D95B52] bg-[#FDEEEE] text-[#8E251F] dark:border-[#B94A43] dark:bg-[#3A2221] dark:text-[#FFB4AF]';
                          } else {
                            style =
                              'border-[#E8E9F0] bg-[#FAFAFC] text-[#62677A] opacity-75 dark:border-[#353842] dark:bg-[#1E2026] dark:text-[#9CA3B3]';
                          }
                        }

                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={isAnswered}
                            onClick={() => handleAnswerTutor(currentQuestion, idx)}
                            className={`flex w-full items-start gap-3 rounded-[12px] border px-4 py-3 text-left text-[14px] leading-snug transition ${style}`}
                          >
                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border border-current/25 font-mono text-[12px] font-semibold">
                              {CHOICE_LETTERS[idx]}
                            </span>
                            <span className="flex-1">{choice}</span>
                            {isAnswered && isCorrectChoice && (
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1C7450] dark:text-[#8EE0BA]" />
                            )}
                            {isAnswered && isSelected && !isCorrectChoice && (
                              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B03931] dark:text-[#FFA39D]" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Rationale block */}
                    {(sessionReveal[currentQuestion.id] !== undefined ||
                      (statusFilter !== 'missed' &&
                        statusFilter !== 'bookmarked' &&
                        progress.answers[currentQuestion.id] !== undefined)) && (
                      <div className="mt-5 space-y-3 rounded-[14px] border border-[#E8E9F0] bg-[#F6F7FB] p-4 dark:border-[#353842] dark:bg-[#1C1E24]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 text-[12.5px] font-semibold ${
                              (sessionReveal[currentQuestion.id] ??
                                progress.answers[currentQuestion.id]?.selectedIndex) ===
                              currentQuestion.answerIndex
                                ? 'text-[#1C7450] dark:text-[#8EE0BA]'
                                : 'text-[#B03931] dark:text-[#FFA39D]'
                            }`}
                          >
                            {(sessionReveal[currentQuestion.id] ??
                              progress.answers[currentQuestion.id]?.selectedIndex) ===
                            currentQuestion.answerIndex
                              ? 'Correct'
                              : `Incorrect — Correct answer: ${CHOICE_LETTERS[currentQuestion.answerIndex]}`}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {(['sure', 'guess'] as const).map((conf) => (
                              <button
                                key={conf}
                                type="button"
                                onClick={() => setConfidence(currentQuestion.id, conf)}
                                className={`rounded-[7px] border px-2 py-0.5 text-[11px] font-medium ${
                                  progress.answers[currentQuestion.id]?.confidence === conf
                                    ? 'border-[#5146D8] bg-[#EEF1FF] text-[#4338CA] dark:border-[#A7A2FF] dark:bg-[#2B2E48] dark:text-[#C5C2FF]'
                                    : 'border-[#E8E9F0] bg-[#FFFFFF] text-[#62677A] dark:border-[#353842] dark:bg-[#22242A] dark:text-[#9CA3B3]'
                                }`}
                              >
                                {conf === 'sure' ? 'Sure' : 'Guess'}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => clearAnswerForQuestion(currentQuestion.id)}
                              className="inline-flex items-center gap-1 rounded-[7px] border border-[#E8E9F0] bg-[#FFFFFF] px-2 py-0.5 text-[11px] text-[#62677A] hover:text-[#202339] dark:border-[#353842] dark:bg-[#22242A] dark:text-[#9CA3B3]"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Retry
                            </button>
                          </div>
                        </div>
                        <p className="text-[13.5px] leading-relaxed text-[#2F3349] dark:text-[#D5D9E4]">
                          {currentQuestion.explanation}
                        </p>
                        {currentQuestion.pearl && (
                          <div className="rounded-[10px] border border-[#DFE3FF] bg-[#EEF1FF] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#3730A3] dark:border-[#363B66] dark:bg-[#242742] dark:text-[#C9C6FF]">
                            <strong className="font-semibold">High-yield pearl:</strong>{' '}
                            {currentQuestion.pearl}
                          </div>
                        )}
                        <p className="text-[11px] text-[#62677A] dark:text-[#9CA3B3]">
                          Reference: {currentQuestion.reference}
                        </p>
                      </div>
                    )}
                  </>
                )}

                {/* Navigation footer */}
                <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E9F0] pt-4 dark:border-[#353842]">
                  <button
                    type="button"
                    disabled={currentIdx <= 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[9px] border border-[#E8E9F0] bg-[#FFFFFF] px-3.5 text-[12.5px] font-medium text-[#202339] disabled:opacity-40 dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Previous
                  </button>
                  <p className="hidden text-[11px] text-[#62677A] sm:block dark:text-[#9CA3B3]">
                    Keys: A–D answer · Enter/→ next · ← prev
                  </p>
                  <button
                    type="button"
                    disabled={currentIdx >= filteredQuestions.length - 1}
                    onClick={() =>
                      setCurrentIdx((i) => Math.min(filteredQuestions.length - 1, i + 1))
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-[9px] bg-[#5146D8] px-4 text-[12.5px] font-semibold text-white disabled:opacity-40 dark:bg-[#A7A2FF] dark:text-[#17181C]"
                  >
                    Next
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Right sidebar navigator & actions */}
              <div className="space-y-4 lg:col-span-4">
                <div className="rounded-[16px] border border-[#E8E9F0] bg-[#FFFFFF] p-4 dark:border-[#353842] dark:bg-[#22242A]">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[13px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                      {activeSubjectMeta.shortName} Navigator
                    </h3>
                    <span className="font-mono text-[11px] text-[#62677A] tabular-nums dark:text-[#9CA3B3]">
                      {filteredQuestions.length} items
                    </span>
                  </div>
                  <div className="mt-3 grid max-h-[290px] grid-cols-8 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-10 lg:grid-cols-7">
                    {filteredQuestions.map((q, idx) => {
                      const origIdx = subjectQuestionIndex.get(q.id) ?? idx;
                      const locked = !isLicensed && origIdx >= FREE_QUESTIONS_PER_SUBJECT;
                      const rec = progress.answers[q.id];
                      const active = idx === currentIdx;
                      let cls =
                        'bg-[#F3F4F8] text-[#4B5063] dark:bg-[#2B2F38] dark:text-[#B8BDCA]';
                      if (locked) {
                        cls = 'bg-[#F3F4F8] text-[#9CA3B3] opacity-60 dark:bg-[#22242A] dark:text-[#666C7A]';
                      } else if (rec?.correct) {
                        cls = 'bg-[#EAF9F1] text-[#1C7450] dark:bg-[#1E312A] dark:text-[#8EE0BA]';
                      } else if (rec && !rec.correct) {
                        cls = 'bg-[#FDEEEE] text-[#B03931] dark:bg-[#3A2221] dark:text-[#FFA39D]';
                      }
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setCurrentIdx(idx)}
                          className={`h-8 rounded-[7px] font-mono text-[11px] font-medium tabular-nums transition ${cls} ${
                            active ? 'ring-2 ring-[#5146D8] dark:ring-[#A7A2FF]' : ''
                          }`}
                        >
                          {locked ? '•' : idx + 1}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E8E9F0] pt-3 dark:border-[#353842]">
                    <button
                      type="button"
                      onClick={exportStudySheetHtml}
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[8px] border border-[#E8E9F0] bg-[#FAFAFC] px-2.5 text-[11.5px] font-medium text-[#202339] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Study Sheet
                    </button>
                    <button
                      type="button"
                      onClick={() => resetSubjectProgress(activeSubjectId)}
                      className="inline-flex h-8 items-center justify-center gap-1 rounded-[8px] border border-[#E8E9F0] bg-[#FAFAFC] px-2.5 text-[11.5px] font-medium text-[#62677A] hover:text-[#B03931] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#B8BDCA]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset
                    </button>
                  </div>
                </div>

                <div className="rounded-[16px] border border-[#E8E9F0] bg-[#FFFFFF] p-4 dark:border-[#353842] dark:bg-[#22242A]">
                  <h3 className="text-[13px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                    High-Yield Focus
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">
                    {activeSubjectMeta.highYieldFocus.map((pt) => (
                      <li key={pt} className="flex gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#5146D8] dark:bg-[#A7A2FF]" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-[11px] text-[#62677A] dark:text-[#9CA3B3]">
                    Primary refs: {activeSubjectMeta.defaultRef}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================== TIMED MOCK EXAM TAB ===================== */}
      {tab === 'mock' && (
        <div className="mt-6">
          {!mockSession ? (
            <div className="mx-auto max-w-2xl rounded-[18px] border border-[#E8E9F0] bg-[#FFFFFF] p-6 sm:p-8 dark:border-[#353842] dark:bg-[#22242A]">
              <h2 className="text-[20px] font-bold tracking-tight text-[#202339] dark:text-[#F4F5F8]">
                Configure Timed Mock Exam
              </h2>
              <p className="mt-1 text-[13px] text-[#62677A] dark:text-[#B8BDCA]">
                Standard PLE pacing (1.2 minutes per item — 2 hours per 100 items). Scores are saved to your dashboard automatically.
              </p>

              <div className="mt-6 space-y-5">
                <div>
                  <label className="text-[12px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                    Exam Scope
                  </label>
                  <div className="mt-2 grid grid-cols-2 gap-2.5">
                    {(
                      [
                        { id: 'single', label: 'Single Subject', sub: 'Drill one PRC subject' },
                        { id: 'mixed', label: 'Mixed PLE (All 12)', sub: 'Cross-day simulation' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setMockScope(opt.id)}
                        className={`rounded-[12px] border p-3.5 text-left transition ${
                          mockScope === opt.id
                            ? 'border-[#5146D8] bg-[#EEF1FF]/70 dark:border-[#A7A2FF] dark:bg-[#2A2D45]'
                            : 'border-[#E8E9F0] bg-[#FAFAFC] dark:border-[#353842] dark:bg-[#292C33]'
                        }`}
                      >
                        <p className="text-[13.5px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                          {opt.label}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-[#62677A] dark:text-[#B8BDCA]">
                          {opt.sub}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {mockScope === 'single' && (
                  <div>
                    <label className="text-[12px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                      Subject
                    </label>
                    <select
                      value={mockSubjectId}
                      onChange={(e) => setMockSubjectId(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-[10px] border border-[#E8E9F0] bg-[#FAFAFC] px-3 text-[13.5px] text-[#202339] outline-none focus:border-[#5146D8] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
                    >
                      {QBANK_SUBJECTS.map((s) => (
                        <option key={s.id} value={s.id}>
                          Day {s.day} · {s.name} ({s.questionCount} questions)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="text-[12px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                    Number of Questions
                  </label>
                  <div className="mt-2 grid grid-cols-4 gap-2">
                    {[15, 25, 50, 100].map((n) => {
                      const locked = !isLicensed && n > 15;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            if (locked) {
                              openUpgrade(
                                'Free trial includes 15-item mock exams. Unlock 25, 50, and 100-item PLE simulations with a full license.',
                              );
                            } else {
                              setMockCount(n);
                            }
                          }}
                          className={`relative rounded-[10px] border py-2.5 font-mono text-[14px] font-semibold tabular-nums transition ${
                            mockCount === n && !locked
                              ? 'border-[#5146D8] bg-[#EEF1FF] text-[#4338CA] dark:border-[#A7A2FF] dark:bg-[#2A2D45] dark:text-[#C5C2FF]'
                              : locked
                              ? 'border-[#E8E9F0] bg-[#FAFAFC] text-[#9CA3B3] dark:border-[#353842] dark:bg-[#1E2026]'
                              : 'border-[#E8E9F0] bg-[#FAFAFC] text-[#202339] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]'
                          }`}
                        >
                          {n}
                          {locked && <Lock className="mx-auto mt-0.5 h-3 w-3 opacity-70" />}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-[12px] text-[#62677A] dark:text-[#9CA3B3]">
                    Duration: <span className="font-mono">{formatTimer(mockCount * 72)}</span>
                  </p>
                </div>

                <button
                  type="button"
                  disabled={mockBuilding}
                  onClick={startMockExam}
                  className="h-11 w-full rounded-[11px] bg-[#5146D8] text-[14px] font-semibold text-white hover:bg-[#4237C4] disabled:opacity-50 dark:bg-[#A7A2FF] dark:text-[#17181C]"
                >
                  {mockBuilding ? 'Assembling exam…' : `Start Timed Mock (${mockCount} items)`}
                </button>
              </div>
            </div>
          ) : !mockSession.submitted ? (
            /* Active timed exam runner */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#E8E9F0] bg-[#FFFFFF] px-4 py-3 dark:border-[#353842] dark:bg-[#22242A]">
                <div>
                  <p className="text-[13.5px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                    {mockSession.title}
                  </p>
                  <p className="text-[11.5px] text-[#62677A] dark:text-[#9CA3B3]">
                    {Object.keys(mockSession.responses).length} of {mockSession.questions.length} answered
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex h-9 items-center gap-1.5 rounded-[9px] px-3 font-mono text-[14px] font-semibold tabular-nums ${
                      mockSession.remainingSec < 300
                        ? 'bg-[#FDEEEE] text-[#B03931] dark:bg-[#3A2221] dark:text-[#FFA39D]'
                        : 'bg-[#F3F4F8] text-[#202339] dark:bg-[#292C33] dark:text-[#F4F5F8]'
                    }`}
                  >
                    <Clock className="h-4 w-4" />
                    {formatTimer(mockSession.remainingSec)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setMockSession((prev) => (prev ? { ...prev, paused: !prev.paused } : prev))
                    }
                    className="inline-flex h-9 items-center gap-1 rounded-[9px] border border-[#E8E9F0] bg-[#FAFAFC] px-3 text-[12px] font-medium text-[#202339] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
                  >
                    {mockSession.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                    {mockSession.paused ? 'Resume' : 'Pause'}
                  </button>
                  <button
                    type="button"
                    onClick={submitMockExam}
                    className="h-9 rounded-[9px] bg-[#5146D8] px-4 text-[12px] font-semibold text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C]"
                  >
                    Submit Exam
                  </button>
                </div>
              </div>

              {mockSession.paused ? (
                <div className="rounded-[18px] border border-[#E8E9F0] bg-[#FFFFFF] p-12 text-center dark:border-[#353842] dark:bg-[#22242A]">
                  <p className="text-[16px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                    Exam paused
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setMockSession((prev) => (prev ? { ...prev, paused: false } : prev))
                    }
                    className="mt-4 h-10 rounded-[10px] bg-[#5146D8] px-5 text-[13px] font-semibold text-white dark:bg-[#A7A2FF] dark:text-[#17181C]"
                  >
                    Resume Exam
                  </button>
                </div>
              ) : (
                (() => {
                  const mq = mockSession.questions[mockSession.currentIndex];
                  const selected = mockSession.responses[mq.id];
                  const isFlagged = mockSession.flagged.includes(mq.id);
                  return (
                    <div className="grid gap-5 lg:grid-cols-12">
                      <div className="rounded-[18px] border border-[#E8E9F0] bg-[#FFFFFF] p-5 sm:p-7 lg:col-span-8 dark:border-[#353842] dark:bg-[#22242A]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[12px] font-semibold text-[#5146D8] tabular-nums dark:text-[#A7A2FF]">
                            Item {mockSession.currentIndex + 1} / {mockSession.questions.length}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setMockSession((prev) => {
                                if (!prev) return prev;
                                const exists = prev.flagged.includes(mq.id);
                                return {
                                  ...prev,
                                  flagged: exists
                                    ? prev.flagged.filter((x) => x !== mq.id)
                                    : [...prev.flagged, mq.id],
                                };
                              })
                            }
                            className={`inline-flex h-8 items-center gap-1.5 rounded-[8px] border px-2.5 text-[12px] font-medium ${
                              isFlagged
                                ? 'border-[#FFA568] bg-[#FFF3E9] text-[#A44A14] dark:border-[#7B4B28] dark:bg-[#3A291F] dark:text-[#FFC092]'
                                : 'border-[#E8E9F0] bg-[#FAFAFC] text-[#62677A] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#B8BDCA]'
                            }`}
                          >
                            <Flag className="h-3.5 w-3.5" />
                            {isFlagged ? 'Flagged' : 'Flag'}
                          </button>
                        </div>

                        <p className="mt-4 text-[16px] leading-[1.65] font-medium text-[#202339] dark:text-[#F4F5F8]">
                          {mq.stem}
                        </p>

                        <div className="mt-5 space-y-2.5">
                          {mq.choices.map((c, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() =>
                                setMockSession((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        responses: { ...prev.responses, [mq.id]: idx },
                                      }
                                    : prev,
                                )
                              }
                              className={`flex w-full items-start gap-3 rounded-[12px] border px-4 py-3 text-left text-[14px] transition ${
                                selected === idx
                                  ? 'border-[#5146D8] bg-[#EEF1FF] text-[#202339] dark:border-[#A7A2FF] dark:bg-[#2A2D45] dark:text-[#F4F5F8]'
                                  : 'border-[#E8E9F0] bg-[#FAFAFC] text-[#202339] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]'
                              }`}
                            >
                              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border border-current/25 font-mono text-[12px] font-semibold">
                                {CHOICE_LETTERS[idx]}
                              </span>
                              <span>{c}</span>
                            </button>
                          ))}
                        </div>

                        <div className="mt-6 flex justify-between border-t border-[#E8E9F0] pt-4 dark:border-[#353842]">
                          <button
                            type="button"
                            disabled={mockSession.currentIndex <= 0}
                            onClick={() =>
                              setMockSession((prev) =>
                                prev
                                  ? { ...prev, currentIndex: Math.max(0, prev.currentIndex - 1) }
                                  : prev,
                              )
                            }
                            className="inline-flex h-9 items-center gap-1.5 rounded-[9px] border border-[#E8E9F0] bg-[#FFFFFF] px-3.5 text-[12.5px] font-medium disabled:opacity-40 dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Prev
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (mockSession.currentIndex >= mockSession.questions.length - 1) {
                                submitMockExam();
                              } else {
                                setMockSession((prev) =>
                                  prev ? { ...prev, currentIndex: prev.currentIndex + 1 } : prev,
                                );
                              }
                            }}
                            className="inline-flex h-9 items-center gap-1.5 rounded-[9px] bg-[#5146D8] px-4 text-[12.5px] font-semibold text-white dark:bg-[#A7A2FF] dark:text-[#17181C]"
                          >
                            {mockSession.currentIndex >= mockSession.questions.length - 1
                              ? 'Finish & Submit'
                              : 'Next'}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="rounded-[16px] border border-[#E8E9F0] bg-[#FFFFFF] p-4 lg:col-span-4 dark:border-[#353842] dark:bg-[#22242A]">
                        <h3 className="text-[13px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                          Answer Sheet
                        </h3>
                        <div className="mt-3 grid max-h-[340px] grid-cols-7 gap-1.5 overflow-y-auto pr-1">
                          {mockSession.questions.map((q, idx) => {
                            const answered = mockSession.responses[q.id] !== undefined;
                            const fl = mockSession.flagged.includes(q.id);
                            return (
                              <button
                                key={q.id}
                                type="button"
                                onClick={() =>
                                  setMockSession((prev) => (prev ? { ...prev, currentIndex: idx } : prev))
                                }
                                className={`h-8 rounded-[7px] font-mono text-[11px] font-medium tabular-nums ${
                                  fl
                                    ? 'bg-[#FFF3E9] text-[#A44A14] dark:bg-[#3A291F] dark:text-[#FFC092]'
                                    : answered
                                    ? 'bg-[#EEF1FF] text-[#4338CA] dark:bg-[#2A2D45] dark:text-[#C5C2FF]'
                                    : 'bg-[#F3F4F8] text-[#62677A] dark:bg-[#292C33] dark:text-[#9CA3B3]'
                                } ${
                                  idx === mockSession.currentIndex
                                    ? 'ring-2 ring-[#5146D8] dark:ring-[#A7A2FF]'
                                    : ''
                                }`}
                              >
                                {idx + 1}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })()
              )}
            </div>
          ) : (
            /* Mock Exam Results & Review */
            <div className="space-y-5">
              <div className="rounded-[18px] border border-[#E8E9F0] bg-[#FFFFFF] p-6 sm:p-8 dark:border-[#353842] dark:bg-[#22242A]">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-[12px] font-semibold text-[#5146D8] dark:text-[#A7A2FF]">
                      Mock Exam Complete
                    </p>
                    <h2 className="mt-0.5 text-[24px] font-bold text-[#202339] dark:text-[#F4F5F8]">
                      {mockSession.result?.percent}% ({mockSession.result?.correct} / {mockSession.result?.total})
                    </h2>
                    <p className="mt-1 text-[13px] text-[#62677A] dark:text-[#B8BDCA]">
                      {(mockSession.result?.percent || 0) >= 75
                        ? 'Above the 75% PLE passing benchmark.'
                        : 'Below 75% — review the missed rationales below and drill weak topics.'}
                      {' · '}Time used: {formatTimer(mockSession.result?.durationSec || 0)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMockSession(null)}
                    className="h-10 rounded-[10px] bg-[#5146D8] px-4 text-[13px] font-semibold text-white dark:bg-[#A7A2FF] dark:text-[#17181C]"
                  >
                    New Mock Exam
                  </button>
                </div>

                {mockSession.result && Object.keys(mockSession.result.bySubject).length > 1 && (
                  <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {Object.entries(mockSession.result.bySubject).map(([sid, st]) => {
                      const pct = Math.round((st.correct / st.total) * 100);
                      return (
                        <div
                          key={sid}
                          className="rounded-[10px] border border-[#E8E9F0] bg-[#FAFAFC] p-3 dark:border-[#353842] dark:bg-[#292C33]"
                        >
                          <div className="flex justify-between text-[12px]">
                            <span className="font-medium text-[#202339] dark:text-[#F4F5F8]">
                              {QBANK_SUBJECTS.find((s) => s.id === sid)?.shortName || sid}
                            </span>
                            <span className="font-mono text-[#62677A] tabular-nums dark:text-[#B8BDCA]">
                              {st.correct}/{st.total} ({pct}%)
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#E8E9F0] dark:bg-[#353842]">
                            <div
                              className={`h-full rounded-full ${
                                pct >= 75 ? 'bg-[#2E9D6F]' : 'bg-[#D95B52]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                {(['all', 'missed', 'flagged'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() =>
                      setMockSession((prev) => (prev ? { ...prev, reviewFilter: f } : prev))
                    }
                    className={`h-9 rounded-[9px] border px-3.5 text-[12px] font-medium capitalize ${
                      mockSession.reviewFilter === f
                        ? 'border-[#5146D8] bg-[#EEF1FF] text-[#4338CA] dark:border-[#A7A2FF] dark:bg-[#2A2D45] dark:text-[#C5C2FF]'
                        : 'border-[#E8E9F0] bg-[#FFFFFF] text-[#62677A] dark:border-[#353842] dark:bg-[#22242A] dark:text-[#B8BDCA]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                {mockSession.questions
                  .filter((q) => {
                    const sel = mockSession.responses[q.id];
                    if (mockSession.reviewFilter === 'missed') return sel !== q.answerIndex;
                    if (mockSession.reviewFilter === 'flagged') return mockSession.flagged.includes(q.id);
                    return true;
                  })
                  .map((q) => {
                    const sel = mockSession.responses[q.id];
                    const ok = sel === q.answerIndex;
                    return (
                      <div
                        key={q.id}
                        className="rounded-[14px] border border-[#E8E9F0] bg-[#FFFFFF] p-5 dark:border-[#353842] dark:bg-[#22242A]"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11.5px]">
                          <span className="font-medium text-[#62677A] dark:text-[#9CA3B3]">
                            {QBANK_SUBJECTS.find((s) => s.id === q.subjectId)?.shortName} · {q.topic}
                          </span>
                          <span
                            className={`font-semibold ${
                              ok ? 'text-[#1C7450] dark:text-[#8EE0BA]' : 'text-[#B03931] dark:text-[#FFA39D]'
                            }`}
                          >
                            {ok ? 'Correct' : sel === undefined ? 'Unanswered' : 'Incorrect'}
                          </span>
                        </div>
                        <p className="mt-2 text-[14.5px] font-medium text-[#202339] dark:text-[#F4F5F8]">
                          {q.stem}
                        </p>
                        <p className="mt-2 text-[13px] text-[#1C7450] dark:text-[#8EE0BA]">
                          <strong>Correct:</strong> {CHOICE_LETTERS[q.answerIndex]}. {q.choices[q.answerIndex]}
                        </p>
                        {!ok && sel !== undefined && (
                          <p className="mt-0.5 text-[13px] text-[#B03931] dark:text-[#FFA39D]">
                            <strong>Your answer:</strong> {CHOICE_LETTERS[sel]}. {q.choices[sel]}
                          </p>
                        )}
                        <p className="mt-2 text-[12.5px] leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">
                          {q.explanation}
                        </p>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================== PEARLS FLASHCARDS TAB ===================== */}
      {tab === 'pearls' && (
        <div className="mx-auto mt-6 max-w-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              value={activeSubjectId}
              onChange={(e) => openSubject(e.target.value, 'pearls')}
              className="h-9 rounded-[9px] border border-[#E8E9F0] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#202339] dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8]"
            >
              {QBANK_SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  Day {s.day} · {s.name}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const idxs = subjectPearls.map((_, i) => i);
                  setPearlOrder(shuffleArray(idxs));
                  setPearlIdx(0);
                  setPearlFlipped(false);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-[9px] border border-[#E8E9F0] bg-[#FFFFFF] px-3 text-[12px] font-medium text-[#202339] dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8]"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Shuffle
              </button>
              <span className="font-mono text-[12px] text-[#62677A] tabular-nums dark:text-[#9CA3B3]">
                {orderedPearls.length > 0 ? `${pearlIdx + 1} / ${orderedPearls.length}` : '0'}
              </span>
            </div>
          </div>

          {!currentPearl ? (
            <div className="rounded-[18px] border border-[#E8E9F0] bg-[#FFFFFF] p-12 text-center text-[13px] text-[#62677A] dark:border-[#353842] dark:bg-[#22242A]">
              Loading high-yield pearls…
            </div>
          ) : isPearlLocked ? (
            <div className="rounded-[18px] border border-[#E8E9F0] bg-[#FFFFFF] p-10 text-center dark:border-[#353842] dark:bg-[#22242A]">
              <Lock className="mx-auto h-7 w-7 text-[#5146D8] dark:text-[#A7A2FF]" />
              <p className="mt-3 text-[15px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                Unlock all {activeSubjectMeta.shortName} high-yield pearls
              </p>
              <button
                type="button"
                onClick={() => openUpgrade('Full license unlocks all flashcard pearls across all 12 subjects.')}
                className="mt-4 h-10 rounded-[10px] bg-[#5146D8] px-5 text-[13px] font-semibold text-white dark:bg-[#A7A2FF] dark:text-[#17181C]"
              >
                Unlock · PHP {QBANK_PRICE_PHP}
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setPearlFlipped((f) => !f)}
                className="flex min-h-[260px] w-full flex-col justify-between rounded-[20px] border border-[#E8E9F0] bg-[#FFFFFF] p-6 text-left shadow-xs transition hover:border-[#5146D8]/45 sm:p-8 dark:border-[#353842] dark:bg-[#22242A]"
              >
                <div className="flex w-full items-center justify-between text-[11.5px] font-semibold text-[#5146D8] dark:text-[#A7A2FF]">
                  <span>
                    {currentPearl.topic} · {pearlFlipped ? 'Answer & Pearl' : 'Prompt'}
                  </span>
                  <span className="text-[#62677A] dark:text-[#9CA3B3]">Click card to flip</span>
                </div>
                <p className="my-6 whitespace-pre-line text-[16px] leading-[1.6] font-medium text-[#202339] sm:text-[17px] dark:text-[#F4F5F8]">
                  {pearlFlipped ? currentPearl.back : currentPearl.front}
                </p>
                <p className="text-[11px] text-[#62677A] dark:text-[#9CA3B3]">
                  {currentPearl.ref}
                </p>
              </button>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  disabled={pearlIdx <= 0}
                  onClick={() => {
                    setPearlIdx((i) => Math.max(0, i - 1));
                    setPearlFlipped(false);
                  }}
                  className="h-9 rounded-[9px] border border-[#E8E9F0] bg-[#FFFFFF] px-4 text-[12.5px] font-medium disabled:opacity-40 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8]"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProgress((prev) => {
                      const has = prev.masteredPearls.includes(currentPearl.id);
                      return {
                        ...prev,
                        masteredPearls: has
                          ? prev.masteredPearls.filter((id) => id !== currentPearl.id)
                          : [...prev.masteredPearls, currentPearl.id],
                      };
                    });
                  }}
                  className={`h-9 rounded-[9px] border px-3.5 text-[12px] font-medium ${
                    progress.masteredPearls.includes(currentPearl.id)
                      ? 'border-[#2E9D6F] bg-[#EAF9F1] text-[#1C7450] dark:border-[#3E9E75] dark:bg-[#1E312A] dark:text-[#8EE0BA]'
                      : 'border-[#E8E9F0] bg-[#FFFFFF] text-[#202339] dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8]'
                  }`}
                >
                  {progress.masteredPearls.includes(currentPearl.id) ? 'Mastered' : 'Mark Mastered'}
                </button>
                <button
                  type="button"
                  disabled={pearlIdx >= orderedPearls.length - 1}
                  onClick={() => {
                    setPearlIdx((i) => Math.min(orderedPearls.length - 1, i + 1));
                    setPearlFlipped(false);
                  }}
                  className="h-9 rounded-[9px] bg-[#5146D8] px-4 text-[12.5px] font-semibold text-white disabled:opacity-40 dark:bg-[#A7A2FF] dark:text-[#17181C]"
                >
                  Next
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* ===================== REVIEW & BACKUP TAB ===================== */}
      {tab === 'review' && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {(
                [
                  { id: 'missed', label: `Missed (${overallStats.missedCount})` },
                  { id: 'bookmarked', label: `Bookmarked (${overallStats.bookmarkedCount})` },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setReviewMode(opt.id)}
                  className={`h-9 rounded-[9px] border px-3.5 text-[12.5px] font-medium ${
                    reviewMode === opt.id
                      ? 'border-[#5146D8] bg-[#EEF1FF] text-[#4338CA] dark:border-[#A7A2FF] dark:bg-[#2A2D45] dark:text-[#C5C2FF]'
                      : 'border-[#E8E9F0] bg-[#FFFFFF] text-[#62677A] dark:border-[#353842] dark:bg-[#22242A] dark:text-[#B8BDCA]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={exportBackupJson}
                className="inline-flex h-9 items-center gap-1.5 rounded-[9px] border border-[#E8E9F0] bg-[#FFFFFF] px-3 text-[12px] font-medium text-[#202339] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8]"
              >
                <Download className="h-3.5 w-3.5" />
                Backup JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-1.5 rounded-[9px] border border-[#E8E9F0] bg-[#FFFFFF] px-3 text-[12px] font-medium text-[#202339] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8]"
              >
                <Upload className="h-3.5 w-3.5" />
                Restore JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) importBackupJson(f);
                  e.target.value = '';
                }}
              />
            </div>
          </div>

          {reviewItems.length === 0 ? (
            <div className="rounded-[16px] border border-[#E8E9F0] bg-[#FFFFFF] p-12 text-center text-[13px] text-[#62677A] dark:border-[#353842] dark:bg-[#22242A] dark:text-[#B8BDCA]">
              {reviewMode === 'missed'
                ? 'No missed questions yet — keep practicing!'
                : 'No bookmarked questions yet. Tap the bookmark icon during Tutor Mode to save tricky items.'}
            </div>
          ) : (
            <div className="space-y-3">
              {reviewItems.map((q) => (
                <div
                  key={q.id}
                  className="rounded-[14px] border border-[#E8E9F0] bg-[#FFFFFF] p-5 dark:border-[#353842] dark:bg-[#22242A]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                    <span className="font-semibold text-[#5146D8] dark:text-[#A7A2FF]">
                      {QBANK_SUBJECTS.find((s) => s.id === q.subjectId)?.shortName} · {q.topic}
                    </span>
                    <button
                      type="button"
                      onClick={() => openSubject(q.subjectId, 'practice')}
                      className="font-medium text-[#62677A] hover:text-[#202339] dark:text-[#B8BDCA]"
                    >
                      Open in {QBANK_SUBJECTS.find((s) => s.id === q.subjectId)?.shortName} →
                    </button>
                  </div>
                  <p className="mt-2 text-[14.5px] font-medium text-[#202339] dark:text-[#F4F5F8]">
                    {q.stem}
                  </p>
                  <p className="mt-2 text-[13px] text-[#1C7450] dark:text-[#8EE0BA]">
                    <strong>Answer:</strong> {CHOICE_LETTERS[q.answerIndex]}. {q.choices[q.answerIndex]}
                  </p>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">
                    {q.explanation}
                  </p>
                  {q.pearl && (
                    <p className="mt-1.5 text-[12px] text-[#4338CA] dark:text-[#B4B0FF]">
                      <strong>Pearl:</strong> {q.pearl}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* License Upgrade Modal */}
      <SoftwareLicenseModal
        open={licenseModalOpen}
        onClose={() => setLicenseModalOpen(false)}
        user={user}
        onSignIn={onSignIn}
        productId={QBank_PRODUCT_ID}
        productTitle="Medical Board Exam Question Bank"
        packageName="Medical Board QBank"
        pricePhp={QBANK_PRICE_PHP}
        reason={unlockReason}
        perks={[
          `All ${QBANK_TOTAL_QUESTIONS.toLocaleString()} original board-style PLE questions (12 subjects)`,
          '25, 50, and 100-item timed mock exam simulations',
          'Full Pearls & Buzzwords flashcard decks',
          'Printable HTML study sheets per subject & JSON progress backups',
        ]}
      />
    </div>
  );
}
