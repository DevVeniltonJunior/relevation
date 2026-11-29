import { buildBoard, cellKey } from './board';
import {
  entryCell,
  moveInGrid,
  nextCellInWord,
  previousCellInWord,
  wordAtCell,
} from './navigation';

// C A S A . .
// . . O . . .
// . . L U A .
const board = buildBoard(
  [
    { id: 'casa', answer: 'CASA' },
    { id: 'sol', answer: 'SOL' },
    { id: 'lua', answer: 'LUA' },
  ],
  [
    { id: 'casa', row: 0, col: 0, direction: 'across' },
    { id: 'sol', row: 0, col: 2, direction: 'down' },
    { id: 'lua', row: 2, col: 2, direction: 'across' },
  ],
);
const casa = board.wordsById.get('casa')!;
const none = new Set<ReturnType<typeof cellKey>>();

describe('word navigation', () => {
  it('advances to the next cell and stays on the last one', () => {
    expect(nextCellInWord(casa, '0,0', none)).toBe('0,1');
    expect(nextCellInWord(casa, '0,3', none)).toBe('0,3');
  });

  it('skips protected cells when advancing and going back', () => {
    const locked = new Set([cellKey(0, 1), cellKey(0, 2)]);
    expect(nextCellInWord(casa, '0,0', locked)).toBe('0,3');
    expect(previousCellInWord(casa, '0,3', locked)).toBe('0,0');
    expect(previousCellInWord(casa, '0,0', locked)).toBeNull();
  });

  it('enters a word at its first empty editable cell', () => {
    expect(entryCell(casa, { '0,0': 'C' }, none)).toBe('0,1');
    expect(entryCell(casa, { '0,0': 'C', '0,1': 'A', '0,2': 'S', '0,3': 'A' }, none)).toBe('0,0');
    const allLocked = new Set(casa.cells);
    expect(entryCell(casa, {}, allLocked)).toBe('0,0');
  });
});

describe('grid navigation', () => {
  it('moves with arrow directions and skips empty squares', () => {
    expect(moveInGrid(board, '0,2', 1, 0)).toBe('1,2');
    expect(moveInGrid(board, '2,4', 0, 1)).toBeNull();
    expect(moveInGrid(board, '0,0', 0, -1)).toBeNull();
    expect(moveInGrid(board, '9,9', 0, 1)).toBeNull();
  });

  it('jumps over gaps to the next letter cell', () => {
    // Column 3 has letters at rows 0 and 2 with a gap between them.
    expect(moveInGrid(board, '2,3', -1, 0)).toBe('0,3');
    expect(moveInGrid(board, '0,3', 1, 0)).toBe('2,3');
  });

  it('selects the word in the preferred direction with a fallback', () => {
    expect(wordAtCell(board, '0,2', 'down')!.id).toBe('sol');
    expect(wordAtCell(board, '0,2', 'across')!.id).toBe('casa');
    expect(wordAtCell(board, '1,2', 'across')!.id).toBe('sol');
    expect(wordAtCell(board, '5,5', 'across')).toBeNull();
  });
});
