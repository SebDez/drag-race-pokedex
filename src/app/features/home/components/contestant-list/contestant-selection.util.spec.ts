import { createContestant } from '@app/testing/contestant-fixture';
import { isSameContestantSelection } from './contestant-selection.util';

describe('isSameContestantSelection', () => {
  const queen = createContestant({ dragName: 'Alaska' });
  const other = createContestant({ dragName: 'Jinkx Monsoon' });
  const usS5 = { franchise: "RuPaul's Drag Race", season: '5' };
  const asS2 = { franchise: "RuPaul's Drag Race All Stars", season: '2' };

  it('matches the same queen without season context', () => {
    expect(isSameContestantSelection(queen, undefined, queen)).toBe(true);
    expect(isSameContestantSelection(queen, undefined, other)).toBe(false);
    expect(isSameContestantSelection(null, undefined, queen)).toBe(false);
  });

  it('requires matching season when either side has one', () => {
    expect(isSameContestantSelection(queen, usS5, queen, usS5)).toBe(true);
    expect(isSameContestantSelection(queen, usS5, queen, asS2)).toBe(false);
    expect(isSameContestantSelection(queen, usS5, queen)).toBe(false);
    expect(isSameContestantSelection(queen, undefined, queen, usS5)).toBe(false);
  });
});
