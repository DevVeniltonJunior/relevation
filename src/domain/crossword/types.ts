export type Direction = 'across' | 'down';

/** "row,col" — a plain string so it can be used as a record key and persisted. */
export type CellKey = `${number},${number}`;

export interface WordPlacement {
  id: string;
  row: number;
  col: number;
  direction: Direction;
}

export interface BoardWord extends WordPlacement {
  /** Normalized answer. */
  solution: string;
  number: number;
  cells: readonly CellKey[];
}

export interface BoardCell {
  key: CellKey;
  row: number;
  col: number;
  solution: string;
  number?: number;
  words: Partial<Record<Direction, string>>;
}

export interface Board {
  rows: number;
  cols: number;
  cells: ReadonlyMap<CellKey, BoardCell>;
  words: readonly BoardWord[];
  wordsById: ReadonlyMap<string, BoardWord>;
}

export interface AnswerSource {
  id: string;
  answer: string;
}
