import { describe, expect, it } from 'vitest';
import type { ContestantsExtractDto, QueenDto } from '../models/contestant.dto';
import { ageFromDateOfBirth } from './age-from-date-of-birth.util';
import { mapContestantsExtract, mapQueenDto } from './contestant.mapper';

function makeQueen(overrides: Partial<QueenDto> = {}): QueenDto {
  return {
    id: 'test-queen',
    dragName: 'Test Queen',
    imageUrl: 'https://example.com/img.jpg',
    wikiUrl: 'https://wiki.example.com/Test_Queen',
    seasons: [
      {
        franchise: "RuPaul's Drag Race",
        season: '1',
        rawPlace: '1st',
        places: [1],
        mainPlace: 1,
        isWinner: true,
        challengeWins: 2,
      },
    ],
    firstFranchise: "RuPaul's Drag Race",
    promoImageURL: 'https://example.com/promo.jpg',
    totalChallengeWins: 2,
    isWinner: true,
    firstFranchiseCountry: 'United States',
    ...overrides,
  };
}

describe('contestant.mapper', () => {
  it('maps promoImageURL to miniPromoImageUrl', () => {
    const contestant = mapQueenDto(makeQueen({ promoImageURL: 'https://promo.jpg' }));
    expect(contestant.miniPromoImageUrl).toBe('https://promo.jpg');
  });

  it('maps bio fields and derives age from dateOfBirth', () => {
    const contestant = mapQueenDto(
      makeQueen({
        dateOfBirth: '1981-03-20',
        age: 28,
        city: 'Minneapolis, MN',
        ethnicity: 'Cameroonian',
        hometown: 'Yaoundé, Cameroon',
        location: 'Minneapolis, MN, USA',
        birthplace: 'Douala, Cameroon',
        gender: 'Male',
        pronouns: 'Any',
      }),
    );

    expect(contestant.dateOfBirth).toBe('1981-03-20');
    expect(contestant.age).toBe(ageFromDateOfBirth('1981-03-20'));
    expect(contestant.city).toBe('Minneapolis, MN');
    expect(contestant.ethnicity).toBe('Cameroonian');
    expect(contestant.hometown).toBe('Yaoundé, Cameroon');
    expect(contestant.location).toBe('Minneapolis, MN, USA');
    expect(contestant.birthplace).toBe('Douala, Cameroon');
    expect(contestant.gender).toBe('Male');
    expect(contestant.pronouns).toBe('Any');
  });

  it('defaults missing bio fields to empty / null age', () => {
    const contestant = mapQueenDto(makeQueen());
    expect(contestant.dateOfBirth).toBe('');
    expect(contestant.age).toBeNull();
    expect(contestant.city).toBe('');
    expect(contestant.ethnicity).toBe('');
    expect(contestant.hometown).toBe('');
    expect(contestant.location).toBe('');
    expect(contestant.birthplace).toBe('');
    expect(contestant.gender).toBe('');
    expect(contestant.pronouns).toBe('');
  });

  it('coerces null challenge wins to 0', () => {
    const contestant = mapQueenDto(
      makeQueen({
        totalChallengeWins: null,
        seasons: [
          {
            franchise: "RuPaul's Drag Race",
            season: '1',
            rawPlace: '5th',
            places: [5],
            mainPlace: 5,
            isWinner: false,
            challengeWins: null,
          },
        ],
      }),
    );
    expect(contestant.totalChallengeWins).toBe(0);
    expect(contestant.seasons[0].challengeWins).toBe(0);
  });

  it('maps extract queens list and ignores empty payload', () => {
    const extract: ContestantsExtractDto = {
      meta: {
        version: '3.0.0',
        generatedAt: '2026-10-30T00:00:00.000Z',
        source: 'https://example.com',
        queensCount: 1,
        lastUpdate: {
          seasonsProcessed: 1,
          seasonsEmpty: 0,
          seasonsFailed: 0,
          queensAdded: 1,
          queensFailed: 0,
          franchises: [{ franchise: "RuPaul's Drag Race", seasonCount: 1 }],
        },
      },
      queens: [makeQueen({ dragName: 'Mapped' })],
    };

    expect(mapContestantsExtract(extract)).toHaveLength(1);
    expect(mapContestantsExtract(extract)[0].dragName).toBe('Mapped');
    expect(mapContestantsExtract(null)).toEqual([]);
    expect(mapContestantsExtract(undefined)).toEqual([]);
  });
});
