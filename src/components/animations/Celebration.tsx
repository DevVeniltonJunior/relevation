import { motion, useReducedMotion } from 'motion/react';
import { useMemo } from 'react';
import { StarShape } from '@/components/illustrations/Scenery';
import { starPath } from '@/components/illustrations/star-path';

function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

/** Golden stars bursting outward from the centre of the parent. */
export function StarBurst({
  count = 10,
  radius = 140,
  delay = 0,
}: {
  count?: number;
  radius?: number;
  delay?: number;
}) {
  const reduced = useReducedMotion();
  const stars = useMemo(() => {
    const random = seeded(count * 31 + radius);
    return Array.from({ length: count }, (_, index) => {
      const angle = (Math.PI * 2 * index) / count + random() * 0.4;
      const distance = radius * (0.6 + random() * 0.4);
      return {
        index,
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
        size: 14 + random() * 14,
      };
    });
  }, [count, radius]);
  if (reduced) return null;
  return (
    <div
      className="pointer-events-none absolute inset-0 flex items-center justify-center"
      aria-hidden="true"
    >
      {stars.map((star) => (
        <motion.span
          key={star.index}
          className="absolute"
          style={{ width: star.size, height: star.size }}
          initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
          animate={{ x: star.x, y: star.y, scale: [0, 1.2, 0.9], opacity: [0, 1, 0], rotate: 120 }}
          transition={{ duration: 1.8, delay: delay + (star.index % 4) * 0.06, ease: 'easeOut' }}
        >
          <StarShape className="h-full w-full" />
        </motion.span>
      ))}
    </div>
  );
}

interface ConfettiProps {
  colors: readonly string[];
  count?: number;
  /** Seconds before the first piece falls. */
  delay?: number;
}

/** Falling confetti pieces and little stars; transforms only, removed from the tree when reduced motion is on. */
export function Confetti({ colors, count = 56, delay = 0 }: ConfettiProps) {
  const reduced = useReducedMotion();
  const pieces = useMemo(() => {
    const random = seeded(count * 7 + colors.length);
    return Array.from({ length: count }, (_, index) => ({
      index,
      left: random() * 100,
      color: colors[index % colors.length]!,
      star: index % 5 === 0,
      size: 7 + random() * 8,
      duration: 3.6 + random() * 2.6,
      delay: delay + random() * 1.4,
      drift: (random() - 0.5) * 140,
      spin: (random() - 0.5) * 900,
    }));
  }, [colors, count, delay]);
  if (reduced) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden="true">
      {pieces.map((piece) => (
        <motion.span
          key={piece.index}
          className="absolute top-0 block"
          style={{
            left: `${piece.left}%`,
            width: piece.size,
            height: piece.star ? piece.size : piece.size * 0.55,
          }}
          initial={{ y: '-8vh', x: 0, rotate: 0, opacity: 1 }}
          animate={{ y: '108vh', x: piece.drift, rotate: piece.spin, opacity: [1, 1, 0.9] }}
          transition={{ duration: piece.duration, delay: piece.delay, ease: [0.25, 0.1, 0.4, 1] }}
        >
          {piece.star ? (
            <svg viewBox="0 0 24 24" className="h-full w-full" aria-hidden="true">
              <path d={starPath(12, 12.5, 11)} fill={piece.color} />
            </svg>
          ) : (
            <span
              className="block h-full w-full rounded-[2px]"
              style={{ background: piece.color }}
            />
          )}
        </motion.span>
      ))}
    </div>
  );
}
