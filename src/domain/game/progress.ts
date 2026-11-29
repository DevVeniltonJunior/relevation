import type { Board, CellKey } from '@/domain/crossword/types';
import type { LevelId } from './content';
import { LEVEL_IDS } from './content';
import type { GameDefinition, GameLevel } from './definition';

export interface LevelProgress {
  /** Characters typed or revealed, keyed by cell. Shared by intersecting words. */
  entries: Partial<Record<CellKey, string>>;
  /** Cells filled by hints; they are protected from edits. */
  revealed: readonly CellKey[];
  /** Words whose complementary hint has already been shown. */
  hinted: readonly string[];
  selectedWordId: string | null;
}

export interface GameProgress {
  levels: Record<LevelId, LevelProgress>;
  currentLevelId: LevelId;
  finalRevealViewed: boolean;
}

export type WordStatus = 'empty' | 'partial' | 'incorrect' | 'solved';

export function emptyLevelProgress(): LevelProgress {
  return { entries: {}, revealed: [], hinted: [], selectedWordId: null };
}

export function emptyProgress(): GameProgress {
  return {
    levels: {
      1: emptyLevelProgress(),
      2: emptyLevelProgress(),
      3: emptyLevelProgress(),
      4: emptyLevelProgress(),
    },
    currentLevelId: 1,
    finalRevealViewed: false,
  };
}

/**
 * A word is solved exactly when all its cells hold the right characters, so
 * completion stays consistent when an intersecting word fills shared cells.
 */
export function wordStatus(board: Board, progress: LevelProgress, wordId: string): WordStatus {
  const word = board.wordsById.get(wordId);
  if (!word) return 'empty';
  let filled = 0;
  let correct = 0;
  for (const key of word.cells) {
    const value = progress.entries[key];
    if (value) filled++;
    if (value === board.cells.get(key)?.solution) correct++;
  }
  if (correct === word.cells.length) return 'solved';
  if (filled === word.cells.length) return 'incorrect';
  return filled === 0 ? 'empty' : 'partial';
}

export function solvedWordIds(level: GameLevel, progress: LevelProgress): string[] {
  return level.wordIds.filter((id) => wordStatus(level.board, progress, id) === 'solved');
}

export function lockedCells(board: Board, progress: LevelProgress): Set<CellKey> {
  const locked = new Set<CellKey>(progress.revealed);
  for (const word of board.words) {
    if (wordStatus(board, progress, word.id) === 'solved') {
      for (const key of word.cells) locked.add(key);
    }
  }
  return locked;
}

export function isLevelComplete(level: GameLevel, progress: LevelProgress): boolean {
  return solvedWordIds(level, progress).length === level.wordIds.length;
}

export function completedLevelIds(game: GameDefinition, progress: GameProgress): LevelId[] {
  return game.levels
    .filter((level) => isLevelComplete(level, progress.levels[level.id]))
    .map((level) => level.id);
}

/** Level 1 is always open; every other level opens once all previous levels are complete. */
export function unlockedLevelIds(game: GameDefinition, progress: GameProgress): LevelId[] {
  const unlocked: LevelId[] = [];
  for (const level of game.levels) {
    unlocked.push(level.id);
    if (!isLevelComplete(level, progress.levels[level.id])) break;
  }
  return unlocked;
}

export function isLevelUnlocked(
  game: GameDefinition,
  progress: GameProgress,
  levelId: LevelId,
): boolean {
  return unlockedLevelIds(game, progress).includes(levelId);
}

export interface ProgressSummary {
  completed: number;
  total: number;
  percent: number;
  levels: { id: LevelId; title: string; completed: number; total: number }[];
}

export function summarizeProgress(game: GameDefinition, progress: GameProgress): ProgressSummary {
  const levels = game.levels.map((level) => ({
    id: level.id,
    title: level.title,
    completed: solvedWordIds(level, progress.levels[level.id]).length,
    total: level.wordIds.length,
  }));
  const completed = levels.reduce((sum, l) => sum + l.completed, 0);
  return {
    completed,
    total: game.totalWords,
    percent: game.totalWords === 0 ? 0 : Math.round((completed / game.totalWords) * 100),
    levels,
  };
}

export function hasAnyProgress(progress: GameProgress): boolean {
  return LEVEL_IDS.some((id) => Object.keys(progress.levels[id].entries).length > 0);
}

/** The final screen is reachable only once every word of every level is solved. */
export function canAccessFinale(game: GameDefinition, progress: GameProgress): boolean {
  return completedLevelIds(game, progress).length === game.levels.length;
}

/** Writes a character into a cell (or clears it with null) unless the cell is protected. */
export function setEntry(
  board: Board,
  progress: LevelProgress,
  key: CellKey,
  value: string | null,
): LevelProgress {
  if (!board.cells.has(key) || lockedCells(board, progress).has(key)) return progress;
  if ((progress.entries[key] ?? null) === value) return progress;
  const entries: LevelProgress['entries'] = Object.fromEntries(
    Object.entries(progress.entries).filter(([cell]) => cell !== key),
  );
  if (value !== null) entries[key] = value;
  return { ...progress, entries };
}

function revealCells(
  board: Board,
  progress: LevelProgress,
  keys: readonly CellKey[],
): LevelProgress {
  if (keys.length === 0) return progress;
  const entries = { ...progress.entries };
  for (const key of keys) entries[key] = board.cells.get(key)!.solution;
  return { ...progress, entries, revealed: [...new Set([...progress.revealed, ...keys])] };
}

/**
 * First hint request for a word: marks the complementary clue as seen and
 * reveals any configured answer segments. Repeated calls are no-ops.
 */
export function requestHint(
  level: GameLevel,
  progress: LevelProgress,
  wordId: string,
): LevelProgress {
  const word = level.words.get(wordId);
  if (!word || progress.hinted.includes(wordId)) return progress;
  const withHint = { ...progress, hinted: [...progress.hinted, wordId] };
  const pending = word.autoRevealCells.filter(
    (key) => progress.entries[key] !== level.board.cells.get(key)!.solution,
  );
  return revealCells(level.board, withHint, pending);
}

/** Reveals the first character of the word that is not yet correct. */
export function revealNextLetter(
  level: GameLevel,
  progress: LevelProgress,
  wordId: string,
): LevelProgress {
  const word = level.board.wordsById.get(wordId);
  if (!word) return progress;
  const next = word.cells.find(
    (key) => progress.entries[key] !== level.board.cells.get(key)!.solution,
  );
  return next ? revealCells(level.board, progress, [next]) : progress;
}

export function canRevealMore(level: GameLevel, progress: LevelProgress, wordId: string): boolean {
  return wordStatus(level.board, progress, wordId) !== 'solved';
}
