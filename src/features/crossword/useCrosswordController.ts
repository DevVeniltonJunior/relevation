import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  entryCell,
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
    const word = board.wordsById.get(initialId)!;
    return { cell: entryCell(word, progress.entries, locked), direction: word.direction };
  });
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const activeWord = wordAtCell(board, cursor.cell, cursor.direction)!;
  const activeIndex = level.wordIds.indexOf(activeWord.id);

  // Persist the selected question so a refresh reopens the same clue.
  useEffect(() => {
    if (progress.selectedWordId !== activeWord.id)
      onChange({ ...progress, selectedWordId: activeWord.id });
  }, [activeWord.id, progress, onChange]);

  const cursorFor = useCallback(
    (word: BoardWord, state: LevelProgress = progress): Cursor => ({
      cell: entryCell(word, state.entries, lockedCells(board, state)),
      direction: word.direction,
    }),
    [board, progress],
  );

  /** Commits a progress change and derives success, error and level feedback from it. */
  const commit = useCallback(
    (next: LevelProgress, options: { advanceFrom?: CellKey } = {}) => {
      if (next === progress) return;
      const newlySolved = solvedWordIds(level, next).filter((id) => !solved.has(id));
      onChange(next);

      const activeNow = wordStatus(board, next, activeWord.id);
      if (newlySolved.length > 0) {
        // Celebrate the active word first so the toast talks about the clue being answered.
        const ordered = [...newlySolved].sort(
          (a, b) => Number(b === activeWord.id) - Number(a === activeWord.id),
        );
        setFeedback({ kind: 'solved', wordIds: ordered, token: Date.now() });
      } else if (activeNow === 'incorrect' && options.advanceFrom) {
        setFeedback({ kind: 'incorrect', wordId: activeWord.id, token: Date.now() });
      }

      if (!isLevelComplete(level, progress) && isLevelComplete(level, next)) {
        onLevelComplete();
        return;
      }
      if (activeNow === 'solved' && newlySolved.includes(activeWord.id)) {
        const order = level.wordIds;
        const nextId = [...order.slice(activeIndex + 1), ...order.slice(0, activeIndex)].find(
          (id) => wordStatus(board, next, id) !== 'solved',
        );
        if (nextId) setCursor(cursorFor(board.wordsById.get(nextId)!, next));
      } else if (options.advanceFrom) {
        setCursor({
          cell: nextCellInWord(activeWord, options.advanceFrom, lockedCells(board, next)),
          direction: cursor.direction,
        });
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
      cursorFor,
      cursor.direction,
    ],
  );

  const typeCharacter = useCallback(
    (raw: string) => {
      const value = normalizeCharacter(raw);
      if (!value) return;
      const target = locked.has(cursor.cell)
        ? nextCellInWord(activeWord, cursor.cell, locked)
        : cursor.cell;
      if (locked.has(target)) return;
      const next = setEntry(board, progress, target, value);
      if (next === progress) {
        setCursor({
          cell: nextCellInWord(activeWord, target, locked),
          direction: cursor.direction,
        });
        return;
      }
      commit(next, { advanceFrom: target });
    },
    [locked, cursor, activeWord, board, progress, commit],
  );

  const deleteCharacter = useCallback(() => {
    if (!locked.has(cursor.cell) && progress.entries[cursor.cell]) {
      commit(setEntry(board, progress, cursor.cell, null));
      return;
    }
    const previous = previousCellInWord(activeWord, cursor.cell, locked);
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
      if (word) setCursor(cursorFor(word));
    },
    [board, cursorFor],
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
      if (key.length === 1 && normalizeCharacter(key)) {
        typeCharacter(key);
        return true;
      }
      return false;
    },
    [board, cursor, deleteCharacter, selectRelative, typeCharacter],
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
