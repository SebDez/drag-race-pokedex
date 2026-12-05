import { TestBed } from '@angular/core/testing';
import { of, throwError, type Observable } from 'rxjs';
import { vi } from 'vitest';
import { GroupMode } from '@app/core/contestants/constants/group-mode.constants';
import type { ContestantsFetchResult } from '@app/core/contestants/models/fetch-results.model';
import type { ContestantsQuery } from '@app/core/contestants/models/query.model';
import { ContestantsService } from '@app/core/contestants/services/contestant.service';
import { ContestantsViewModelMerger } from '@app/core/contestants/utils/contestants-view-model-merger.util';
import { createContestant } from '@app/testing/contestant-fixture';
import {
  ALL_STAR_CAST_MAX,
  ALL_STAR_CAST_MIN,
  ALL_STAR_TITLE_MAX,
} from '../constants/all-star.constants';
import { AllStarComposerStore } from './all-star-composer.store';

describe('AllStarComposerStore', () => {
  let store: AllStarComposerStore;
  let fetchSpy: ReturnType<
    typeof vi.fn<(query: ContestantsQuery) => Observable<ContestantsFetchResult>>
  >;

  beforeEach(() => {
    fetchSpy = vi.fn<(query: ContestantsQuery) => Observable<ContestantsFetchResult>>();
    fetchSpy.mockReturnValue(
      of({
        viewModel: { mode: GroupMode.All, list: [], sections: null },
        totalFiltered: 0,
        totalUniqueFiltered: 0,
      }),
    );

    TestBed.configureTestingModule({
      providers: [
        AllStarComposerStore,
        ContestantsViewModelMerger,
        {
          provide: ContestantsService,
          useValue: { fetchContestants: fetchSpy },
        },
      ],
    });
    store = TestBed.inject(AllStarComposerStore);
  });

  it('toggles queens without duplicates and respects max', () => {
    const queens = Array.from({ length: ALL_STAR_CAST_MAX + 1 }, (_, i) =>
      createContestant({
        dragName: `Queen ${i}`,
        wikiUrl: `https://wiki.example.com/q${i}`,
      }),
    );

    for (const q of queens) {
      store.toggleContestant(q);
    }

    expect(store.castCount()).toBe(ALL_STAR_CAST_MAX);
    expect(store.isCastFull()).toBe(true);

    store.toggleContestant(queens[0]);
    expect(store.castCount()).toBe(ALL_STAR_CAST_MAX - 1);
    expect(store.castKeys().has(queens[0].wikiUrl)).toBe(false);
  });

  it('marks cast ready only from min to max', () => {
    expect(store.isCastReady()).toBe(false);

    for (let i = 0; i < ALL_STAR_CAST_MIN - 1; i++) {
      store.toggleContestant(
        createContestant({
          dragName: `Q${i}`,
          wikiUrl: `https://wiki.example.com/ready${i}`,
        }),
      );
    }
    expect(store.isCastReady()).toBe(false);
    expect(store.queensNeeded()).toBe(1);

    store.toggleContestant(
      createContestant({
        dragName: 'Q-min',
        wikiUrl: 'https://wiki.example.com/ready-min',
      }),
    );
    expect(store.isCastReady()).toBe(true);
    expect(store.queensNeeded()).toBe(0);
  });

  it('caps season title length', () => {
    store.setSeasonTitle('x'.repeat(ALL_STAR_TITLE_MAX + 20));
    expect(store.seasonTitle().length).toBe(ALL_STAR_TITLE_MAX);
  });

  it('starts with an empty season title (i18n fallback in UI)', () => {
    expect(store.seasonTitle()).toBe('');
    expect(store.displayTitle()).toBe('');
  });

  it('clearCast empties the selection', () => {
    store.toggleContestant(
      createContestant({ dragName: 'A', wikiUrl: 'https://wiki.example.com/a' }),
    );
    store.clearCast();
    expect(store.castCount()).toBe(0);
  });

  it('randomizeCast fills from the loaded pool', () => {
    const pool = Array.from({ length: ALL_STAR_CAST_MIN + 2 }, (_, i) =>
      createContestant({
        dragName: `Pool ${i}`,
        wikiUrl: `https://wiki.example.com/pool${i}`,
      }),
    );
    fetchSpy.mockReturnValue(
      of({
        viewModel: { mode: GroupMode.All, list: pool, sections: null },
        totalFiltered: pool.length,
        totalUniqueFiltered: pool.length,
      }),
    );

    store.loadContestants();
    expect(store.canRandomize()).toBe(true);
    expect(store.randomizeCast()).toBe(true);
    expect(store.castCount()).toBeGreaterThanOrEqual(ALL_STAR_CAST_MIN);
    expect(store.castCount()).toBeLessThanOrEqual(ALL_STAR_CAST_MAX);
    expect(store.isCastReady()).toBe(true);
  });

  it('randomizeCast returns false when the pool is too small', () => {
    expect(store.canRandomize()).toBe(false);
    expect(store.randomizeCast()).toBe(false);
  });

  it('sets loadMoreError and clears it on retry success', () => {
    const first = createContestant({
      dragName: 'First',
      wikiUrl: 'https://wiki.example.com/first',
    });
    fetchSpy
      .mockReturnValueOnce(
        of({
          viewModel: { mode: GroupMode.All, list: [first], sections: null },
          totalFiltered: 40,
          totalUniqueFiltered: 40,
        }),
      )
      .mockReturnValueOnce(throwError(() => new Error('network')))
      .mockReturnValueOnce(
        of({
          viewModel: {
            mode: GroupMode.All,
            list: [
              createContestant({
                dragName: 'Second',
                wikiUrl: 'https://wiki.example.com/second',
              }),
            ],
            sections: null,
          },
          totalFiltered: 40,
          totalUniqueFiltered: 40,
        }),
      );

    store.loadContestants();
    expect(store.hasMore()).toBe(true);

    store.loadMore();
    expect(store.loadMoreError()).toBe('errors.loadMoreFailed');

    store.loadMore();
    expect(store.loadMoreError()).toBeNull();
    expect(store.viewModel().list?.length).toBe(2);
  });
});
