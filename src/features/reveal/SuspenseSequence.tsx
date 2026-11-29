import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Cloud } from '@/components/illustrations/Scenery';
import { Screen } from '@/components/layout/Screen';

const COUNTDOWN_FROM = 5;
const INTRO_MS = 2600;
const BURST_MS = 700;

interface SuspenseSequenceProps {
  onIntensity: (value: number) => void;
  onDone: () => void;
}

/**
 * Gender-neutral build-up: nothing rendered here depends on the configured
 * gender, so the DOM gives no hint before the reveal mounts.
 */
export function SuspenseSequence({ onIntensity, onDone }: SuspenseSequenceProps) {
  const [count, setCount] = useState<number | null>(null);
  const [bursting, setBursting] = useState(false);

  useEffect(() => {
    const timers: number[] = [];
    for (let step = 0; step <= COUNTDOWN_FROM; step++) {
      timers.push(
        window.setTimeout(
          () => {
            const value = COUNTDOWN_FROM - step;
            if (value === 0) {
              setBursting(true);
              onIntensity(1);
            } else {
              setCount(value);
              onIntensity((COUNTDOWN_FROM - value + 1) / (COUNTDOWN_FROM + 1));
            }
          },
          INTRO_MS + step * 1000,
        ),
      );
    }
    timers.push(window.setTimeout(onDone, INTRO_MS + COUNTDOWN_FROM * 1000 + BURST_MS));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [onDone, onIntensity]);

  const line = (delay: number) => ({
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, delay, ease: [0.33, 1, 0.68, 1] as const },
  });

  return (
    <Screen className="items-center justify-center overflow-hidden px-6 text-center">
      <motion.h1 {...line(0.2)} className="text-glow font-display text-5xl text-star sm:text-6xl">
        Parabéns!
      </motion.h1>
      <motion.p {...line(0.8)} className="mt-3 text-2xl font-extrabold text-cream">
        Vocês completaram nossa aventura!
      </motion.p>
      <motion.p {...line(1.4)} className="mt-2 max-w-md text-lg font-semibold text-lavender-100">
        Agora chegou a hora de descobrir o grande segredo...
      </motion.p>

      <motion.div {...line(2.1)} className="mt-8 flex flex-col items-center">
        <p className="text-lg font-bold text-lavender-100">A revelação será em:</p>
        <div className="relative mt-2 h-44 w-64 sm:h-52 sm:w-80">
          <motion.div
            className="absolute inset-[-20%] rounded-full bg-[radial-gradient(circle,rgba(255,213,128,0.75),rgba(255,213,128,0)_65%)]"
            animate={{
              opacity: bursting
                ? 1
                : 0.25 + ((COUNTDOWN_FROM - (count ?? COUNTDOWN_FROM)) / COUNTDOWN_FROM) * 0.5,
              scale: bursting ? 1.5 : 1,
            }}
            transition={{ duration: bursting ? 0.6 : 0.9, ease: 'easeOut' }}
          />
          <div className="animate-float-soft absolute inset-0">
            <Cloud
              shape={1}
              tone="cream"
              className="h-full w-full drop-shadow-[0_0_30px_rgba(255,213,128,0.55)]"
            />
          </div>
          <div
            className="absolute inset-0 flex items-center justify-center pt-3"
            role="timer"
            aria-live="assertive"
            aria-atomic="true"
          >
            <AnimatePresence mode="popLayout">
              {count !== null && !bursting && (
                <motion.span
                  key={count}
                  className="font-display text-7xl text-celestial-800 sm:text-8xl"
                  initial={{ opacity: 0, scale: 0.6, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 1.3, y: -6 }}
                  transition={{ duration: 0.45, ease: [0.33, 1, 0.68, 1] }}
                >
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {bursting && (
          <motion.div
            className="pointer-events-none fixed inset-0 z-40 bg-[radial-gradient(circle_at_50%_60%,#fff8e6_0%,#ffe2a0_35%,rgba(255,213,128,0)_75%)]"
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1.4 }}
            transition={{ duration: BURST_MS / 1000, ease: 'easeOut' }}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>
    </Screen>
  );
}
