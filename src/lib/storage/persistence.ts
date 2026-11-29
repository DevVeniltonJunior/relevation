import { normalizeCharacter } from '@/domain/crossword/normalize';
import type { CellKey } from '@/domain/crossword/types';
import { LEVEL_IDS, type LevelId } from '@/domain/game/content';
import type { GameDefinition, GameLevel } from '@/domain/game/definition';
import {
  completedLevelIds,
  emptyProgress,
  solvedWordIds,
  unlockedLevelIds,
  type GameProgress,
  type LevelProgress,
} from '@/domain/game/progress';

export const STORAGE_KEY = 'nossa-aventura:progress';
export const SCHEMA_VERSION = 1;

interface PersistedLevel {
  entries: Record<string, string>;
  revealed: string[];
  hinted: string[];
  selectedWordId: string | null;
  completedWordIds: string[];
}

/**
 * Version 1 of the saved progress. Completed words, completed levels and
 * unlocked levels are stored for transparency, but on restore they are always
 * recomputed from the entries so a corrupted or outdated save cannot unlock
 * anything the board does not support. The baby's gender is never stored.
 */
interface PersistedProgressV1 {
  version: typeof SCHEMA_VERSION;
  savedAt: string;
  currentLevelId: LevelId;
  finalRevealViewed: boolean;
  completedLevelIds: LevelId[];
  unlockedLevelIds: LevelId[];
  levels: Record<string, PersistedLevel>;
}

export function serializeProgress(
  game: GameDefinition,
  progress: GameProgress,
  now = new Date(),
): string {
  const levels: Record<string, PersistedLevel> = {};
  for (const level of game.levels) {
    const lp = progress.levels[level.id];
    levels[level.id] = {
      entries: { ...lp.entries } as Record<string, string>,
      revealed: [...lp.revealed],
      hinted: [...lp.hinted],
      selectedWordId: lp.selectedWordId,
      completedWordIds: solvedWordIds(level, lp),
    };
  }
  const payload: PersistedProgressV1 = {
    version: SCHEMA_VERSION,
    savedAt: now.toISOString(),
    currentLevelId: progress.currentLevelId,
    finalRevealViewed: progress.finalRevealViewed,
    completedLevelIds: completedLevelIds(game, progress),
    unlockedLevelIds: unlockedLevelIds(game, progress),
    levels,
  };
  return JSON.stringify(payload);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

function restoreLevel(level: GameLevel, raw: unknown): LevelProgress {
  const data = isRecord(raw) ? raw : {};
  const { cells } = level.board;
  const entries: Partial<Record<CellKey, string>> = {};
  if (isRecord(data.entries)) {
    for (const [key, value] of Object.entries(data.entries)) {
      if (
        cells.has(key as CellKey) &&
        typeof value === 'string' &&
        normalizeCharacter(value) === value
      ) {
        entries[key as CellKey] = value;
      }
    }
  }
  const revealed = [...new Set(stringArray(data.revealed))].filter((key): key is CellKey =>
    cells.has(key as CellKey),
  );
  // Revealed cells always hold the solution, even if the saved entry was tampered with.
  for (const key of revealed) entries[key] = cells.get(key)!.solution;

  const hinted = [...new Set(stringArray(data.hinted))].filter((id) => level.words.has(id));
  const selectedWordId =
    typeof data.selectedWordId === 'string' && level.words.has(data.selectedWordId)
      ? data.selectedWordId
      : null;
  return { entries, revealed, hinted, selectedWordId };
}

/**
 * Restores saved progress against the current game definition. Invalid JSON,
 * unknown schema versions and malformed data fall back to a fresh game;
 * individual invalid fields are dropped instead of discarding everything.
 */
export function restoreProgress(game: GameDefinition, raw: string | null): GameProgress {
  if (!raw) return emptyProgress();
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return emptyProgress();
  }
  if (!isRecord(data) || data.version !== SCHEMA_VERSION || !isRecord(data.levels)) {
    return emptyProgress();
  }

  const savedLevels = data.levels;
  const progress = emptyProgress();
  for (const level of game.levels) {
    progress.levels[level.id] = restoreLevel(level, savedLevels[level.id]);
  }
  progress.finalRevealViewed = data.finalRevealViewed === true;

  const unlocked = unlockedLevelIds(game, progress);
  const current = LEVEL_IDS.find((id) => id === data.currentLevelId);
  progress.currentLevelId = current && unlocked.includes(current) ? current : unlocked.at(-1)!;
  return progress;
}

export interface ProgressStore {
  load(): GameProgress;
  save(progress: GameProgress): void;
  clear(): void;
}

/** Wraps storage access so private browsing or blocked storage never breaks the game. */
export function createProgressStore(game: GameDefinition, storage: Storage | null): ProgressStore {
  return {
    load() {
      try {
        return restoreProgress(game, storage?.getItem(STORAGE_KEY) ?? null);
      } catch {
        return emptyProgress();
      }
    },
    save(progress) {
      try {
        storage?.setItem(STORAGE_KEY, serializeProgress(game, progress));
      } catch {
        // Quota exceeded or storage disabled: progress simply stays in memory.
      }
    },
    clear() {
      try {
        storage?.removeItem(STORAGE_KEY);
      } catch {
        // Nothing to clear when storage is unavailable.
      }
    },
  };
}

export function getBrowserStorage(): Storage | null {
  try {
    const storage = window.localStorage;
    const probe = `${STORAGE_KEY}:probe`;
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}
