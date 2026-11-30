import { BABY_NAMES, parseBabyGender } from './environment';

describe('parseBabyGender', () => {
  it('accepts the supported values', () => {
    expect(parseBabyGender('unknown')).toBe('unknown');
    expect(parseBabyGender('boy')).toBe('boy');
    expect(parseBabyGender('girl')).toBe('girl');
  });

  it('tolerates surrounding whitespace and casing', () => {
    expect(parseBabyGender(' Girl ')).toBe('girl');
    expect(parseBabyGender('BOY')).toBe('boy');
  });

  it.each([undefined, null, '', 'menino', 'menina', 'b', 'boys', 42, true, {}])(
    'falls back to unknown for %p',
    (value) => {
      expect(parseBabyGender(value)).toBe('unknown');
    },
  );
});

describe('BABY_NAMES', () => {
  it('names the baby for each revealed gender only', () => {
    expect(BABY_NAMES).toEqual({ boy: 'Eduardo', girl: 'Isabela' });
  });
});
