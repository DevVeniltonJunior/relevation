import { useEffect } from 'react';

/** Height the visible area must lose before an on-screen keyboard is assumed to be open. */
export const KEYBOARD_MIN_HEIGHT = 150;

/**
 * Whether an on-screen keyboard is probably open: a text field is being edited
 * and the visible area is clearly shorter than the tallest one seen at this width.
 * Browsers expose no direct signal, so this compares heights instead.
 */
export function isKeyboardOpen(visibleHeight: number, fullHeight: number, editing: boolean) {
  return editing && fullHeight - visibleHeight >= KEYBOARD_MIN_HEIGHT;
}

/** A focused field that takes typed text (sliders, buttons and checkboxes do not). */
function isEditingText(): boolean {
  return document.activeElement?.matches(':read-write') ?? false;
}

/**
 * Mirrors the visual viewport height into `--app-height`, so the layout
 * shrinks above an open on-screen keyboard instead of being covered by it, and
 * flags `data-keyboard-open` on the root so CSS can compact the interface
 * while the keyboard takes space. Without the Visual Viewport API the layout
 * falls back to `100dvh` and the flag is never set.
 */
export function useVisualViewport(): void {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;
    // Only touch devices get on-screen keyboards; a desktop window made shorter must not count.
    const touch = window.matchMedia?.('(pointer: coarse)');
    // Tallest visible height per width, so each orientation keeps its own reference.
    const fullHeights = new Map<number, number>();
    const update = () => {
      // Pinch zoom also shrinks the visual viewport; compare unzoomed heights.
      const visible = viewport.height * viewport.scale;
      const width = Math.round(viewport.width * viewport.scale);
      const fullHeight = Math.max(fullHeights.get(width) ?? 0, visible);
      fullHeights.set(width, fullHeight);
      root.style.setProperty('--app-height', `${viewport.height}px`);
      root.toggleAttribute(
        'data-keyboard-open',
        Boolean(touch?.matches) && isKeyboardOpen(visible, fullHeight, isEditingText()),
      );
      // iOS pans the layout viewport when the keyboard opens; keep the shell pinned.
      if (window.scrollY !== 0) window.scrollTo(0, 0);
    };
    // Focus moves before the keyboard animates; the resize that follows settles the state.
    let timer = 0;
    const onFocusChange = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(update, 0);
    };
    update();
    viewport.addEventListener('resize', update);
    document.addEventListener('focusin', onFocusChange);
    document.addEventListener('focusout', onFocusChange);
    return () => {
      window.clearTimeout(timer);
      viewport.removeEventListener('resize', update);
      document.removeEventListener('focusin', onFocusChange);
      document.removeEventListener('focusout', onFocusChange);
      root.style.removeProperty('--app-height');
      root.removeAttribute('data-keyboard-open');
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
