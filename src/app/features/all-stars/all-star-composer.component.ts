import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  OnInit,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { take } from 'rxjs/operators';
import { ContestantListComponent } from '@app/features/home/components/contestant-list/contestant-list.component';
import { ContestantListEmptyComponent } from '@app/features/home/components/contestant-list/contestant-list-empty.component';
import { ContestantListFiltersComponent } from '@app/features/home/components/contestant-list/contestant-filters/contestant-list-filters.component';
import { type ContestantSelectEvent } from '@app/features/home/components/contestant-list/contestant-card/contestant-card.component';
import type { ContestantGroupMode } from '@app/core/contestants/constants/group-mode.constants';
import type { ContestantSortMode } from '@app/core/contestants/constants/sort-mode.constants';
import type { ContestantFilters } from '@app/core/contestants/models/query.model';
import type { Contestant } from '@app/core/contestants/models/contestant.model';
import { AllStarCastStripComponent } from './components/all-star-cast-strip.component';
import { AllStarShareCardComponent } from './components/all-star-share-card.component';
import {
  ALL_STAR_CAST_MAX,
  ALL_STAR_CAST_MIN,
  ALL_STAR_TITLE_IDEA_KEYS,
  ALL_STAR_TITLE_MAX,
} from './constants/all-star.constants';
import { AllStarComposerStore } from './store/all-star-composer.store';
import {
  buildDrqExportFilename,
  downloadBlob,
  exportShareCardToPng,
  isShareAbortError,
  sharePngBlob,
} from './utils/all-star-export.util';

@Component({
  selector: 'app-all-star-composer',
  standalone: true,
  imports: [
    TranslateModule,
    ContestantListFiltersComponent,
    ContestantListComponent,
    ContestantListEmptyComponent,
    AllStarCastStripComponent,
    AllStarShareCardComponent,
  ],
  providers: [AllStarComposerStore],
  templateUrl: './all-star-composer.component.html',
  styleUrl: './all-star-composer.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AllStarComposerComponent implements OnInit {
  private readonly document = inject(DOCUMENT);
  private readonly translate = inject(TranslateService);
  private scrollScheduled = false;

  protected readonly store = inject(AllStarComposerStore);
  protected readonly titleMax = ALL_STAR_TITLE_MAX;
  protected readonly castMin = ALL_STAR_CAST_MIN;
  protected readonly castMax = ALL_STAR_CAST_MAX;
  protected readonly appUrl = signal(this.resolveAppUrl());
  protected readonly exporting = signal(false);
  protected readonly exportError = signal<string | null>(null);
  protected readonly exportStatus = signal<string | null>(null);

  private readonly shareCard = viewChild(AllStarShareCardComponent);
  private readonly listScrollRoot = viewChild<ElementRef<HTMLElement>>('listScrollRoot');

  ngOnInit(): void {
    this.seedRandomSeasonTitle();
    this.store.loadContestants();
  }

  @HostListener('window:scroll')
  protected onWindowScroll(): void {
    if (this.scrollScheduled) {
      return;
    }
    this.scrollScheduled = true;
    requestAnimationFrame(() => {
      this.scrollScheduled = false;
      this.maybeLoadMore();
    });
  }

  protected onFiltersChange(filters: ContestantFilters): void {
    this.store.setFilters(filters);
  }

  protected onGroupModeChange(mode: ContestantGroupMode): void {
    this.store.setGroupMode(mode);
  }

  protected onSortModeChange(mode: ContestantSortMode): void {
    this.store.setSortMode(mode);
  }

  protected onResetAllFilters(): void {
    this.store.resetAllFilters();
  }

  protected onSelect(event: ContestantSelectEvent): void {
    this.store.toggleContestant(event.contestant);
    if (!this.store.isCastReady()) {
      this.exportStatus.set(null);
    }
  }

  protected onRemove(queen: Contestant): void {
    this.store.removeContestant(queen);
    if (!this.store.isCastReady()) {
      this.exportStatus.set(null);
    }
  }

  protected onClearCast(): void {
    this.store.clearCast();
    this.exportError.set(null);
    this.exportStatus.set(null);
  }

  protected onRandomizeCast(): void {
    const ok = this.store.randomizeCast();
    if (!ok) {
      this.exportError.set('allStars.randomizeNeedMore');
      this.exportStatus.set(null);
      return;
    }
    this.exportError.set(null);
    this.exportStatus.set('allStars.randomizeDone');
  }

  protected onTitleInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.store.setSeasonTitle(value);
  }

  /** Prefill from the fun title pool (no chips in the UI). */
  private seedRandomSeasonTitle(): void {
    const key =
      ALL_STAR_TITLE_IDEA_KEYS[Math.floor(Math.random() * ALL_STAR_TITLE_IDEA_KEYS.length)];
    const i18nKey = `allStars.titleIdeas.${key}`;
    this.translate
      .get(i18nKey)
      .pipe(take(1))
      .subscribe((title) => {
        if (typeof title === 'string' && title.length > 0 && title !== i18nKey) {
          this.store.setSeasonTitle(title);
          return;
        }
        this.store.setSeasonTitle(this.translate.instant('allStars.defaultTitle'));
      });
  }

  protected async onDownload(): Promise<void> {
    await this.runExport('download');
  }

  protected async onShare(): Promise<void> {
    await this.runExport('share');
  }

  private async runExport(mode: 'download' | 'share'): Promise<void> {
    if (!this.store.isCastReady() || this.exporting()) {
      return;
    }

    const node = this.shareCard()?.getExportNode();
    if (!node) {
      this.exportError.set('allStars.exportMissingCard');
      return;
    }

    this.exporting.set(true);
    this.exportError.set(null);
    this.exportStatus.set('allStars.exportPreparing');

    try {
      const blob = await exportShareCardToPng(node);
      const title =
        this.store.displayTitle() ||
        this.translate.instant('allStars.defaultTitle');
      const filename = buildDrqExportFilename(title);

      if (mode === 'share') {
        const result = await sharePngBlob(blob, title, filename);
        this.exportStatus.set(
          result === 'shared' ? 'allStars.exportShared' : 'allStars.exportDownloaded',
        );
      } else {
        downloadBlob(blob, filename);
        this.exportStatus.set('allStars.exportDownloaded');
      }
    } catch (error) {
      if (isShareAbortError(error)) {
        this.exportStatus.set(null);
        return;
      }
      this.exportStatus.set(null);
      this.exportError.set('allStars.exportCorsFailed');
    } finally {
      this.exporting.set(false);
    }
  }

  private maybeLoadMore(): void {
    if (!this.store.hasMore() || this.store.loadingMore()) {
      return;
    }
    const root = this.listScrollRoot()?.nativeElement;
    const doc = this.document.documentElement;
    const scrollBottom = window.scrollY + window.innerHeight;
    const threshold = (root?.offsetTop ?? 0) + (root?.offsetHeight ?? doc.scrollHeight) - 480;
    if (scrollBottom >= threshold) {
      this.store.loadMore();
    }
  }

  private resolveAppUrl(): string {
    const win = this.document.defaultView;
    if (win?.location?.origin) {
      return win.location.origin;
    }
    return 'https://drag-race-queendex.app';
  }
}
