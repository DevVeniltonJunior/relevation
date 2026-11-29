import { CROSSWORD_LAYOUTS } from '@/config/crossword-layouts';
import { GAME_LEVELS } from '@/config/game-content';
import { buildBoard, cellKey, segmentIndexes } from './board';
import { normalizeAnswer } from './normalize';
import type { WordPlacement } from './types';
import { validateLayout } from './validate';

describe('configured crossword layouts', () => {
  it('has exactly four levels with ten answers each and 40 in total', () => {
    expect(GAME_LEVELS).toHaveLength(4);
    for (const level of GAME_LEVELS) expect(level.questions).toHaveLength(10);
    expect(GAME_LEVELS.flatMap((l) => l.questions)).toHaveLength(40);
  });

  it('uses unique question ids across the game', () => {
    const ids = GAME_LEVELS.flatMap((l) => l.questions.map((q) => q.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(GAME_LEVELS.map((level) => [level.id, level] as const))(
    'level %i forms a valid connected crossword',
    (id, level) => {
      expect(validateLayout(level.questions, CROSSWORD_LAYOUTS[id])).toEqual([]);
    },
  );

  it.each(GAME_LEVELS.map((level) => [level.id, level] as const))(
    'level %i places every full normalized answer on the board',
    (id, level) => {
      const board = buildBoard(level.questions, CROSSWORD_LAYOUTS[id]);
      for (const question of level.questions) {
        const word = board.wordsById.get(question.id)!;
        const letters = word.cells.map((key) => board.cells.get(key)!.solution).join('');
        expect(letters).toBe(normalizeAnswer(question.answer));
        expect(word.cells).toHaveLength(normalizeAnswer(question.answer).length);
      }
    },
  );
});

describe('validateLayout', () => {
  const answers = [
    { id: 'a', answer: 'CASA' },
    { id: 'b', answer: 'SOL' },
    { id: 'c', answer: 'LUA' },
  ];
  // C A S A
  //     O
  //     L U A
  const valid: WordPlacement[] = [
    { id: 'a', row: 0, col: 0, direction: 'across' },
    { id: 'b', row: 0, col: 2, direction: 'down' },
    { id: 'c', row: 2, col: 2, direction: 'across' },
  ];

  it('accepts a well-formed layout', () => {
    expect(validateLayout(answers, valid)).toEqual([]);
  });

  it('reports missing and duplicated answers', () => {
    expect(validateLayout(answers, valid.slice(0, 2))).toContain('"c" is placed 0 times');
    expect(validateLayout(answers, [...valid, valid[0]!])).toContain('"a" is placed 2 times');
  });

  it('reports placements without a configured answer', () => {
    expect(
      validateLayout(answers, [...valid, { id: 'x', row: 9, col: 9, direction: 'down' }]),
    ).toContain('"x" is placed but not configured');
  });

  it('reports mismatching intersections', () => {
    const errors = validateLayout(answers, [valid[0]!, { ...valid[1]!, col: 1 }, valid[2]!]);
    expect(errors[0]).toMatch(/Conflicting letters/);
  });

  it('reports words overlapping in the same direction', () => {
    const errors = validateLayout(
      [
        { id: 'a', answer: 'CASA' },
        { id: 'b', answer: 'SA' },
      ],
      [
        { id: 'a', row: 0, col: 0, direction: 'across' },
        { id: 'b', row: 0, col: 2, direction: 'across' },
      ],
    );
    expect(errors.some((e) => e.includes('overlaps'))).toBe(true);
  });

  it('reports unintended adjacent words', () => {
    // SOL placed right under CASA creates two-letter vertical runs.
    const errors = validateLayout(
      [
        { id: 'a', answer: 'CASA' },
        { id: 'b', answer: 'SOL' },
      ],
      [
        { id: 'a', row: 0, col: 0, direction: 'across' },
        { id: 'b', row: 1, col: 0, direction: 'across' },
      ],
    );
    expect(errors.some((e) => e.includes('Unintended'))).toBe(true);
  });

  it('reports disconnected words', () => {
    const errors = validateLayout(answers, [
      valid[0]!,
      valid[1]!,
      { id: 'c', row: 6, col: 6, direction: 'across' },
    ]);
    expect(errors).toContain('Words do not form a single connected crossword');
  });
});

describe('buildBoard', () => {
  it('numbers starting cells in reading order and shares intersection cells', () => {
    const board = buildBoard(
      [
        { id: 'a', answer: 'CASA' },
        { id: 'b', answer: 'SOL' },
      ],
      [
        { id: 'a', row: 3, col: 5, direction: 'across' },
        { id: 'b', row: 3, col: 7, direction: 'down' },
      ],
    );
    expect(board.rows).toBe(3);
    expect(board.cols).toBe(4);
    expect(board.wordsById.get('a')!.number).toBe(1);
    expect(board.wordsById.get('b')!.number).toBe(2);
    expect(board.cells.get(cellKey(0, 2))!.words).toEqual({ across: 'a', down: 'b' });
  });

  it('rejects layouts referencing unknown answers', () => {
    expect(() => buildBoard([], [{ id: 'x', row: 0, col: 0, direction: 'across' }])).toThrow(
      /unknown answer/,
    );
  });
});

describe('segmentIndexes', () => {
  it('finds normalized segments regardless of accents and spaces', () => {
    expect(segmentIndexes('TECNICADEENFERMAGEM', ['TÉCNICA DE'])).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 8,
    ]);
    expect(segmentIndexes('FRICASSEDEFRANGO', ['DE FRANGO'])).toEqual([
      8, 9, 10, 11, 12, 13, 14, 15,
    ]);
    expect(segmentIndexes('CIVICTYPER1998', ['1998'])).toEqual([10, 11, 12, 13]);
  });

  it('throws when a segment is not part of the answer', () => {
    expect(() => segmentIndexes('AMOR', ['DOR'])).toThrow(/not found/);
  });
});
