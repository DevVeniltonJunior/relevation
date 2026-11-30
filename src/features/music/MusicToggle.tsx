import { useMusic } from './music-context';

const FLOATING = {
  top: 'fixed top-[max(1rem,env(safe-area-inset-top))] left-4 z-40',
  bottom: 'fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-40',
};

const LABELS = {
  playing: 'Desligar música',
  // On, but the browser is waiting for a tap before allowing sound.
  waiting: 'Tocar música',
  off: 'Ligar música',
} as const;

/**
 * Round button that turns the lullaby on or off; `floating` pins it to a
 * screen corner. It shows what is really heard: a softly pulsing note while
 * the browser still holds the music back.
 */
export function MusicToggle({ floating }: { floating?: keyof typeof FLOATING }) {
  const { status, toggle } = useMusic();
  if (status === 'unavailable') return null;
  const label = LABELS[status];
  return (
    <button
      type="button"
      data-music-toggle
      data-state={status}
      onClick={toggle}
      aria-pressed={status === 'playing'}
      aria-label={label}
      title={label}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-celestial-900/85 text-star ring-1 ring-lavender-300/40 transition duration-150 hover:bg-celestial-800/90 active:scale-95 ${status === 'waiting' ? 'animate-music-waiting' : ''} ${
        floating ? `${FLOATING[floating]} shadow-[0_8px_20px_-10px_rgba(20,16,50,0.9)]` : ''
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M9 18 V6 L19 4 V15" />
        <circle cx="6.5" cy="18" r="2.5" fill="currentColor" />
        <circle cx="16.5" cy="15" r="2.5" fill="currentColor" />
        {status === 'off' && (
          <path d="M3 3 L21 21" className="text-lavender-100" stroke="currentColor" />
        )}
      </svg>
    </button>
  );
}
