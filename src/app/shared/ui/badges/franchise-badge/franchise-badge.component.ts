import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FlagDisplayerComponent } from '../../flag-displayer/flag-displayer.component';
import { FRANCHISE_COUNTRY_MAP } from '@app/core/contestants/constants/franchises.constants';
import {
  FRANCHISE_IMAGE_URLS,
  franchiseImageUrl,
} from '@app/core/contestants/constants/franchise-images.constants';

const COUNTRY_ISO_MAP: Record<string, string> = {
  'United States': 'US',
  Thailand: 'TH',
  'United Kingdom': 'GB',
  Canada: 'CA',
  Netherlands: 'NL',
  Australia: 'AU',
  Spain: 'ES',
  Italy: 'IT',
  France: 'FR',
  Philippines: 'PH',
  Belgium: 'BE',
  Sweden: 'SE',
  Mexico: 'MX',
  Brasil: 'BR',
  Germany: 'DE',
};

@Component({
  selector: 'app-franchise-badge',
  standalone: true,
  imports: [FlagDisplayerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex h-full items-center' },
  template: `@if (franchiseName(); as name) {
    <span
      class="inline-flex items-center gap-1 text-xs text-[var(--color-text-muted)]"
      [class.truncate]="truncate()"
      [class.max-w-[140px]]="truncate()"
      [class.sm:max-w-[180px]]="truncate()"
      [attr.title]="accessibleName()"
    >
      @if (logoUrl(); as logo) {
        <img
          [src]="logo"
          alt=""
          class="h-8 w-auto max-w-[4.75rem] object-contain object-left"
          loading="lazy"
          decoding="async"
        />
      } @else if (countryIsoCode(); as iso) {
        <app-flag-displayer [countryCode]="iso" [title]="accessibleName()" sizeClass="size-8" />
      }
    </span>
  }`,
})
export class FranchiseBadgeComponent {
  readonly franchiseName = input.required<string>();
  readonly country = input<string>();
  readonly truncate = input<boolean>(false);

  private readonly resolvedCountry = computed<string | null>(() => {
    const countryInput = this.country();
    if (countryInput) return countryInput;
    return this.franchiseName() ? (FRANCHISE_COUNTRY_MAP[this.franchiseName()!] ?? null) : null;
  });

  readonly countryIsoCode = computed<string | null>(() => {
    const country = this.resolvedCountry();
    if (!country) return null;
    return COUNTRY_ISO_MAP[country] ?? null;
  });

  readonly logoUrl = computed<string | null>(() => {
    const name = this.franchiseName()?.trim();
    if (!name || !FRANCHISE_IMAGE_URLS[name]) {
      return null;
    }
    return franchiseImageUrl(name);
  });

  readonly accessibleName = computed<string>(() => {
    const name = this.franchiseName();
    const country = this.resolvedCountry();
    if (!name) return '';
    if (country) return `${name} · ${country}`;
    return name;
  });
}
