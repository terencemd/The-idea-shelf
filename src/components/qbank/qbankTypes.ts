export type QBankDifficulty = 'Foundational' | 'Core' | 'Hard';

export type QBankPattern =
  | 'Clinical Vignette'
  | '1.5-Step Concept'
  | 'Recall Pattern'
  | 'PH Guideline';

export interface QBankSubjectMeta {
  id: string;
  name: string;
  shortName: string;
  day: 1 | 2 | 3 | 4;
  description: string;
  questionCount: number;
  topics: string[];
  difficultyCounts: Record<string, number>;
  patternCounts: Record<string, number>;
  defaultRef: string;
  highYieldFocus: string[];
}

export interface QBankQuestion {
  id: string;
  subjectId: string;
  topic: string;
  difficulty: QBankDifficulty;
  pattern: QBankPattern;
  stem: string;
  choices: [string, string, string, string] | string[];
  answerIndex: number;
  explanation: string;
  pearl?: string;
  reference: string;
}

export interface QBankSubjectPayload extends QBankSubjectMeta {
  questions: QBankQuestion[];
}

export interface AnswerRecord {
  selectedIndex: number;
  correct: boolean;
  subjectId: string;
  topic: string;
  answeredAt: string;
  confidence?: 'sure' | 'guess';
}

export interface MockExamResult {
  id: string;
  title: string;
  subjectIds: string[];
  total: number;
  correct: number;
  percent: number;
  durationSec: number;
  completedAt: string;
  bySubject: Record<string, { total: number; correct: number }>;
}

export interface QBankProgressState {
  answers: Record<string, AnswerRecord>;
  bookmarks: string[];
  masteredPearls: string[];
  mockHistory: MockExamResult[];
  lastSubjectId: string;
}
