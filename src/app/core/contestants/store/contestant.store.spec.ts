import { TestBed } from '@angular/core/testing';
import { of, throwError, type Observable } from 'rxjs';
import { vi } from 'vitest';
import { GroupMode } from '@app/core/contestants/constants/group-mode.constants';
import { SortMode } from '@app/core/contestants/constants/sort-mode.constants';
import type { ContestantsFetchResult } from '../models/fetch-results.model';
import type { ContestantsQuery } from '../models/query.model';
import { ContestantsService } from '../services/contestant.service';
import { ContestantsViewModelMerger } from '../utils/contestants-view-model-merger.util';
import { ContestantsStore } from './contestant.store';
import { createContestant } from '@app/testing/contestant-fixture';

describe('ContestantsStore', () => {
  let store: ContestantsStore;
  let fetchSpy: ReturnType<
    typeof vi.fn<(query: ContestantsQuery) => Observable<ContestantsFetchResult>>
  >;

  beforeEach(() => {
    fetchSpy = vi.fn<(query: ContestantsQuery) => Observable<ContestantsFetchResult>>();

    TestBed.configureTestingModule({
      providers: [
        ContestantsStore,
        {
          provide: ContestantsService,
          useValue: {
            fetchContestants: (query: ContestantsQuery) => fetchSpy(query),
          },
        },
        ContestantsViewModelMerger,
      ],
    });

    store = TestBed.inject(ContestantsStore);
  });

  it('sets loadMoreError without wiping the list when pagination fails', () => {
    const firstPage: ContestantsFetchResult = {
      viewModel: {
        mode: GroupMode.All,
        list: [createContestant({ dragName: 'Alaska' })],
        sections: null,
      },
      totalFiltered: 48,
      totalUniqueFiltered: 48,
    };

    fetchSpy.mockReturnValueOnce(of(firstPage));
    store.loadContestants();

    expect(store.error()).toBeNull();
    expect(store.viewModel().list?.length).toBe(1);
    expect(store.hasMore()).toBe(true);

    fetchSpy.mockReturnValueOnce(throwError(() => new Error('network')));
    store.loadMore();

    expect(store.loadMoreError()).toBe('errors.loadMoreFailed');
    expect(store.loadingMore()).toBe(false);
    expect(store.viewModel().list?.length).toBe(1);
    expect(store.error()).toBeNull();
  });

  it('clears loadMoreError on a successful reload', () => {
    fetchSpy
      .mockReturnValueOnce(
        of({
          viewModel: {
            mode: GroupMode.All,
            list: [createContestant({ dragName: 'Alaska' })],
            sections: null,
          },
          totalFiltered: 48,
          totalUniqueFiltered: 48,
        }),
      )
      .mockReturnValueOnce(throwError(() => new Error('network')))
      .mockReturnValueOnce(
        of({
          viewModel: {
            mode: GroupMode.All,
            list: [createContestant({ dragName: 'Jinkx' })],
            sections: null,
          },
          totalFiltered: 1,
          totalUniqueFiltered: 1,
        }),
      );

    store.loadContestants();
    store.loadMore();
    expect(store.loadMoreError()).toBe('errors.loadMoreFailed');

    store.setSortMode(SortMode.DragNameAsc);

    expect(store.loadMoreError()).toBeNull();
    expect(store.viewModel().list?.[0]?.dragName).toBe('Jinkx');
  });
});
