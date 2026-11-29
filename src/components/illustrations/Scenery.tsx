import { useId, type ReactNode } from 'react';
import { sparklePath, starPath } from './star-path';

interface IllustrationProps {
  className?: string;
}

const CLOUD_SHAPES = [
  // Wide bank of puffs
  [
    [60, 70, 42],
    [110, 52, 52],
    [170, 60, 46],
    [220, 76, 36],
    [140, 88, 50],
    [80, 92, 34],
  ],
  // Tall rounded cloud
  [
    [70, 74, 34],
    [115, 50, 46],
    [160, 66, 38],
    [120, 88, 44],
  ],
  // Long low cloud
  [
    [50, 82, 30],
    [100, 68, 40],
    [160, 62, 46],
    [220, 74, 38],
    [270, 86, 28],
    [160, 94, 40],
  ],
] as const;

export type CloudTone = 'cream' | 'lavender' | 'mist' | 'boy' | 'girl';

const CLOUD_TONES: Record<CloudTone, { top: string; bottom: string; rim: string }> = {
  cream: { top: '#FFFBF4', bottom: '#F3E4F2', rim: '#FFFFFF' },
  lavender: { top: '#D9CEF0', bottom: '#9A90C8', rim: '#EEE8FA' },
  mist: { top: '#8F87C2', bottom: '#5D5892', rim: '#B8AED9' },
  boy: { top: '#F4FAFF', bottom: '#A9CFF4', rim: '#FFFFFF' },
  girl: { top: '#FFF5F9', bottom: '#F5B9D1', rim: '#FFFFFF' },
};

/**
 * Watercolor cloud: soft puffs whose edges are roughened with a turbulence
 * displacement filter and gently blurred, like paint bleeding on paper.
 */
export function Cloud({
  className,
  shape = 0,
  tone = 'cream',
}: IllustrationProps & { shape?: 0 | 1 | 2; tone?: CloudTone }) {
  const id = useId().replace(/:/g, '');
  const colors = CLOUD_TONES[tone];
  const puffs = CLOUD_SHAPES[shape];
  return (
    <svg viewBox="0 0 300 140" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={colors.top} />
          <stop offset="100%" stopColor={colors.bottom} />
        </linearGradient>
        <filter id={`${id}-wc`} x="-10%" y="-20%" width="120%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={shape + 3} />
          <feDisplacementMap in="SourceGraphic" scale={9} />
          <feGaussianBlur stdDeviation={1.4} />
        </filter>
      </defs>
      <g filter={`url(#${id}-wc)`}>
        <g fill={`url(#${id}-fill)`}>
          {puffs.map(([cx, cy, r]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
          ))}
        </g>
        <g fill={colors.rim} opacity={0.55}>
          {puffs.slice(0, 3).map(([cx, cy, r]) => (
            <ellipse
              key={`${cx}-${cy}`}
              cx={cx - r * 0.2}
              cy={cy - r * 0.45}
              rx={r * 0.55}
              ry={r * 0.28}
            />
          ))}
        </g>
      </g>
    </svg>
  );
}

export function Moon({ className }: IllustrationProps) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 160 160" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-halo`}>
          <stop offset="0%" stopColor="#FFE9B8" stopOpacity={0.55} />
          <stop offset="100%" stopColor="#FFE9B8" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF4D2" />
          <stop offset="100%" stopColor="#F5C96E" />
        </linearGradient>
        <mask id={`${id}-crescent`}>
          <rect width="160" height="160" fill="white" />
          <circle cx="104" cy="62" r="44" fill="black" />
        </mask>
      </defs>
      <circle
        className="animate-glow"
        style={{ transformOrigin: '80px 80px' }}
        cx="80"
        cy="80"
        r="78"
        fill={`url(#${id}-halo)`}
      />
      <g mask={`url(#${id}-crescent)`}>
        <circle cx="80" cy="80" r="50" fill={`url(#${id}-body)`} />
        <circle cx="56" cy="104" r="6" fill="#EDBB5E" opacity={0.45} />
        <circle cx="46" cy="78" r="3.5" fill="#EDBB5E" opacity={0.45} />
      </g>
      {/* Sleepy face resting on the crescent */}
      <path
        d="M50 92 Q55 97 60 92"
        stroke="#B9812C"
        strokeWidth={2.4}
        fill="none"
        strokeLinecap="round"
      />
      <ellipse cx="50" cy="102" rx="5" ry="2.8" fill="#F29CA3" opacity={0.5} />
      <path
        d="M62 112 Q66 115 70 111"
        stroke="#B9812C"
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Planet({ className }: IllustrationProps) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-body`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#E9E1F7" />
          <stop offset="60%" stopColor="#B8AED9" />
          <stop offset="100%" stopColor="#7C76B0" />
        </radialGradient>
        <clipPath id={`${id}-front`}>
          <rect x="0" y="60" width="160" height="60" />
        </clipPath>
      </defs>
      <ellipse
        cx="80"
        cy="62"
        rx="70"
        ry="17"
        fill="none"
        stroke="#E7B35D"
        strokeWidth={6}
        opacity={0.55}
      />
      <circle cx="80" cy="60" r="38" fill={`url(#${id}-body)`} />
      <path
        d="M50 48 Q80 40 110 50"
        stroke="#FFFFFF"
        strokeOpacity={0.35}
        strokeWidth={5}
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M46 70 Q80 80 114 68"
        stroke="#68649A"
        strokeOpacity={0.3}
        strokeWidth={6}
        fill="none"
        strokeLinecap="round"
      />
      <ellipse
        cx="80"
        cy="62"
        rx="70"
        ry="17"
        fill="none"
        stroke="#FFD580"
        strokeWidth={6}
        clipPath={`url(#${id}-front)`}
      />
    </svg>
  );
}

export function Rocket({ className }: IllustrationProps) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 80 140" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E5DDF4" />
        </linearGradient>
      </defs>
      <g className="animate-flame">
        <path d="M30 104 Q40 138 50 104 Z" fill="#FFD580" />
        <path d="M35 104 Q40 124 45 104 Z" fill="#FFF4E4" />
      </g>
      <path d="M22 78 L8 100 L24 96 Z" fill="#E7B35D" />
      <path d="M58 78 L72 100 L56 96 Z" fill="#E7B35D" />
      <path
        d="M40 6 C60 24 62 64 56 100 H24 C18 64 20 24 40 6 Z"
        fill={`url(#${id}-body)`}
        stroke="#B8AED9"
        strokeWidth={2}
      />
      <path d="M40 6 C48 13 53 22 56 32 H24 C27 22 32 13 40 6 Z" fill="#B8AED9" />
      <circle cx="40" cy="54" r="11" fill="#68649A" stroke="#E7B35D" strokeWidth={4} />
      <circle cx="36" cy="50" r="3" fill="#FFFFFF" opacity={0.7} />
      <rect x="27" y="94" width="26" height="9" rx="4" fill="#E7B35D" />
    </svg>
  );
}

export function StarShape({ className, glow = false }: IllustrationProps & { glow?: boolean }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE7AE" />
          <stop offset="100%" stopColor="#F2B950" />
        </linearGradient>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0%" stopColor="#FFD580" stopOpacity={0.7} />
          <stop offset="100%" stopColor="#FFD580" stopOpacity={0} />
        </radialGradient>
      </defs>
      {glow && <circle cx="24" cy="24" r="24" fill={`url(#${id}-glow)`} />}
      <path
        d={starPath(24, 25, 16)}
        fill={`url(#${id}-g)`}
        stroke="#E7B35D"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Sparkle({ className }: IllustrationProps) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
      <path d={sparklePath(10, 10, 9)} fill="currentColor" />
    </svg>
  );
}

/** Decorative banner with folded tails; the text stays real HTML for accessibility. */
export function Ribbon({ children, className }: { children: ReactNode; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <div className={`relative inline-flex items-center justify-center ${className ?? ''}`}>
      <svg
        viewBox="0 0 320 70"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${id}-band`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFE2A0" />
            <stop offset="100%" stopColor="#E7B35D" />
          </linearGradient>
        </defs>
        <path d="M8 22 L42 22 L42 62 L8 62 L22 42 Z" fill="#C9924A" />
        <path d="M312 22 L278 22 L278 62 L312 62 L298 42 Z" fill="#C9924A" />
        <path d="M42 54 L58 62 L58 48 Z" fill="#9F6C2B" />
        <path d="M278 54 L262 62 L262 48 Z" fill="#9F6C2B" />
        <path d="M40 10 Q160 -2 280 10 L280 54 Q160 42 40 54 Z" fill={`url(#${id}-band)`} />
        <path
          d="M48 16 Q160 6 272 16"
          stroke="#FFF4D9"
          strokeOpacity={0.7}
          strokeWidth={2}
          fill="none"
        />
      </svg>
      <span className="relative px-14 pt-1 pb-3">{children}</span>
    </div>
  );
}
