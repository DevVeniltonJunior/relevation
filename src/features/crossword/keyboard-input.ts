/**
 * The board is driven by one hidden text input. Mobile keyboards cannot report
 * a deletion on an empty field, so the input always holds this invisible
 * character and is reset to it after every change.
 */
export const INPUT_SENTINEL = '​';

/**
 * A Backspace handled on keydown can still be followed by the browser's own
 * deletion (Android keyboards may ignore `preventDefault`). Deletions this soon
 * after a handled Backspace belong to the same key press and are ignored.
 */
export const DUPLICATE_DELETE_WINDOW_MS = 100;

export type InputAction = { kind: 'type'; character: string } | { kind: 'delete' } | null;

/**
 * What a change of the hidden input's value means.
 *
 * Text is added after (or instead of) the sentinel: only the last character
 * counts, so keyboards that resend their composed text never type a character
 * twice. A value without any text means the sentinel was deleted.
 */
export function interpretInput(value: string): InputAction {
  const typed = [...value.replaceAll(INPUT_SENTINEL, '')];
  if (typed.length > 0) return { kind: 'type', character: typed.at(-1)! };
  return value === INPUT_SENTINEL ? null : { kind: 'delete' };
}

export function isDuplicateDelete(now: number, lastHandledDelete: number): boolean {
  return now - lastHandledDelete < DUPLICATE_DELETE_WINDOW_MS;
}
