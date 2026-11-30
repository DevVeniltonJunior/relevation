import { motion } from 'motion/react';
import type { ReactNode } from 'react';

/** Animated wrapper for a full screen: soft fade with a gentle vertical drift. */
export function Screen({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <motion.main
      className={`relative z-10 flex h-full flex-col ${className}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6, transition: { duration: 0.14, ease: 'easeIn' } }}
      transition={{ duration: 0.3, ease: [0.33, 1, 0.68, 1] }}
    >
      {children}
    </motion.main>
  );
}

/** Round back button shared by the screen headers. */
export function BackButton({ onBack, label }: { onBack: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onBack}
      aria-label={label}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-cream ring-1 ring-lavender-300/40 transition hover:bg-white/20 active:scale-95"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M15 5 L8 12 L15 19" />
      </svg>
    </button>
  );
}

export function ScreenHeader({
  title,
  onBack,
  backLabel = 'Voltar',
  trailing,
}: {
  title: string;
  onBack?: () => void;
  backLabel?: string;
  trailing?: ReactNode;
}) {
  return (
    <header className="flex items-center gap-3 px-4 pt-4 sm:px-8 sm:pt-6">
      {onBack ? (
        <BackButton onBack={onBack} label={backLabel} />
      ) : (
        <span className="w-11 shrink-0" />
      )}
      <h1 className="text-glow flex-1 text-center font-display text-3xl text-cream sm:text-4xl">
        {title}
      </h1>
      <div className="flex min-w-11 shrink-0 justify-end">{trailing}</div>
    </header>
  );
}
