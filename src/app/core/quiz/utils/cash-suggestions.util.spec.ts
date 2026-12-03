import { rankCashSuggestions, resolveCashSubmitValue } from './cash-suggestions.util';

describe('cash-suggestions.util', () => {
  const pool = [
    'Alaska',
    'Alyssa Edwards',
    'Aquaria',
    "A'Keria C. Davenport",
    'Bob the Drag Queen',
    'Bianca Del Rio',
    'Crystal Methyd',
    'Denali',
    'Detox',
    'Ginger Minj',
    'Jinkx Monsoon',
    'Katya',
    'Latrice Royale',
    'Monét X Change',
    'Raja',
    'Sasha Colby',
    'Trixie Mattel',
    'Yvie Oddly',
  ];

  it('pins the correct answer inside the capped result list', () => {
    const ranked = rankCashSuggestions(pool, 'a', ['Trixie Mattel'], 12);
    expect(ranked.length).toBeLessThanOrEqual(12);
    expect(ranked[0]).toBe('Trixie Mattel');
    expect(ranked).toContain('Alaska');
  });

  it('prefers prefix matches after correct answers', () => {
    const ranked = rankCashSuggestions(pool, 'a', ['Raja'], 12);
    expect(ranked[0]).toBe('Raja');
    expect(ranked).toContain('Alaska');
    expect(ranked.indexOf('Alaska')).toBeLessThan(ranked.indexOf('Katya'));
  });

  it('returns empty when draft is blank', () => {
    expect(rankCashSuggestions(pool, '  ', ['Alaska'], 12)).toEqual([]);
  });

  it('resolves exact suggestion casing on submit', () => {
    expect(resolveCashSubmitValue('alaska', ['Alaska', 'Aquaria'])).toBe('Alaska');
  });

  it('allows free-text submit when no suggestion matches exactly', () => {
    expect(resolveCashSubmitValue('Yvie Oddly', pool.filter((n) => n !== 'Yvie Oddly'))).toBe(
      'Yvie Oddly',
    );
  });

  it('rejects empty cash submit', () => {
    expect(resolveCashSubmitValue('   ', pool)).toBeNull();
  });
});
