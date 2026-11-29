import { GAME } from '@/config/game';
import type { CellKey } from '@/domain/crossword/types';
import type { LevelId } from '@/domain/game/content';
import { getLevel } from '@/domain/game/definition';
import { emptyProgress, type GameProgress, type LevelProgress } from '@/domain/game/progress';

export function solvedLevelProgress(levelId: LevelId): LevelProgress {
  const entries: Partial<Record<CellKey, string>> = {};
  for (const cell of getLevel(GAME, levelId).board.cells.values())
    entries[cell.key] = cell.solution;
  return { entries, revealed: [], hinted: [], selectedWordId: null };
}

/** Progress with the given levels fully solved. */
export function progressWithSolved(levelIds: readonly LevelId[]): GameProgress {
  const progress = emptyProgress();
  for (const id of levelIds) progress.levels[id] = solvedLevelProgress(id);
  progress.currentLevelId = (Math.min(4, (levelIds.at(-1) ?? 0) + 1) as LevelId) || 1;
  return progress;
}

/** Fills a single word with its solution. */
export function solveWord(
  levelId: LevelId,
  wordId: string,
  progress: LevelProgress,
): LevelProgress {
  const level = getLevel(GAME, levelId);
  const word = level.board.wordsById.get(wordId)!;
  const entries = { ...progress.entries };
  for (const key of word.cells) entries[key] = level.board.cells.get(key)!.solution;
  return { ...progress, entries };
}
