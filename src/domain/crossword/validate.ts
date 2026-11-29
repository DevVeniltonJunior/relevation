import { STEP, buildBoard, cellKey } from './board';
import type { AnswerSource, Board, CellKey, Direction, WordPlacement } from './types';

/**
 * Checks that a layout forms a single, well-formed crossword. Returns a list of
 * human-readable problems; an empty list means the layout is valid.
 */
export function validateLayout(
  answers: readonly AnswerSource[],
  placements: readonly WordPlacement[],
): string[] {
  const errors: string[] = [];

  const placementCount = new Map<string, number>();
  for (const p of placements) placementCount.set(p.id, (placementCount.get(p.id) ?? 0) + 1);
  for (const answer of answers) {
    const count = placementCount.get(answer.id) ?? 0;
    if (count !== 1) errors.push(`"${answer.id}" is placed ${count} times`);
  }
  const answerIds = new Set(answers.map((a) => a.id));
  for (const id of placementCount.keys()) {
    if (!answerIds.has(id)) errors.push(`"${id}" is placed but not configured`);
  }
  if (errors.length > 0) return errors;

  let board: Board;
  try {
    board = buildBoard(answers, placements);
  } catch (error) {
    return [(error as Error).message];
  }

  errors.push(...findOverlaps(board));
  errors.push(...findUnintendedWords(board));
  if (!isConnected(board)) errors.push('Words do not form a single connected crossword');
  errors.push(...checkNumbering(board));
  return errors;
}

function findOverlaps(board: Board): string[] {
  const seen = new Map<string, string>();
  const errors: string[] = [];
  for (const word of board.words) {
    for (const key of word.cells) {
      const slot = `${word.direction}:${key}`;
      const other = seen.get(slot);
      if (other) errors.push(`"${word.id}" overlaps "${other}" in the same direction at ${key}`);
      seen.set(slot, word.id);
    }
  }
  return errors;
}

/** Every horizontal or vertical run of 2+ letters must be exactly one placed word. */
function findUnintendedWords(board: Board): string[] {
  const placed = new Set(
    board.words.map((w) => `${w.direction}:${w.row},${w.col}:${w.solution.length}`),
  );
  const errors: string[] = [];
  const directions: Direction[] = ['across', 'down'];

  for (const direction of directions) {
    const { dRow, dCol } = STEP[direction];
    for (const cell of board.cells.values()) {
      const before = cellKey(cell.row - dRow, cell.col - dCol);
      if (board.cells.has(before)) continue;
      let length = 0;
      while (board.cells.has(cellKey(cell.row + dRow * length, cell.col + dCol * length))) {
        length++;
      }
      if (length >= 2 && !placed.has(`${direction}:${cell.key}:${length}`)) {
        errors.push(`Unintended ${direction} run of ${length} letters starting at ${cell.key}`);
      }
    }
  }
  return errors;
}

function isConnected(board: Board): boolean {
  const [first] = board.words;
  if (!first) return false;
  const visited = new Set<string>([first.id]);
  const queue = [first];
  while (queue.length > 0) {
    const word = queue.shift()!;
    for (const key of word.cells) {
      const cell = board.cells.get(key)!;
      for (const neighbourId of Object.values(cell.words)) {
        if (!visited.has(neighbourId)) {
          visited.add(neighbourId);
          queue.push(board.wordsById.get(neighbourId)!);
        }
      }
    }
  }
  return visited.size === board.words.length;
}

function checkNumbering(board: Board): string[] {
  const errors: string[] = [];
  const numbered = [...board.cells.values()]
    .filter((c) => c.number !== undefined)
    .sort((a, b) => a.row - b.row || a.col - b.col);
  numbered.forEach((cell, index) => {
    if (cell.number !== index + 1) {
      errors.push(`Cell ${cell.key} is numbered ${cell.number}, expected ${index + 1}`);
    }
  });
  const starts = new Set<CellKey>(board.words.map((w) => cellKey(w.row, w.col)));
  for (const word of board.words) {
    if (board.cells.get(cellKey(word.row, word.col))?.number !== word.number) {
      errors.push(`"${word.id}" number does not match its starting cell`);
    }
  }
  for (const cell of numbered) {
    if (!starts.has(cell.key)) errors.push(`Cell ${cell.key} is numbered but starts no word`);
  }
  return errors;
}
