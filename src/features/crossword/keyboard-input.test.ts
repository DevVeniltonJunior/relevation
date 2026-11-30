import {
  DUPLICATE_DELETE_WINDOW_MS,
  INPUT_SENTINEL,
  interpretInput,
  isDuplicateDelete,
} from './keyboard-input';

describe('hidden input changes', () => {
  it('reads a typed character after the sentinel', () => {
    expect(interpretInput(`${INPUT_SENTINEL}a`)).toEqual({ kind: 'type', character: 'a' });
    expect(interpretInput(`${INPUT_SENTINEL}7`)).toEqual({ kind: 'type', character: '7' });
  });

  it('reads a character typed before the sentinel or replacing it', () => {
    expect(interpretInput(`b${INPUT_SENTINEL}`)).toEqual({ kind: 'type', character: 'b' });
    expect(interpretInput('c')).toEqual({ kind: 'type', character: 'c' });
  });

  it('keeps only the newest character of resent composed text', () => {
    expect(interpretInput(`${INPUT_SENTINEL}OUT`)).toEqual({ kind: 'type', character: 'T' });
  });

  it('treats a removed sentinel as a deletion and an untouched one as nothing', () => {
    expect(interpretInput('')).toEqual({ kind: 'delete' });
    expect(interpretInput(INPUT_SENTINEL)).toBeNull();
  });

  it('ignores a browser deletion that follows a handled Backspace', () => {
    expect(isDuplicateDelete(1000, 1000 - 5)).toBe(true);
    expect(isDuplicateDelete(1000, 1000 - DUPLICATE_DELETE_WINDOW_MS)).toBe(false);
    expect(isDuplicateDelete(1000, -Infinity)).toBe(false);
  });
});
