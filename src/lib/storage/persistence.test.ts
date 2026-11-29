import { GAME } from '@/config/game';
import { getLevel } from '@/domain/game/definition';
import { emptyProgress, requestHint, solvedWordIds } from '@/domain/game/progress';
import { progressWithSolved } from '@/tests/fixtures';
import { memoryStorage } from '@/tests/memory-storage';
import {
  SCHEMA_VERSION,
  STORAGE_KEY,
  createProgressStore,
  restoreProgress,
  serializeProgress,
} from './persistence';

describe('serializeProgress', () => {
  it('stores a versioned snapshot with derived completion data', () => {
    const progress = progressWithSolved([1]);
    progress.levels[2] = requestHint(getLevel(GAME, 2), progress.levels[2], 'mamae-4');
    progress.levels[2].selectedWordId = 'mamae-4';
    const data = JSON.parse(serializeProgress(GAME, progress, new Date('2026-01-01T00:00:00Z')));

    expect(data.version).toBe(SCHEMA_VERSION);
    expect(data.savedAt).toBe('2026-01-01T00:00:00.000Z');
    expect(data.completedLevelIds).toEqual([1]);
    expect(data.unlockedLevelIds).toEqual([1, 2]);
    expect(data.levels['1'].completedWordIds).toHaveLength(10);
    expect(data.levels['2'].hinted).toEqual(['mamae-4']);
    expect(data.levels['2'].revealed).toHaveLength(8);
    expect(data.levels['2'].selectedWordId).toBe('mamae-4');
  });

  it('never stores the baby gender', () => {
    const raw = serializeProgress(GAME, {
      ...progressWithSolved([1, 2, 3, 4]),
      finalRevealViewed: true,
    });
    expect(raw).not.toMatch(/gender|boy|girl|menin/i);
  });
});

describe('restoreProgress', () => {
  it('round-trips saved progress', () => {
    const progress = progressWithSolved([1, 2]);
    progress.levels[3] = requestHint(getLevel(GAME, 3), progress.levels[3], 'gravidez-6');
    progress.levels[3].selectedWordId = 'gravidez-6';
    progress.finalRevealViewed = true;

    const restored = restoreProgress(GAME, serializeProgress(GAME, progress));
    expect(restored).toEqual(progress);
  });

  it.each([
    ['missing data', null],
    ['invalid JSON', '{not json'],
    ['a non-object', '[1,2,3]'],
    ['an unsupported version', JSON.stringify({ version: 99, levels: {} })],
    ['missing levels', JSON.stringify({ version: SCHEMA_VERSION })],
  ])('starts fresh with %s', (_label, raw) => {
    expect(restoreProgress(GAME, raw)).toEqual(emptyProgress());
  });

  it('drops corrupted fields while keeping valid ones', () => {
    const level1 = getLevel(GAME, 1);
    const [firstCell, secondCell] = level1.board.wordsById.get('papai-1')!.cells;
    const raw = JSON.stringify({
      version: SCHEMA_VERSION,
      currentLevelId: 3,
      finalRevealViewed: 'yes',
      levels: {
        1: {
          entries: { [firstCell!]: 'O', [secondCell!]: 'too long', '99,99': 'A', '0,0': 7 },
          revealed: ['99,99', firstCell, 12],
          hinted: ['papai-1', 'papai-1', 'unknown-word'],
          selectedWordId: 'not-a-word',
        },
        2: 'garbage',
      },
    });

    const restored = restoreProgress(GAME, raw);
    expect(restored.levels[1].entries).toEqual({ [firstCell!]: 'O' });
    expect(restored.levels[1].revealed).toEqual([firstCell]);
    expect(restored.levels[1].hinted).toEqual(['papai-1']);
    expect(restored.levels[1].selectedWordId).toBeNull();
    expect(restored.levels[2]).toEqual(emptyProgress().levels[2]);
    expect(restored.finalRevealViewed).toBe(false);
    // Level 3 is locked, so the current level falls back to the last unlocked one.
    expect(restored.currentLevelId).toBe(1);
  });

  it('forces revealed cells to hold the solution', () => {
    const level1 = getLevel(GAME, 1);
    const cell = level1.board.wordsById.get('papai-1')!.cells[0]!;
    const raw = JSON.stringify({
      version: SCHEMA_VERSION,
      levels: { 1: { entries: { [cell]: 'Z' }, revealed: [cell] } },
    });
    expect(restoreProgress(GAME, raw).levels[1].entries[cell]).toBe('O');
  });

  it('recomputes completion from entries instead of trusting saved flags', () => {
    const raw = JSON.stringify({
      version: SCHEMA_VERSION,
      currentLevelId: 4,
      completedLevelIds: [1, 2, 3, 4],
      unlockedLevelIds: [1, 2, 3, 4],
      levels: { 1: { entries: {}, completedWordIds: getLevel(GAME, 1).wordIds } },
    });
    const restored = restoreProgress(GAME, raw);
    expect(solvedWordIds(getLevel(GAME, 1), restored.levels[1])).toEqual([]);
    expect(restored.currentLevelId).toBe(1);
  });
});

describe('createProgressStore', () => {
  it('saves, loads and clears progress', () => {
    const storage = memoryStorage();
    const store = createProgressStore(GAME, storage);
    const progress = progressWithSolved([1]);
    store.save(progress);
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull();
    expect(store.load()).toEqual(progress);
    store.clear();
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
    expect(store.load()).toEqual(emptyProgress());
  });

  it('keeps working when storage is missing', () => {
    const store = createProgressStore(GAME, null);
    expect(() => store.save(emptyProgress())).not.toThrow();
    expect(store.load()).toEqual(emptyProgress());
    expect(() => store.clear()).not.toThrow();
  });

  it('keeps working when storage throws', () => {
    const failing = memoryStorage();
    failing.getItem = () => {
      throw new Error('SecurityError');
    };
    failing.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    failing.removeItem = () => {
      throw new Error('SecurityError');
    };
    const store = createProgressStore(GAME, failing);
    expect(store.load()).toEqual(emptyProgress());
    expect(() => store.save(emptyProgress())).not.toThrow();
    expect(() => store.clear()).not.toThrow();
  });
});
