import { motion } from 'motion/react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react';
import { StarShape } from '@/components/illustrations/Scenery';
import type { Board, BoardWord, CellKey } from '@/domain/crossword/types';
import { CELL_GAP as GAP, cellSizeFor, revealOffset } from './board-geometry';
import { INPUT_SENTINEL, interpretInput, isDuplicateDelete } from './keyboard-input';
import type { Cursor, Feedback } from './useCrosswordController';

interface CrosswordBoardProps {
  board: Board;
  entries: Partial<Record<CellKey, string>>;
  revealed: ReadonlySet<CellKey>;
  solved: ReadonlySet<string>;
  cursor: Cursor;
  activeWord: BoardWord;
  feedback: Feedback | null;
  inputRef: RefObject<HTMLInputElement | null>;
  inputLabel: string;
  onSelectCell: (key: CellKey) => void;
  onKey: (key: string) => boolean;
  onType: (value: string) => void;
  onDelete: () => void;
}

/**
 * Sizes cells to the scroll container and calls `onResize` whenever the
 * container changes size, e.g. when an on-screen keyboard opens or closes.
 */
function useCellSize(
  container: RefObject<HTMLDivElement | null>,
  board: Board,
  onResize: () => void,
): number {
  const [size, setSize] = useState(38);
  const onResizeRef = useRef(onResize);
  useLayoutEffect(() => {
    onResizeRef.current = onResize;
  });
  useLayoutEffect(() => {
    const element = container.current;
    if (!element) return;
    const measure = () => {
      // clientWidth/clientHeight include the container padding, which cells cannot use.
      const padding = parseFloat(getComputedStyle(element).paddingLeft) || 0;
      setSize(
        cellSizeFor(
          {
            width: element.clientWidth - 2 * padding,
            height: element.clientHeight - 2 * padding,
          },
          board,
        ),
      );
      onResizeRef.current();
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [container, board]);
  return size;
}

export function CrosswordBoard({
  board,
  entries,
  revealed,
  solved,
  cursor,
  activeWord,
  feedback,
  inputRef,
  inputLabel,
  onSelectCell,
  onKey,
  onType,
  onDelete,
}: CrosswordBoardProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef(new Map<CellKey, HTMLDivElement>());
  const cursorRef = useRef({ cell: cursor.cell, word: activeWord });
  useLayoutEffect(() => {
    cursorRef.current = { cell: cursor.cell, word: activeWord };
  });

  /** Scrolls the board only as far as needed to show the active word or cell. */
  const revealActive = useCallback((smooth: boolean) => {
    const container = scrollRef.current;
    const { cell, word } = cursorRef.current;
    const active = cellRefs.current.get(cell);
    const first = cellRefs.current.get(word.cells[0]!);
    const last = cellRefs.current.get(word.cells.at(-1)!);
    if (!container || !active || !first || !last) return;
    const box = container.getBoundingClientRect();
    // Positions in the container's scrollable content, independent of the current scroll.
    const extent = (element: HTMLElement, axis: 'x' | 'y') => {
      const rect = element.getBoundingClientRect();
      const offset = axis === 'x' ? container.scrollLeft - box.left : container.scrollTop - box.top;
      return axis === 'x'
        ? { start: rect.left + offset, end: rect.right + offset }
        : { start: rect.top + offset, end: rect.bottom + offset };
    };
    const along = (axis: 'x' | 'y') => {
      const a = extent(first, axis);
      const b = extent(last, axis);
      return { start: Math.min(a.start, b.start), end: Math.max(a.end, b.end) };
    };
    const margin = active.offsetWidth * 0.6;
    const left = revealOffset(
      container.scrollLeft,
      container.clientWidth,
      along('x'),
      extent(active, 'x'),
      margin,
    );
    const top = revealOffset(
      container.scrollTop,
      container.clientHeight,
      along('y'),
      extent(active, 'y'),
      margin,
    );
    if (left === container.scrollLeft && top === container.scrollTop) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    container.scrollTo?.({ left, top, behavior: smooth && !reduced ? 'smooth' : 'auto' });
  }, []);

  // A resize (keyboard opening, rotation) waits a frame so the new layout is in place.
  const revealFrame = useRef(0);
  const size = useCellSize(scrollRef, board, () => {
    cancelAnimationFrame(revealFrame.current);
    revealFrame.current = requestAnimationFrame(() => revealActive(false));
  });
  useEffect(() => () => cancelAnimationFrame(revealFrame.current), []);
  const [focused, setFocused] = useState(false);
  const lastHandledDelete = useRef(-Infinity);

  const activeCells = new Set(activeWord.cells);
  const solvedCells = new Set<CellKey>();
  for (const word of board.words)
    if (solved.has(word.id)) word.cells.forEach((key) => solvedCells.add(key));

  const celebrating = feedback?.kind === 'solved' ? feedback.wordIds : [];
  const celebratingCells = new Map<CellKey, number>();
  for (const id of celebrating) {
    board.wordsById.get(id)?.cells.forEach((key, index) => {
      if (!celebratingCells.has(key)) celebratingCells.set(key, index);
    });
  }
  const shaking = feedback?.kind === 'incorrect' ? board.wordsById.get(feedback.wordId) : undefined;
  const shakingCells = new Set(shaking?.cells);

  // Follow the cursor inside the board without ever scrolling the page itself.
  useEffect(() => revealActive(true), [cursor.cell, activeWord.id, size, revealActive]);

  const active = board.cells.get(cursor.cell)!;
  const step = size + GAP;

  return (
    <div
      ref={scrollRef}
      className={`no-scrollbar relative flex min-h-0 flex-1 overflow-auto overscroll-contain rounded-[1.25rem] bg-celestial-950/75 p-1 transition-shadow sm:rounded-[1.75rem] sm:p-1.5 ${focused ? 'ring-2 ring-star/70' : 'ring-1 ring-lavender-300/25'}`}
    >
      <div
        role="group"
        aria-label="Tabuleiro de palavras cruzadas"
        className="relative m-auto shrink-0"
        style={{ width: board.cols * step - GAP, height: board.rows * step - GAP }}
      >
        {[...board.cells.values()].map((cell) => {
          const value = entries[cell.key];
          const isActive = cell.key === cursor.cell;
          const inWord = activeCells.has(cell.key);
          const isSolved = solvedCells.has(cell.key);
          const isRevealed = revealed.has(cell.key);
          const isWrong = shakingCells.has(cell.key);
          const celebrateIndex = celebratingCells.get(cell.key);

          const tone = isActive
            ? 'bg-star text-ink ring-2 ring-gold shadow-[0_0_14px_rgba(255,213,128,0.75)] z-10 scale-[1.06]'
            : isWrong
              ? 'bg-[#fde7da] text-ink ring-2 ring-[#e3895f]'
              : inWord
                ? 'bg-lavender-100 text-ink ring-2 ring-lavender-300'
                : isSolved
                  ? 'bg-[#fff1c9] text-[#6d4512]'
                  : 'bg-cream text-ink';

          return (
            <div
              key={`${cell.key}-${isWrong ? feedback?.token : ''}`}
              ref={(element) => {
                if (element) cellRefs.current.set(cell.key, element);
                else cellRefs.current.delete(cell.key);
              }}
              data-cell={cell.key}
              data-state={isSolved ? 'solved' : isWrong ? 'incorrect' : undefined}
              data-revealed={isRevealed || undefined}
              data-active={isActive || undefined}
              aria-hidden="true"
              // Prevent the pointer from stealing focus so the mobile keyboard stays open.
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => {
                onSelectCell(cell.key);
                inputRef.current?.focus({ preventScroll: true });
              }}
              className={`absolute flex cursor-pointer items-center justify-center rounded-[0.55rem] font-extrabold shadow-[inset_0_-2px_0_rgba(57,39,67,0.12)] transition-[transform,background-color,box-shadow] duration-150 ease-out select-none ${tone} ${isWrong ? 'animate-shake' : ''} ${celebrateIndex !== undefined ? 'animate-cell-solved' : ''}`}
              style={
                {
                  left: cell.col * step,
                  top: cell.row * step,
                  width: size,
                  height: size,
                  fontSize: size * 0.54,
                  '--cell-delay': `${(celebrateIndex ?? 0) * 45}ms`,
                } as CSSProperties
              }
            >
              {cell.number !== undefined && (
                <span
                  className="absolute top-0.5 left-1 text-[0.6rem] leading-none font-bold text-celestial-600"
                  style={{ fontSize: Math.max(9, size * 0.26) }}
                >
                  {cell.number}
                </span>
              )}
              {value && (
                <motion.span
                  key={value}
                  initial={{ scale: 0.6, opacity: 0.2 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.14, ease: 'easeOut' }}
                  className={isRevealed ? 'text-celestial-600' : undefined}
                >
                  {value}
                </motion.span>
              )}
              {isRevealed && (
                <span className="absolute right-1 bottom-1 h-1.5 w-1.5 rounded-full bg-gold" />
              )}
              {isSolved && !isRevealed && (
                <span className="absolute right-0.5 bottom-0.5 h-1.5 w-1.5 rotate-45 bg-gold/70" />
              )}
              {celebrateIndex !== undefined && (
                <motion.span
                  key={feedback?.token}
                  className="pointer-events-none absolute -top-3 left-1/2 w-4 -translate-x-1/2"
                  initial={{ opacity: 0, y: 6, scale: 0.4 }}
                  animate={{ opacity: [0, 1, 0], y: -14, scale: 1, rotate: 40 }}
                  transition={{ duration: 0.9, delay: celebrateIndex * 0.045, ease: 'easeOut' }}
                >
                  <StarShape className="w-full" />
                </motion.span>
              )}
            </div>
          );
        })}

        <input
          ref={inputRef}
          aria-label={inputLabel}
          data-testid="crossword-input"
          type="text"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          value={INPUT_SENTINEL}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(event) => {
            if (event.metaKey || event.ctrlKey || event.altKey) return;
            if (!onKey(event.key)) return;
            event.preventDefault();
            if (event.key === 'Backspace' || event.key === 'Delete')
              lastHandledDelete.current = performance.now();
          }}
          onChange={(event) => {
            // Characters only arrive here, never on keydown, so each is processed once.
            const action = interpretInput(event.target.value);
            if (action?.kind === 'type') onType(action.character);
            else if (action?.kind === 'delete') {
              // Suppress at most one browser deletion per handled Backspace.
              if (isDuplicateDelete(performance.now(), lastHandledDelete.current))
                lastHandledDelete.current = -Infinity;
              else onDelete();
            }
          }}
          className="pointer-events-none absolute z-20 border-0 bg-transparent p-0 text-transparent caret-transparent opacity-0 outline-none"
          style={{
            left: active.col * step,
            top: active.row * step,
            width: size,
            height: size,
            fontSize: 16,
          }}
        />
      </div>
    </div>
  );
}
