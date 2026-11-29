import { motion } from 'motion/react';
import { useGame } from '@/app/game-context';
import type { Navigate } from '@/app/routes';
import { Confetti, StarBurst } from '@/components/animations/Celebration';
import { Mascot } from '@/components/illustrations/Mascot';
import { Ribbon } from '@/components/illustrations/Scenery';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import type { LevelId } from '@/domain/game/content';
import { getLevel } from '@/domain/game/definition';

const NEUTRAL_CONFETTI = ['#FFD580', '#E7B35D', '#B8AED9', '#E5DDF4', '#FFF4E4'] as const;

export function LevelCompleteScreen({
  levelId,
  navigate,
}: {
  levelId: LevelId;
  navigate: Navigate;
}) {
  const { game } = useGame();
  const level = getLevel(game, levelId);
  const isLast = levelId === game.levels.at(-1)!.id;
  const nextLevelId = (levelId + 1) as LevelId;

  return (
    <Screen className="items-center overflow-y-auto px-5 pt-[max(1.5rem,5vh)] pb-8 text-center">
      <Confetti colors={NEUTRAL_CONFETTI} count={36} delay={0.3} />
      <div className="flex w-full max-w-md flex-col items-center">
        <motion.div
          className="relative w-52 sm:w-64"
          initial={{ opacity: 0, scale: 0.8, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 140, damping: 14 }}
        >
          <div className="absolute inset-4 rounded-full bg-star/25 blur-3xl" />
          <StarBurst count={12} radius={150} delay={0.4} />
          <div className="animate-float">
            <Mascot
              pose="levelComplete"
              label="Ursinho astronauta segurando uma estrela dourada"
              className="relative w-full"
            />
          </div>
        </motion.div>

        <motion.div
          className="mt-2 w-[min(100%,21rem)]"
          initial={{ opacity: 0, y: 14, scaleX: 0.7 }}
          animate={{ opacity: 1, y: 0, scaleX: 1 }}
          transition={{ duration: 0.6, delay: 0.35, ease: [0.34, 1.56, 0.64, 1] }}
        >
          <Ribbon className="w-full">
            <h1 className="font-display text-[1.7rem] whitespace-nowrap text-ink">
              Nível concluído!
            </h1>
          </Ribbon>
        </motion.div>

        <motion.p
          className="mt-4 text-xl font-bold text-lavender-100"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.6 }}
        >
          Você completou <span className="text-star">{level.title}</span>!
        </motion.p>

        <motion.div
          className="mt-8 flex w-full flex-col items-center gap-3"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.8 }}
        >
          {isLast ? (
            <Button
              size="lg"
              className="w-full max-w-xs"
              onClick={() => navigate({ name: 'finale' })}
            >
              Descobrir o grande segredo
            </Button>
          ) : (
            <Button
              size="lg"
              className="w-full max-w-xs"
              onClick={() => navigate({ name: 'level', levelId: nextLevelId })}
            >
              Ir para o próximo nível
            </Button>
          )}
          <Button variant="ghost" onClick={() => navigate({ name: 'level', levelId })}>
            Rever as palavras
          </Button>
          {!isLast && (
            <button
              type="button"
              onClick={() => navigate({ name: 'levels', unlocked: nextLevelId })}
              className="min-h-11 rounded-full bg-celestial-950/60 px-4 text-sm font-bold text-lavender-100 backdrop-blur-sm hover:text-cream"
            >
              Ver todos os níveis
            </button>
          )}
        </motion.div>
      </div>
    </Screen>
  );
}
