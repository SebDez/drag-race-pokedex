import { createContestant } from '@app/testing/contestant-fixture';
import {
  buildCompletedSeasonKeys,
  dropIncompleteSeasonFilterKeys,
  hasCompletedSeasonAppearance,
  isCompletedSeason,
} from './completed-seasons.util';

describe('completed-seasons.util', () => {
  const uk = "RuPaul's Drag Race UK";
  const completedQueen = createContestant({
    dragName: 'Danny Beard',
    seasons: [
      {
        franchise: uk,
        season: '7',
        rawPlace: '1st',
        places: [1],
        mainPlace: 1,
        isWinner: true,
        challengeWins: 2,
      },
    ],
  });
  const ongoingOnly = createContestant({
    dragName: 'Flesh',
    isWinner: false,
    seasons: [
      {
        franchise: uk,
        season: '8',
        rawPlace: 'TBA',
        places: [],
        mainPlace: 0,
        isWinner: false,
        challengeWins: 0,
      },
    ],
  });

  it('builds completed season keys from winners', () => {
    const keys = buildCompletedSeasonKeys([completedQueen, ongoingOnly]);
    expect(isCompletedSeason(keys, uk, 7)).toBe(true);
    expect(isCompletedSeason(keys, uk, 8)).toBe(false);
  });

  it('detects queens with only unfinished seasons', () => {
    const keys = buildCompletedSeasonKeys([completedQueen, ongoingOnly]);
    expect(hasCompletedSeasonAppearance(completedQueen, keys)).toBe(true);
    expect(hasCompletedSeasonAppearance(ongoingOnly, keys)).toBe(false);
  });

  it('drops unfinished season filter keys', () => {
    const keys = buildCompletedSeasonKeys([completedQueen, ongoingOnly]);
    expect(
      dropIncompleteSeasonFilterKeys(
        [`season::${uk}::7`, `season::${uk}::8`, `franchise::${uk}`],
        keys,
      ),
    ).toEqual([`season::${uk}::7`, `franchise::${uk}`]);
  });
});
