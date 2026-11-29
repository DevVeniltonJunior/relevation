import { motion } from 'motion/react';
import type { CSSProperties } from 'react';
import { Confetti, StarBurst } from '@/components/animations/Celebration';
import { Mascot } from '@/components/illustrations/Mascot';
import { Cloud, Sparkle, StarShape } from '@/components/illustrations/Scenery';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import type { BabyGender } from '@/config/environment';

type RevealedGender = Exclude<BabyGender, 'unknown'>;

const THEMES: Record<
  RevealedGender,
  { message: string; sky: string; text: string; confetti: readonly string[]; cloud: 'boy' | 'girl' }
> = {
  boy: {
    message: 'É um menino!',
    sky: 'linear-gradient(180deg,#4d91d9 0%,#8abcf0 30%,#c6e2ff 62%,#eff7ff 100%)',
    text: '#1F4F8C',
    confetti: ['#4D91D9', '#8ABCF0', '#C6E2FF', '#FFD580', '#E7B35D', '#EFF7FF'],
    cloud: 'boy',
  },
  girl: {
    message: 'É uma menina!',
    sky: 'linear-gradient(180deg,#df78a2 0%,#f4a6c4 30%,#fbd3e3 62%,#fff0f5 100%)',
    text: '#9E3A66',
    confetti: ['#DF78A2', '#F4A6C4', '#FBD3E3', '#FFD580', '#E7B35D', '#FFF0F5'],
    cloud: 'girl',
  },
};

const SPARKLES = [
  { left: '8%', top: '12%', delay: 0 },
  { left: '86%', top: '9%', delay: 0.8 },
  { left: '20%', top: '34%', delay: 1.6 },
  { left: '78%', top: '30%', delay: 0.4 },
  { left: '48%', top: '6%', delay: 1.2 },
  { left: '92%', top: '52%', delay: 2 },
  { left: '5%', top: '58%', delay: 2.4 },
];

interface RevealCelebrationProps {
  gender: RevealedGender;
  onReplay: () => void;
  onJourney: () => void;
  onHome: () => void;
}

export function RevealCelebration({ gender, onReplay, onJourney, onHome }: RevealCelebrationProps) {
  const theme = THEMES[gender];

  return (
    <>
      {/* The reveal palette fades in over the neutral sky for a soft colour transition. */}
      <motion.div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={{ background: theme.sky }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 2.4, ease: 'easeInOut' }}
        aria-hidden="true"
      >
        {SPARKLES.map((sparkle) => (
          <span
            key={sparkle.left + sparkle.top}
            className="animate-twinkle absolute text-star"
            style={
              {
                left: sparkle.left,
                top: sparkle.top,
                '--twinkle-delay': `${sparkle.delay}s`,
                '--twinkle-duration': '3.4s',
              } as CSSProperties
            }
          >
            <Sparkle className="h-5 w-5 drop-shadow-[0_0_6px_rgba(255,213,128,0.9)]" />
          </span>
        ))}
        <div
          className="animate-drift absolute -bottom-[6%] -left-[15%] w-[70%] max-w-2xl"
          style={{ '--drift-duration': '30s' } as CSSProperties}
        >
          <Cloud shape={2} tone={theme.cloud} className="w-full" />
        </div>
        <div
          className="animate-drift absolute -right-[15%] -bottom-[8%] w-[75%] max-w-2xl"
          style={{ '--drift-duration': '36s' } as CSSProperties}
        >
          <Cloud shape={0} tone={theme.cloud} className="w-full" />
        </div>
        <div
          className="animate-drift absolute top-[16%] -right-[8%] w-[40%] max-w-sm opacity-80"
          style={{ '--drift-duration': '42s' } as CSSProperties}
        >
          <Cloud shape={1} tone={theme.cloud} className="w-full" />
        </div>
      </motion.div>

      <Confetti colors={theme.confetti} count={64} delay={0.9} />

      <Screen className="items-center overflow-y-auto px-5 pt-[max(2rem,7vh)] pb-8 text-center">
        <div className="relative flex w-full max-w-lg flex-col items-center">
          <motion.div
            className="relative w-52 sm:w-64"
            initial={{ opacity: 0, y: 40, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 120, damping: 13, delay: 1.3 }}
          >
            <div className="absolute inset-6 rounded-full bg-white/40 blur-3xl" />
            <StarBurst count={14} radius={170} delay={1.5} />
            <div className="animate-float">
              <Mascot
                pose="reveal"
                label="Ursinho astronauta comemorando"
                className="relative w-full"
              />
            </div>
          </motion.div>

          <motion.h1
            className="mt-2 font-display text-[clamp(2.3rem,12vw,4.75rem)] leading-tight whitespace-nowrap"
            style={{
              color: theme.text,
              textShadow: '0 0 22px rgba(255,255,255,0.95), 0 2px 0 rgba(255,255,255,0.8)',
            }}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 160, damping: 12, delay: 0.6 }}
          >
            {theme.message}
          </motion.h1>

          <motion.div
            className="mt-2 flex gap-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.8 }}
            aria-hidden="true"
          >
            {[0, 1, 2].map((index) => (
              <motion.span
                key={index}
                className="w-8"
                animate={{ y: [0, -6, 0] }}
                transition={{
                  duration: 2.4,
                  repeat: Infinity,
                  delay: index * 0.3,
                  ease: 'easeInOut',
                }}
              >
                <StarShape className="w-full" glow />
              </motion.span>
            ))}
          </motion.div>

          <motion.div
            className="mt-10 flex w-full flex-col items-center gap-3"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 3, duration: 0.6 }}
          >
            <Button size="lg" className="w-full max-w-xs" onClick={onJourney}>
              Ver nossa jornada
            </Button>
            <Button variant="cream" onClick={onReplay}>
              Assistir à revelação de novo
            </Button>
            <button
              type="button"
              onClick={onHome}
              className="min-h-11 px-4 text-sm font-extrabold underline-offset-4 hover:underline"
              style={{ color: theme.text }}
            >
              Voltar ao início
            </button>
          </motion.div>
        </div>
      </Screen>
    </>
  );
}
