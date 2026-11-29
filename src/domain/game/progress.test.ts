import { GAME } from '@/config/game';
import { normalizeAnswer } from '@/domain/crossword/normalize';
import { progressWithSolved, solveWord, solvedLevelProgress } from '@/tests/fixtures';
import { getLevel } from './definition';
import {
  canAccessFinale,
  canRevealMore,
  completedLevelIds,
  emptyLevelProgress,
  emptyProgress,
  hasAnyProgress,
  isLevelComplete,
  isLevelUnlocked,
  lockedCells,
  requestHint,
  revealNextLetter,
  setEntry,
  solvedWordIds,
  summarizeProgress,
  unlockedLevelIds,
  wordStatus,
  type LevelProgress,
} from './progress';

const level1 = getLevel(GAME, 1);
const level2 = getLevel(GAME, 2);
const level3 = getLevel(GAME, 3);

function typeWord(
  levelId: 1 | 2 | 3 | 4,
  wordId: string,
  text: string,
  start = emptyLevelProgress(),
) {
  const level = getLevel(GAME, levelId);
  const word = level.board.wordsById.get(wordId)!;
  return [...normalizeAnswer(text)].reduce<LevelProgress>(
    (progress, char, index) => setEntry(level.board, progress, word.cells[index]!, char),
    start,
  );
}

function wordText(levelId: 1 | 2 | 3 | 4, wordId: string, progress: LevelProgress): string {
  const level = getLevel(GAME, levelId);
  return level.board.wordsById
    .get(wordId)!
    .cells.map((key) => progress.entries[key] ?? '_')
    .join('');
}

describe('game definition', () => {
  it('contains 40 words across four levels', () => {
    expect(GAME.levels.map((l) => l.id)).toEqual([1, 2, 3, 4]);
    expect(GAME.totalWords).toBe(40);
  });

  it('keeps question navigation in content order', () => {
    expect(level1.wordIds[0]).toBe('papai-1');
    expect(level1.wordIds.at(-1)).toBe('papai-10');
  });

  it('throws for an unknown level', () => {
    expect(() => getLevel(GAME, 9 as never)).toThrow(/Unknown level/);
  });
});

describe('word validation', () => {
  it('detects a correct answer', () => {
    const progress = typeWord(1, 'papai-1', 'OUTUBRO');
    expect(wordStatus(level1.board, progress, 'papai-1')).toBe('solved');
    expect(solvedWordIds(level1, progress)).toContain('papai-1');
  });

  it('detects an incorrect complete answer', () => {
    const progress = typeWord(1, 'papai-1', 'NOVEMBR');
    expect(wordStatus(level1.board, progress, 'papai-1')).toBe('incorrect');
  });

  it('reports empty and partial words', () => {
    expect(wordStatus(level1.board, emptyLevelProgress(), 'papai-1')).toBe('empty');
    expect(wordStatus(level1.board, typeWord(1, 'papai-1', 'OUT'), 'papai-1')).toBe('partial');
    expect(wordStatus(level1.board, emptyLevelProgress(), 'missing')).toBe('empty');
  });

  it('accepts accented and numeric answers once normalized', () => {
    expect(wordStatus(level1.board, typeWord(1, 'papai-6', 'Fórmula 1'), 'papai-6')).toBe('solved');
    expect(wordStatus(level1.board, typeWord(1, 'papai-10', 'civic type-r 1998'), 'papai-10')).toBe(
      'solved',
    );
    expect(wordStatus(level2.board, typeWord(2, 'mamae-1', 'março'), 'mamae-1')).toBe('solved');
  });

  it('accepts AMOR for the trick question', () => {
    expect(wordStatus(level3.board, typeWord(3, 'gravidez-7', 'AMOR'), 'gravidez-7')).toBe(
      'solved',
    );
  });

  it('completes intersecting words through shared cells', () => {
    const cell = [...level1.board.cells.values()].find((c) => c.words.across && c.words.down)!;
    const across = cell.words.across!;
    const down = cell.words.down!;
    const answer = level1.words.get(down)!.question.answer;
    const progress = typeWord(
      1,
      down,
      answer,
      typeWord(1, across, level1.words.get(across)!.question.answer),
    );
    expect(progress.entries[cell.key]).toBe(cell.solution);
    expect(wordStatus(level1.board, progress, across)).toBe('solved');
    expect(wordStatus(level1.board, progress, down)).toBe('solved');
  });
});

describe('protected cells', () => {
  it('ignores edits on solved words and revealed cells', () => {
    const solved = typeWord(1, 'papai-1', 'OUTUBRO');
    const first = level1.board.wordsById.get('papai-1')!.cells[0]!;
    expect(setEntry(level1.board, solved, first, 'X')).toBe(solved);
    expect(setEntry(level1.board, solved, first, null)).toBe(solved);

    const hinted = revealNextLetter(level1, emptyLevelProgress(), 'papai-2');
    const revealedCell = hinted.revealed[0]!;
    expect(setEntry(level1.board, hinted, revealedCell, 'X')).toBe(hinted);
    expect(lockedCells(level1.board, hinted).has(revealedCell)).toBe(true);
  });

  it('clears editable cells and ignores cells outside the board', () => {
    const word = level1.board.wordsById.get('papai-2')!;
    const typed = setEntry(level1.board, emptyLevelProgress(), word.cells[0]!, 'V');
    expect(typed.entries[word.cells[0]!]).toBe('V');
    expect(setEntry(level1.board, typed, word.cells[0]!, 'V')).toBe(typed);
    expect(
      setEntry(level1.board, typed, word.cells[0]!, null).entries[word.cells[0]!],
    ).toBeUndefined();
    expect(setEntry(level1.board, typed, '99,99', 'A')).toBe(typed);
  });
});

describe('hints', () => {
  it('shows the complementary clue first without revealing letters for regular answers', () => {
    const progress = requestHint(level1, emptyLevelProgress(), 'papai-1');
    expect(progress.hinted).toEqual(['papai-1']);
    expect(progress.revealed).toEqual([]);
    expect(requestHint(level1, progress, 'papai-1')).toBe(progress);
    expect(requestHint(level1, progress, 'missing')).toBe(progress);
  });

  it('reveals one unresolved character at a time until the word is complete', () => {
    let progress = requestHint(level1, emptyLevelProgress(), 'papai-8');
    for (let i = 1; i <= 5; i++) {
      expect(canRevealMore(level1, progress, 'papai-8')).toBe(true);
      progress = revealNextLetter(level1, progress, 'papai-8');
      expect(wordText(1, 'papai-8', progress).replace(/_/g, '')).toHaveLength(i);
    }
    expect(wordText(1, 'papai-8', progress)).toBe('CORRA');
    expect(wordStatus(level1.board, progress, 'papai-8')).toBe('solved');
    expect(canRevealMore(level1, progress, 'papai-8')).toBe(false);
    expect(revealNextLetter(level1, progress, 'papai-8')).toBe(progress);
    expect(revealNextLetter(level1, progress, 'missing')).toBe(progress);
  });

  it('replaces wrong letters when revealing', () => {
    const wrong = typeWord(1, 'papai-8', 'XORRA');
    const progress = revealNextLetter(level1, wrong, 'papai-8');
    expect(wordText(1, 'papai-8', progress)).toBe('CORRA');
  });

  it('reveals the 1998 segment with the first hint', () => {
    const progress = requestHint(level1, emptyLevelProgress(), 'papai-10');
    expect(wordText(1, 'papai-10', progress)).toBe('__________1998');
    expect(progress.revealed).toHaveLength(4);
  });

  it('reveals the DE FRANGO segment with the first hint', () => {
    const progress = requestHint(level2, emptyLevelProgress(), 'mamae-4');
    expect(wordText(2, 'mamae-4', progress)).toBe('________DEFRANGO');
  });

  it('reveals the TÉCNICA DE segment with the first hint', () => {
    const progress = requestHint(level2, emptyLevelProgress(), 'mamae-6');
    expect(wordText(2, 'mamae-6', progress)).toBe('TECNICADE__________');
  });

  it('populates intersecting words with revealed characters', () => {
    const progress = requestHint(level2, emptyLevelProgress(), 'mamae-6');
    const crossing = level2.board.wordsById
      .get('mamae-6')!
      .cells.slice(0, 9)
      .map((key) => level2.board.cells.get(key)!)
      .find((cell) => cell.words.across)!;
    expect(progress.entries[crossing.key]).toBe(crossing.solution);
  });

  it('does not re-reveal segment cells that are already correct', () => {
    const typed = typeWord(1, 'papai-10', 'CIVICTYPER1998');
    const progress = requestHint(level1, typed, 'papai-10');
    expect(progress.revealed).toEqual([]);
    expect(progress.hinted).toEqual(['papai-10']);
  });

  it('counts a word completed entirely by hints as solved', () => {
    let progress = requestHint(level3, emptyLevelProgress(), 'gravidez-6');
    while (canRevealMore(level3, progress, 'gravidez-6')) {
      progress = revealNextLetter(level3, progress, 'gravidez-6');
    }
    expect(solvedWordIds(level3, progress)).toContain('gravidez-6');
  });
});

describe('level progression', () => {
  it('completes a level only when all ten words are solved', () => {
    const solved = solvedLevelProgress(1);
    expect(isLevelComplete(level1, solved)).toBe(true);

    const lonelyCell = [...level1.board.cells.values()].find(
      (c) => !(c.words.across && c.words.down),
    )!;
    const almost = setEntryUnchecked(solved, lonelyCell.key);
    expect(solvedWordIds(level1, almost)).toHaveLength(9);
    expect(isLevelComplete(level1, almost)).toBe(false);

    let wordByWord = emptyLevelProgress();
    for (const id of level1.wordIds) wordByWord = solveWord(1, id, wordByWord);
    expect(isLevelComplete(level1, wordByWord)).toBe(true);
  });

  it('unlocks levels sequentially', () => {
    const fresh = emptyProgress();
    expect(unlockedLevelIds(GAME, fresh)).toEqual([1]);
    expect(isLevelUnlocked(GAME, fresh, 2)).toBe(false);

    const afterOne = progressWithSolved([1]);
    expect(unlockedLevelIds(GAME, afterOne)).toEqual([1, 2]);
    expect(completedLevelIds(GAME, afterOne)).toEqual([1]);

    const skipped = emptyProgress();
    skipped.levels[2] = solvedLevelProgress(2);
    expect(unlockedLevelIds(GAME, skipped)).toEqual([1]);
  });

  it('calculates overall progress from solved words', () => {
    const progress = progressWithSolved([1, 2, 3]);
    const summary = summarizeProgress(GAME, progress);
    expect(summary.completed).toBe(30);
    expect(summary.total).toBe(40);
    expect(summary.percent).toBe(75);
    expect(summary.levels.map((l) => l.completed)).toEqual([10, 10, 10, 0]);
  });

  it('opens the finale only after all 40 words', () => {
    expect(canAccessFinale(GAME, progressWithSolved([1, 2, 3]))).toBe(false);
    expect(canAccessFinale(GAME, progressWithSolved([1, 2, 3, 4]))).toBe(true);
  });

  it('detects whether any progress exists', () => {
    expect(hasAnyProgress(emptyProgress())).toBe(false);
    expect(hasAnyProgress(progressWithSolved([1]))).toBe(true);
  });
});

/** Removes a cell even if it belongs to a solved word, bypassing the protection in setEntry. */
function setEntryUnchecked(progress: LevelProgress, key: string): LevelProgress {
  return {
    ...progress,
    entries: Object.fromEntries(Object.entries(progress.entries).filter(([cell]) => cell !== key)),
  };
}
