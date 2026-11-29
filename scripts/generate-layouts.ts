/**
 * Offline generator for the crossword layouts in src/config/crossword-layouts.ts.
 *
 * It runs a seeded randomized search for compact, connected layouts and only
 * writes results that pass the same validator used by the test suite. The game
 * itself never generates layouts at runtime, so boards are stable across
 * deployments and saved progress keeps pointing at the same cells.
 *
 * Usage: npm run layouts:generate
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GAME_LEVELS } from '../src/config/game-content';
import { normalizeAnswer } from '../src/domain/crossword/normalize';
import { validateLayout } from '../src/domain/crossword/validate';
import type { Direction, WordPlacement } from '../src/domain/crossword/types';

const ITERATIONS = 150000;
const OUTPUT = fileURLToPath(new URL('../src/config/crossword-layouts.ts', import.meta.url));

interface GridCell {
  letter: string;
  across: boolean;
  down: boolean;
}

interface Word {
  id: string;
  letters: string;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Grid {
  cells = new Map<string, GridCell>();
  placements: WordPlacement[] = [];
  minRow = 0;
  maxRow = 0;
  minCol = 0;
  maxCol = 0;

  get(row: number, col: number): GridCell | undefined {
    return this.cells.get(`${row},${col}`);
  }

  /** Returns the number of crossings, or -1 when the placement is invalid. */
  check(word: Word, row: number, col: number, direction: Direction): number {
    const dRow = direction === 'down' ? 1 : 0;
    const dCol = direction === 'across' ? 1 : 0;
    const length = word.letters.length;
    if (this.get(row - dRow, col - dCol)) return -1;
    if (this.get(row + dRow * length, col + dCol * length)) return -1;

    let crossings = 0;
    for (let i = 0; i < length; i++) {
      const r = row + dRow * i;
      const c = col + dCol * i;
      const cell = this.get(r, c);
      if (cell) {
        if (cell.letter !== word.letters[i] || cell[direction]) return -1;
        crossings++;
      } else if (this.get(r + dCol, c + dRow) || this.get(r - dCol, c - dRow)) {
        return -1;
      }
    }
    return crossings;
  }

  place(word: Word, row: number, col: number, direction: Direction): void {
    const dRow = direction === 'down' ? 1 : 0;
    const dCol = direction === 'across' ? 1 : 0;
    for (let i = 0; i < word.letters.length; i++) {
      const r = row + dRow * i;
      const c = col + dCol * i;
      const key = `${r},${c}`;
      const cell = this.cells.get(key) ?? { letter: word.letters[i]!, across: false, down: false };
      cell[direction] = true;
      this.cells.set(key, cell);
    }
    const endRow = row + dRow * (word.letters.length - 1);
    const endCol = col + dCol * (word.letters.length - 1);
    if (this.placements.length === 0) {
      [this.minRow, this.minCol, this.maxRow, this.maxCol] = [row, col, endRow, endCol];
    } else {
      this.minRow = Math.min(this.minRow, row);
      this.minCol = Math.min(this.minCol, col);
      this.maxRow = Math.max(this.maxRow, endRow);
      this.maxCol = Math.max(this.maxCol, endCol);
    }
    this.placements.push({ id: word.id, row, col, direction });
  }

  boundsWith(row: number, col: number, direction: Direction, length: number) {
    const endRow = direction === 'down' ? row + length - 1 : row;
    const endCol = direction === 'across' ? col + length - 1 : col;
    const height = Math.max(this.maxRow, endRow) - Math.min(this.minRow, row) + 1;
    const width = Math.max(this.maxCol, endCol) - Math.min(this.minCol, col) + 1;
    return { width, height };
  }
}

// Phones show about 12 columns at a readable size, so wider boards are penalised
// heavily; extra height is cheap because the board scrolls vertically.
const MAX_COMFORTABLE_WIDTH = 12;

/** Lower is better: compact boards that fit a phone's width. */
function score(width: number, height: number): number {
  return (
    width * height +
    Math.max(0, width - MAX_COMFORTABLE_WIDTH) * 40 +
    Math.max(0, width - height) * 6
  );
}

function attempt(words: Word[], random: () => number): Grid | null {
  const order = [...words].sort(
    (a, b) => b.letters.length - a.letters.length + (random() - 0.5) * 24,
  );
  const grid = new Grid();
  const first = order.shift()!;
  grid.place(first, 0, 0, random() < 0.5 ? 'across' : 'down');

  let stalled = 0;
  while (order.length > 0) {
    const word = order.shift()!;
    const options: { row: number; col: number; direction: Direction; value: number }[] = [];
    for (const [key, cell] of grid.cells) {
      const [r, c] = key.split(',').map(Number) as [number, number];
      for (let i = 0; i < word.letters.length; i++) {
        if (word.letters[i] !== cell.letter) continue;
        for (const direction of ['across', 'down'] as const) {
          const row = direction === 'down' ? r - i : r;
          const col = direction === 'across' ? c - i : c;
          const crossings = grid.check(word, row, col, direction);
          if (crossings < 1) continue;
          const { width, height } = grid.boundsWith(row, col, direction, word.letters.length);
          options.push({
            row,
            col,
            direction,
            value: score(width, height) - crossings * 10 + random() * 30,
          });
        }
      }
    }
    if (options.length === 0) {
      order.push(word);
      if (++stalled > order.length) return null;
      continue;
    }
    stalled = 0;
    options.sort((a, b) => a.value - b.value);
    const choice = options[Math.floor(random() * Math.min(3, options.length))]!;
    grid.place(word, choice.row, choice.col, choice.direction);
  }
  return grid;
}

function generate(levelIndex: number): {
  placements: WordPlacement[];
  width: number;
  height: number;
} {
  const level = GAME_LEVELS[levelIndex]!;
  const words = level.questions.map((q) => ({ id: q.id, letters: normalizeAnswer(q.answer) }));
  const random = mulberry32(1000 + level.id);
  let best: { grid: Grid; value: number } | null = null;

  for (let i = 0; i < ITERATIONS; i++) {
    const grid = attempt(words, random);
    if (!grid) continue;
    const width = grid.maxCol - grid.minCol + 1;
    const height = grid.maxRow - grid.minRow + 1;
    const value = score(width, height);
    if (best && value >= best.value) continue;
    if (validateLayout(level.questions, grid.placements).length === 0) best = { grid, value };
  }
  if (!best) throw new Error(`No valid layout found for level ${level.id}`);

  const { grid } = best;
  // Store placements in content order with the top-left corner at (0, 0).
  const placements = level.questions.map((q) => {
    const p = grid.placements.find((placement) => placement.id === q.id)!;
    return { ...p, row: p.row - grid.minRow, col: p.col - grid.minCol };
  });
  return {
    placements,
    width: grid.maxCol - grid.minCol + 1,
    height: grid.maxRow - grid.minRow + 1,
  };
}

const results = GAME_LEVELS.map((level, index) => {
  const result = generate(index);
  console.log(`Level ${level.id}: ${result.width}×${result.height}`);
  return { levelId: level.id, ...result };
});

const body = results
  .map(
    ({ levelId, placements, width, height }) =>
      `  // ${width} columns × ${height} rows\n  ${levelId}: [\n${placements
        .map(
          (p) =>
            `    { id: '${p.id}', row: ${p.row}, col: ${p.col}, direction: '${p.direction}' },`,
        )
        .join('\n')}\n  ],`,
  )
  .join('\n');

writeFileSync(
  OUTPUT,
  `// Generated by scripts/generate-layouts.ts and validated by the test suite.
// Hand edits are allowed as long as \`npm test\` still passes.
import type { WordPlacement } from '@/domain/crossword/types';
import type { LevelId } from '@/domain/game/content';

export const CROSSWORD_LAYOUTS: Record<LevelId, readonly WordPlacement[]> = {
${body}
};
`,
);
console.log(`Wrote ${OUTPUT}`);
