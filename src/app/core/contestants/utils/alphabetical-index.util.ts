const SPECIAL_FIRST_LETTERS: Record<string, string> = {
  Ø: 'O',
  ø: 'O',
  Ð: 'D',
  ð: 'D',
  Þ: 'T',
  þ: 'T',
  Æ: 'A',
  æ: 'A',
  Œ: 'O',
  œ: 'O',
  Ł: 'L',
  ł: 'L',
};

/** A–Z bucket for alphabetical grouping (accents / Ø map to Latin letters). */
export function alphabeticalIndexLetter(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return null;
  }

  const first = trimmed[0] ?? '';
  const special = SPECIAL_FIRST_LETTERS[first];
  if (special) {
    return special;
  }

  const base = first
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase();

  if (/^[A-Z]$/.test(base)) {
    return base;
  }

  const stripped = trimmed
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase();
  const match = stripped.match(/[A-Z]/);
  return match?.[0] ?? null;
}

export const ALPHABET_INDEX_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
