import { motion } from 'motion/react';
import { useGame } from '@/app/game-context';
import type { Navigate } from '@/app/routes';
import { CheckIcon, LockIcon } from '@/components/illustrations/Icons';
import { LevelIcon } from '@/components/illustrations/LevelIcons';
import { Mascot } from '@/components/illustrations/Mascot';
import { Screen, ScreenHeader } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { canAccessFinale, summarizeProgress, unlockedLevelIds } from '@/domain/game/progress';
import { RestartAdventure } from './RestartDialog';

export function JourneyScreen({ navigate }: { navigate: Navigate }) {
  const { game, progress, hasProgress } = useGame();
  const summary = summarizeProgress(game, progress);
  const unlocked = unlockedLevelIds(game, progress);

  return (
    <Screen>
      <ScreenHeader
        title="Nossa Jornada"
        onBack={() => navigate({ name: 'levels' })}
        backLabel="Voltar para os níveis"
      />
      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-20 sm:px-8">
        <div className="mx-auto max-w-xl">
          <section className="card-cream relative overflow-hidden rounded-[2rem] px-6 pt-6 pb-6 text-center">
            <div className="absolute -top-1 -right-4 w-20 sm:w-28">
              <Mascot pose="hugStar" className="w-full" />
            </div>
            <p className="text-sm font-extrabold tracking-wider text-celestial-600 uppercase">
              Progresso geral
            </p>
            <motion.p
              className="font-display text-6xl text-celestial-800"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 160, damping: 16 }}
              data-testid="overall-percent"
            >
              {summary.percent}%
            </motion.p>
            <p className="mt-1 text-lg font-bold text-ink">
              {summary.completed} de {summary.total} palavras descobertas
            </p>
            <ProgressBar
              value={summary.completed}
              max={summary.total}
              label="Progresso geral da aventura"
              className="mt-4"
            />
          </section>

          <ul className="mt-5 space-y-3">
            {summary.levels.map((level, index) => {
              const content = game.levels[index]!;
              const done = level.completed === level.total;
              const locked = !unlocked.includes(level.id);
              return (
                <motion.li
                  key={level.id}
                  className="flex items-center gap-4 rounded-[1.5rem] bg-celestial-950/55 px-4 py-3 ring-1 ring-lavender-300/25"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * index + 0.1 }}
                >
                  <LevelIcon icon={content.icon} className="w-14 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold tracking-wider text-lavender-300 uppercase">
                      Nível {level.id}
                    </p>
                    <p className="leading-tight font-extrabold text-cream">{level.title}</p>
                    <ProgressBar
                      value={level.completed}
                      max={level.total}
                      label={`Nível ${level.id}`}
                      className="mt-2 h-2.5"
                    />
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 text-lg font-extrabold text-star">
                    {done && <CheckIcon className="h-5 w-5" />}
                    {locked && <LockIcon className="h-5 w-5 text-lavender-300" />}
                    <span>
                      {level.completed}/{level.total}
                    </span>
                  </div>
                </motion.li>
              );
            })}
          </ul>

          <div className="mt-8 flex flex-col items-center gap-3">
            {canAccessFinale(game, progress) ? (
              <Button size="lg" onClick={() => navigate({ name: 'finale' })}>
                Descobrir o grande segredo
              </Button>
            ) : (
              <Button
                size="lg"
                onClick={() => navigate({ name: 'level', levelId: unlocked.at(-1)! })}
              >
                Continuar a aventura
              </Button>
            )}
            {hasProgress && <RestartAdventure onRestarted={() => navigate({ name: 'welcome' })} />}
          </div>
        </div>
      </div>
    </Screen>
  );
}
