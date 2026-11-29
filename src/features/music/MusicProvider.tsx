import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createMusicBox, type MusicPlayer } from './music-box';
import { MusicContext } from './music-context';

export const MUSIC_PREFERENCE_KEY = 'nossa-aventura:musica';

function readPreference(): boolean {
  try {
    return window.localStorage.getItem(MUSIC_PREFERENCE_KEY) !== 'off';
  } catch {
    return true;
  }
}

function writePreference(enabled: boolean) {
  try {
    window.localStorage.setItem(MUSIC_PREFERENCE_KEY, enabled ? 'on' : 'off');
  } catch {
    // The preference simply is not remembered.
  }
}

export function MusicProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(readPreference);
  // undefined: not created yet; null: Web Audio is unavailable.
  const player = useRef<MusicPlayer | null | undefined>(undefined);

  const play = useCallback(() => {
    if (player.current === undefined) player.current = createMusicBox();
    player.current?.start();
  }, []);

  // Browsers only allow sound after a user gesture, so playback starts on the first one.
  useEffect(() => {
    if (!enabled) return;
    const onGesture = (event: Event) => {
      if ((event.target as Element | null)?.closest?.('[data-music-toggle]')) return;
      play();
      remove();
    };
    const remove = () => {
      window.removeEventListener('pointerdown', onGesture, true);
      window.removeEventListener('keydown', onGesture, true);
    };
    window.addEventListener('pointerdown', onGesture, true);
    window.addEventListener('keydown', onGesture, true);
    return remove;
  }, [enabled, play]);

  useEffect(() => {
    const onVisibility = () =>
      document.hidden ? player.current?.pause() : player.current?.resume();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => () => player.current?.stop(), []);

  const toggle = useCallback(() => {
    const next = !enabled;
    setEnabled(next);
    writePreference(next);
    // Called from the click handler, so starting here counts as a user gesture.
    if (next) play();
    else player.current?.stop();
  }, [enabled, play]);

  const value = useMemo(() => ({ enabled, toggle }), [enabled, toggle]);
  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
}
