import { Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import { EMPTY, Subject, Subscription } from 'rxjs';
import { catchError, exhaustMap, finalize, takeUntil, tap } from 'rxjs/operators';
import {
  GroupMode,
  type ContestantGroupMode,
} from '@app/core/contestants/constants/group-mode.constants';
import {
  SortMode,
  type ContestantSortMode,
} from '@app/core/contestants/constants/sort-mode.constants';
import type { ContestantsFetchResult } from '@app/core/contestants/models/fetch-results.model';
import {
  DEFAULT_CONTESTANT_FILTERS,
  type ContestantsViewModel,
} from '@app/core/contestants/models/contestant-view.model';
import type { Contestant } from '@app/core/contestants/models/contestant.model';
import type { ContestantFilters } from '@app/core/contestants/models/query.model';
import { ContestantsService } from '@app/core/contestants/services/contestant.service';
import { contestantIdentityKey } from '@app/core/contestants/utils/contestant-identity.util';
import { ContestantsViewModelMerger } from '@app/core/contestants/utils/contestants-view-model-merger.util';
import {
  ALL_STAR_CAST_MAX,
  ALL_STAR_CAST_MIN,
  ALL_STAR_TITLE_MAX,
} from '../constants/all-star.constants';

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 24;

const emptyViewModel: ContestantsViewModel = {
  mode: GroupMode.All,
  list: [],
  sections: null,
};

type BrowserState = {
  viewModel: ContestantsViewModel;
  groupMode: ContestantGroupMode;
  sortMode: ContestantSortMode;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  loadMoreError: string | null;
  filters: ContestantFilters;
  pageSize: number;
  lastFetchedPage: number;
  totalFiltered: number;
  totalUniqueFiltered: number;
};

@Injectable()
export class AllStarComposerStore implements OnDestroy {
  private readonly contestantsService = inject(ContestantsService);
  private readonly viewModelMerger = inject(ContestantsViewModelMerger);

  private loadSub: Subscription | null = null;
  private readonly loadMoreRequests = new Subject<void>();
  private readonly cancelPendingLoadMore = new Subject<void>();
  private loadMorePipelineSub: Subscription | null = null;

  private readonly browser = signal<BrowserState>({
    viewModel: emptyViewModel,
    groupMode: GroupMode.All,
    sortMode: SortMode.DragNameAsc,
    loading: false,
    loadingMore: false,
    error: null,
    loadMoreError: null,
    filters: DEFAULT_CONTESTANT_FILTERS,
    pageSize: DEFAULT_PAGE_SIZE,
    lastFetchedPage: 0,
    totalFiltered: 0,
    totalUniqueFiltered: 0,
  });

  private readonly castSignal = signal<Contestant[]>([]);
  /** Empty until the user types or picks an idea — preview falls back to i18n default. */
  private readonly titleSignal = signal('');

  readonly viewModel = computed(() => this.browser().viewModel);
  readonly groupMode = computed(() => this.browser().groupMode);
  readonly sortMode = computed(() => this.browser().sortMode);
  readonly filters = computed(() => this.browser().filters);
  readonly loading = computed(() => this.browser().loading);
  readonly loadingMore = computed(() => this.browser().loadingMore);
  readonly error = computed(() => this.browser().error);
  readonly loadMoreError = computed(() => this.browser().loadMoreError);
  readonly filteredCount = computed(() => this.browser().totalUniqueFiltered);

  readonly hasMore = computed(() => {
    const s = this.browser();
    if (s.loading || s.loadingMore || s.totalFiltered <= 0) {
      return false;
    }
    return s.lastFetchedPage * s.pageSize < s.totalFiltered;
  });

  readonly cast = computed(() => this.castSignal());
  readonly castCount = computed(() => this.castSignal().length);
  readonly castKeys = computed((): ReadonlySet<string> => {
    const keys = new Set<string>();
    for (const c of this.castSignal()) {
      keys.add(contestantIdentityKey(c));
    }
    return keys;
  });
  readonly isCastFull = computed(() => this.castCount() >= ALL_STAR_CAST_MAX);
  readonly isCastReady = computed(() => {
    const n = this.castCount();
    return n >= ALL_STAR_CAST_MIN && n <= ALL_STAR_CAST_MAX;
  });
  readonly queensNeeded = computed(() => Math.max(0, ALL_STAR_CAST_MIN - this.castCount()));
  readonly canRandomize = computed(() => this.uniquePool().length >= ALL_STAR_CAST_MIN);

  readonly seasonTitle = computed(() => this.titleSignal());
  readonly displayTitle = computed(() => {
    const t = this.titleSignal().trim();
    return t.length > 0 ? t : '';
  });

  constructor() {
    this.initializeLoadMorePipeline();
  }

  setSeasonTitle(raw: string): void {
    const next = raw.slice(0, ALL_STAR_TITLE_MAX);
    this.titleSignal.set(next);
  }

  toggleContestant(contestant: Contestant): void {
    const key = contestantIdentityKey(contestant);
    const current = this.castSignal();
    const index = current.findIndex((c) => contestantIdentityKey(c) === key);
    if (index >= 0) {
      this.castSignal.set(current.filter((_, i) => i !== index));
      return;
    }
    if (current.length >= ALL_STAR_CAST_MAX) {
      return;
    }
    this.castSignal.set([...current, contestant]);
  }

  removeContestant(contestant: Contestant): void {
    const key = contestantIdentityKey(contestant);
    this.castSignal.set(this.castSignal().filter((c) => contestantIdentityKey(c) !== key));
  }

  clearCast(): void {
    this.castSignal.set([]);
  }

  /**
   * Replace the cast with a random subset of queens currently loaded in the browser.
   * Picks a size between min and max (capped by pool size).
   */
  randomizeCast(): boolean {
    const pool = this.uniquePool();
    if (pool.length < ALL_STAR_CAST_MIN) {
      return false;
    }
    const maxSize = Math.min(ALL_STAR_CAST_MAX, pool.length);
    const size =
      ALL_STAR_CAST_MIN +
      Math.floor(Math.random() * (maxSize - ALL_STAR_CAST_MIN + 1));
    const shuffled = shuffleContestants(pool);
    this.castSignal.set(shuffled.slice(0, size));
    return true;
  }

  setFilters(filters: ContestantFilters): void {
    this.browser.update((s) => ({ ...s, filters }));
    this.reload();
  }

  setGroupMode(mode: ContestantGroupMode): void {
    this.browser.update((s) => ({ ...s, groupMode: mode }));
    this.reload();
  }

  setSortMode(mode: ContestantSortMode): void {
    this.browser.update((s) => ({ ...s, sortMode: mode }));
    this.reload();
  }

  resetAllFilters(): void {
    this.browser.update((s) => ({
      ...s,
      filters: DEFAULT_CONTESTANT_FILTERS,
      groupMode: GroupMode.All,
      sortMode: SortMode.DragNameAsc,
    }));
    this.reload();
  }

  loadContestants(): void {
    this.reload();
  }

  loadMore(): void {
    const s = this.browser();
    if (s.loading || s.loadingMore) {
      return;
    }
    if (s.totalFiltered <= 0) {
      return;
    }
    if (s.lastFetchedPage * s.pageSize >= s.totalFiltered) {
      return;
    }
    this.loadMoreRequests.next();
  }

  private reload(): void {
    this.cancelPendingLoadMore.next();
    this.loadSub?.unsubscribe();
    this.browser.update((s) => ({
      ...s,
      loading: true,
      loadingMore: false,
      error: null,
      loadMoreError: null,
      lastFetchedPage: 0,
    }));

    const { filters, sortMode, groupMode, pageSize } = this.browser();

    this.loadSub = this.contestantsService
      .fetchContestants({
        filters,
        sortMode,
        groupMode,
        page: DEFAULT_PAGE,
        pageSize,
      })
      .pipe(
        tap((res) => {
          this.browser.update((s) => ({
            ...s,
            viewModel: res.viewModel,
            totalFiltered: res.totalFiltered,
            totalUniqueFiltered: res.totalUniqueFiltered,
            lastFetchedPage: 1,
            loading: false,
            error: null,
          }));
        }),
        catchError(() => {
          this.browser.update((s) => ({
            ...s,
            loading: false,
            error: 'errors.loadFailed',
            viewModel: emptyViewModel,
            totalFiltered: 0,
            totalUniqueFiltered: 0,
            lastFetchedPage: 0,
          }));
          return EMPTY;
        }),
      )
      .subscribe();
  }

  private initializeLoadMorePipeline(): void {
    this.loadMorePipelineSub = this.loadMoreRequests
      .pipe(exhaustMap(() => this.handleLoadMoreRequest()))
      .subscribe();
  }

  private handleLoadMoreRequest() {
    const snapshot = this.browser();
    if (snapshot.loading || snapshot.loadingMore || snapshot.totalFiltered <= 0) {
      return EMPTY;
    }
    if (snapshot.lastFetchedPage * snapshot.pageSize >= snapshot.totalFiltered) {
      return EMPTY;
    }

    const nextPage = snapshot.lastFetchedPage + 1;
    this.browser.update((prev) => ({
      ...prev,
      loadingMore: true,
      loadMoreError: null,
    }));

    return this.contestantsService
      .fetchContestants({
        filters: snapshot.filters,
        sortMode: snapshot.sortMode,
        groupMode: snapshot.groupMode,
        page: nextPage,
        pageSize: snapshot.pageSize,
      })
      .pipe(
        takeUntil(this.cancelPendingLoadMore),
        tap((res: ContestantsFetchResult) => {
          this.browser.update((prev) => {
            const merged = this.viewModelMerger.merge(prev.viewModel, res.viewModel);
            return {
              ...prev,
              viewModel: merged,
              totalFiltered: res.totalFiltered,
              totalUniqueFiltered: res.totalUniqueFiltered,
              lastFetchedPage: nextPage,
              loadingMore: false,
              error: null,
              loadMoreError: null,
            };
          });
        }),
        catchError(() => {
          this.browser.update((s) => ({
            ...s,
            loadMoreError: 'errors.loadMoreFailed',
          }));
          return EMPTY;
        }),
        finalize(() => {
          this.browser.update((prev) =>
            prev.loadingMore ? { ...prev, loadingMore: false } : prev,
          );
        }),
      );
  }

  ngOnDestroy(): void {
    this.cancelPendingLoadMore.next();
    this.loadSub?.unsubscribe();
    this.loadMorePipelineSub?.unsubscribe();
  }

  /** Unique queens from the current browser view (list or grouped sections). */
  private uniquePool(): Contestant[] {
    const vm = this.browser().viewModel;
    const byKey = new Map<string, Contestant>();
    const push = (c: Contestant): void => {
      const key = contestantIdentityKey(c);
      if (!byKey.has(key)) {
        byKey.set(key, c);
      }
    };
    if (vm.list?.length) {
      for (const c of vm.list) {
        push(c);
      }
    }
    if (vm.sections?.length) {
      for (const section of vm.sections) {
        for (const c of section.contestants) {
          push(c);
        }
      }
    }
    return Array.from(byKey.values());
  }
}

function shuffleContestants(source: Contestant[]): Contestant[] {
  const copy = [...source];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

