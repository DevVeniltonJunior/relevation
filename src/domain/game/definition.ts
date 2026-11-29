import { buildBoard, segmentIndexes } from '@/domain/crossword/board';
import type { Board, CellKey, WordPlacement } from '@/domain/crossword/types';
import type { LevelContent, LevelId, QuestionContent } from './content';

export interface GameWord {
  question: QuestionContent;
  /** Cells revealed together with the first hint request. */
  autoRevealCells: readonly CellKey[];
}

export interface GameLevel {
  id: LevelId;
  title: string;
  icon: LevelContent['icon'];
  board: Board;
  /** Words in content order, which is also the question navigation order. */
  wordIds: readonly string[];
  words: ReadonlyMap<string, GameWord>;
}

export interface GameDefinition {
  levels: readonly GameLevel[];
  totalWords: number;
}

export function createGame(
  levels: readonly LevelContent[],
  layouts: Readonly<Record<LevelId, readonly WordPlacement[]>>,
): GameDefinition {
  const gameLevels = levels.map((level): GameLevel => {
    const board = buildBoard(level.questions, layouts[level.id]);
    const words = new Map(
      level.questions.map((question) => {
        const boardWord = board.wordsById.get(question.id);
        if (!boardWord) throw new Error(`"${question.id}" has no layout placement`);
        const indexes = segmentIndexes(boardWord.solution, question.autoRevealSegments ?? []);
        return [
          question.id,
          { question, autoRevealCells: indexes.map((i) => boardWord.cells[i]!) },
        ];
      }),
    );
    return {
      id: level.id,
      title: level.title,
      icon: level.icon,
      board,
      wordIds: level.questions.map((q) => q.id),
      words,
    };
  });
  return {
    levels: gameLevels,
    totalWords: gameLevels.reduce((sum, level) => sum + level.wordIds.length, 0),
  };
}

export function getLevel(game: GameDefinition, id: LevelId): GameLevel {
  const level = game.levels.find((l) => l.id === id);
  if (!level) throw new Error(`Unknown level ${id}`);
  return level;
}
