import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { NgClass } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { map, startWith } from 'rxjs/operators';
import { Contestant, Season } from '@app/core/contestants/models/contestant.model';
import { WinsBadgeComponent } from '@app/shared/ui/badges/wins-badge/wins-badge.component';
import { WinnerBadgeComponent } from '@app/shared/ui/badges/winner-badge/winner-badge.component';
import { FranchiseBadgeComponent } from '@app/shared/ui/badges/franchise-badge/franchise-badge.component';
import { PlaceOrdinalPipe } from '@app/core/pipes/place-ordinal.pipe';
import { ContestantImageComponent } from '@app/shared/ui/contestant-image/contestant-image.component';
import { ImageLightboxService } from '@app/shared/ui/image-lightbox/image-lightbox.service';
import { ContestantSectionSeason } from '@app/core/contestants/models/contestant-view.model';

export type ContestantDetailVariant = 'pane' | 'fullscreen';

type DetailBioRow = {
  labelKey: string;
  value: string;
};

type DetailBioView = {
  age: number | null;
  dateOfBirth: string;
  pronouns: string;
  identityRows: DetailBioRow[];
  placeRows: DetailBioRow[];
  hasHeroMeta: boolean;
  hasContent: boolean;
};

@Component({
  selector: 'app-contestant-detail',
  standalone: true,
  imports: [
    ContestantImageComponent,
    NgClass,
    TranslateModule,
    WinsBadgeComponent,
    WinnerBadgeComponent,
    FranchiseBadgeComponent,
  ],
  templateUrl: './contestant-detail.component.html',
  styleUrl: './contestant-detail.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContestantDetailComponent {
  private readonly translate = inject(TranslateService);
  private readonly lightbox = inject(ImageLightboxService);
  private readonly placeOrdinal = new PlaceOrdinalPipe();

  readonly contestant = input.required<Contestant>();
  readonly displayedSeason = input<ContestantSectionSeason | undefined>();
  readonly variant = input<ContestantDetailVariant>('pane');

  protected readonly lang = toSignal(
    this.translate.onLangChange.pipe(
      map((e) => e.lang.slice(0, 2).toLowerCase()),
      startWith((this.translate.currentLang ?? 'en').slice(0, 2).toLowerCase()),
    ),
    { initialValue: 'en' },
  );

  /** Detail panel uses promo (`miniPromoImageUrl` ← `promoImageURL`). */
  protected getDetailImageUrl(c: Contestant): string {
    return c.miniPromoImageUrl?.trim() || '';
  }

  protected openLightbox(): void {
    const c = this.contestant();
    this.lightbox.open(this.getDetailImageUrl(c), c.dragName);
  }

  protected isDisplayedSeasonWinner(c: Contestant): boolean {
    const season = this.displayedSeason();
    if (!season) return false;
    return c.seasons.some(
      (s) => s.season === season.season && s.franchise === season.franchise && s.isWinner,
    );
  }

  protected shouldShowWinnerBadge(c: Contestant): boolean {
    return this.displayedSeason() ? this.isDisplayedSeasonWinner(c) : c.isWinner;
  }

  /** Compact ranking label for season cards (truncated in CSS when too long). */
  protected seasonPlaceLabel(season: Season): string {
    if (season.isWinner) {
      return this.translate.instant('detail.seasonWin');
    }
    if (Number.isFinite(season.mainPlace) && season.mainPlace > 0) {
      return this.placeOrdinal.transform(this.toEnglishOrdinal(season.mainPlace), this.lang());
    }
    return this.placeOrdinal.transform(season.rawPlace, this.lang()).trim();
  }

  private toEnglishOrdinal(n: number): string {
    const mod100 = n % 100;
    if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
    switch (n % 10) {
      case 1:
        return `${n}st`;
      case 2:
        return `${n}nd`;
      case 3:
        return `${n}rd`;
      default:
        return `${n}th`;
    }
  }

  protected getBioView(c: Contestant): DetailBioView {
    const pronouns = c.pronouns.trim();
    const dateOfBirth = c.dateOfBirth
      ? this.formatDateOfBirth(c.dateOfBirth)
      : '';

    const identityRows: DetailBioRow[] = [];
    this.pushBioRow(identityRows, 'detail.gender', c.gender);
    this.pushBioRow(identityRows, 'detail.ethnicity', c.ethnicity);

    const placeRows: DetailBioRow[] = [];
    this.pushBioRow(placeRows, 'detail.location', c.location);
    if (!this.isCityCoveredByLocation(c.city, c.location)) {
      this.pushBioRow(placeRows, 'detail.city', c.city);
    }
    this.pushBioRow(placeRows, 'detail.hometown', c.hometown);
    this.pushBioRow(placeRows, 'detail.birthplace', c.birthplace);

    const hasContent =
      c.age != null ||
      !!dateOfBirth ||
      !!pronouns ||
      identityRows.length > 0 ||
      placeRows.length > 0;
    return {
      age: c.age,
      dateOfBirth,
      pronouns,
      identityRows,
      placeRows,
      // Pronouns badge always sits in the hero strip whenever bio content exists.
      hasHeroMeta: hasContent,
      hasContent,
    };
  }

  private isCityCoveredByLocation(city: string, location: string): boolean {
    const c = city.trim().toLowerCase();
    const loc = location.trim().toLowerCase();
    if (!c || !loc) return false;
    return loc === c || loc.startsWith(`${c},`) || loc.startsWith(`${c} `);
  }

  private pushBioRow(rows: DetailBioRow[], labelKey: string, value: string): void {
    const trimmed = value.trim();
    if (!trimmed) return;
    rows.push({ labelKey, value: trimmed });
  }

  private formatDateOfBirth(iso: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
    if (!match) return iso;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    if (Number.isNaN(date.getTime())) return iso;
    return new Intl.DateTimeFormat(this.lang(), {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  }
}
