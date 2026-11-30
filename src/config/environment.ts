export type BabyGender = 'unknown' | 'boy' | 'girl';

/**
 * Anything other than an explicit "boy" or "girl" falls back to "unknown",
 * so a missing or mistyped variable can never trigger an accidental reveal.
 */
export function parseBabyGender(raw: unknown): BabyGender {
  if (typeof raw !== 'string') return 'unknown';
  const value = raw.trim().toLowerCase();
  return value === 'boy' || value === 'girl' ? value : 'unknown';
}

export const babyGender: BabyGender = parseBabyGender(import.meta.env.VITE_BABY_GENDER);

export type RevealedGender = Exclude<BabyGender, 'unknown'>;

/**
 * Derived from the gender, never configured separately. Both names ship in
 * the bundle (as both announcements do), so it does not tell them apart;
 * they are only rendered by the final reveal.
 */
export const BABY_NAMES: Record<RevealedGender, string> = {
  boy: 'Eduardo',
  girl: 'Isabela',
};
