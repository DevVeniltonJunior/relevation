import { useId } from 'react';

/** Small interface icons drawn with rounded strokes to match the storybook style. */

interface IconProps {
  className?: string;
}

function StrokeIcon({ className, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <path d="M15 5 L8 12 L15 19" />
    </StrokeIcon>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <path d="M9 5 L16 12 L9 19" />
    </StrokeIcon>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <rect x="5" y="10.5" width="14" height="10" rx="3" fill="currentColor" fillOpacity={0.15} />
      <path d="M8 10.5 V8 a4 4 0 0 1 8 0 V10.5" />
      <path d="M12 14.5 V16.5" />
    </StrokeIcon>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <path d="M5 12.5 L10 17.5 L19 7" strokeWidth={3} />
    </StrokeIcon>
  );
}

export function KeyboardIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <rect x="2.5" y="6" width="19" height="12" rx="3" />
      <path d="M6.5 10 h.01 M10 10 h.01 M13.5 10 h.01 M17 10 h.01 M8 14 H16" />
    </StrokeIcon>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <path d="M6 6 L18 18 M18 6 L6 18" />
    </StrokeIcon>
  );
}

export function RestartIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <path d="M4 12 a8 8 0 1 0 2.4 -5.7" />
      <path d="M4 4 V8.5 H8.5" />
    </StrokeIcon>
  );
}

export function MapIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <path d="M3 6.5 L9 4 L15 6.5 L21 4 V17.5 L15 20 L9 17.5 L3 20 Z" />
      <path d="M9 4 V17.5 M15 6.5 V20" />
    </StrokeIcon>
  );
}

export function SparkleIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={props.className} aria-hidden="true">
      <path
        d="M12 2 Q13.4 10.6 22 12 Q13.4 13.4 12 22 Q10.6 13.4 2 12 Q10.6 10.6 12 2 Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Glowing lightbulb used for hints. */
export function LightbulbIcon({ className }: IconProps) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0%" stopColor="#FFD580" stopOpacity={0.8} />
          <stop offset="100%" stopColor="#FFD580" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF1C9" />
          <stop offset="100%" stopColor="#FFCF6B" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="26" r="26" fill={`url(#${id}-glow)`} />
      <g stroke="#E7B35D" strokeWidth={3} strokeLinecap="round">
        <path d="M32 2 V6 M10 12 L13 15 M54 12 L51 15 M4 28 H8 M56 28 H60" />
      </g>
      <path
        d="M32 12 C22 12 16 19.5 16 27.5 C16 33.5 19.5 37 22.5 40.5 C24 42.3 24.5 44 24.5 46 H39.5 C39.5 44 40 42.3 41.5 40.5 C44.5 37 48 33.5 48 27.5 C48 19.5 42 12 32 12 Z"
        fill={`url(#${id}-glass)`}
        stroke="#E7B35D"
        strokeWidth={2.5}
      />
      <path
        d="M26 24 Q28 18 34 17"
        stroke="#FFFFFF"
        strokeWidth={3}
        strokeLinecap="round"
        fill="none"
      />
      <rect x="24" y="47" width="16" height="5" rx="2.5" fill="#B8AED9" />
      <rect x="25.5" y="53" width="13" height="5" rx="2.5" fill="#968CC4" />
    </svg>
  );
}
