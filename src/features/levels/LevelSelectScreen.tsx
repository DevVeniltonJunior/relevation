import { motion } from 'motion/react';
import { useState } from 'react';
import { useGame } from '@/app/game-context';
import type { LevelsNotice, Navigate } from '@/app/routes';
import { CheckIcon, LockIcon, MapIcon } from '@/components/illustrations/Icons';
import { LevelIcon } from '@/components/illustrations/LevelIcons';
import { StarShape } from '@/components/illustrations/Scenery';
import { Screen, ScreenHeader } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import type { LevelId } from '@/domain/game/content';
import {
  canAccessFinale,
  completedLevelIds,
  summarizeProgress,
  unlockedLevelIds,
} from '@/domain/game/progress';

type LevelState = 'locked' | 'available' | 'inProgress' | 'completed';

const STATE_LABEL: Record<LevelState, string> = {
  locked: 'Bloqueado',
  available: 'Disponível',
  inProgress: 'Em andamento',
  completed: 'Concluído',
};

const NOTICES: Record<LevelsNotice, string> = {
  locked: 'Esse nível ainda está guardadinho. Complete o nível anterior para desbloqueá-lo!',
  'finale-locked': 'O grande segredo aparece depois que as 40 palavras forem descobertas.',
};

interface LevelSelectScreenProps {
  navigate: Navigate;
  justUnlocked?: LevelId;
  notice?: LevelsNotice;
}

export function LevelSelectScreen({ navigate, justUnlocked, notice }: LevelSelectScreenProps) {
  const { game, progress } = useGame();
  const [message, setMessage] = useState<string | null>(notice ? NOTICES[notice] : null);
  const summary = summarizeProgress(game, progress);
  const unlocked = unlockedLevelIds(game, progress);
  const completed = completedLevelIds(game, progress);
  const finaleReady = canAccessFinale(game, progress);

  return (
    <Screen>
      <ScreenHeader
        title="Nossa Aventura"
        onBack={() => navigate({ name: 'welcome' })}
        backLabel="Voltar para o início"
        trailing={
          <button
            type="button"
            onClick={() => navigate({ name: 'journey' })}
            aria-label="Ver nossa jornada"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-cream ring-1 ring-lavender-300/40 transition hover:bg-white/20 active:scale-95"
          >
            <MapIcon className="h-5 w-5" />
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto px-4 pt-3 pb-20 sm:px-8">
        <p className="mx-auto max-w-xl text-center text-base font-semibold text-lavender-100 sm:text-lg">
          Escolham um nível e descubram cada palavra da nossa história.
        </p>

        <div role="status" aria-live="polite" className="mx-auto mt-3 max-w-xl empty:hidden">
          {message && (
            <motion.p
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl bg-celestial-950/60 px-4 py-3 text-center font-bold text-star ring-1 ring-star/40"
            >
              {message}
            </motion.p>
          )}
        </div>

        <ul className="mx-auto mt-5 grid max-w-3xl gap-4 sm:grid-cols-2">
          {game.levels.map((level, index) => {
            const counts = summary.levels[index]!;
            const state: LevelState = completed.includes(level.id)
              ? 'completed'
              : !unlocked.includes(level.id)
                ? 'locked'
                : counts.completed > 0 || Object.keys(progress.levels[level.id].entries).length > 0
                  ? 'inProgress'
                  : 'available';
            const isNew = justUnlocked === level.id && state !== 'locked';
            const locked = state === 'locked';

            return (
              <motion.li
                key={level.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.05 * index, ease: [0.33, 1, 0.68, 1] }}
              >
                <button
                  type="button"
                  aria-disabled={locked}
                  aria-label={`Nível ${level.id}: ${level.title}. ${STATE_LABEL[state]}. ${counts.completed} de ${counts.total} palavras.`}
                  onClick={() =>
                    locked
                      ? setMessage(NOTICES.locked)
                      : navigate({ name: 'level', levelId: level.id })
                  }
                  className={`card-cream group relative flex w-full items-center gap-4 rounded-[1.75rem] p-4 text-left transition duration-200 sm:p-5 ${
                    locked
                      ? 'cursor-not-allowed bg-[linear-gradient(180deg,#e9e3f4,#d9d1ec)] shadow-none'
                      : 'hover:-translate-y-0.5 active:scale-[0.98]'
                  } ${isNew ? 'animate-unlock ring-2 ring-star' : ''}`}
                >
                  <div className="relative w-18 shrink-0 sm:w-20">
                    <LevelIcon
                      icon={level.icon}
                      className={`w-full ${locked ? 'opacity-60' : ''}`}
                    />
                    {locked && (
                      <span className="absolute -right-1 -bottom-1 flex h-8 w-8 items-center justify-center rounded-full bg-celestial-800 text-cream ring-2 ring-cream">
                        <LockIcon className="h-4.5 w-4.5" />
                      </span>
                    )}
                    {state === 'completed' && (
                      <span className="absolute -right-1 -bottom-1 flex h-8 w-8 items-center justify-center rounded-full bg-gold text-ink ring-2 ring-cream">
                        <CheckIcon className="h-4.5 w-4.5" />
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold tracking-wider text-celestial-600 uppercase">
                      Nível {level.id}
                    </p>
                    <h2 className="text-xl leading-tight font-extrabold text-ink sm:text-[1.35rem]">
                      {level.title}
                    </h2>
                    <div className="mt-2 flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                          state === 'completed'
                            ? 'bg-gold/25 text-gold-deep'
                            : state === 'locked'
                              ? 'bg-celestial-600/15 text-celestial-600'
                              : 'bg-lavender-100 text-celestial-800'
                        }`}
                      >
                        {STATE_LABEL[state]}
                      </span>
                      <span className="text-sm font-bold text-ink-soft">
                        {counts.completed}/{counts.total}
                      </span>
                    </div>
                  </div>
                  {isNew && (
                    <motion.span
                      className="absolute -top-3 -right-2 w-10"
                      initial={{ scale: 0, rotate: -40 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.25 }}
                    >
                      <StarShape className="w-full" glow />
                    </motion.span>
                  )}
                </button>
              </motion.li>
            );
          })}
        </ul>

        {finaleReady && (
          <motion.div
            className="mt-8 flex justify-center"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
          >
            <Button size="lg" onClick={() => navigate({ name: 'finale' })}>
              Descobrir o grande segredo
            </Button>
          </motion.div>
        )}
      </div>
    </Screen>
  );
}
