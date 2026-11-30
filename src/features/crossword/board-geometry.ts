/** Space between cells, in CSS pixels. */
export const CELL_GAP = 2;
/** Smallest cell that keeps letters and clue numbers readable and tappable. */
export const MIN_CELL = 28;
/** Largest cell, so small boards do not look blown up on big screens. */
export const MAX_CELL = 46;
/** Cell size used when the board has to scroll: big enough to read and tap comfortably. */
export const SCROLL_CELL = 34;

/**
 * Cell size for a board inside the available area.
 *
 * When the whole board fits at a readable size it is shown in full. Otherwise
 * shrinking every cell would make it unreadable, so cells keep a comfortable
 * size and the board scrolls, following the active word.
 */
export function cellSizeFor(
  available: { width: number; height: number },
  board: { rows: number; cols: number },
): number {
  const fitWidth = (available.width - CELL_GAP * (board.cols - 1)) / board.cols;
  const fitHeight = (available.height - CELL_GAP * (board.rows - 1)) / board.rows;
  const fitBoth = Math.min(fitWidth, fitHeight);
  if (fitBoth >= MIN_CELL) return Math.floor(Math.min(MAX_CELL, fitBoth));
  return Math.floor(Math.max(MIN_CELL, Math.min(SCROLL_CELL, fitWidth)));
}

/** A range along one axis of the scrollable board, in content pixels. */
export interface Extent {
  start: number;
  end: number;
}

/**
 * Scroll offset along one axis that brings the active word into view.
 *
 * - Nothing moves while what matters is already visible.
 * - If the whole word fits, it is shown in full with a little context.
 * - If it does not (a long answer on a short screen), only the active cell
 *   and a bit of context around it are kept in view.
 */
export function revealOffset(
  scroll: number,
  viewport: number,
  word: Extent,
  cell: Extent,
  margin: number,
): number {
  const fits = word.end - word.start + 2 * margin <= viewport;
  const target = fits ? word : cell;
  const start = target.start - margin;
  const end = target.end + margin;
  if (start < scroll) return Math.max(0, start);
  if (end > scroll + viewport) return Math.max(0, end - viewport);
  return scroll;
}
