import { FRANCHISE_NAMES, resolveSeasonCount } from '../constants/franchises.constants';
import { GroupMode, type ContestantGroupMode } from '../constants/group-mode.constants';
import { SortMode, type ContestantSortMode } from '../constants/sort-mode.constants';
import type { ContestantsFetchResult } from '../models/fetch-results.model';
import type {
  ContestantSection,
  ContestantsViewModel,
} from '../models/contestant-view.model';
import type { Contestant } from '../models/contestant.model';
import type { ContestantFilters, ContestantsQuery } from '../models/query.model';
import {
  ALPHABET_INDEX_LETTERS,
  alphabeticalIndexLetter,
} from './alphabetical-index.util';
import {
  appearedInCompletedFranchise,
  buildCompletedSeasonKeys,
  dropIncompleteSeasonFilterKeys,
  hasCompletedSeasonAppearance,
  isCompletedSeason,
} from './completed-seasons.util';

interface SeasonPageEntry {
  contestant: Contestant;
  franchise: string;
  season: string;
}

/** Pure query / grouping engine for the local contestants dataset. */
export class ContestantQueryEngine {
  buildResult(all: Contestant[], query: ContestantsQuery): ContestantsFetchResult {
    const { groupMode, filters, sortMode } = query;
    const completedSeasons = filters.hideIncompleteSeasons
      ? buildCompletedSeasonKeys(all)
      : null;
    const filtered = this.applyFilters(all, filters, completedSeasons);
    const totalUniqueFiltered = filtered.length;

    const page = Math.max(1, query.page);
    const pageSize = Math.max(1, query.pageSize);
    const start = (page - 1) * pageSize;

    if (groupMode === GroupMode.All) {
      const sorted = this.applySort(filtered, sortMode);
      const totalFiltered = sorted.length;
      const pageSlice = sorted.slice(start, start + pageSize);
      return {
        viewModel: {
          mode: GroupMode.All,
          list: pageSlice,
          sections: null,
        } satisfies ContestantsViewModel,
        totalFiltered,
        totalUniqueFiltered,
      };
    }

    if (groupMode === GroupMode.Seasons) {
      const orderedEntries = this.flattenSeasonEntriesForPagination(
        filtered,
        sortMode,
        filters,
        completedSeasons,
      );
      const totalFiltered = orderedEntries.length;
      const pageEntries = orderedEntries.slice(start, start + pageSize);
      const sections = this.dedupeSectionContestants(this.buildGroupedBySeasonEntries(pageEntries));
      return {
        viewModel: {
          mode: GroupMode.Seasons,
          list: null,
          sections,
        } satisfies ContestantsViewModel,
        totalFiltered,
        totalUniqueFiltered,
      };
    }

    const ordered = this.flattenForGroupedPagination(
      filtered,
      sortMode,
      groupMode,
      filters,
      completedSeasons,
    );
    const totalFiltered = ordered.length;
    const pageSlice = ordered.slice(start, start + pageSize);

    if (groupMode === GroupMode.Alphabetical) {
      const sections = this.dedupeSectionContestants(this.buildGroupedByLetter(pageSlice));
      return {
        viewModel: {
          mode: GroupMode.Alphabetical,
          list: null,
          sections,
        } satisfies ContestantsViewModel,
        totalFiltered,
        totalUniqueFiltered,
      };
    }

    if (groupMode === GroupMode.Franchise) {
      const sections = this.dedupeSectionContestants(
        this.buildGroupedByFranchise(pageSlice, filters),
      );
      return {
        viewModel: {
          mode: GroupMode.Franchise,
          list: null,
          sections,
        } satisfies ContestantsViewModel,
        totalFiltered,
        totalUniqueFiltered,
      };
    }

    const sections = this.dedupeSectionContestants(
      this.buildGroupedBySeasons(pageSlice, filters, completedSeasons),
    );
    return {
      viewModel: {
        mode: GroupMode.Seasons,
        list: null,
        sections,
      } satisfies ContestantsViewModel,
      totalFiltered,
      totalUniqueFiltered,
    };
  }

  applyFilters(
    contestants: Contestant[],
    filters: ContestantFilters,
    completedSeasons: ReadonlySet<string> | null = filters.hideIncompleteSeasons
      ? buildCompletedSeasonKeys(contestants)
      : null,
  ): Contestant[] {
    let keys = this.normalizeFranchiseSeasonKeys(filters.franchiseSeasonKeys ?? []);
    if (completedSeasons) {
      keys = dropIncompleteSeasonFilterKeys(keys, completedSeasons);
    }
    const search = (filters.searchQuery ?? '').trim().toLowerCase();

    let list = contestants;
    if (search) {
      list = list.filter((c) => (c.dragName?.trim() ?? '').toLowerCase().includes(search));
    }

    if (completedSeasons) {
      list = list.filter((c) => hasCompletedSeasonAppearance(c, completedSeasons));
    }

    if (filters.winnersOnly && keys.length > 0) {
      return list.filter((c) =>
        this.matchesFranchiseSeasonFiltersAndWonInSelection(c, keys, completedSeasons),
      );
    }
    if (filters.winnersOnly) {
      return list.filter((c) => c.isWinner);
    }
    if (!keys.length) {
      return list;
    }
    return list.filter((c) => this.matchesFranchiseSeasonFilters(c, keys, completedSeasons));
  }

  /**
   * If a franchise has any season::* key, drop the broad franchise::* key so
   * season selection actually narrows results (OR across remaining keys).
   */
  normalizeFranchiseSeasonKeys(keys: string[]): string[] {
    const franchisesWithSeasons = new Set<string>();
    for (const key of keys) {
      if (!key.startsWith('season::')) {
        continue;
      }
      const rest = key.slice('season::'.length);
      const sep = rest.lastIndexOf('::');
      if (sep > 0) {
        franchisesWithSeasons.add(rest.slice(0, sep));
      }
    }
    if (franchisesWithSeasons.size === 0) {
      return keys;
    }
    return keys.filter((key) => {
      if (!key.startsWith('franchise::')) {
        return true;
      }
      return !franchisesWithSeasons.has(key.slice('franchise::'.length));
    });
  }

  applySort(list: Contestant[], sortMode: ContestantSortMode): Contestant[] {
    const copy = [...list];
    if (sortMode === SortMode.DragNameAsc) {
      return copy.sort((a, b) =>
        (a.dragName?.trim() ?? '').localeCompare(b.dragName?.trim() ?? '', undefined, {
          sensitivity: 'base',
        }),
      );
    }
    return copy.sort((a, b) => (b.totalChallengeWins ?? 0) - (a.totalChallengeWins ?? 0));
  }

  matchesFranchiseSeasonFilters(
    contestant: Contestant,
    keys: string[],
    completedSeasons: ReadonlySet<string> | null = null,
  ): boolean {
    for (const key of keys) {
      const [kind, franchise, season] = key.split('::');

      if (kind === 'franchise' && franchise) {
        if (completedSeasons) {
          if (appearedInCompletedFranchise(contestant, franchise, completedSeasons)) {
            return true;
          }
        } else if (this.appearedInFranchise(contestant, franchise)) {
          return true;
        }
      } else if (kind === 'season' && franchise && season) {
        if (
          contestant.seasons?.some(
            (s) => s.franchise === franchise && String(s.season) === String(season),
          )
        ) {
          return true;
        }
      }
    }

    return false;
  }

  matchesFranchiseSeasonFiltersAndWonInSelection(
    contestant: Contestant,
    keys: string[],
    completedSeasons: ReadonlySet<string> | null = null,
  ): boolean {
    const seasons = contestant.seasons ?? [];
    for (const key of keys) {
      const [kind, franchise, seasonNum] = key.split('::');

      if (kind === 'franchise' && franchise) {
        const wonInFranchise = seasons.some(
          (s) =>
            s.franchise === franchise &&
            s.isWinner &&
            (!completedSeasons || isCompletedSeason(completedSeasons, s.franchise, s.season)),
        );
        if (wonInFranchise) return true;
      } else if (kind === 'season' && franchise && seasonNum) {
        const wonThisSeason = seasons.some(
          (s) => s.franchise === franchise && String(s.season) === String(seasonNum) && s.isWinner,
        );
        if (wonThisSeason) return true;
      }
    }
    return false;
  }

  private appearedInFranchise(contestant: Contestant, franchise: string): boolean {
    if (contestant.firstFranchise === franchise) {
      return true;
    }
    return contestant.seasons?.some((s) => s.franchise === franchise) ?? false;
  }

  private flattenForGroupedPagination(
    filtered: Contestant[],
    sortMode: ContestantSortMode,
    groupMode: Exclude<ContestantGroupMode, typeof GroupMode.All>,
    filters: ContestantFilters,
    completedSeasons: ReadonlySet<string> | null,
  ): Contestant[] {
    if (groupMode === GroupMode.Alphabetical) {
      const out: Contestant[] = [];
      for (const letter of ALPHABET_INDEX_LETTERS) {
        const perLetter = filtered.filter(
          (c) => alphabeticalIndexLetter(c.dragName ?? '') === letter,
        );
        out.push(...this.applySort(perLetter, sortMode));
      }
      const other = filtered.filter((c) => {
        const letter = alphabeticalIndexLetter(c.dragName ?? '');
        return !letter || !ALPHABET_INDEX_LETTERS.includes(letter);
      });
      out.push(...this.applySort(other, sortMode));
      return out;
    }

    if (groupMode === GroupMode.Franchise) {
      const winnersOnly = filters.winnersOnly;
      const out: Contestant[] = [];
      const seen = winnersOnly ? new Set<string>() : null;
      for (const franchise of FRANCHISE_NAMES) {
        const perFranchise = filtered.filter((c) =>
          winnersOnly
            ? c.seasons?.some((s) => s.franchise === franchise && s.isWinner)
            : c.firstFranchise === franchise,
        );
        for (const c of this.applySort(perFranchise, sortMode)) {
          if (seen) {
            const id = this.contestantIdentityKey(c);
            if (seen.has(id)) {
              continue;
            }
            seen.add(id);
          }
          out.push(c);
        }
      }
      return out;
    }

    if (groupMode === GroupMode.Seasons) {
      return this.flattenSeasonEntriesForPagination(
        filtered,
        sortMode,
        filters,
        completedSeasons,
      ).map((entry) => entry.contestant);
    }

    return [];
  }

  private buildGroupedByLetter(sorted: Contestant[]): ContestantSection[] {
    const sections = ALPHABET_INDEX_LETTERS.map((letter) => ({
      key: letter,
      contestants: sorted.filter((c) => alphabeticalIndexLetter(c.dragName ?? '') === letter),
    })).filter((group) => group.contestants.length > 0);

    const other = sorted.filter((c) => {
      const letter = alphabeticalIndexLetter(c.dragName ?? '');
      return !letter || !ALPHABET_INDEX_LETTERS.includes(letter);
    });
    if (other.length > 0) {
      sections.push({ key: '#', contestants: other });
    }
    return sections;
  }

  private buildGroupedByFranchise(
    sorted: Contestant[],
    filters: ContestantFilters,
  ): ContestantSection[] {
    const winnersOnly = filters.winnersOnly;
    if (!winnersOnly) {
      return FRANCHISE_NAMES.map((franchise) => ({
        key: franchise,
        contestants: sorted.filter((c) => c.firstFranchise === franchise),
      })).filter((group) => group.contestants.length > 0);
    }

    const seen = new Set<string>();
    return FRANCHISE_NAMES.map((franchise) => ({
      key: franchise,
      contestants: sorted.filter((c) => {
        const wonHere = c.seasons?.some((s) => s.franchise === franchise && s.isWinner);
        if (!wonHere) {
          return false;
        }
        const id = this.contestantIdentityKey(c);
        if (seen.has(id)) {
          return false;
        }
        seen.add(id);
        return true;
      }),
    })).filter((group) => group.contestants.length > 0);
  }

  private buildGroupedBySeasons(
    sorted: Contestant[],
    filters: ContestantFilters,
    completedSeasons: ReadonlySet<string> | null,
  ): ContestantSection[] {
    const sections: ContestantSection[] = [];
    const winnersOnly = filters.winnersOnly;

    for (const franchise of FRANCHISE_NAMES) {
      const totalSeasons = resolveSeasonCount(franchise, sorted);

      for (let seasonNumber = 1; seasonNumber <= totalSeasons; seasonNumber++) {
        if (
          completedSeasons &&
          !isCompletedSeason(completedSeasons, franchise, seasonNumber)
        ) {
          continue;
        }
        const key = `${franchise} (S${seasonNumber})`;
        const contestants = sorted.filter((c) =>
          c.seasons?.some(
            (s) =>
              s.franchise === franchise &&
              s.season === String(seasonNumber) &&
              (!winnersOnly || s.isWinner),
          ),
        );

        if (contestants.length > 0) {
          sections.push({ key, contestants, season: { franchise, season: String(seasonNumber) } });
        }
      }
    }

    return sections;
  }

  private flattenSeasonEntriesForPagination(
    filtered: Contestant[],
    sortMode: ContestantSortMode,
    filters: ContestantFilters,
    completedSeasons: ReadonlySet<string> | null,
  ): SeasonPageEntry[] {
    const out: SeasonPageEntry[] = [];
    const winnersOnly = filters.winnersOnly;

    for (const franchise of FRANCHISE_NAMES) {
      const totalSeasons = resolveSeasonCount(franchise, filtered);
      for (let seasonNumber = 1; seasonNumber <= totalSeasons; seasonNumber++) {
        if (
          completedSeasons &&
          !isCompletedSeason(completedSeasons, franchise, seasonNumber)
        ) {
          continue;
        }
        const season = String(seasonNumber);
        const perSeason = filtered.filter((c) =>
          c.seasons?.some(
            (s) => s.franchise === franchise && s.season === season && (!winnersOnly || s.isWinner),
          ),
        );
        for (const contestant of this.applySort(perSeason, sortMode)) {
          out.push({ contestant, franchise, season });
        }
      }
    }

    return out;
  }

  private buildGroupedBySeasonEntries(entries: SeasonPageEntry[]): ContestantSection[] {
    const sections: ContestantSection[] = [];
    const contestants = entries.map((entry) => entry.contestant);

    for (const franchise of FRANCHISE_NAMES) {
      const totalSeasons = resolveSeasonCount(franchise, contestants);
      for (let seasonNumber = 1; seasonNumber <= totalSeasons; seasonNumber++) {
        const season = String(seasonNumber);
        const key = `${franchise} (S${seasonNumber})`;
        const contestantsInSeason = entries
          .filter((entry) => entry.franchise === franchise && entry.season === season)
          .map((entry) => entry.contestant);

        if (contestantsInSeason.length > 0) {
          sections.push({
            key,
            contestants: contestantsInSeason,
            season: { franchise, season },
          });
        }
      }
    }

    return sections;
  }

  private contestantIdentityKey(c: Contestant): string {
    const url = (c.wikiUrl ?? '').trim();
    if (url.length > 0) {
      return url;
    }
    return (c.dragName ?? '').trim().toLowerCase();
  }

  private dedupeSectionContestants(sections: ContestantSection[]): ContestantSection[] {
    return sections.map((section) => {
      const seen = new Set<string>();
      const uniqueContestants: Contestant[] = [];

      for (const contestant of section.contestants) {
        const id = this.contestantIdentityKey(contestant);
        if (seen.has(id)) {
          continue;
        }
        seen.add(id);
        uniqueContestants.push(contestant);
      }

      return {
        ...section,
        contestants: uniqueContestants,
      };
    });
  }
}
