import { ContestantsViewModel } from '@app/core/contestants/models/contestant-view.model';

export interface ContestantsFetchResult {
  viewModel: ContestantsViewModel;
  /** Pagination length (season grouping may count one queen per appearance). */
  totalFiltered: number;
  /** Unique queens matching filters — used for the “légendes” counter. */
  totalUniqueFiltered: number;
}
