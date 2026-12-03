import type { Contestant } from '../models/contestant.model';

/** Canonical key for a franchise season pair. */
export function completedSeasonKey(franchise: string, season: string | number): string {
  return `${franchise}::${String(season)}`;
}

/** Seasons that have at least one tagged winner in the dataset. */
export function buildCompletedSeasonKeys(
  contestants: readonly Contestant[],
): ReadonlySet<string> {
  const keys = new Set<string>();
  for (const contestant of contestants) {
    for (const season of contestant.seasons ?? []) {
      if (season.isWinner) {
        keys.add(completedSeasonKey(season.franchise, season.season));
      }
    }
  }
  return keys;
}

export function isCompletedSeason(
  completed: ReadonlySet<string>,
  franchise: string,
  season: string | number,
): boolean {
  return completed.has(completedSeasonKey(franchise, season));
}

/** True when the queen appeared in at least one completed season. */
export function hasCompletedSeasonAppearance(
  contestant: Contestant,
  completed: ReadonlySet<string>,
): boolean {
  return (
    contestant.seasons?.some((s) => isCompletedSeason(completed, s.franchise, s.season)) ?? false
  );
}

export function appearedInCompletedFranchise(
  contestant: Contestant,
  franchise: string,
  completed: ReadonlySet<string>,
): boolean {
  return (
    contestant.seasons?.some(
      (s) => s.franchise === franchise && isCompletedSeason(completed, s.franchise, s.season),
    ) ?? false
  );
}

/** Drop season::* keys that point at unfinished seasons. */
export function dropIncompleteSeasonFilterKeys(
  keys: readonly string[],
  completed: ReadonlySet<string>,
): string[] {
  return keys.filter((key) => {
    if (!key.startsWith('season::')) {
      return true;
    }
    const rest = key.slice('season::'.length);
    const sep = rest.lastIndexOf('::');
    if (sep <= 0) {
      return true;
    }
    return isCompletedSeason(completed, rest.slice(0, sep), rest.slice(sep + 2));
  });
}
