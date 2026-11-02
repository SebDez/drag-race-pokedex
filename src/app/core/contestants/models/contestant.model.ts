export interface Season {
  franchise: string;
  season: string;
  rawPlace: string;
  places: number[];
  mainPlace: number;
  isWinner: boolean;
  challengeWins: number;
}

export interface Contestant {
  dragName: string;
  imageUrl: string;
  wikiUrl: string;
  seasons: Season[];
  firstFranchise: string;
  miniPromoImageUrl: string;
  totalChallengeWins: number;
  isWinner: boolean;
  firstFranchiseCountry: string;
  /** Current age derived from `dateOfBirth`; null when unknown. */
  age: number | null;
  dateOfBirth: string;
  city: string;
  ethnicity: string;
  hometown: string;
  location: string;
  birthplace: string;
  gender: string;
  pronouns: string;
}
