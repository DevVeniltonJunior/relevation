import { buildBoard } from './board';
import {
  isLastCellOfWord,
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

describe('word navigation', () => {
  it('advances one position at a time and stays on the last one', () => {
    expect(nextCellInWord(casa, '0,0')).toBe('0,1');
    expect(nextCellInWord(casa, '0,1')).toBe('0,2');
    expect(nextCellInWord(casa, '0,3')).toBe('0,3');
  });

  it('goes back one position at a time and stops at the start', () => {
    expect(previousCellInWord(casa, '0,3')).toBe('0,2');
    expect(previousCellInWord(casa, '0,1')).toBe('0,0');
    expect(previousCellInWord(casa, '0,0')).toBeNull();
  });

  it('never skips a position, including the intersection shared with another word', () => {
    // 0,2 is shared with SOL; walking CASA must still visit it.
    const visited = [casa.cells[0]!];
    while (!isLastCellOfWord(casa, visited.at(-1)!))
      visited.push(nextCellInWord(casa, visited.at(-1)!));
    expect(visited).toEqual(casa.cells);
  });

  it('recognizes the last position of a word', () => {
    expect(isLastCellOfWord(casa, '0,3')).toBe(true);
    expect(isLastCellOfWord(casa, '0,2')).toBe(false);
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
