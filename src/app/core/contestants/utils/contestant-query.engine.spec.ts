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
    expect(result.viewModel.mode).toBe(GroupMode.All);
    expect(result.viewModel.list?.[0]?.dragName).toBe('Jinkx Monsoon');
  });
});
