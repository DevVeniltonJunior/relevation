import { useEffect } from 'react';

/**
 * Mirrors the visual viewport height into `--app-height`, so the layout
 * shrinks above an open on-screen keyboard instead of being covered by it.
 */
export function useVisualViewportHeight(): void {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;
    const update = () => {
      root.style.setProperty('--app-height', `${viewport.height}px`);
      // iOS pans the layout viewport when the keyboard opens; keep the shell pinned.
      if (window.scrollY !== 0) window.scrollTo(0, 0);
    };
    update();
    viewport.addEventListener('resize', update);
    return () => {
      viewport.removeEventListener('resize', update);
      root.style.removeProperty('--app-height');
    };
  }, []);
}

/** Flags the document while hidden so CSS can pause ambient animation loops. */
export function usePauseWhenHidden(): void {
  useEffect(() => {
    const root = document.documentElement;
    const update = () => root.toggleAttribute('data-page-hidden', document.hidden);
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
}
