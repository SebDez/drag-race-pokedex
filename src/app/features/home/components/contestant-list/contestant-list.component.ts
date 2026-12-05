import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { Contestant } from '@app/core/contestants/models/contestant.model';
import { GroupMode } from '@app/core/contestants/constants/group-mode.constants';
import {
  ContestantCardComponent,
  type ContestantSelectEvent,
} from './contestant-card/contestant-card.component';
import { ContestantGroupSectionComponent } from './contestant-group-section/contestant-group-section.component';
import {
  type ContestantSectionSeason,
  type ContestantsViewModel,
} from '@app/core/contestants/models/contestant-view.model';
import { contestantIdentityKey } from '@app/core/contestants/utils/contestant-identity.util';
import { isSameContestantSelection } from './contestant-selection.util';

@Component({
  selector: 'app-contestant-list',
  standalone: true,
  imports: [ContestantCardComponent, ContestantGroupSectionComponent, TranslateModule],
  templateUrl: './contestant-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContestantListComponent {
  protected readonly GroupMode = GroupMode;
  readonly viewModel = input.required<ContestantsViewModel>();
  readonly selectedContestant = input<Contestant | null>(null);
  readonly selectedDisplayedSeason = input<ContestantSectionSeason | undefined>(undefined);
  /** When set, selection is multi-select by identity key (All Star composer). */
  readonly multiSelectedKeys = input<ReadonlySet<string> | null>(null);
  /** When true, unselected cards cannot be added (cast at max). */
  readonly disableUnselected = input(false);
  readonly selectContestant = output<ContestantSelectEvent>();

  protected trackByDragName(_index: number, contestant: Contestant): string {
    return contestant.dragName;
  }

  protected isMultiSelect(): boolean {
    return this.multiSelectedKeys() != null;
  }

  protected isSelected(contestant: Contestant, season?: ContestantSectionSeason): boolean {
    const keys = this.multiSelectedKeys();
    if (keys) {
      return keys.has(contestantIdentityKey(contestant));
    }
    return isSameContestantSelection(
      this.selectedContestant(),
      this.selectedDisplayedSeason(),
      contestant,
      season,
    );
  }

  protected isCardDisabled(contestant: Contestant, season?: ContestantSectionSeason): boolean {
    if (!this.disableUnselected()) {
      return false;
    }
    return !this.isSelected(contestant, season);
  }

  protected onSelect(event: ContestantSelectEvent): void {
    this.selectContestant.emit(event);
  }
}
