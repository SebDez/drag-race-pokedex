import { normalizeAnswer } from './answer-normalize.util';

/** Rank cash autocomplete so the correct answer stays reachable within the result cap. */
export function rankCashSuggestions(
  suggestions: readonly string[],
  draft: string,
  correctAnswers: readonly string[],
  maxResults: number,
): string[] {
  const normalizedDraft = normalizeAnswer(draft);
  if (!normalizedDraft || maxResults <= 0) {
    return [];
  }

  const matches = suggestions.filter((suggestion) =>
    normalizeAnswer(suggestion).includes(normalizedDraft),
  );

  const correctSet = new Set(correctAnswers.map((answer) => normalizeAnswer(answer)));

  matches.sort((a, b) => {
    const aNorm = normalizeAnswer(a);
    const bNorm = normalizeAnswer(b);
    const aCorrect = correctSet.has(aNorm) ? 0 : 1;
    const bCorrect = correctSet.has(bNorm) ? 0 : 1;
    if (aCorrect !== bCorrect) {
      return aCorrect - bCorrect;
    }
    const aStarts = aNorm.startsWith(normalizedDraft) ? 0 : 1;
    const bStarts = bNorm.startsWith(normalizedDraft) ? 0 : 1;
    if (aStarts !== bStarts) {
      return aStarts - bStarts;
    }
    return a.localeCompare(b);
  });

  return matches.slice(0, maxResults);
}

/** Prefer an exact suggestion match; otherwise allow free-text cash submit. */
export function resolveCashSubmitValue(
  draft: string,
  suggestions: readonly string[],
): string | null {
  const trimmed = draft.trim();
  if (!trimmed) {
    return null;
  }

  const normalizedDraft = normalizeAnswer(trimmed);
  const exact = suggestions.find((suggestion) => normalizeAnswer(suggestion) === normalizedDraft);
  return exact ?? trimmed;
}
