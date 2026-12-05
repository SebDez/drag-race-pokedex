import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import type { Contestant } from '@app/core/contestants/models/contestant.model';
import { contestantIdentityKey } from '@app/core/contestants/utils/contestant-identity.util';
import { ContestantImageComponent } from '@app/shared/ui/contestant-image/contestant-image.component';
import { ALL_STAR_CAST_MAX, ALL_STAR_CAST_MIN } from '../constants/all-star.constants';

@Component({
  selector: 'app-all-star-cast-strip',
  standalone: true,
  imports: [TranslateModule, ContestantImageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="all-star-cast-strip" [attr.aria-label]="'allStars.castStripLabel' | translate">
      <div class="all-star-cast-strip__meta">
        <p class="all-star-cast-strip__count" aria-live="polite">
          {{ 'allStars.castCount' | translate: { count: cast().length, max: max } }}
        </p>
        @if (queensNeeded() > 0) {
          <p class="all-star-cast-strip__hint">
            {{ 'allStars.needMore' | translate: { count: queensNeeded(), min: min } }}
          </p>
        } @else if (cast().length >= min) {
          <p class="all-star-cast-strip__hint all-star-cast-strip__hint--ready">
            {{ 'allStars.castReady' | translate }}
          </p>
        }
      </div>

      @if (cast().length === 0) {
        <p class="all-star-cast-strip__empty">{{ 'allStars.castEmpty' | translate }}</p>
      } @else {
        <ul class="all-star-cast-strip__list">
          @for (queen of cast(); track trackKey(queen)) {
            <li class="all-star-cast-strip__item">
              <button
                type="button"
                class="all-star-cast-strip__chip"
                (click)="remove.emit(queen)"
                [attr.aria-label]="'allStars.removeQueen' | translate: { name: queen.dragName }"
              >
                <span class="all-star-cast-strip__avatar">
                  <app-contestant-image
                    [src]="queen.imageUrl"
                    [alt]="''"
                    [width]="48"
                    [height]="48"
                  />
                </span>
                <span class="all-star-cast-strip__name">{{ queen.dragName }}</span>
                <span class="all-star-cast-strip__remove" aria-hidden="true">×</span>
              </button>
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    .all-star-cast-strip {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      margin-bottom: 1rem;
    }
    .all-star-cast-strip__meta {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0.5rem 1rem;
    }
    .all-star-cast-strip__count {
      margin: 0;
      font-weight: 700;
      font-size: 1rem;
      color: var(--color-text);
    }
    .all-star-cast-strip__hint {
      margin: 0;
      font-size: 0.875rem;
      color: var(--color-text-muted);
    }
    .all-star-cast-strip__hint--ready {
      color: var(--color-pink-dark);
      font-weight: 600;
    }
    .all-star-cast-strip__empty {
      margin: 0;
      padding: 0.85rem 1rem;
      border-radius: 0.85rem;
      border: 1px dashed var(--color-border);
      background: var(--color-surface);
      color: var(--color-text-muted);
      font-size: 0.9rem;
    }
    .all-star-cast-strip__list {
      display: flex;
      flex-wrap: nowrap;
      gap: 0.5rem;
      list-style: none;
      margin: 0;
      /* Room for chip focus ring + touch scroll edges */
      padding: 0.35rem 0.15rem 0.55rem;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: thin;
    }
    @media (min-width: 640px) {
      .all-star-cast-strip__list {
        flex-wrap: wrap;
        overflow-x: visible;
        padding: 0.2rem 0 0;
      }
    }
    .all-star-cast-strip__chip {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      max-width: 100%;
      flex-shrink: 0;
      padding: 0.25rem 0.55rem 0.25rem 0.25rem;
      border-radius: 999px;
      border: 1px solid var(--color-border);
      background: var(--color-surface);
      color: var(--color-text);
      font: inherit;
      cursor: pointer;
      transition:
        border-color 0.15s ease,
        box-shadow 0.15s ease;
    }
    .all-star-cast-strip__chip:hover,
    .all-star-cast-strip__chip:focus-visible {
      border-color: var(--color-pink);
      outline: none;
      box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-pink) 35%, transparent);
    }
    .all-star-cast-strip__avatar {
      width: 2rem;
      height: 2rem;
      border-radius: 999px;
      overflow: hidden;
      flex-shrink: 0;
    }
    .all-star-cast-strip__name {
      max-width: 9rem;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 0.85rem;
      font-weight: 600;
    }
    .all-star-cast-strip__remove {
      font-size: 1.1rem;
      line-height: 1;
      color: var(--color-text-muted);
    }
  `,
})
export class AllStarCastStripComponent {
  readonly cast = input.required<Contestant[]>();
  readonly queensNeeded = input(0);
  readonly remove = output<Contestant>();

  protected readonly min = ALL_STAR_CAST_MIN;
  protected readonly max = ALL_STAR_CAST_MAX;

  protected trackKey(queen: Contestant): string {
    return contestantIdentityKey(queen);
  }
}
