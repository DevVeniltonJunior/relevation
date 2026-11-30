import { motion } from 'motion/react';
import type { Navigate } from '@/app/routes';
import { useGame } from '@/app/game-context';
import { MapIcon } from '@/components/illustrations/Icons';
import { Mascot } from '@/components/illustrations/Mascot';
import { Ribbon } from '@/components/illustrations/Scenery';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { useMusic } from '@/features/music/music-context';
import { RestartAdventure } from '@/features/progress/RestartDialog';

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, delay, ease: [0.33, 1, 0.68, 1] as const },
});

export function WelcomeScreen({ navigate }: { navigate: Navigate }) {
  const { hasProgress } = useGame();
  const { unlock } = useMusic();

  return (
    <Screen className="items-center overflow-y-auto px-5 pt-[max(2rem,6vh)] pb-6 text-center">
      <div className="flex w-full max-w-lg flex-1 flex-col items-center">
        <motion.div {...rise(0)} className="relative w-44 sm:w-56">
          <div className="absolute inset-6 rounded-full bg-star/20 blur-2xl" />
          <div className="animate-float">
            <Mascot
              pose="floating"
              label="Ursinho astronauta flutuando"
              className="relative w-full"
            />
          </div>
        </motion.div>

        <motion.h1
          {...rise(0.08)}
          className="text-glow mt-2 font-display text-[3.4rem] leading-tight text-cream sm:text-7xl"
        >
          Nossa Aventura
        </motion.h1>

        <motion.div {...rise(0.16)} className="-mt-1 w-[min(100%,22rem)]">
          <Ribbon className="w-full">
            <span className="font-display text-2xl whitespace-nowrap text-ink sm:text-[1.7rem]">
              O Grande Segredo
            </span>
          </Ribbon>
        </motion.div>

        <motion.p
          {...rise(0.24)}
          className="mt-5 max-w-md text-lg leading-relaxed font-semibold text-lavender-100 sm:text-xl"
        >
          Descubram juntos, em 4 níveis, com 40 palavras, um pouco da nossa história e o grande
          segredo do nosso bebê.
        </motion.p>

        <motion.div {...rise(0.32)} className="mt-8 flex w-full flex-col items-center gap-3">
          <Button
            size="lg"
            className="w-full max-w-xs"
            onClick={() => {
              // A click always counts as a gesture, so this reliably starts blocked music.
              unlock();
              navigate({ name: 'levels' });
            }}
          >
            {hasProgress ? 'Continuar nossa aventura' : 'Começar nossa aventura'}
          </Button>
          {hasProgress && (
            <Button variant="ghost" onClick={() => navigate({ name: 'journey' })}>
              <MapIcon className="h-5 w-5" />
              Nossa Jornada
            </Button>
          )}
        </motion.div>

        <div className="mt-auto pt-8">{hasProgress && <RestartAdventure />}</div>
      </div>
    </Screen>
  );
}
