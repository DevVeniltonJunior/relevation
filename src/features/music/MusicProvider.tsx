import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createMusicBox, hasWebAudio, type MusicPlayer } from './music-box';
import { MusicContext, type MusicStatus } from './music-context';

export const MUSIC_PREFERENCE_KEY = 'nossa-aventura:musica';

/**
 * Events that count as a user gesture for autoplay purposes. Chrome only
 * grants activation on `pointerup`/`touchend` for touch (not `pointerdown`),
 * iOS Safari on `touchend`/`click`, so all of them are listened to.
 */
export const GESTURE_EVENTS = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;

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

/**
 * Owns the one music player of the app. It sits above the router, so screen
 * and level changes never restart or duplicate the lullaby.
 *
 * - `enabled` is the player's choice, remembered across visits. A muted
 *   player never hears music until they turn it back on.
 * - `playing` is what the browser actually does. While enabled but not
 *   playing (autoplay blocked, or audio interrupted), every user gesture
 *   retries until the music runs.
 */
export function MusicProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(readPreference);
  const [playing, setPlaying] = useState(false);
  // No Web Audio: there is nothing to play or to control.
  const [available] = useState(hasWebAudio);
  const player = useRef<MusicPlayer | null>(null);
  const enabledRef = useRef(enabled);
  useEffect(() => {
    enabledRef.current = enabled;
  });

  const play = useCallback(() => {
    void player.current?.play();
  }, []);

  useEffect(() => {
    const music = createMusicBox();
    player.current = music;
    if (!music) return;
    const unsubscribe = music.subscribe(setPlaying);
    // Try to play straight away; browsers that block it leave the audio suspended.
    // A tab opened in the background waits until it is shown.
    if (enabledRef.current && !document.hidden) void music.play();
    return () => {
      unsubscribe();
      music.dispose();
      player.current = null;
      setPlaying(false);
    };
  }, []);

  // Retry on every gesture until the music plays. The toggle handles its own clicks.
  useEffect(() => {
    if (!available || !enabled || playing) return;
    const onGesture = (event: Event) => {
      if ((event.target as Element | null)?.closest?.('[data-music-toggle]')) return;
      play();
    };
    for (const type of GESTURE_EVENTS) window.addEventListener(type, onGesture, true);
    return () => {
      for (const type of GESTURE_EVENTS) window.removeEventListener(type, onGesture, true);
    };
  }, [available, enabled, playing, play]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) player.current?.pause();
      else if (enabledRef.current) play();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [play]);

  const status: MusicStatus = !available
    ? 'unavailable'
    : !enabled
      ? 'off'
      : playing
        ? 'playing'
        : 'waiting';

  const toggle = useCallback(() => {
    // Called from the click handler, so starting here counts as a user gesture.
    if (status === 'playing') {
      setEnabled(false);
      writePreference(false);
      player.current?.stop();
      return;
    }
    // Off, or on but still silent: the player wants to hear the music now.
    setEnabled(true);
    writePreference(true);
    play();
  }, [status, play]);

  /** For buttons that should also start the music, without overriding a mute. */
  const unlock = useCallback(() => {
    if (enabledRef.current) play();
  }, [play]);

  const value = useMemo(() => ({ status, toggle, unlock }), [status, toggle, unlock]);
  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
}
