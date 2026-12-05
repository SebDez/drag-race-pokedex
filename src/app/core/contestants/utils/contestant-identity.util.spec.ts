import { createContestant } from '@app/testing/contestant-fixture';
import { contestantIdentityKey } from './contestant-identity.util';

describe('contestantIdentityKey', () => {
  it('prefers wikiUrl when present', () => {
    const c = createContestant({
      wikiUrl: 'https://wiki.example.com/BeBe',
      dragName: 'BeBe Zahara Benet',
    });
    expect(contestantIdentityKey(c)).toBe('https://wiki.example.com/BeBe');
  });

  it('falls back to normalized drag name', () => {
    const c = createContestant({ wikiUrl: '  ', dragName: '  Raja  ' });
    expect(contestantIdentityKey(c)).toBe('raja');
  });
});
