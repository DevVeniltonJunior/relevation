import { memo, useEffect, useRef, type CSSProperties } from 'react';
import {
  Cloud,
  Moon,
  Planet,
  Rocket,
  Sparkle,
  StarShape,
} from '@/components/illustrations/Scenery';

function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

const random = seeded(42);
const STARS = Array.from({ length: 26 }, (_, index) => ({
  id: index,
  left: random() * 100,
  top: random() * 72,
  size: 2 + random() * 3.5,
  duration: 2.4 + random() * 3.6,
  delay: random() * -6,
  sparkle: index % 6 === 0,
}));
const PARTICLES = Array.from({ length: 8 }, (_, index) => ({
  id: index,
  left: 4 + random() * 92,
  size: 3 + random() * 4,
  duration: 12 + random() * 10,
  delay: random() * -20,
  drift: (random() - 0.5) * 60,
}));
const HANGING_STARS = [
  { left: '9%', length: 70, size: 'h-8 w-8', duration: 4.2 },
  { left: '24%', length: 38, size: 'h-6 w-6', duration: 5.1 },
  { left: '70%', length: 52, size: 'h-7 w-7', duration: 4.7 },
];

interface SkyBackgroundProps {
  /** 0–1, raises star brightness and golden particles (used by the suspense countdown). */
  intensity?: number;
  /** Calmer sky for content-heavy screens: no hanging stars, side decorations only on wide screens. */
  quiet?: boolean;
}

/**
 * Layered night sky shared by every pre-reveal screen. Ambient motion uses
 * CSS transform/opacity loops, and pointer parallax moves whole layers via the
 * `translate` property so it never fights the running animations.
 */
// Memoized: the sky is shared by every screen and must not re-render on each keystroke.
export const SkyBackground = memo(function SkyBackground({
  intensity = 0,
  quiet = false,
}: SkyBackgroundProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const fine = window.matchMedia?.('(pointer: fine)').matches;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!root || !fine || reduced) return;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        root.style.setProperty('--px', ((event.clientX / window.innerWidth - 0.5) * 2).toFixed(3));
        root.style.setProperty('--py', ((event.clientY / window.innerHeight - 0.5) * 2).toFixed(3));
      });
    };
    window.addEventListener('pointermove', onMove);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="pointer-events-none fixed inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#1f1c43_0%,#292653_32%,#39366b_68%,#5a5590_100%)]" />
      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(255,213,128,0.16),transparent_60%)] transition-opacity duration-1000"
        style={{ opacity: 0.4 + intensity * 0.6 }}
      />

      <div className="parallax-layer absolute inset-0" style={{ '--depth': 4 } as CSSProperties}>
        {STARS.map((star) => (
          <span
            key={star.id}
            className="animate-twinkle absolute"
            style={
              {
                left: `${star.left}%`,
                top: `${star.top}%`,
                '--twinkle-duration': `${star.duration}s`,
                '--twinkle-delay': `${star.delay}s`,
                '--twinkle-min': 0.3 + intensity * 0.5,
              } as CSSProperties
            }
          >
            {star.sparkle ? (
              <Sparkle className="h-3 w-3 text-star" />
            ) : (
              <span
                className="block rounded-full bg-cream shadow-[0_0_6px_2px_rgba(255,244,228,0.45)]"
                style={{ width: star.size, height: star.size }}
              />
            )}
          </span>
        ))}
      </div>

      {!quiet &&
        HANGING_STARS.map((star) => (
          <div
            key={star.left}
            className="animate-swing absolute top-0 flex flex-col items-center"
            style={{ left: star.left, '--swing-duration': `${star.duration}s` } as CSSProperties}
          >
            <span className="w-px bg-star/50" style={{ height: star.length }} />
            <StarShape className={`-mt-1 ${star.size}`} glow />
          </div>
        ))}

      {/* Quiet screens keep the moon, planet and rocket only where there is room beside the content. */}
      <div className={quiet ? 'hidden xl:block' : undefined}>
        <div
          className="parallax-layer absolute top-[6%] right-[6%] w-24 sm:w-36"
          style={{ '--depth': 10 } as CSSProperties}
        >
          <Moon className="animate-float-soft w-full" />
        </div>
        <div
          className="parallax-layer absolute top-[38%] left-[3%] w-20 sm:w-28"
          style={{ '--depth': 14 } as CSSProperties}
        >
          <Planet className="animate-float w-full [animation-duration:8s]" />
        </div>
        <div
          className="parallax-layer absolute top-[18%] left-[14%] w-8 sm:w-12"
          style={{ '--depth': 18 } as CSSProperties}
        >
          <Rocket className="animate-rocket w-full" />
        </div>
      </div>

      {PARTICLES.map((particle) => (
        <span
          key={particle.id}
          className="animate-rise absolute bottom-[8%] rounded-full bg-star"
          style={
            {
              left: `${particle.left}%`,
              width: particle.size,
              height: particle.size,
              boxShadow: '0 0 10px 3px rgba(255,213,128,0.55)',
              '--particle-duration': `${particle.duration}s`,
              '--particle-delay': `${particle.delay}s`,
              '--particle-drift': `${particle.drift}px`,
              '--particle-opacity': 0.45 + intensity * 0.5,
            } as CSSProperties
          }
        />
      ))}

      <div
        className="parallax-layer absolute inset-x-0 bottom-0"
        style={{ '--depth': 6 } as CSSProperties}
      >
        <div
          className="animate-drift absolute bottom-[2%] -left-[10%] w-[70%] max-w-xl opacity-70"
          style={{ '--drift-duration': '46s' } as CSSProperties}
        >
          <Cloud shape={2} tone="mist" className="w-full" />
        </div>
        <div
          className="animate-drift absolute -right-[12%] bottom-[5%] w-[65%] max-w-xl opacity-75"
          style={{ '--drift-duration': '38s' } as CSSProperties}
        >
          <Cloud shape={0} tone="mist" className="w-full" />
        </div>
      </div>
      <div
        className="parallax-layer absolute inset-x-0 bottom-0"
        style={{ '--depth': 12 } as CSSProperties}
      >
        <div
          className="animate-drift absolute -bottom-[5%] -left-[16%] w-[60%] max-w-lg"
          style={{ '--drift-duration': '32s' } as CSSProperties}
        >
          <Cloud shape={1} tone="lavender" className="w-full" />
        </div>
        <div
          className="animate-drift absolute -right-[18%] -bottom-[6%] w-[70%] max-w-2xl"
          style={{ '--drift-duration': '28s' } as CSSProperties}
        >
          <Cloud shape={2} tone="lavender" className="w-full" />
        </div>
      </div>
      <div
        className="parallax-layer absolute inset-x-0 bottom-0"
        style={{ '--depth': 20 } as CSSProperties}
      >
        <div
          className="animate-drift absolute -bottom-[9%] left-[18%] w-[64%] max-w-xl"
          style={{ '--drift-duration': '24s' } as CSSProperties}
        >
          <Cloud shape={0} tone="cream" className="w-full opacity-90" />
        </div>
      </div>
    </div>
  );
});
