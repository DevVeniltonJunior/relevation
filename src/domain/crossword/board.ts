import { normalizeAnswer } from './normalize';
import type {
  AnswerSource,
  Board,
  BoardCell,
  BoardWord,
  CellKey,
  Direction,
  WordPlacement,
} from './types';

export function cellKey(row: number, col: number): CellKey {
  return `${row},${col}`;
}

export function parseCellKey(key: CellKey): { row: number; col: number } {
  const [row, col] = key.split(',').map(Number) as [number, number];
  return { row, col };
}

export const STEP: Record<Direction, { dRow: number; dCol: number }> = {
  across: { dRow: 0, dCol: 1 },
  down: { dRow: 1, dCol: 0 },
};

/**
 * Builds a board from placements. Placements may start anywhere; the board is
 * shifted so its top-left occupied cell is (0, 0). Throws on conflicting
 * letters because that can only come from a broken layout definition.
 */
export function buildBoard(
  answers: readonly AnswerSource[],
  placements: readonly WordPlacement[],
): Board {
  const answerById = new Map(answers.map((a) => [a.id, normalizeAnswer(a.answer)]));
  const minRow = Math.min(...placements.map((p) => p.row));
  const minCol = Math.min(...placements.map((p) => p.col));

  const cells = new Map<CellKey, BoardCell>();
  const draftWords: Omit<BoardWord, 'number'>[] = [];
  let rows = 0;
  let cols = 0;

  for (const placement of placements) {
    const solution = answerById.get(placement.id);
    if (solution === undefined) {
      throw new Error(`Layout references unknown answer "${placement.id}"`);
    }
    const { dRow, dCol } = STEP[placement.direction];
    const row = placement.row - minRow;
    const col = placement.col - minCol;
    const wordCells: CellKey[] = [];

    [...solution].forEach((letter, index) => {
      const r = row + dRow * index;
      const c = col + dCol * index;
      const key = cellKey(r, c);
      const existing = cells.get(key);
      if (existing && existing.solution !== letter) {
        throw new Error(
          `Conflicting letters at ${key}: "${existing.solution}" and "${letter}" (${placement.id})`,
        );
      }
      const cell = existing ?? { key, row: r, col: c, solution: letter, words: {} };
      cell.words[placement.direction] = placement.id;
      cells.set(key, cell);
      wordCells.push(key);
      rows = Math.max(rows, r + 1);
      cols = Math.max(cols, c + 1);
    });

    draftWords.push({ ...placement, row, col, solution, cells: wordCells });
  }

  const numberByStart = assignNumbers(draftWords);
  const words = draftWords.map((word) => ({
    ...word,
    number: numberByStart.get(cellKey(word.row, word.col)) ?? 0,
  }));
  for (const [key, number] of numberByStart) {
    const cell = cells.get(key);
    if (cell) cell.number = number;
  }

  return { rows, cols, cells, words, wordsById: new Map(words.map((w) => [w.id, w])) };
}

/** Standard crossword numbering: starting cells are numbered in reading order. */
function assignNumbers(words: readonly Pick<BoardWord, 'row' | 'col'>[]): Map<CellKey, number> {
  const starts = [...new Set(words.map((w) => cellKey(w.row, w.col)))]
    .map(parseCellKey)
    .sort((a, b) => a.row - b.row || a.col - b.col);
  return new Map(starts.map((s, index) => [cellKey(s.row, s.col), index + 1]));
}

/** Locates every segment inside a word, returning the indexes it covers. */
export function segmentIndexes(solution: string, segments: readonly string[]): number[] {
  const indexes = new Set<number>();
  for (const segment of segments) {
    const normalized = normalizeAnswer(segment);
    const start = solution.indexOf(normalized);
    if (normalized.length === 0 || start === -1) {
      throw new Error(`Segment "${segment}" was not found in "${solution}"`);
    }
    for (let i = start; i < start + normalized.length; i++) indexes.add(i);
  }
  return [...indexes].sort((a, b) => a - b);
}
