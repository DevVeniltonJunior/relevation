import {
  CELL_GAP,
  MAX_CELL,
  MIN_CELL,
  SCROLL_CELL,
  cellSizeFor,
  revealOffset,
} from './board-geometry';

const span = (cells: number, size: number) => cells * size + (cells - 1) * CELL_GAP;

describe('cell size', () => {
  it('shows the whole board when it fits at a readable size', () => {
    // Level 1 (12 × 15) on a 384 px wide phone with the keyboard closed.
    const size = cellSizeFor({ width: 360, height: 520 }, { rows: 15, cols: 12 });
    expect(size).toBeGreaterThanOrEqual(MIN_CELL);
    expect(span(12, size)).toBeLessThanOrEqual(360);
    expect(span(15, size)).toBeLessThanOrEqual(520);
  });

  it('never grows cells beyond the maximum on large screens', () => {
    expect(cellSizeFor({ width: 1200, height: 900 }, { rows: 15, cols: 12 })).toBe(MAX_CELL);
  });

  it('keeps comfortable cells and scrolls when the board is too tall to fit', () => {
    // Keyboard open: 20 rows can never fit in 250 px at a readable size.
    const size = cellSizeFor({ width: 376, height: 250 }, { rows: 20, cols: 9 });
    expect(size).toBe(SCROLL_CELL);
    expect(span(9, size)).toBeLessThanOrEqual(376);
  });

  it('fits the width when possible while scrolling vertically', () => {
    const size = cellSizeFor({ width: 300, height: 200 }, { rows: 20, cols: 10 });
    expect(size).toBe(Math.floor((300 - 9 * CELL_GAP) / 10));
  });

  it('never shrinks cells below the readable minimum', () => {
    expect(cellSizeFor({ width: 200, height: 200 }, { rows: 15, cols: 12 })).toBe(MIN_CELL);
  });
});

describe('revealing the active word', () => {
  const margin = 10;

  it('does not scroll when the word is already visible', () => {
    expect(revealOffset(100, 300, { start: 150, end: 300 }, { start: 150, end: 180 }, margin)).toBe(
      100,
    );
  });

  it('scrolls back just enough to show a word above the visible area', () => {
    expect(revealOffset(200, 300, { start: 120, end: 260 }, { start: 120, end: 150 }, margin)).toBe(
      110,
    );
  });

  it('scrolls forward just enough to show a word below the visible area', () => {
    expect(revealOffset(0, 300, { start: 250, end: 400 }, { start: 250, end: 280 }, margin)).toBe(
      110,
    );
  });

  it('follows only the active cell when the word is longer than the visible area', () => {
    const word = { start: 0, end: 600 };
    // Active cell visible: stay put while typing.
    expect(revealOffset(0, 250, word, { start: 180, end: 210 }, margin)).toBe(0);
    // Active cell below the visible area: bring it in with a little context.
    expect(revealOffset(0, 250, word, { start: 300, end: 330 }, margin)).toBe(90);
  });

  it('never scrolls before the start of the board', () => {
    expect(revealOffset(50, 300, { start: 0, end: 100 }, { start: 0, end: 30 }, margin)).toBe(0);
  });
});
