import { motion } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import { useGame } from '@/app/game-context';
import type { Navigate } from '@/app/routes';
import { Mascot } from '@/components/illustrations/Mascot';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import type { BabyGender } from '@/config/environment';
import { RevealCelebration } from './RevealCelebration';
import { SuspenseSequence } from './SuspenseSequence';

interface FinaleScreenProps {
  gender: BabyGender;
  navigate: Navigate;
  onSkyIntensity: (value: number) => void;
}

/** Only rendered once all 40 words are solved; App guards the route. */
export function FinaleScreen({ gender, navigate, onSkyIntensity }: FinaleScreenProps) {
  const { progress, markFinalRevealViewed } = useGame();
  // Returning players who already watched the reveal land directly on the celebration.
  const [phase, setPhase] = useState<'suspense' | 'reveal'>(
    progress.finalRevealViewed ? 'reveal' : 'suspense',
  );

  useEffect(() => () => onSkyIntensity(0), [onSkyIntensity]);

  const finishSuspense = useCallback(() => {
    markFinalRevealViewed();
    setPhase('reveal');
  }, [markFinalRevealViewed]);

  if (gender === 'unknown') return <SecretKept navigate={navigate} />;

  if (phase === 'suspense') {
    return <SuspenseSequence onIntensity={onSkyIntensity} onDone={finishSuspense} />;
  }

  return (
    <RevealCelebration
      gender={gender}
      onReplay={() => {
        onSkyIntensity(0);
        setPhase('suspense');
      }}
      onJourney={() => navigate({ name: 'journey' })}
      onHome={() => navigate({ name: 'welcome' })}
    />
  );
}

function SecretKept({ navigate }: { navigate: Navigate }) {
  return (
    <Screen className="items-center overflow-y-auto px-5 pt-[max(2rem,7vh)] pb-8 text-center">
      <div className="flex w-full max-w-md flex-col items-center">
        <motion.div
          className="relative w-52 sm:w-60"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 120, damping: 14 }}
        >
          <div className="absolute inset-6 rounded-full bg-star/25 blur-3xl" />
          <div className="animate-float">
            <Mascot
              pose="holdStar"
              label="Ursinho astronauta segurando uma estrela dourada"
              className="relative w-full"
            />
          </div>
        </motion.div>
        <motion.h1
          className="text-glow mt-4 font-display text-4xl leading-snug text-cream sm:text-5xl"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.45 }}
        >
          O grande segredo ainda está guardado!
        </motion.h1>
        <motion.p
          className="mt-4 text-xl font-bold text-lavender-100"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.45 }}
        >
          Em breve, vamos descobrir juntos!
        </motion.p>
        <motion.div
          className="mt-10 flex w-full flex-col items-center gap-3"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <Button
            size="lg"
            className="w-full max-w-xs"
            onClick={() => navigate({ name: 'journey' })}
          >
            Ver nossa jornada
          </Button>
          <Button variant="ghost" onClick={() => navigate({ name: 'welcome' })}>
            Voltar ao início
          </Button>
        </motion.div>
      </div>
    </Screen>
  );
}
