export type Difficulty = 'easy' | 'medium' | 'hard';

export type AppTab =
  | 'dashboard'
  | 'cheatsheet'
  | 'flashcards'
  | 'learn'
  | 'match'
  | 'essay'
  | 'exam'
  | 'mistakes';

export interface MCQQuestion {
  id: string;
  number: number;
  topic: string;
  difficulty: Difficulty;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  hint: string;
  mnemonic: string;
  trap?: string;
  highYield?: boolean;
  /** Short term & answer for Match Game */
  matchFront?: string;
  matchBack?: string;
}

export interface RubricPoint {
  id: string;
  text: string;
  points: number;
}

export interface EssayQuestion {
  id: string;
  number: number;
  topic: string;
  question: string;
  maxPoints: number;
  sampleAnswer: string;
  keywords: string[];
  rubric: RubricPoint[];
  cramTip: string;
}

export interface CheatSheetItem {
  id: string;
  topic: string;
  title: string;
  formulaOrFact: string;
  details: string;
  unitOrContext?: string;
  warning?: string;
  highYield?: boolean;
}

export interface TimelineMilestone {
  id: string;
  date: string;
  region: string;
  event: string;
  questionRef: string;
}

export interface Deck {
  id: string;
  title: string;
  shortTitle: string;
  subject: 'technology' | 'geography' | 'history' | 'custom';
  gradeLabel: string;
  schoolYear: string;
  badgeText: string;
  description: string;
  defaultExamMinutes: number;
  topics: string[];
  mcqs: MCQQuestion[];
  essays: EssayQuestion[];
  cheatSheet: CheatSheetItem[];
  timeline?: TimelineMilestone[];
  quickBoardTitle?: string;
  quickBoardSubtitle?: string;
  quickBoardHideLeftLabel?: string;
  quickBoardHideRightLabel?: string;
  isBuiltIn?: boolean;
}

export type MasteryStatus = 'new' | 'learning' | 'mastered';

export interface QuestionProgress {
  status: MasteryStatus;
  correctCount: number;
  wrongCount: number;
  streak: number;
  lastReviewedAt?: number;
  bookmarked?: boolean;
  note?: string;
  /** Minutes until next SRS review in cram mode (1, 5, 15, 60) */
  srsLevel: number;
}

export interface EssayProgress {
  checkedRubricIds: string[];
  draftText: string;
  mastered?: boolean;
}

export interface ExamAttempt {
  id: string;
  deckId: string;
  completedAt: number;
  score10: number;
  mcqCorrect: number;
  mcqTotal: number;
  durationSeconds: number;
  wrongQuestionIds: string[];
  topicBreakdown: Record<string, { correct: number; total: number }>;
  modeLabel: string;
}

export interface DeckProgressStore {
  questions: Record<string, QuestionProgress>;
  essays: Record<string, EssayProgress>;
  cheatKnownIds: string[];
  cheatFlaggedIds: string[];
  bestMatchTimeSec?: number;
  examHistory: ExamAttempt[];
}

export interface GlobalStudyState {
  activeDeckId: string;
  customDecks: Deck[];
  progressByDeck: Record<string, DeckProgressStore>;
  xp: number;
  bestStreak: number;
  currentStreak: number;
  soundEnabled: boolean;
  theme: 'dark' | 'light';
  /** ISO string for tomorrow's exam target time */
  examTargetISO: string;
}
