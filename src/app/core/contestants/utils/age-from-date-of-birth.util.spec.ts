import { describe, expect, it } from 'vitest';
import { ageFromDateOfBirth } from './age-from-date-of-birth.util';

describe('ageFromDateOfBirth', () => {
  const now = new Date(2026, 10, 2); // 2 Nov 2026

  it('returns null for missing or invalid values', () => {
    expect(ageFromDateOfBirth(undefined, now)).toBeNull();
    expect(ageFromDateOfBirth(null, now)).toBeNull();
    expect(ageFromDateOfBirth('', now)).toBeNull();
    expect(ageFromDateOfBirth('1981/03/20', now)).toBeNull();
    expect(ageFromDateOfBirth('1981-02-31', now)).toBeNull();
  });

  it('computes age before and after birthday', () => {
    expect(ageFromDateOfBirth('1981-03-20', now)).toBe(45);
    expect(ageFromDateOfBirth('1981-11-02', now)).toBe(45);
    expect(ageFromDateOfBirth('1981-11-03', now)).toBe(44);
  });
});
