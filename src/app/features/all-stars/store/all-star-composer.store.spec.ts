import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { GroupMode } from '@app/core/contestants/constants/group-mode.constants';
import { ContestantsService } from '@app/core/contestants/services/contestant.service';
import { ContestantsViewModelMerger } from '@app/core/contestants/utils/contestants-view-model-merger.util';
import { createContestant } from '@app/testing/contestant-fixture';
import {
  ALL_STAR_CAST_MAX,
  ALL_STAR_CAST_MIN,
  ALL_STAR_DEFAULT_TITLE,
  ALL_STAR_TITLE_MAX,
} from '../constants/all-star.constants';
import { AllStarComposerStore } from './all-star-composer.store';

describe('AllStarComposerStore', () => {
  let store: AllStarComposerStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AllStarComposerStore,
        ContestantsViewModelMerger,
        {
          provide: ContestantsService,
          useValue: {
            fetchContestants: () =>
              of({
                viewModel: { mode: GroupMode.All, list: [], sections: null },
                totalFiltered: 0,
                totalUniqueFiltered: 0,
              }),
          },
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

  it('starts with the default season title', () => {
    expect(store.seasonTitle()).toBe(ALL_STAR_DEFAULT_TITLE);
  });
});
