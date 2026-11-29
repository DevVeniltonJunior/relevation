import { cellKey } from './board';
import type { Board, BoardWord, CellKey, Direction } from './types';

/** Next editable cell after `key` within the word, or `key` itself at the end. */
export function nextCellInWord(
  word: BoardWord,
  key: CellKey,
  locked: ReadonlySet<CellKey>,
): CellKey {
  const index = word.cells.indexOf(key);
  for (let i = index + 1; i < word.cells.length; i++) {
    if (!locked.has(word.cells[i]!)) return word.cells[i]!;
  }
  return key;
}

/** Previous editable cell before `key` within the word, or null at the start. */
export function previousCellInWord(
  word: BoardWord,
  key: CellKey,
  locked: ReadonlySet<CellKey>,
): CellKey | null {
  const index = word.cells.indexOf(key);
  for (let i = index - 1; i >= 0; i--) {
    if (!locked.has(word.cells[i]!)) return word.cells[i]!;
  }
  return null;
}

/** Where the cursor lands when a word is selected: first empty editable cell. */
export function entryCell(
  word: BoardWord,
  entries: Partial<Record<CellKey, string>>,
  locked: ReadonlySet<CellKey>,
): CellKey {
  return (
    word.cells.find((key) => !locked.has(key) && !entries[key]) ??
    word.cells.find((key) => !locked.has(key)) ??
    word.cells[0]!
  );
}

/** Closest letter cell from `key` in a grid direction, skipping empty squares. */
export function moveInGrid(board: Board, key: CellKey, dRow: number, dCol: number): CellKey | null {
  const start = board.cells.get(key);
  if (!start) return null;
  let row = start.row + dRow;
  let col = start.col + dCol;
  while (row >= 0 && col >= 0 && row < board.rows && col < board.cols) {
    const candidate = cellKey(row, col);
    if (board.cells.has(candidate)) return candidate;
    row += dRow;
    col += dCol;
  }
  return null;
}

/** Word for a cell, preferring `preferred` and falling back to the other direction. */
export function wordAtCell(board: Board, key: CellKey, preferred: Direction): BoardWord | null {
  const cell = board.cells.get(key);
  if (!cell) return null;
  const id = cell.words[preferred] ?? cell.words[preferred === 'across' ? 'down' : 'across'];
  return id ? (board.wordsById.get(id) ?? null) : null;
}
