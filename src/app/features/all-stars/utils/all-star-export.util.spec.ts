import { buildDrqExportFilename, slugifyFilenamePart } from './all-star-export.util';

describe('slugifyFilenamePart', () => {
  it('slugifies titles for filenames', () => {
    expect(slugifyFilenamePart('All Stars: Legends!!')).toBe('All_Stars_Legends');
  });

  it('strips accents', () => {
    expect(slugifyFilenamePart("Saison d'été")).toBe('Saison_d_ete');
  });

  it('falls back when empty', () => {
    expect(slugifyFilenamePart('   ')).toBe('cast');
  });
});

describe('buildDrqExportFilename', () => {
  it('prefixes with DRQ_', () => {
    expect(buildDrqExportFilename('My Cast')).toBe('DRQ_My_Cast.png');
  });
});
