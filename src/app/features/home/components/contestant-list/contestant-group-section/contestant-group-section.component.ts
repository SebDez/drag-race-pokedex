import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Contestant } from '@app/core/contestants/models/contestant.model';
import {
  ContestantCardComponent,
  type ContestantSelectEvent,
} from '../contestant-card/contestant-card.component';
import { ContestantGroupMode } from '@app/core/contestants/constants/group-mode.constants';
import { ContestantSectionSeason } from '@app/core/contestants/models/contestant-view.model';
import { contestantIdentityKey } from '@app/core/contestants/utils/contestant-identity.util';
import { isSameContestantSelection } from '../contestant-selection.util';

@Component({
  selector: 'app-contestant-group-section',
  standalone: true,
  imports: [ContestantCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="flex flex-col gap-3">
      <h2
        class="text-sm sm:text-base font-semibold uppercase tracking-[0.18em] text-[var(--color-text)] border-b border-[var(--color-border)] pb-1.5"
      >
        {{ title() }}
      </h2>
      <div class="flex flex-col gap-2">
        @for (contestant of contestants(); track trackByDragName($index, contestant)) {
          <app-contestant-card
            [contestant]="contestant"
            [displayedSeason]="displayedSeason()"
            [selected]="isSelected(contestant)"
            [multiSelect]="isMultiSelect()"
            [disabled]="isCardDisabled(contestant)"
            (selectContestant)="onSelect($event)"
          />
        }
      </div>
    </section>
  `,
})
export class ContestantGroupSectionComponent {
  readonly title = input.required<string>();
  readonly contestants = input.required<Contestant[]>();
  readonly groupMode = input.required<ContestantGroupMode>();
  readonly displayedSeason = input<ContestantSectionSeason | undefined>();
  readonly selectedContestant = input<Contestant | null>(null);
  readonly selectedDisplayedSeason = input<ContestantSectionSeason | undefined>(undefined);
  readonly multiSelectedKeys = input<ReadonlySet<string> | null>(null);
  readonly disableUnselected = input(false);
  readonly selectContestant = output<ContestantSelectEvent>();

  protected trackByDragName(_index: number, contestant: Contestant): string {
    return contestant.dragName;
  }

  protected isMultiSelect(): boolean {
    return this.multiSelectedKeys() != null;
  }

  protected isSelected(contestant: Contestant): boolean {
    const keys = this.multiSelectedKeys();
    if (keys) {
      return keys.has(contestantIdentityKey(contestant));
    }
    return isSameContestantSelection(
      this.selectedContestant(),
      this.selectedDisplayedSeason(),
      contestant,
      this.displayedSeason(),
    );
  }

  protected isCardDisabled(contestant: Contestant): boolean {
    if (!this.disableUnselected()) {
      return false;
    }
    return !this.isSelected(contestant);
  }

  protected onSelect(event: ContestantSelectEvent): void {
    this.selectContestant.emit(event);
  }
}
