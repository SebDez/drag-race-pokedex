import {
  COUNTRY_ISO_MAP,
  countryToIsoCode,
  resolveSeasonCount,
  SEASONS_PER_FRANCHISE,
} from './franchises.constants';

describe('franchises.constants', () => {
  describe('resolveSeasonCount', () => {
    const franchise = "RuPaul's Drag Race";

    it('returns the catalog constant when no contestants are provided', () => {
      expect(resolveSeasonCount(franchise)).toBe(SEASONS_PER_FRANCHISE[franchise]);
    });

    it('never goes below the catalog constant', () => {
      expect(
        resolveSeasonCount(franchise, [
          { seasons: [{ franchise, season: '3' }] },
        ]),
      ).toBe(SEASONS_PER_FRANCHISE[franchise]);
    });

    it('raises the count when data has a higher season number', () => {
      const catalog = SEASONS_PER_FRANCHISE[franchise] ?? 0;
      expect(
        resolveSeasonCount(franchise, [
          { seasons: [{ franchise, season: String(catalog + 2) }] },
        ]),
      ).toBe(catalog + 2);
    });

    it('ignores seasons from other franchises and non-numeric values', () => {
      expect(
        resolveSeasonCount(franchise, [
          {
            seasons: [
              { franchise: "RuPaul's Drag Race UK", season: '99' },
              { franchise, season: 'TBA' },
            ],
          },
        ]),
      ).toBe(SEASONS_PER_FRANCHISE[franchise]);
    });
  });

  describe('countryToIsoCode', () => {
    it('maps known countries and rejects unknowns', () => {
      expect(countryToIsoCode('France')).toBe('FR');
      expect(countryToIsoCode('Atlantis')).toBeNull();
      expect(countryToIsoCode(null)).toBeNull();
      expect(Object.keys(COUNTRY_ISO_MAP).length).toBeGreaterThan(0);
    });
  });
});
