import { alphabeticalIndexLetter } from './alphabetical-index.util';

describe('alphabeticalIndexLetter', () => {
  it('maps plain Latin initials', () => {
    expect(alphabeticalIndexLetter('Alaska')).toBe('A');
    expect(alphabeticalIndexLetter('  jinkx ')).toBe('J');
  });

  it('strips diacritics from the first letter', () => {
    expect(alphabeticalIndexLetter('Àlex Marteen')).toBe('A');
    expect(alphabeticalIndexLetter('Éclair')).toBe('E');
  });

  it('maps Ø and similar special letters', () => {
    expect(alphabeticalIndexLetter('ØV Cünt')).toBe('O');
    expect(alphabeticalIndexLetter('æther')).toBe('A');
  });

  it('returns null for empty names', () => {
    expect(alphabeticalIndexLetter('')).toBeNull();
    expect(alphabeticalIndexLetter('   ')).toBeNull();
  });
});
