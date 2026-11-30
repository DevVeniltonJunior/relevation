import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  isLastCellOfWord,
  moveInGrid,
  nextCellInWord,
  previousCellInWord,
  wordAtCell,
} from '@/domain/crossword/navigation';
import { normalizeCharacter } from '@/domain/crossword/normalize';
import type { BoardWord, CellKey, Direction } from '@/domain/crossword/types';
import type { GameLevel } from '@/domain/game/definition';
import {
  isLevelComplete,
  lockedCells,
  requestHint,
  revealNextLetter,
  setEntry,
  solvedWordIds,
  wordStatus,
  type LevelProgress,
} from '@/domain/game/progress';

export interface Cursor {
  cell: CellKey;
  direction: Direction;
}

/** Transient feedback; `token` changes on every event so animations replay. */
export type Feedback =
  | { kind: 'solved'; wordIds: readonly string[]; token: number }
  | { kind: 'incorrect'; wordId: string; token: number };

const ARROWS: Record<string, { dRow: number; dCol: number; axis: Direction }> = {
  ArrowLeft: { dRow: 0, dCol: -1, axis: 'across' },
  ArrowRight: { dRow: 0, dCol: 1, axis: 'across' },
  ArrowUp: { dRow: -1, dCol: 0, axis: 'down' },
  ArrowDown: { dRow: 1, dCol: 0, axis: 'down' },
};

const other = (direction: Direction): Direction => (direction === 'across' ? 'down' : 'across');

/** Selecting a question always starts at its first position, even when it is protected. */
const startOf = (word: BoardWord): Cursor => ({ cell: word.cells[0]!, direction: word.direction });

interface ControllerOptions {
  level: GameLevel;
  progress: LevelProgress;
  onChange: (next: LevelProgress) => void;
  onLevelComplete: () => void;
}

export function useCrosswordController({
  level,
  progress,
  onChange,
  onLevelComplete,
}: ControllerOptions) {
  const { board } = level;
  const locked = useMemo(() => lockedCells(board, progress), [board, progress]);
  const solved = useMemo(() => new Set(solvedWordIds(level, progress)), [level, progress]);

  const [cursor, setCursor] = useState<Cursor>(() => {
    const initialId =
      progress.selectedWordId ?? level.wordIds.find((id) => !solved.has(id)) ?? level.wordIds[0]!;
    return startOf(board.wordsById.get(initialId)!);
  });
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const activeWord = wordAtCell(board, cursor.cell, cursor.direction)!;
  const activeIndex = level.wordIds.indexOf(activeWord.id);

  // Persist the selected question so a refresh reopens the same clue.
  useEffect(() => {
    if (progress.selectedWordId !== activeWord.id)
      onChange({ ...progress, selectedWordId: activeWord.id });
  }, [activeWord.id, progress, onChange]);

  /**
   * Commits a progress change, derives success and error feedback from it and
   * moves the cursor. `typedAt` is the cell that consumed a typed character.
   */
  const commit = useCallback(
    (next: LevelProgress, typedAt?: CellKey) => {
      const changed = next !== progress;
      const newlySolved = changed ? solvedWordIds(level, next).filter((id) => !solved.has(id)) : [];
      if (changed) onChange(next);

      const activeNow = wordStatus(board, next, activeWord.id);
      if (newlySolved.length > 0) {
        // Celebrate the active word first so the toast talks about the clue being answered.
        const ordered = [...newlySolved].sort(
          (a, b) => Number(b === activeWord.id) - Number(a === activeWord.id),
        );
        setFeedback({ kind: 'solved', wordIds: ordered, token: Date.now() });
      } else if (changed && typedAt && activeNow === 'incorrect') {
        setFeedback({ kind: 'incorrect', wordId: activeWord.id, token: Date.now() });
      }

      if (changed && !isLevelComplete(level, progress) && isLevelComplete(level, next)) {
        onLevelComplete();
        return;
      }

      const goToNextQuestion = () => {
        const order = level.wordIds;
        const nextId = [...order.slice(activeIndex + 1), ...order.slice(0, activeIndex)].find(
          (id) => wordStatus(board, next, id) !== 'solved',
        );
        if (nextId) setCursor(startOf(board.wordsById.get(nextId)!));
      };

      if (typedAt) {
        // Only typing through the last position of a solved word moves on to the next
        // question, so the rest of an answer never spills into another word.
        if (isLastCellOfWord(activeWord, typedAt) && activeNow === 'solved') goToNextQuestion();
        else setCursor({ cell: nextCellInWord(activeWord, typedAt), direction: cursor.direction });
      } else if (newlySolved.includes(activeWord.id)) {
        // A revealed letter completed the word.
        goToNextQuestion();
      }
    },
    [
      progress,
      level,
      solved,
      onChange,
      board,
      activeWord,
      activeIndex,
      onLevelComplete,
      cursor.direction,
    ],
  );

  /**
   * Every typed character consumes exactly one position of the active word. A
   * protected cell (hint letter or part of a solved word) keeps its character,
   * whatever was typed, and the cursor still advances one position.
   */
  const typeCharacter = useCallback(
    (raw: string) => {
      const value = normalizeCharacter(raw);
      if (!value) return;
      const target = cursor.cell;
      commit(locked.has(target) ? progress : setEntry(board, progress, target, value), target);
    },
    [locked, cursor.cell, board, progress, commit],
  );

  /** Clears the current cell, or steps back and clears the previous one; protected cells are only passed through. */
  const deleteCharacter = useCallback(() => {
    if (!locked.has(cursor.cell) && progress.entries[cursor.cell]) {
      commit(setEntry(board, progress, cursor.cell, null));
      return;
    }
    const previous = previousCellInWord(activeWord, cursor.cell);
    if (!previous) return;
    setCursor({ cell: previous, direction: cursor.direction });
    commit(setEntry(board, progress, previous, null));
  }, [locked, cursor, progress, activeWord, board, commit]);

  const selectCell = useCallback(
    (key: CellKey) => {
      const cell = board.cells.get(key);
      if (!cell) return;
      if (key === cursor.cell) {
        if (cell.words[other(cursor.direction)])
          setCursor({ cell: key, direction: other(cursor.direction) });
        return;
      }
      setCursor({
        cell: key,
        direction: cell.words[cursor.direction] ? cursor.direction : other(cursor.direction),
      });
    },
    [board, cursor],
  );

  const selectWord = useCallback(
    (wordId: string) => {
      const word = board.wordsById.get(wordId);
      if (word) setCursor(startOf(word));
    },
    [board],
  );

  const selectRelative = useCallback(
    (offset: 1 | -1) => {
      const ids = level.wordIds;
      selectWord(ids[(activeIndex + offset + ids.length) % ids.length]!);
    },
    [level.wordIds, activeIndex, selectWord],
  );

  /** Returns true when the key was handled so the caller can prevent the default action. */
  const handleKey = useCallback(
    (key: string): boolean => {
      const arrow = ARROWS[key];
      if (arrow) {
        const cell = board.cells.get(cursor.cell)!;
        if (cursor.direction !== arrow.axis && cell.words[arrow.axis]) {
          setCursor({ cell: cursor.cell, direction: arrow.axis });
          return true;
        }
        const target = moveInGrid(board, cursor.cell, arrow.dRow, arrow.dCol);
        if (target) {
          const targetCell = board.cells.get(target)!;
          setCursor({
            cell: target,
            direction: targetCell.words[arrow.axis] ? arrow.axis : other(arrow.axis),
          });
        }
        return true;
      }
      if (key === 'Backspace' || key === 'Delete') {
        deleteCharacter();
        return true;
      }
      if (key === ' ') {
        const cell = board.cells.get(cursor.cell)!;
        if (cell.words[other(cursor.direction)])
          setCursor({ cell: cursor.cell, direction: other(cursor.direction) });
        return true;
      }
      if (key === 'Enter') {
        selectRelative(1);
        return true;
      }
      // Letters and digits arrive through the input's text instead, for physical and
      // on-screen keyboards alike, so a character is never processed twice.
      return false;
    },
    [board, cursor, deleteCharacter, selectRelative],
  );

  const showHint = useCallback(
    (wordId: string) => commit(requestHint(level, progress, wordId)),
    [commit, level, progress],
  );
  const revealLetter = useCallback(
    (wordId: string) => commit(revealNextLetter(level, progress, wordId)),
    [commit, level, progress],
  );

  return {
    cursor,
    activeWord,
    activeIndex,
    locked,
    solved,
    feedback,
    typeCharacter,
    deleteCharacter,
    handleKey,
    selectCell,
    selectWord,
    selectRelative,
    showHint,
    revealLetter,
  };
}
