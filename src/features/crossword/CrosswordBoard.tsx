import { motion } from 'motion/react';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react';
import { StarShape } from '@/components/illustrations/Scenery';
import type { Board, BoardWord, CellKey } from '@/domain/crossword/types';
import type { Cursor, Feedback } from './useCrosswordController';

const GAP = 2;
const MIN_CELL = 28;
const MAX_CELL = 46;
/** Mobile keyboards cannot report deletions on an empty field, so the input always holds this. */
export const INPUT_SENTINEL = '​';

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

function useCellSize(container: RefObject<HTMLDivElement | null>, board: Board): number {
  const [size, setSize] = useState(38);
  useLayoutEffect(() => {
    const element = container.current;
    if (!element) return;
    const measure = () => {
      const width = element.clientWidth - 12;
      const height = element.clientHeight - 12;
      const fitWidth = (width - GAP * (board.cols - 1)) / board.cols;
      const fitHeight = (height - GAP * (board.rows - 1)) / board.rows;
      // Never shrink below a readable size; the container scrolls instead.
      setSize(Math.floor(Math.max(MIN_CELL, Math.min(MAX_CELL, Math.min(fitWidth, fitHeight)))));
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
  const size = useCellSize(scrollRef, board);
  const [focused, setFocused] = useState(false);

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

  // Keep the active cell visible, including when a mobile keyboard shrinks the viewport.
  useEffect(() => {
    const element = cellRefs.current.get(cursor.cell);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    element?.scrollIntoView?.({
      block: 'nearest',
      inline: 'nearest',
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, [cursor.cell, size]);

  const active = board.cells.get(cursor.cell)!;
  const step = size + GAP;

  return (
    <div
      ref={scrollRef}
      className={`no-scrollbar relative flex min-h-0 flex-1 overflow-auto overscroll-contain rounded-[1.75rem] bg-celestial-950/55 p-1.5 backdrop-blur-sm transition-shadow ${focused ? 'ring-2 ring-star/70' : 'ring-1 ring-lavender-300/25'}`}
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
            if (onKey(event.key)) event.preventDefault();
          }}
          onChange={(event) => {
            const value = event.target.value;
            if (!value.includes(INPUT_SENTINEL) || value.length < INPUT_SENTINEL.length) {
              onDelete();
              return;
            }
            const typed = value.replace(INPUT_SENTINEL, '');
            if (typed) onType(typed.slice(-1));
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
