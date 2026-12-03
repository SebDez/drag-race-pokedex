export const FRANCHISE_COUNTRY_MAP: Record<string, string> = {
  "RuPaul's Drag Race": 'United States',
  "RuPaul's Drag Race All Stars": 'United States',
  'Drag Race Thailand': 'Thailand',
  "RuPaul's Drag Race UK": 'United Kingdom',
  "Canada's Drag Race": 'Canada',
  'Drag Race Holland': 'Netherlands',
  'Drag Race Down Under': 'Australia',
  'Drag Race España': 'Spain',
  'Drag Race Italia': 'Italy',
  "RuPaul's Drag Race UK vs The World": 'United Kingdom',
  'Drag Race France': 'France',
  'Drag Race Philippines': 'Philippines',
  "Canada's Drag Race: Canada vs The World": 'Canada',
  'Drag Race Belgique': 'Belgium',
  'Drag Race Sverige': 'Sweden',
  'Drag Race México': 'Mexico',
  'Drag Race Brasil': 'Brasil',
  'Drag Race Germany': 'Germany',
  'Drag Race España: All Stars': 'Spain',
  "RuPaul's Drag Race Global All Stars": 'United States',
  'Drag Race France All Stars': 'France',
  'Drag Race Philippines: Slaysian Royale': 'Philippines',
  'Drag Race Down Under vs The World': 'Australia',
  'Drag Race México: Latina Royale': 'Mexico',
  "Canada's Drag Race: All Stars": 'Canada',
};

export const FRANCHISE_NAMES = Object.keys(FRANCHISE_COUNTRY_MAP) as string[];

/** Country display name → ISO 3166-1 alpha-2 (for flags). */
export const COUNTRY_ISO_MAP: Record<string, string> = {
  'United States': 'US',
  Thailand: 'TH',
  'United Kingdom': 'GB',
  Canada: 'CA',
  Netherlands: 'NL',
  Australia: 'AU',
  Spain: 'ES',
  Italy: 'IT',
  France: 'FR',
  Philippines: 'PH',
  Belgium: 'BE',
  Sweden: 'SE',
  Mexico: 'MX',
  Brasil: 'BR',
  Germany: 'DE',
};

export function countryToIsoCode(country: string | null | undefined): string | null {
  if (!country) {
    return null;
  }
  return COUNTRY_ISO_MAP[country] ?? null;
}

/**
 * Keep in sync with max `season` in `contestants_extract.json` for each franchise.
 * Prefer `resolveSeasonCount()` at runtime so a stale entry cannot hide new seasons.
 */
export const SEASONS_PER_FRANCHISE: Record<string, number> = {
  "RuPaul's Drag Race": 18,
  "RuPaul's Drag Race All Stars": 11,
  'Drag Race Thailand': 3,
  "RuPaul's Drag Race UK": 8,
  "Canada's Drag Race": 7,
  'Drag Race Holland': 2,
  'Drag Race Down Under': 4,
  'Drag Race España': 6,
  'Drag Race Italia': 3,
  "RuPaul's Drag Race UK vs The World": 3,
  'Drag Race France': 4,
  'Drag Race Philippines': 4,
  "Canada's Drag Race: Canada vs The World": 2,
  'Drag Race Belgique': 2,
  'Drag Race Sverige': 1,
  'Drag Race México': 2,
  'Drag Race Brasil': 2,
  'Drag Race Germany': 1,
  'Drag Race España: All Stars': 1,
  "RuPaul's Drag Race Global All Stars": 1,
  'Drag Race France All Stars': 1,
  'Drag Race Philippines: Slaysian Royale': 1,
  'Drag Race Down Under vs The World': 1,
  'Drag Race México: Latina Royale': 1,
  "Canada's Drag Race: All Stars": 1,
};

type SeasonLike = { franchise: string; season: string };

/** Max season number for a franchise, never below the constant catalog. */
export function resolveSeasonCount(
  franchise: string,
  contestants: readonly { seasons?: readonly SeasonLike[] | null }[] = [],
): number {
  let max = SEASONS_PER_FRANCHISE[franchise] ?? 0;
  for (const contestant of contestants) {
    for (const season of contestant.seasons ?? []) {
      if (season.franchise !== franchise) {
        continue;
      }
      const value = Number(season.season);
      if (Number.isFinite(value)) {
        max = Math.max(max, value);
      }
    }
  }
  return max;
}
