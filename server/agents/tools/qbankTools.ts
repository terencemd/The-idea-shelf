import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import { QBANK_SUBJECTS, QBANK_TOTAL_QUESTIONS } from '../../../src/data/qbankIndex.ts';
import { createLoadSkillTool } from '../skillLoader.ts';
import type { AgentAction, AgentTool } from '../types.ts';
import type { ProposedChange } from './medledgerTools.ts';

interface RawQBankQuestion {
  id: string;
  subject: string;
  topic: string;
  difficulty: string;
  pattern: string;
  stem: string;
  choices: string[];
  answerIndex: number;
  explanation: string;
  pearl: string;
  reference: string;
}

const VALID_SUBJECT_IDS = new Set(QBANK_SUBJECTS.map((s) => s.id));
const qbankFileCache = new Map<string, RawQBankQuestion[]>();

function loadSubjectQuestions(subjectId: string): RawQBankQuestion[] {
  if (!VALID_SUBJECT_IDS.has(subjectId)) return [];
  const cached = qbankFileCache.get(subjectId);
  if (cached) return cached;

  const baseDir = path.resolve(process.cwd(), 'public', 'qbank');
  const filePath = path.resolve(baseDir, `${subjectId}.json`);
  if (!filePath.startsWith(baseDir + path.sep) || !fs.existsSync(filePath)) {
    return [];
  }
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as { questions?: RawQBankQuestion[] };
  const list = Array.isArray(raw.questions) ? raw.questions : [];
  qbankFileCache.set(subjectId, list);
  return list;
}

export function createQBankTools(options: {
  workspaceState: Record<string, unknown>;
  proposedChanges: ProposedChange[];
}): AgentTool<any>[] {
  const EmptySchema = z.object({});

  const listQbankSubjectsTool: AgentTool<typeof EmptySchema> = {
    name: 'list_qbank_subjects',
    description: 'Return metadata for all 12 PLE subjects in MedBoard QBank (question counts, topics, high-yield focus).',
    parameters: EmptySchema,
    async execute() {
      return {
        data: {
          totalQuestions: QBANK_TOTAL_QUESTIONS,
          subjects: QBANK_SUBJECTS.map((s) => ({
            id: s.id,
            name: s.name,
            shortName: s.shortName,
            day: s.day,
            questionCount: s.questionCount,
            topics: s.topics,
            highYieldFocus: s.highYieldFocus,
          })),
        },
      };
    },
  };

  const FetchQuestionsSchema = z.object({
    subject: z.string().min(2).max(40).describe('PLE subject id (e.g. anatomy, internal-medicine, pharmacology, pediatrics).'),
    topicKeyword: z.string().max(80).optional().describe('Optional topic or keyword filter.'),
    excludeIds: z.array(z.string()).max(200).optional().describe('Question IDs to skip.'),
    count: z.number().int().min(1).max(5).optional().describe('Number of real bank items to fetch (1-5, default 3).'),
  });

  const fetchQbankQuestionsTool: AgentTool<typeof FetchQuestionsSchema> = {
    name: 'fetch_qbank_questions',
    description: 'Sample real board-style MCQ items from public/qbank/<subject>.json matching optional topic keywords.',
    parameters: FetchQuestionsSchema,
    async execute(args, ctx) {
      const normalized = args.subject.trim().toLowerCase();
      if (!VALID_SUBJECT_IDS.has(normalized)) {
        return {
          data: {
            error: 'INVALID_SUBJECT',
            validSubjects: Array.from(VALID_SUBJECT_IDS),
          },
        };
      }

      const all = loadSubjectQuestions(normalized);
      const excluded = new Set(args.excludeIds || []);
      const kw = args.topicKeyword?.trim().toLowerCase();
      const filtered = all.filter((q) => {
        if (excluded.has(q.id)) return false;
        if (!kw) return true;
        return (
          q.topic.toLowerCase().includes(kw) ||
          q.stem.toLowerCase().includes(kw) ||
          q.pearl.toLowerCase().includes(kw)
        );
      });

      const count = args.count ?? 3;
      const sample = filtered.slice(0, count);
      const actions: AgentAction[] = [];

      if (sample.length > 0) {
        const subjectMeta = QBANK_SUBJECTS.find((s) => s.id === normalized);
        const change: ProposedChange = {
          id: `qb_drill_${Date.now().toString(36)}`,
          kind: 'select_subject',
          label: `Launch ${subjectMeta?.shortName || normalized} Drill`,
          summary: `${sample.length} real PLE questions matched${kw ? ` for "${args.topicKeyword}"` : ''}.`,
          payload: { subjectId: normalized, topicKeyword: args.topicKeyword || '' },
        };
        options.proposedChanges.push(change);
        const action: AgentAction = {
          type: 'apply_draft',
          label: change.label,
          payload: { changeId: change.id, kind: change.kind, subjectId: normalized },
        };
        actions.push(action);
        ctx.emitAction(action);
      }

      return {
        data: {
          subject: normalized,
          matchedCount: filtered.length,
          questions: sample.map((q) => ({
            id: q.id,
            topic: q.topic,
            difficulty: q.difficulty,
            pattern: q.pattern,
            stem: q.stem,
            choices: q.choices,
            answerIndex: q.answerIndex,
            correctChoiceLetter: ['A', 'B', 'C', 'D'][q.answerIndex] || 'A',
            explanation: q.explanation,
            pearl: q.pearl,
            reference: q.reference,
          })),
        },
        actions,
      };
    },
  };

  const AttemptSchema = z.object({
    subject: z.string(),
    topic: z.string().optional(),
    correct: z.boolean(),
  });

  const AnalyzeWeaknessesSchema = z.object({
    attemptHistory: z.array(AttemptSchema).optional().describe('Optional attempt records; defaults to active MedBoard QBank workspace progress.'),
  });

  const analyzeStudyWeaknessesTool: AgentTool<typeof AnalyzeWeaknessesSchema> = {
    name: 'analyze_study_weaknesses',
    description: 'Aggregate learner accuracy by PLE subject and topic to recommend the highest-yield next drill.',
    parameters: AnalyzeWeaknessesSchema,
    async execute(args) {
      const ws = options.workspaceState;
      const attempts = (args.attemptHistory ??
        (Array.isArray(ws.attemptHistory) ? ws.attemptHistory : [])) as Array<{
        subject: string;
        topic?: string;
        correct: boolean;
      }>;

      const bySubject = new Map<string, { answered: number; correct: number }>();
      const byTopic = new Map<string, { subject: string; topic: string; answered: number; correct: number }>();

      for (const a of attempts) {
        const sub = String(a.subject || 'unknown');
        const sr = bySubject.get(sub) || { answered: 0, correct: 0 };
        sr.answered += 1;
        if (a.correct) sr.correct += 1;
        bySubject.set(sub, sr);

        if (a.topic) {
          const tKey = `${sub}::${a.topic}`;
          const tr = byTopic.get(tKey) || { subject: sub, topic: a.topic, answered: 0, correct: 0 };
          tr.answered += 1;
          if (a.correct) tr.correct += 1;
          byTopic.set(tKey, tr);
        }
      }

      const subjectBreakdown = Array.from(bySubject.entries())
        .map(([subject, s]) => ({
          subject,
          answered: s.answered,
          correct: s.correct,
          accuracyPct: Math.round((s.correct / Math.max(1, s.answered)) * 1000) / 10,
        }))
        .sort((a, b) => a.accuracyPct - b.accuracyPct);

      const weakestTopics = Array.from(byTopic.values())
        .map((t) => ({
          ...t,
          accuracyPct: Math.round((t.correct / Math.max(1, t.answered)) * 1000) / 10,
        }))
        .sort((a, b) => a.accuracyPct - b.accuracyPct)
        .slice(0, 5);

      return {
        data: {
          totalAttemptsAnalyzed: attempts.length,
          subjectBreakdown,
          weakestTopics,
          recommendedNextSubject: subjectBreakdown[0]?.subject || 'internal-medicine',
        },
      };
    },
  };

  return [
    createLoadSkillTool('copilots/qbank'),
    listQbankSubjectsTool,
    fetchQbankQuestionsTool,
    analyzeStudyWeaknessesTool,
  ];
}
