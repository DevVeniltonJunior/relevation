/**
 * Board representation of a character or answer: uppercase A–Z and 0–9 only.
 * Accents are stripped (Ç → C, Ã → A) and anything else is dropped.
 */
export function normalizeAnswer(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

/** Normalizes a single typed character, returning null when it cannot be placed in a cell. */
export function normalizeCharacter(value: string): string | null {
  const normalized = normalizeAnswer(value);
  return normalized.length === 1 ? normalized : null;
}
