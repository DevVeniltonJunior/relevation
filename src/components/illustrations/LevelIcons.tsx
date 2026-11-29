import type { LevelIcon as LevelIconName } from '@/domain/game/content';
import { starPath } from './star-path';

interface IconProps {
  className?: string;
}

function Telescope({ className }: IconProps) {
  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
      <circle cx="48" cy="48" r="44" fill="#39366B" />
      <path d={starPath(74, 22, 6)} fill="#FFD580" />
      <circle cx="22" cy="26" r="2" fill="#FFF4E4" />
      <circle cx="62" cy="14" r="1.6" fill="#FFF4E4" />
      <g stroke="#68649A" strokeWidth={4} strokeLinecap="round">
        <path d="M46 56 L32 82" />
        <path d="M50 56 L64 82" />
        <path d="M48 56 L48 84" />
      </g>
      <g transform="rotate(-28 48 50)">
        <rect
          x="20"
          y="42"
          width="50"
          height="16"
          rx="7"
          fill="#E5DDF4"
          stroke="#B8AED9"
          strokeWidth={2}
        />
        <rect x="64" y="38" width="14" height="24" rx="5" fill="#E7B35D" />
        <rect x="12" y="45" width="10" height="10" rx="4" fill="#B8AED9" />
        <rect x="38" y="42" width="6" height="16" fill="#FFD580" />
      </g>
      <circle cx="48" cy="56" r="5" fill="#E7B35D" />
    </svg>
  );
}

function Books({ className }: IconProps) {
  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
      <circle cx="48" cy="48" r="44" fill="#39366B" />
      <rect x="18" y="62" width="60" height="14" rx="4" fill="#B8AED9" />
      <rect x="18" y="62" width="8" height="14" rx="3" fill="#8F86C2" />
      <path d="M30 66 H70" stroke="#FFF4E4" strokeWidth={2} strokeLinecap="round" />
      <rect x="24" y="48" width="52" height="14" rx="4" fill="#E7B35D" />
      <rect x="68" y="48" width="8" height="14" rx="3" fill="#C9924A" />
      <path d="M30 55 H62" stroke="#FFF4E4" strokeWidth={2} strokeLinecap="round" />
      <g transform="rotate(-8 48 40)">
        <rect x="20" y="34" width="54" height="14" rx="4" fill="#FFF4E4" />
        <rect x="20" y="34" width="8" height="14" rx="3" fill="#E5DDF4" />
        <path d="M34 41 H66" stroke="#B8AED9" strokeWidth={2} strokeLinecap="round" />
      </g>
      <path
        d={starPath(66, 22, 7)}
        fill="#FFD580"
        stroke="#E7B35D"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Ultrasound({ className }: IconProps) {
  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
      <circle cx="48" cy="48" r="44" fill="#39366B" />
      {/* Printed scan with rounded corners */}
      <rect x="18" y="20" width="60" height="56" rx="8" fill="#FFF4E4" />
      <rect x="23" y="25" width="50" height="40" rx="4" fill="#1F1C43" />
      {/* Fan-shaped scan field */}
      <path d="M48 28 L70 58 Q48 66 26 58 Z" fill="#3C3870" />
      <path d="M48 28 L66 54 Q48 60 30 54 Z" fill="#504B8A" opacity={0.7} />
      {/* Little bean silhouette */}
      <path
        d="M41 50 C38 44 42 38 48 39 C53 39 56 43 55 47 C58 49 57 54 52 55 C48 56 43 55 41 50 Z"
        fill="#E5DDF4"
        opacity={0.92}
      />
      <circle cx="49" cy="43.5" r="3.6" fill="#FFFFFF" />
      <path d={starPath(68, 32, 3.2)} fill="#FFD580" />
      <rect x="26" y="68" width="22" height="3" rx="1.5" fill="#B8AED9" />
      <rect x="52" y="68" width="10" height="3" rx="1.5" fill="#E7B35D" />
    </svg>
  );
}

function Rattle({ className }: IconProps) {
  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
      <circle cx="48" cy="48" r="44" fill="#39366B" />
      <g transform="rotate(-30 48 48)">
        <rect
          x="44"
          y="50"
          width="8"
          height="30"
          rx="4"
          fill="#E5DDF4"
          stroke="#B8AED9"
          strokeWidth={1.5}
        />
        <circle cx="48" cy="82" r="7" fill="#E7B35D" />
        <rect x="41" y="48" width="14" height="7" rx="3" fill="#E7B35D" />
        <circle cx="48" cy="32" r="18" fill="#FFF4E4" stroke="#B8AED9" strokeWidth={2} />
        <path d="M30 32 H66" stroke="#B8AED9" strokeWidth={4} />
        <path d={starPath(48, 24, 5)} fill="#FFD580" />
        <circle cx="39" cy="40" r="2.6" fill="#B8AED9" />
        <circle cx="57" cy="40" r="2.6" fill="#E7B35D" />
        {/* Bow */}
        <path d="M48 52 L38 46 L38 58 Z" fill="#B8AED9" />
        <path d="M48 52 L58 46 L58 58 Z" fill="#B8AED9" />
        <circle cx="48" cy="52" r="3" fill="#8F86C2" />
      </g>
    </svg>
  );
}

const ICONS: Record<LevelIconName, (props: IconProps) => React.JSX.Element> = {
  telescope: Telescope,
  books: Books,
  ultrasound: Ultrasound,
  rattle: Rattle,
};

export function LevelIcon({ icon, className }: IconProps & { icon: LevelIconName }) {
  const Icon = ICONS[icon];
  return <Icon className={className} />;
}
