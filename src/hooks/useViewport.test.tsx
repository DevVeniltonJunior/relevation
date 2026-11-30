import { act, renderHook } from '@testing-library/react';
import { useVisualViewport } from './useViewport';

/** Minimal stand-in for window.visualViewport, which jsdom does not implement. */
class FakeViewport extends EventTarget {
  width = 384;
  height = 730;
  scale = 1;
  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.dispatchEvent(new Event('resize'));
  }
}

describe('visual viewport tracking', () => {
  let viewport: FakeViewport;
  let input: HTMLInputElement;
  let coarsePointer: boolean;
  const root = document.documentElement;

  beforeEach(() => {
    viewport = new FakeViewport();
    coarsePointer = true;
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({ matches: query === '(pointer: coarse)' && coarsePointer }),
    });
    input = document.body.appendChild(document.createElement('input'));
  });

  afterEach(() => {
    input.remove();
    Reflect.deleteProperty(window, 'visualViewport');
    Reflect.deleteProperty(window, 'matchMedia');
  });

  it('sizes the app to the visible area and flags an open keyboard', () => {
    renderHook(() => useVisualViewport());
    expect(root.style.getPropertyValue('--app-height')).toBe('730px');
    expect(root).not.toHaveAttribute('data-keyboard-open');

    act(() => {
      input.focus();
      viewport.resize(384, 420);
    });
    expect(root.style.getPropertyValue('--app-height')).toBe('420px');
    expect(root).toHaveAttribute('data-keyboard-open');

    act(() => viewport.resize(384, 730));
    expect(root).not.toHaveAttribute('data-keyboard-open');
  });

  it('starts measuring again after a rotation', () => {
    renderHook(() => useVisualViewport());
    act(() => {
      input.focus();
      viewport.resize(730, 384);
    });
    // Landscape is shorter, but nothing shrank at this width: no keyboard.
    expect(root).not.toHaveAttribute('data-keyboard-open');
  });

  it('remembers the full height of each orientation', () => {
    renderHook(() => useVisualViewport());
    act(() => viewport.resize(730, 384));
    act(() => viewport.resize(384, 730));
    act(() => {
      input.focus();
      viewport.resize(730, 200);
    });
    expect(root).toHaveAttribute('data-keyboard-open');
  });

  it('never flags a keyboard on desktop when the window gets shorter', () => {
    coarsePointer = false;
    renderHook(() => useVisualViewport());
    act(() => {
      input.focus();
      viewport.resize(384, 420);
    });
    expect(root.style.getPropertyValue('--app-height')).toBe('420px');
    expect(root).not.toHaveAttribute('data-keyboard-open');
  });

  it('ignores focused controls that take no typed text', () => {
    const slider = document.body.appendChild(document.createElement('input'));
    slider.type = 'range';
    renderHook(() => useVisualViewport());
    act(() => {
      slider.focus();
      viewport.resize(384, 420);
    });
    expect(root).not.toHaveAttribute('data-keyboard-open');
    slider.remove();
  });

  it('clears the keyboard flag once editing stops', async () => {
    vi.useFakeTimers();
    renderHook(() => useVisualViewport());
    act(() => {
      input.focus();
      viewport.resize(384, 420);
    });
    expect(root).toHaveAttribute('data-keyboard-open');
    act(() => {
      input.blur();
      vi.runAllTimers();
    });
    expect(root).not.toHaveAttribute('data-keyboard-open');
    vi.useRealTimers();
  });

  it('cleans up on unmount', () => {
    const { unmount } = renderHook(() => useVisualViewport());
    unmount();
    expect(root.style.getPropertyValue('--app-height')).toBe('');
    expect(root).not.toHaveAttribute('data-keyboard-open');
  });
});
