import { GroupMode } from '../constants/group-mode.constants';
import { SortMode } from '../constants/sort-mode.constants';
import { DEFAULT_CONTESTANT_FILTERS } from '../models/contestant-view.model';
import { ContestantQueryEngine } from './contestant-query.engine';
import { createContestant } from '@app/testing/contestant-fixture';

describe('ContestantQueryEngine', () => {
  const engine = new ContestantQueryEngine();

  const jinkx = createContestant({
    dragName: 'Jinkx Monsoon',
    firstFranchise: "RuPaul's Drag Race",
    seasons: [
      {
        franchise: "RuPaul's Drag Race",
        season: '5',
        rawPlace: '1st',
        places: [1],
        mainPlace: 1,
        isWinner: true,
        challengeWins: 2,
      },
      {
        franchise: "RuPaul's Drag Race All Stars",
        season: '7',
        rawPlace: '1st',
        places: [1],
        mainPlace: 1,
        isWinner: true,
        challengeWins: 3,
      },
    ],
  });

  it('matches franchise filters across all season appearances', () => {
    const filtered = engine.applyFilters([jinkx], {
      ...DEFAULT_CONTESTANT_FILTERS,
      franchiseSeasonKeys: ["franchise::RuPaul's Drag Race All Stars"],
    });

    expect(filtered).toEqual([jinkx]);
  });

  it('still matches firstFranchise when seasons are empty', () => {
    const queen = createContestant({
      dragName: 'Mystery',
      firstFranchise: 'Drag Race France',
      seasons: [],
    });

    const filtered = engine.applyFilters([queen], {
      ...DEFAULT_CONTESTANT_FILTERS,
      franchiseSeasonKeys: ['franchise::Drag Race France'],
    });

    expect(filtered).toEqual([queen]);
  });

  it('builds an All-mode page result', () => {
    const result = engine.buildResult([jinkx], {
      filters: DEFAULT_CONTESTANT_FILTERS,
      sortMode: SortMode.DragNameAsc,
      groupMode: GroupMode.All,
      page: 1,
      pageSize: 24,
    });

    expect(result.totalFiltered).toBe(1);
    expect(result.totalUniqueFiltered).toBe(1);
    expect(result.viewModel.mode).toBe(GroupMode.All);
    expect(result.viewModel.list?.[0]?.dragName).toBe('Jinkx Monsoon');
  });

  it('drops franchise::* when season::* for the same franchise is present', () => {
    const keys = engine.normalizeFranchiseSeasonKeys([
      'franchise::Drag Race France',
      'season::Drag Race France::4',
      "franchise::RuPaul's Drag Race UK",
    ]);

    expect(keys).toEqual(['season::Drag Race France::4', "franchise::RuPaul's Drag Race UK"]);
  });

  it('narrows to the selected season instead of the whole franchise', () => {
    const franceS4 = createContestant({
      dragName: 'Misty Phoenix',
      firstFranchise: 'Drag Race France',
      isWinner: false,
      seasons: [
        {
          franchise: 'Drag Race France',
          season: '4',
          rawPlace: 'TBA',
          places: [],
          mainPlace: 0,
          isWinner: false,
          challengeWins: 0,
        },
      ],
    });
    const franceS1 = createContestant({
      dragName: 'Paloma',
      firstFranchise: 'Drag Race France',
      isWinner: true,
      seasons: [
        {
          franchise: 'Drag Race France',
          season: '1',
          rawPlace: '1st',
          places: [1],
          mainPlace: 1,
          isWinner: true,
          challengeWins: 2,
        },
      ],
    });

    const filtered = engine.applyFilters([franceS4, franceS1], {
      ...DEFAULT_CONTESTANT_FILTERS,
      franchiseSeasonKeys: ['franchise::Drag Race France', 'season::Drag Race France::4'],
    });

    expect(filtered.map((c) => c.dragName)).toEqual(['Misty Phoenix']);
  });

  it('reports unique count separately from season appearances', () => {
    const result = engine.buildResult([jinkx], {
      filters: DEFAULT_CONTESTANT_FILTERS,
      sortMode: SortMode.DragNameAsc,
      groupMode: GroupMode.Seasons,
      page: 1,
      pageSize: 24,
    });

    expect(result.totalUniqueFiltered).toBe(1);
    expect(result.totalFiltered).toBeGreaterThanOrEqual(2);
  });

  it('hides queens and seasons that have no winner when hideIncompleteSeasons is on', () => {
    const uk = "RuPaul's Drag Race UK";
    const finished = createContestant({
      dragName: 'Danny Beard',
      firstFranchise: uk,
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
    const ongoing = createContestant({
      dragName: 'Flesh',
      firstFranchise: uk,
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

    const filtered = engine.applyFilters([finished, ongoing], {
      ...DEFAULT_CONTESTANT_FILTERS,
      hideIncompleteSeasons: true,
    });
    expect(filtered.map((c) => c.dragName)).toEqual(['Danny Beard']);

    const seasonsResult = engine.buildResult([finished, ongoing], {
      filters: { ...DEFAULT_CONTESTANT_FILTERS, hideIncompleteSeasons: true },
      sortMode: SortMode.DragNameAsc,
      groupMode: GroupMode.Seasons,
      page: 1,
      pageSize: 50,
    });
    const keys = seasonsResult.viewModel.sections?.map((s) => s.key) ?? [];
    expect(keys).toContain(`${uk} (S7)`);
    expect(keys).not.toContain(`${uk} (S8)`);
  });

  it('lists multi-crown winners under each franchise they won', () => {
    const us = "RuPaul's Drag Race";
    const as = "RuPaul's Drag Race All Stars";
    const multi = createContestant({
      dragName: 'Alaska',
      wikiUrl: 'https://wiki.example.com/Alaska',
      firstFranchise: us,
      isWinner: true,
      seasons: [
        {
          franchise: us,
          season: '5',
          rawPlace: '2nd',
          places: [2],
          mainPlace: 2,
          isWinner: false,
          challengeWins: 2,
        },
        {
          franchise: as,
          season: '2',
          rawPlace: '1st',
          places: [1],
          mainPlace: 1,
          isWinner: true,
          challengeWins: 3,
        },
      ],
    });
    // Dual crown: also won the original franchise in another season.
    multi.seasons.push({
      franchise: us,
      season: '6',
      rawPlace: '1st',
      places: [1],
      mainPlace: 1,
      isWinner: true,
      challengeWins: 1,
    });
    const usOnly = createContestant({
      dragName: 'Jinkx',
      wikiUrl: 'https://wiki.example.com/Jinkx',
      firstFranchise: us,
      isWinner: true,
      seasons: [
        {
          franchise: us,
          season: '5',
          rawPlace: '1st',
          places: [1],
          mainPlace: 1,
          isWinner: true,
          challengeWins: 2,
        },
      ],
    });

    const result = engine.buildResult([multi, usOnly], {
      filters: { ...DEFAULT_CONTESTANT_FILTERS, winnersOnly: true },
      sortMode: SortMode.DragNameAsc,
      groupMode: GroupMode.Franchise,
      page: 1,
      pageSize: 50,
    });

    const sections = result.viewModel.sections ?? [];
    const byKey = new Map(sections.map((s) => [s.key, s.contestants.map((c) => c.dragName)]));
    expect(byKey.get(us)?.sort()).toEqual(['Alaska', 'Jinkx']);
    expect(byKey.get(as)).toEqual(['Alaska']);
  });
});
