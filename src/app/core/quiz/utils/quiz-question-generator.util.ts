import type { Contestant } from '@app/core/contestants/models/contestant.model';
import { franchiseImageUrl } from '@app/core/contestants/constants/franchise-images.constants';
import {
  buildCompletedSeasonKeys,
  hasCompletedSeasonAppearance,
} from '@app/core/contestants/utils/completed-seasons.util';
import type {
  QuizAnswerWiki,
  QuizConfig,
  QuizQuestion,
  QuizQuestionType,
} from '../models/quiz.model';
import { QUIZ_QUESTION_TYPES } from '../models/quiz.model';

interface SeasonWinnerCandidate {
  franchise: string;
  season: string;
  winners: string[];
  imageUrl: string | null;
}

function wikiEntry(c: Contestant): QuizAnswerWiki | null {
  const wikiUrl = (c.wikiUrl ?? '').trim();
  if (!wikiUrl) {
    return null;
  }
  return { name: c.dragName, wikiUrl };
}

function wikisForNames(pool: Contestant[], names: string[]): QuizAnswerWiki[] {
  const wanted = new Set(names);
  const byName = new Map<string, QuizAnswerWiki>();
  for (const c of pool) {
    if (!wanted.has(c.dragName) || byName.has(c.dragName)) {
      continue;
    }
    const entry = wikiEntry(c);
    if (entry) {
      byName.set(c.dragName, entry);
    }
  }
  return names.map((name) => byName.get(name)).filter((e): e is QuizAnswerWiki => !!e);
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickRandom<T>(items: T[]): T | undefined {
  if (items.length === 0) {
    return undefined;
  }
  return items[Math.floor(Math.random() * items.length)];
}

function uniqueStrings(values: string[]): string[] {
  return [...new Set(values.filter((v) => v.trim().length > 0))];
}

/** Quiz images use the main wiki `imageUrl` only (promo is reserved for detail). */
function contestantImage(c: Contestant): string | null {
  const url = c.imageUrl?.trim();
  return url || null;
}

function collectAnswerLabels(parts: string[][]): string[] {
  return uniqueStrings(parts.flat());
}

function answerImagesForNames(
  pool: Contestant[],
  labels: string[],
): Record<string, string> {
  const byName = new Map<string, string>();
  for (const c of pool) {
    if (byName.has(c.dragName)) {
      continue;
    }
    const url = contestantImage(c);
    if (url) {
      byName.set(c.dragName, url);
    }
  }
  const result: Record<string, string> = {};
  for (const label of labels) {
    const url = byName.get(label);
    if (url) {
      result[label] = url;
    }
  }
  return result;
}

function answerImagesForFranchises(labels: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  for (const label of labels) {
    result[label] = franchiseImageUrl(label);
  }
  return result;
}

/**
 * Queens who competed in at least one of the selected franchises (or all if empty).
 * Always requires ≥1 completed-season appearance so ongoing-only casts cannot empty the quiz
 * into ambiguous TBA answers — independent of the Queendex `hideIncompleteSeasons` UI filter.
 */
function filterContestants(all: Contestant[], franchises: string[]): Contestant[] {
  const completed = buildCompletedSeasonKeys(all);
  const withCompletedSeasons = all.filter((c) => hasCompletedSeasonAppearance(c, completed));
  if (franchises.length === 0) {
    return withCompletedSeasons;
  }
  const set = new Set(franchises);
  return withCompletedSeasons.filter((c) => c.seasons.some((s) => set.has(s.franchise)));
}

function buildSeasonWinners(
  pool: Contestant[],
  franchises: string[],
): SeasonWinnerCandidate[] {
  const allowed =
    franchises.length === 0 ? null : new Set(franchises);
  const byKey = new Map<string, SeasonWinnerCandidate>();

  for (const c of pool) {
    for (const season of c.seasons) {
      if (!season.isWinner) {
        continue;
      }
      if (allowed && !allowed.has(season.franchise)) {
        continue;
      }
      const key = `${season.franchise}::${season.season}`;
      const existing = byKey.get(key);
      if (existing) {
        if (!existing.winners.includes(c.dragName)) {
          existing.winners.push(c.dragName);
        }
        if (!existing.imageUrl) {
          existing.imageUrl = contestantImage(c);
        }
      } else {
        byKey.set(key, {
          franchise: season.franchise,
          season: season.season,
          winners: [c.dragName],
          imageUrl: contestantImage(c),
        });
      }
    }
  }

  return [...byKey.values()];
}

function buildOptions(
  correct: string,
  distractorPool: string[],
  count: number,
): string[] | null {
  const distractors = shuffle(
    uniqueStrings(distractorPool).filter((d) => d !== correct),
  ).slice(0, count - 1);

  if (distractors.length < count - 1) {
    return null;
  }

  return shuffle([correct, ...distractors]);
}

function createWhoIsThis(
  target: Contestant,
  namePool: string[],
  pool: Contestant[],
  id: string,
): QuizQuestion | null {
  const correct = target.dragName;
  const duoOptions = buildOptions(correct, namePool, 2);
  const squareOptions = buildOptions(correct, namePool, 4);
  if (!duoOptions) {
    return null;
  }
  const square = squareOptions ?? duoOptions;
  const wiki = wikiEntry(target);
  const labels = collectAnswerLabels([
    [correct],
    duoOptions,
    square,
    namePool,
  ]);
  return {
    id,
    type: 'whoIsThis',
    imageUrl: contestantImage(target),
    promptKey: 'quiz.questions.whoIsThis',
    promptParams: {},
    correctAnswers: [correct],
    correctAnswerWikis: wiki ? [wiki] : [],
    duoOptions,
    squareOptions: square,
    cashSuggestions: namePool,
    answerImages: answerImagesForNames(pool, labels),
  };
}

function createFirstFranchise(
  target: Contestant,
  franchisePool: string[],
  id: string,
): QuizQuestion | null {
  const correct = target.firstFranchise;
  const duoOptions = buildOptions(correct, franchisePool, 2);
  const squareOptions = buildOptions(correct, franchisePool, 4);
  if (!duoOptions) {
    return null;
  }
  const square = squareOptions ?? duoOptions;
  const wiki = wikiEntry(target);
  const labels = collectAnswerLabels([
    [correct],
    duoOptions,
    square,
    franchisePool,
  ]);
  return {
    id,
    type: 'firstFranchise',
    imageUrl: contestantImage(target),
    promptKey: 'quiz.questions.firstFranchise',
    promptParams: {},
    correctAnswers: [correct],
    // Wiki of the pictured queen (answer itself is a franchise name).
    correctAnswerWikis: wiki ? [wiki] : [],
    duoOptions,
    squareOptions: square,
    cashSuggestions: franchisePool,
    answerImages: answerImagesForFranchises(labels),
  };
}

/** Unique winner drag names, optionally limited to one franchise. */
function winnerNames(
  winners: SeasonWinnerCandidate[],
  franchise?: string,
): string[] {
  return uniqueStrings(
    winners
      .filter((w) => franchise === undefined || w.franchise === franchise)
      .flatMap((w) => w.winners),
  );
}

/**
 * Build N options for a season-winner question.
 * Distractors are winners only: prefer same franchise (other seasons), then other franchises.
 */
function buildSeasonWinnerOptions(
  correctAnswers: string[],
  sameFranchiseWinners: string[],
  otherFranchiseWinners: string[],
  count: number,
): string[] | null {
  const primary = correctAnswers[0];
  if (!primary) {
    return null;
  }
  const exclude = new Set(correctAnswers);
  const needed = count - 1;
  const distractors: string[] = [];

  const preferred = shuffle(sameFranchiseWinners.filter((d) => !exclude.has(d)));
  distractors.push(...preferred);

  if (distractors.length < needed) {
    const fallback = shuffle(
      otherFranchiseWinners.filter((d) => !exclude.has(d) && !distractors.includes(d)),
    );
    distractors.push(...fallback.slice(0, needed - distractors.length));
  }

  if (distractors.length < needed) {
    return null;
  }

  return shuffle([primary, ...distractors.slice(0, needed)]);
}

function createSeasonWinner(
  candidate: SeasonWinnerCandidate,
  pool: Contestant[],
  allWinners: SeasonWinnerCandidate[],
  id: string,
): QuizQuestion | null {
  const sameFranchiseWinners = winnerNames(allWinners, candidate.franchise);
  const allWinnerLabels = winnerNames(allWinners);
  const sameSet = new Set(sameFranchiseWinners);
  const otherFranchiseWinners = allWinnerLabels.filter((name) => !sameSet.has(name));

  const duoOptions = buildSeasonWinnerOptions(
    candidate.winners,
    sameFranchiseWinners,
    otherFranchiseWinners,
    2,
  );
  const squareOptions = buildSeasonWinnerOptions(
    candidate.winners,
    sameFranchiseWinners,
    otherFranchiseWinners,
    4,
  );
  if (!duoOptions) {
    return null;
  }
  const square = squareOptions ?? duoOptions;
  const labels = collectAnswerLabels([
    candidate.winners,
    duoOptions,
    square,
    allWinnerLabels,
  ]);
  return {
    id,
    type: 'seasonWinner',
    imageUrl: franchiseImageUrl(candidate.franchise),
    promptKey: 'quiz.questions.seasonWinner',
    promptParams: {
      season: candidate.season,
      franchise: candidate.franchise,
    },
    correctAnswers: [...candidate.winners],
    correctAnswerWikis: wikisForNames(pool, candidate.winners),
    duoOptions,
    squareOptions: square,
    cashSuggestions: allWinnerLabels,
    answerImages: answerImagesForNames(pool, labels),
  };
}

function nextType(index: number, types: readonly QuizQuestionType[]): QuizQuestionType {
  return types[index % types.length];
}

/**
 * With a single selected franchise, franchise/winner prompts are trivial or redundant.
 */
function enabledQuestionTypes(
  selectedFranchises: string[],
  franchisePool: string[],
): QuizQuestionType[] {
  const singleSelectedFranchise = selectedFranchises.length === 1;
  return QUIZ_QUESTION_TYPES.filter((type) => {
    if (type === 'firstFranchise') {
      return franchisePool.length >= 2 && !singleSelectedFranchise;
    }
    if (type === 'seasonWinner') {
      return !singleSelectedFranchise;
    }
    return true;
  });
}

/**
 * Builds a shuffled quiz from local contestant data.
 * Falls back across types when a pool is too small for a given question.
 */
export function generateQuizQuestions(
  allContestants: Contestant[],
  config: QuizConfig,
): QuizQuestion[] {
  const pool = filterContestants(allContestants, config.franchises);
  if (pool.length < 2) {
    return [];
  }

  // Duo / square / cash options stay inside the selected franchise pool.
  const namePool = uniqueStrings(pool.map((c) => c.dragName));
  const franchisePool =
    config.franchises.length > 0
      ? uniqueStrings(config.franchises)
      : uniqueStrings(pool.map((c) => c.firstFranchise));
  const enabledTypes = enabledQuestionTypes(config.franchises, franchisePool);
  if (enabledTypes.length === 0) {
    return [];
  }
  const winners = buildSeasonWinners(pool, config.franchises);

  const whoCandidates = shuffle(pool.filter((c) => !!contestantImage(c)));
  const franchiseCandidates = shuffle(
    pool.filter((c) => !!contestantImage(c) && !!c.firstFranchise),
  );
  const winnerCandidates = shuffle(winners);

  let whoIdx = 0;
  let franchiseIdx = 0;
  let winnerIdx = 0;
  const usedWho = new Set<string>();
  const usedFranchise = new Set<string>();
  const usedWinner = new Set<string>();

  const questions: QuizQuestion[] = [];
  let attempt = 0;
  const maxAttempts = config.questionCount * 8;

  while (questions.length < config.questionCount && attempt < maxAttempts) {
    const preferred = nextType(questions.length + attempt, enabledTypes);
    const tryOrder: QuizQuestionType[] = [
      preferred,
      ...enabledTypes.filter((t) => t !== preferred),
    ];

    let created: QuizQuestion | null = null;

    for (const type of tryOrder) {
      if (type === 'whoIsThis') {
        while (whoIdx < whoCandidates.length && !created) {
          const target = whoCandidates[whoIdx++];
          if (usedWho.has(target.dragName)) {
            continue;
          }
          const q = createWhoIsThis(
            target,
            namePool,
            pool,
            `q-${questions.length}-who`,
          );
          if (q) {
            usedWho.add(target.dragName);
            created = q;
          }
        }
      } else if (type === 'firstFranchise') {
        while (franchiseIdx < franchiseCandidates.length && !created) {
          const target = franchiseCandidates[franchiseIdx++];
          if (usedFranchise.has(target.dragName)) {
            continue;
          }
          const q = createFirstFranchise(
            target,
            franchisePool,
            `q-${questions.length}-fr`,
          );
          if (q) {
            usedFranchise.add(target.dragName);
            created = q;
          }
        }
      } else {
        while (winnerIdx < winnerCandidates.length && !created) {
          const candidate = winnerCandidates[winnerIdx++];
          const key = `${candidate.franchise}::${candidate.season}`;
          if (usedWinner.has(key)) {
            continue;
          }
          const q = createSeasonWinner(
            candidate,
            pool,
            winners,
            `q-${questions.length}-win`,
          );
          if (q) {
            usedWinner.add(key);
            created = q;
          }
        }
      }

      if (created) {
        break;
      }
    }

    attempt++;
    if (created) {
      questions.push(created);
    } else {
      break;
    }
  }

  return questions;
}

/** Exposed for tests / edge cases */
export function pickRandomContestant(pool: Contestant[]): Contestant | undefined {
  return pickRandom(pool);
}
