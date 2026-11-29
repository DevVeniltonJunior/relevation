import { normalizeAnswer, normalizeCharacter } from './normalize';

describe('normalizeAnswer', () => {
  it.each([
    ['FÓRMULA 1', 'FORMULA1'],
    ['THE WITCHER 3', 'THEWITCHER3'],
    ['CIVIC TYPE R 1998', 'CIVICTYPER1998'],
    ['TÉCNICA DE ENFERMAGEM', 'TECNICADEENFERMAGEM'],
    ['FRICASSÊ DE FRANGO', 'FRICASSEDEFRANGO'],
    ['FAMÍLIA', 'FAMILIA'],
    ['MARÇO', 'MARCO'],
    ['CORDÃO UMBILICAL', 'CORDAOUMBILICAL'],
    ['CHAMOU A VOVÓ', 'CHAMOUAVOVO'],
  ])('normalizes %s to %s', (input, expected) => {
    expect(normalizeAnswer(input)).toBe(expected);
  });

  it('ignores casing, hyphens and punctuation but keeps digits', () => {
    expect(normalizeAnswer('  guarda-chuva, nº 42! ')).toBe('GUARDACHUVAN42');
  });
});

describe('normalizeCharacter', () => {
  it('accepts letters, accented letters and digits', () => {
    expect(normalizeCharacter('a')).toBe('A');
    expect(normalizeCharacter('ç')).toBe('C');
    expect(normalizeCharacter('Ã')).toBe('A');
    expect(normalizeCharacter('7')).toBe('7');
  });

  it('rejects characters that cannot fill a cell', () => {
    expect(normalizeCharacter(' ')).toBeNull();
    expect(normalizeCharacter('-')).toBeNull();
    expect(normalizeCharacter('ab')).toBeNull();
    expect(normalizeCharacter('')).toBeNull();
  });
});
