import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { NgClass } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import QRCode from 'qrcode';
import {
  countryToIsoCode,
  FRANCHISE_COUNTRY_MAP,
} from '@app/core/contestants/constants/franchises.constants';
import type { Contestant } from '@app/core/contestants/models/contestant.model';
import { contestantIdentityKey } from '@app/core/contestants/utils/contestant-identity.util';
import { ContestantImageComponent } from '@app/shared/ui/contestant-image/contestant-image.component';
import { FlagDisplayerComponent } from '@app/shared/ui/flag-displayer/flag-displayer.component';

@Component({
  selector: 'app-all-star-share-card',
  standalone: true,
  imports: [NgClass, TranslateModule, ContestantImageComponent, FlagDisplayerComponent],
  templateUrl: './all-star-share-card.component.html',
  styleUrl: './all-star-share-card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AllStarShareCardComponent implements OnDestroy {
  readonly seasonTitle = input('');
  readonly cast = input.required<Contestant[]>();
  readonly appUrl = input.required<string>();

  readonly cardRef = viewChild<ElementRef<HTMLElement>>('shareCard');

  /** Show origin flags only when the cast mixes countries. */
  protected readonly showOriginFlags = computed(() => {
    const countries = new Set<string>();
    for (const queen of this.cast()) {
      const country = this.resolveOriginCountry(queen);
      if (country) {
        countries.add(country);
      }
    }
    return countries.size > 1;
  });

  protected readonly qrDataUrl = signal<string>('');
  private qrGen = 0;

  constructor() {
    effect(() => {
      const url = this.appUrl();
      const gen = ++this.qrGen;
      void QRCode.toDataURL(url, {
        margin: 1,
        width: 128,
        color: { dark: '#2a1c22', light: '#fffdfc' },
      }).then((dataUrl) => {
        if (gen === this.qrGen) {
          this.qrDataUrl.set(dataUrl);
        }
      });
    });
  }

  ngOnDestroy(): void {
    this.qrGen++;
  }

  getExportNode(): HTMLElement | null {
    return this.cardRef()?.nativeElement ?? null;
  }

  protected trackKey(queen: Contestant): string {
    return contestantIdentityKey(queen);
  }

  protected originIso(queen: Contestant): string | null {
    return countryToIsoCode(this.resolveOriginCountry(queen));
  }

  protected originLabel(queen: Contestant): string {
    return this.resolveOriginCountry(queen) ?? '';
  }

  private resolveOriginCountry(queen: Contestant): string | null {
    const direct = (queen.firstFranchiseCountry ?? '').trim();
    if (direct) {
      return direct;
    }
    const fromFranchise = FRANCHISE_COUNTRY_MAP[queen.firstFranchise];
    return fromFranchise?.trim() ? fromFranchise : null;
  }

  protected displayHost(): string {
    try {
      return new URL(this.appUrl()).host;
    } catch {
      return this.appUrl();
    }
  }

  protected gridClass(): string {
    const n = this.cast().length;
    if (n <= 6) return 'all-star-card__grid--6';
    if (n === 7) return 'all-star-card__grid--7';
    if (n === 8) return 'all-star-card__grid--8';
    if (n === 9) return 'all-star-card__grid--9';
    return 'all-star-card__grid--10';
  }
}
