import type { Contestant, Season } from '../models/contestant.model';
import type {
  ContestantsExtractDto,
  QueenDto,
  SeasonDto,
} from '../models/contestant.dto';
import { ageFromDateOfBirth } from './age-from-date-of-birth.util';

function optionalText(value: string | null | undefined): string {
  return value?.trim() ?? '';
}

export function mapSeasonDto(dto: SeasonDto): Season {
  return {
    franchise: dto.franchise,
    season: dto.season,
    rawPlace: dto.rawPlace,
    places: dto.places ?? [],
    mainPlace: dto.mainPlace,
    isWinner: dto.isWinner,
    challengeWins: dto.challengeWins ?? 0,
  };
}

export function mapQueenDto(dto: QueenDto): Contestant {
  const dateOfBirth = optionalText(dto.dateOfBirth);
  return {
    dragName: dto.dragName,
    imageUrl: dto.imageUrl ?? '',
    wikiUrl: dto.wikiUrl ?? '',
    seasons: (dto.seasons ?? []).map(mapSeasonDto),
    firstFranchise: dto.firstFranchise,
    miniPromoImageUrl: dto.promoImageURL ?? '',
    totalChallengeWins: dto.totalChallengeWins ?? 0,
    isWinner: dto.isWinner,
    firstFranchiseCountry: dto.firstFranchiseCountry ?? '',
    dateOfBirth,
    age: ageFromDateOfBirth(dateOfBirth),
    city: optionalText(dto.city),
    ethnicity: optionalText(dto.ethnicity),
    hometown: optionalText(dto.hometown),
    location: optionalText(dto.location),
    birthplace: optionalText(dto.birthplace),
    gender: optionalText(dto.gender),
    pronouns: optionalText(dto.pronouns),
  };
}

export function mapContestantsExtract(dto: ContestantsExtractDto | null | undefined): Contestant[] {
  return (dto?.queens ?? []).map(mapQueenDto);
}
