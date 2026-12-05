export const ALL_STAR_CAST_MIN = 6;
export const ALL_STAR_CAST_MAX = 10;
export const ALL_STAR_TITLE_MAX = 40;
export const ALL_STAR_EXPORT_SIZE = 1080;

/** i18n keys under `allStars.titleIdeas.*` — random season title pool. */
export const ALL_STAR_TITLE_IDEA_KEYS = [
  'winners',
  'rudemption',
  'assassins',
  'nerve',
  'royalty',
  'snatch',
  'hall',
  'slay',
] as const;

export type AllStarTitleIdeaKey = (typeof ALL_STAR_TITLE_IDEA_KEYS)[number];
