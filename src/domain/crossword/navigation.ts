import { cellKey } from './board';
import type { Board, BoardWord, CellKey, Direction } from './types';

/*
 * The cursor visits every position of a word, protected or not, so each
 * character a player types lines up with exactly one position of the answer.
 */

/** Next cell after `key` within the word, or `key` itself at the end. */
export function nextCellInWord(word: BoardWord, key: CellKey): CellKey {
  const index = word.cells.indexOf(key);
  return word.cells[index + 1] ?? key;
}

/** Previous cell before `key` within the word, or null at the start. */
export function previousCellInWord(word: BoardWord, key: CellKey): CellKey | null {
  const index = word.cells.indexOf(key);
  return index > 0 ? word.cells[index - 1]! : null;
}

/** Whether `key` is the last position of the word. */
export function isLastCellOfWord(word: BoardWord, key: CellKey): boolean {
  return word.cells.at(-1) === key;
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
