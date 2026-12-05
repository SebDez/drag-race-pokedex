import type { Contestant } from '../models/contestant.model';

/** Stable identity for dedupe / multi-select (wiki URL, else normalized drag name). */
export function contestantIdentityKey(c: Contestant): string {
  const url = (c.wikiUrl ?? '').trim();
  if (url.length > 0) {
    return url;
  }
  return (c.dragName ?? '').trim().toLowerCase();
}
