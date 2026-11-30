import { createContext, useContext } from 'react';

/**
 * - `playing`: the lullaby is audible.
 * - `waiting`: music is on, but the browser has not let it start yet (it starts
 *   on the next tap or key press).
 * - `off`: the player muted it.
 * - `unavailable`: the browser has no Web Audio, so there is no music at all.
 */
export type MusicStatus = 'playing' | 'waiting' | 'off' | 'unavailable';

export interface MusicContextValue {
  status: MusicStatus;
  toggle: () => void;
  /** Starts the music from a user gesture, unless the player muted it. */
  unlock: () => void;
}

export const MusicContext = createContext<MusicContextValue | null>(null);

export function useMusic(): MusicContextValue {
  const context = useContext(MusicContext);
  if (!context) throw new Error('useMusic must be used inside <MusicProvider>');
  return context;
}
