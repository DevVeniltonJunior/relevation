import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  KeyboardIcon,
  LightbulbIcon,
} from '@/components/illustrations/Icons';
import type { BoardWord } from '@/domain/crossword/types';
import type { QuestionContent } from '@/domain/game/content';
import type { WordStatus } from '@/domain/game/progress';

interface QuestionPanelProps {
  question: QuestionContent;
  word: BoardWord;
  index: number;
  total: number;
  status: WordStatus;
  showIncorrect: boolean;
  showKeyboardButton: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onHint: () => void;
  onKeyboard: () => void;
}

const navButton =
  'flex h-11 w-11 compact:h-10 compact:w-10 shrink-0 items-center justify-center rounded-full bg-lavender-100 text-celestial-800 ring-1 ring-lavender-300 transition duration-150 hover:bg-white active:scale-95';

export function QuestionPanel({
  question,
  word,
  index,
  total,
  status,
  showIncorrect,
  showKeyboardButton,
  onPrevious,
  onNext,
  onHint,
  onKeyboard,
}: QuestionPanelProps) {
  const solved = status === 'solved';
  return (
    <section
      aria-label="Pergunta atual"
      className="card-cream relative rounded-3xl px-3.5 py-2.5 sm:rounded-[1.75rem] sm:px-6 sm:py-4 compact:rounded-2xl compact:py-2"
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-extrabold tracking-wide text-celestial-600 uppercase sm:text-sm compact:text-[0.7rem]">
        <span>
          Pergunta {index + 1} de {total}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {word.number} {word.direction === 'across' ? 'Horizontal' : 'Vertical'}
        </span>
        <span aria-hidden="true">·</span>
        <span>{word.solution.length} letras</span>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={question.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.12 }}
        >
          <p
            className="mt-0.5 text-lg leading-snug font-bold text-ink sm:mt-1 sm:text-xl compact:text-base compact:leading-tight"
            data-testid="question-text"
          >
            {question.question}
          </p>
          <div aria-live="polite" className="min-h-0">
            {solved && (
              <p className="mt-1.5 flex items-start gap-2 text-base font-extrabold text-[#6d4512] compact:mt-1 compact:text-sm">
                <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-gold-deep" />
                <span>
                  {question.answer}
                  {question.curiosity && (
                    <span className="mt-0.5 block text-sm font-semibold text-ink-soft keyboard:hidden">
                      {question.curiosity}
                    </span>
                  )}
                </span>
              </p>
            )}
            {!solved && showIncorrect && (
              <p className="mt-1.5 text-base font-bold text-[#a3532c] compact:mt-1 compact:text-sm">
                Hmm, ainda não é essa palavra. Que tal tentar de novo?
              </p>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="mt-2.5 flex items-center gap-2 sm:mt-3 compact:mt-2">
        <button
          type="button"
          onClick={onPrevious}
          className={navButton}
          aria-label="Pergunta anterior"
        >
          <ArrowLeftIcon className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={onHint}
          className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[linear-gradient(180deg,#ffe2a0,#e7b35d)] px-4 font-extrabold text-ink shadow-[inset_0_-3px_0_rgba(185,129,44,0.35)] transition duration-150 active:scale-[0.97] compact:min-h-10"
        >
          <LightbulbIcon className="h-6 w-6" />
          Dica
        </button>
        {showKeyboardButton && (
          <button
            type="button"
            onClick={onKeyboard}
            className={`${navButton} keyboard:hidden`}
            aria-label="Abrir teclado"
          >
            <KeyboardIcon className="h-5 w-5" />
          </button>
        )}
        <button type="button" onClick={onNext} className={navButton} aria-label="Próxima pergunta">
          <ArrowRightIcon className="h-5 w-5" />
        </button>
      </div>
    </section>
  );
}
