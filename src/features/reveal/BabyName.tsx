import { motion, useReducedMotion } from 'motion/react';
import { useId, type CSSProperties } from 'react';
import { Sparkle, StarShape } from '@/components/illustrations/Scenery';

/** Golden specks that drift out of the name as it appears, then fade away. */
const PARTICLES = [
  { x: -150, y: -46, size: 12, delay: 0 },
  { x: -118, y: 34, size: 9, delay: 0.18 },
  { x: -70, y: -62, size: 8, delay: 0.32 },
  { x: -24, y: 52, size: 10, delay: 0.08 },
  { x: 30, y: -66, size: 11, delay: 0.24 },
  { x: 78, y: 48, size: 8, delay: 0.4 },
  { x: 122, y: -40, size: 10, delay: 0.12 },
  { x: 154, y: 26, size: 12, delay: 0.3 },
];

/** Ambient sparkles that keep twinkling around the name once it has settled. */
const TWINKLES = [
  { left: '2%', top: '18%', size: 'h-3 w-3', delay: '0s' },
  { left: '94%', top: '10%', size: 'h-4 w-4', delay: '1.1s' },
  { left: '88%', top: '70%', size: 'h-2.5 w-2.5', delay: '0.6s' },
  { left: '8%', top: '74%', size: 'h-3 w-3', delay: '1.7s' },
];

interface BabyNameProps {
  name: string;
  /** Theme colour of the reveal, so the name contrasts with the pastel sky. */
  color: string;
  /** Seconds after the reveal starts. */
  delay: number;
}

/**
 * The baby's name, the centrepiece of the reveal: the display font at its
 * largest, a soft golden glow, a golden swash that draws itself underneath
 * and a short shower of golden specks. Reduced motion keeps only the fades.
 */
export function BabyName({ name, color, delay }: BabyNameProps) {
  const reduced = useReducedMotion();
  const gradient = `${useId().replace(/:/g, '')}-swash`;

  return (
    <div className="relative mt-1 flex flex-col items-center px-6" data-testid="baby-name">
      {!reduced && (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
          aria-hidden="true"
        >
          {PARTICLES.map((particle) => (
            <motion.span
              key={`${particle.x},${particle.y}`}
              className="absolute text-gold"
              style={{ width: particle.size, height: particle.size }}
              initial={{ opacity: 0, x: 0, y: 0, scale: 0.3 }}
              animate={{
                opacity: [0, 1, 0],
                x: particle.x,
                y: particle.y,
                scale: [0.3, 1, 0.6],
                rotate: 90,
              }}
              transition={{ duration: 2.2, delay: delay + 0.35 + particle.delay, ease: 'easeOut' }}
            >
              <Sparkle className="h-full w-full" />
            </motion.span>
          ))}
        </div>
      )}

      <motion.div
        className="pointer-events-none absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: delay + 1.2, duration: 0.8 }}
        aria-hidden="true"
      >
        {TWINKLES.map((twinkle) => (
          <span
            key={twinkle.left}
            className={`animate-twinkle absolute text-star ${twinkle.size}`}
            style={
              {
                left: twinkle.left,
                top: twinkle.top,
                '--twinkle-delay': twinkle.delay,
                '--twinkle-duration': '3.2s',
                '--twinkle-min': '0.45',
              } as CSSProperties
            }
          >
            <Sparkle className="h-full w-full" />
          </span>
        ))}
      </motion.div>

      <motion.p
        className="relative px-2 font-display text-[clamp(3.5rem,18vw,6.25rem)] leading-[1.25]"
        style={{
          color,
          textShadow:
            '0 0 24px rgba(255,255,255,0.95), 0 0 46px rgba(255,213,128,0.6), 0 3px 0 rgba(255,255,255,0.85)',
        }}
        initial={{ opacity: 0, scale: 0.82, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ delay, duration: 1.1, ease: [0.33, 1, 0.68, 1] }}
      >
        {name}
      </motion.p>

      <div className="relative -mt-2 flex w-[min(17rem,72vw)] items-center" aria-hidden="true">
        <svg viewBox="0 0 240 24" className="w-full overflow-visible">
          <defs>
            <linearGradient id={gradient} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#E7B35D" stopOpacity={0} />
              <stop offset="25%" stopColor="#E7B35D" />
              <stop offset="50%" stopColor="#FFD580" />
              <stop offset="75%" stopColor="#E7B35D" />
              <stop offset="100%" stopColor="#E7B35D" stopOpacity={0} />
            </linearGradient>
          </defs>
          {['M8 14 C 50 4, 80 20, 104 12', 'M232 14 C 190 4, 160 20, 136 12'].map((d) => (
            <motion.path
              key={d}
              d={d}
              fill="none"
              stroke={`url(#${gradient})`}
              strokeWidth={2.5}
              strokeLinecap="round"
              initial={{ pathLength: reduced ? 1 : 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ delay: delay + 0.6, duration: 0.9, ease: 'easeInOut' }}
            />
          ))}
        </svg>
        <motion.span
          className="absolute left-1/2 w-7 -translate-x-1/2"
          initial={{ opacity: 0, scale: 0.4, rotate: -30 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 160, damping: 11, delay: delay + 0.9 }}
        >
          <StarShape className="w-full" glow />
        </motion.span>
      </div>
    </div>
  );
}
