import { KEYBOARD_MIN_HEIGHT, isKeyboardOpen } from './useViewport';

describe('on-screen keyboard detection', () => {
  it('detects a keyboard when editing and the visible area shrank a lot', () => {
    expect(isKeyboardOpen(420, 730, true)).toBe(true);
  });

  it('ignores small changes such as a browser toolbar showing or hiding', () => {
    expect(isKeyboardOpen(730 - KEYBOARD_MIN_HEIGHT + 1, 730, true)).toBe(false);
  });

  it('never reports a keyboard while no text field is being edited', () => {
    expect(isKeyboardOpen(420, 730, false)).toBe(false);
  });
});
