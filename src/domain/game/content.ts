export type LevelId = 1 | 2 | 3 | 4;

export const LEVEL_IDS: readonly LevelId[] = [1, 2, 3, 4];

export type LevelIcon = 'telescope' | 'books' | 'ultrasound' | 'rattle';

export interface QuestionContent {
  /** Stable identifier used by layouts and saved progress. */
  id: string;
  question: string;
  /** Formatted answer shown after completion; normalized for the board. */
  answer: string;
  hint: string;
  curiosity?: string;
  /**
   * Parts of the answer revealed together with the first hint.
   * Written as they appear in `answer`; matched after normalization.
   */
  autoRevealSegments?: readonly string[];
}

export interface LevelContent {
  id: LevelId;
  title: string;
  icon: LevelIcon;
  questions: readonly QuestionContent[];
}
