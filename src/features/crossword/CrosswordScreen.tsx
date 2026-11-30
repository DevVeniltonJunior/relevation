import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '@/app/game-context';
import type { Navigate } from '@/app/routes';
import { Mascot } from '@/components/illustrations/Mascot';
import { StarShape } from '@/components/illustrations/Scenery';
import { BackButton, Screen } from '@/components/layout/Screen';
import { ProgressBar } from '@/components/ui/ProgressBar';
import type { LevelId } from '@/domain/game/content';
import { getLevel } from '@/domain/game/definition';
import { canRevealMore, wordStatus, type LevelProgress } from '@/domain/game/progress';
import { HintDialog } from '@/features/hints/HintDialog';
import { MusicToggle } from '@/features/music/MusicToggle';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { CrosswordBoard } from './CrosswordBoard';
import { QuestionPanel } from './QuestionPanel';
import { useCrosswordController } from './useCrosswordController';

const LEVEL_COMPLETE_DELAY = 1100;

export function CrosswordScreen({ levelId, navigate }: { levelId: LevelId; navigate: Navigate }) {
  const { game, progress, updateLevel, setCurrentLevel } = useGame();
  const level = getLevel(game, levelId);
  const levelProgress = progress.levels[levelId];
  const inputRef = useRef<HTMLInputElement>(null);
  const coarsePointer = useMediaQuery('(pointer: coarse)');
  const [hintWordId, setHintWordId] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);
  const [hiddenToast, setHiddenToast] = useState(0);

  useEffect(() => setCurrentLevel(levelId), [levelId, setCurrentLevel]);

  const onChange = useCallback(
    (next: LevelProgress) => updateLevel(levelId, () => next),
    [levelId, updateLevel],
  );
  const onLevelComplete = useCallback(() => setCompleting(true), []);

  const controller = useCrosswordController({
    level,
    progress: levelProgress,
    onChange,
    onLevelComplete,
  });
  const { activeWord, feedback } = controller;
  const question = level.words.get(activeWord.id)!.question;
  const status = wordStatus(level.board, levelProgress, activeWord.id);
  const revealed = useMemo(() => new Set(levelProgress.revealed), [levelProgress.revealed]);

  useEffect(() => {
    if (!completing) return;
    const timer = window.setTimeout(
      () => navigate({ name: 'levelComplete', levelId }, { replace: true }),
      LEVEL_COMPLETE_DELAY,
    );
    return () => window.clearTimeout(timer);
  }, [completing, levelId, navigate]);

  const toast = feedback?.kind === 'solved' && feedback.token !== hiddenToast ? feedback : null;
  const toastQuestion = toast ? level.words.get(toast.wordIds[0]!)!.question : null;
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(
      () => setHiddenToast(toast.token),
      toastQuestion?.curiosity ? 5200 : 2600,
    );
    return () => window.clearTimeout(timer);
  }, [toast, toastQuestion]);

  useEffect(() => {
    if (!coarsePointer) inputRef.current?.focus({ preventScroll: true });
  }, [coarsePointer]);

  const solvedCount = controller.solved.size;
  const hintWord = hintWordId ? level.words.get(hintWordId)!.question : null;

  const openHint = () => {
    controller.showHint(activeWord.id);
    setHintWordId(activeWord.id);
  };

  return (
    <Screen>
      {/* Floats over the header so it never hides the word that was just solved. */}
      <AnimatePresence>
        {toastQuestion && (
          <motion.div
            key={toast!.token}
            role="status"
            className="card-cream pointer-events-none absolute top-3 right-19 left-3 z-40 flex items-start gap-3 rounded-2xl px-4 py-3 sm:inset-x-0 sm:mx-auto sm:max-w-md"
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.33, 1, 0.68, 1] }}
          >
            <StarShape className="h-8 w-8 shrink-0" glow />
            <div>
              <p className="font-extrabold text-ink">
                Muito bem! <span className="text-gold-deep">{toastQuestion.answer}</span>
              </p>
              {toastQuestion.curiosity && (
                <p className="mt-0.5 text-sm font-semibold text-ink-soft">
                  {toastQuestion.curiosity}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* One compact row: the board is the main element of this screen. */}
      <header className="mx-auto flex w-full max-w-3xl items-center gap-2 px-3 pt-2 sm:gap-3 sm:px-6 sm:pt-4 compact:pt-1">
        <BackButton onBack={() => navigate({ name: 'levels' })} label="Voltar para os níveis" />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-x-2">
            <h1 className="text-glow shrink-0 font-display text-xl leading-tight text-cream sm:text-3xl">
              Nível {level.id}
            </h1>
            <h2 className="min-w-0 truncate text-sm font-extrabold text-lavender-100 sm:text-base">
              {level.title}
            </h2>
          </div>
          <div className="mt-0.5 flex items-center gap-2">
            <ProgressBar
              thin
              value={solvedCount}
              max={level.wordIds.length}
              label={`Progresso do nível ${level.id}`}
              className="flex-1"
            />
            <p className="shrink-0 text-xs font-extrabold text-star sm:text-sm" aria-live="polite">
              {solvedCount} de {level.wordIds.length}
            </p>
          </div>
        </div>
        <MusicToggle />
        {/* Decorative; makes room for the board while the keyboard is open. */}
        <div
          className={`w-10 shrink-0 sm:w-12 compact:hidden ${toast || completing ? 'animate-hop' : 'animate-float-soft'}`}
        >
          <Mascot
            pose={completing ? 'levelComplete' : toast ? 'cheer' : 'idle'}
            still={!toast && !completing}
            className="w-full"
          />
        </div>
      </header>

      <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col gap-2 px-2 pt-2 pb-2 sm:gap-3 sm:px-6 sm:pb-5 compact:gap-1.5 compact:pt-1.5 compact:pb-1.5">
        <div className="relative flex min-h-0 flex-1 flex-col">
          <CrosswordBoard
            board={level.board}
            entries={levelProgress.entries}
            revealed={revealed}
            solved={controller.solved}
            cursor={controller.cursor}
            activeWord={activeWord}
            feedback={feedback}
            inputRef={inputRef}
            inputLabel={`${activeWord.number} ${activeWord.direction === 'across' ? 'horizontal' : 'vertical'}: ${question.question} (${activeWord.solution.length} letras)`}
            onSelectCell={controller.selectCell}
            onKey={controller.handleKey}
            onType={controller.typeCharacter}
            onDelete={controller.deleteCharacter}
          />

          <AnimatePresence>
            {completing && (
              <motion.div
                className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <motion.p
                  className="text-glow rounded-full bg-celestial-950/70 px-6 py-3 font-display text-3xl text-star"
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 14 }}
                >
                  Nível concluído!
                </motion.p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <QuestionPanel
          question={question}
          word={activeWord}
          index={controller.activeIndex}
          total={level.wordIds.length}
          status={status}
          showIncorrect={
            feedback?.kind === 'incorrect' &&
            feedback.wordId === activeWord.id &&
            status === 'incorrect'
          }
          showKeyboardButton={coarsePointer}
          onPrevious={() => controller.selectRelative(-1)}
          onNext={() => controller.selectRelative(1)}
          onHint={openHint}
          onKeyboard={() => inputRef.current?.focus({ preventScroll: true })}
        />
      </div>

      <HintDialog
        open={hintWord !== null}
        hint={hintWord?.hint ?? ''}
        answer={hintWord?.answer ?? ''}
        canRevealMore={hintWordId ? canRevealMore(level, levelProgress, hintWordId) : false}
        revealedSegments={Boolean(hintWord?.autoRevealSegments?.length)}
        onReveal={() => {
          // One letter per request: close so the player sees it land on the board.
          if (hintWordId) controller.revealLetter(hintWordId);
          setHintWordId(null);
        }}
        onClose={() => setHintWordId(null)}
        returnFocusRef={coarsePointer ? undefined : inputRef}
      />
    </Screen>
  );
}
