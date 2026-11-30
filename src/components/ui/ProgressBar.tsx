import { motion } from 'motion/react';

interface ProgressBarProps {
  value: number;
  max: number;
  label: string;
  className?: string;
  /** Slimmer track for tight headers. */
  thin?: boolean;
}

export function ProgressBar({ value, max, label, className = '', thin = false }: ProgressBarProps) {
  const ratio = max === 0 ? 0 : Math.min(1, value / max);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={`relative ${thin ? 'h-2' : 'h-3.5'} overflow-hidden rounded-full bg-celestial-950/60 ring-1 ring-lavender-300/30 ${className}`}
    >
      <motion.div
        className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-[linear-gradient(90deg,#e7b35d,#ffd580,#fff1c9)] shadow-[0_0_12px_rgba(255,213,128,0.6)]"
        initial={false}
        animate={{ scaleX: ratio }}
        transition={{ duration: 0.7, ease: [0.33, 1, 0.68, 1] }}
      />
    </div>
  );
}
