import type { Contestant } from '@app/core/contestants/models/contestant.model';
import { generateQuizQuestions } from './quiz-question-generator.util';

function queen(
  name: string,
  franchise: string,
  opts?: { winner?: boolean; season?: string },
): Contestant {
  return {
    dragName: name,
    imageUrl: `https://example.com/${name}.jpg`,
    wikiUrl: '',
    seasons: [
      {
        franchise,
        season: opts?.season ?? '1',
        rawPlace: opts?.winner ? '1st' : '5th',
        places: [opts?.winner ? 1 : 5],
        mainPlace: opts?.winner ? 1 : 5,
        isWinner: !!opts?.winner,
        challengeWins: 1,
      },
    ],
    firstFranchise: franchise,
    miniPromoImageUrl: `https://example.com/${name}-mini.jpg`,
    totalChallengeWins: 1,
    isWinner: !!opts?.winner,
    firstFranchiseCountry: 'United States',
    age: null,
    dateOfBirth: '',
    city: '',
    ethnicity: '',
    hometown: '',
    location: '',
    birthplace: '',
    gender: '',
    pronouns: '',
  };
}

describe('generateQuizQuestions', () => {
  const pool: Contestant[] = [
    queen('Alpha', "RuPaul's Drag Race", { winner: true, season: '1' }),
    queen('Beta', "RuPaul's Drag Race"),
    queen('Gamma', "RuPaul's Drag Race UK", { winner: true, season: '1' }),
    queen('Delta', "RuPaul's Drag Race UK"),
    queen('Epsilon', "Canada's Drag Race", { winner: true, season: '1' }),
    queen('Zeta', "Canada's Drag Race"),
  ];

  it('generates the requested number of questions', () => {
    const questions = generateQuizQuestions(pool, {
      questionCount: 10,
      franchises: [],
    });
    expect(questions.length).toBeGreaterThan(0);
    expect(questions.length).toBeLessThanOrEqual(10);
    for (const q of questions) {
      expect(q.duoOptions.length).toBe(2);
      expect(q.correctAnswers.length).toBeGreaterThan(0);
      expect(q.duoOptions).toContain(q.correctAnswers[0]);
      expect(q.cashSuggestions.length).toBeGreaterThan(0);
    }
  });

  it('returns empty when pool is too small', () => {
    expect(
      generateQuizQuestions([pool[0]], { questionCount: 10, franchises: [] }),
    ).toEqual([]);
  });

  it('excludes queens who only appear on unfinished seasons', () => {
    const unfinishedOnly = queen('Flesh', "RuPaul's Drag Race UK", { season: '8' });
    unfinishedOnly.seasons[0] = {
      ...unfinishedOnly.seasons[0],
      rawPlace: 'TBA',
      places: [],
      mainPlace: 0,
      isWinner: false,
      challengeWins: 0,
    };
    unfinishedOnly.isWinner = false;
    unfinishedOnly.totalChallengeWins = 0;

    const questions = generateQuizQuestions([...pool, unfinishedOnly], {
      questionCount: 10,
      franchises: ["RuPaul's Drag Race UK"],
    });

    expect(questions.length).toBeGreaterThan(0);
    for (const q of questions) {
      expect([...q.duoOptions, ...q.squareOptions, ...q.cashSuggestions]).not.toContain('Flesh');
      expect(q.correctAnswers).not.toContain('Flesh');
    }
  });

  it('keeps duo/square/cash proposals inside the selected franchises', () => {
    const allowedFranchises = ["RuPaul's Drag Race", "RuPaul's Drag Race UK"];
    const allowedNames = new Set(['Alpha', 'Beta', 'Gamma', 'Delta']);
    const questions = generateQuizQuestions(pool, {
      questionCount: 10,
      franchises: allowedFranchises,
    });

    expect(questions.length).toBeGreaterThan(0);

    for (const q of questions) {
      if (q.type === 'firstFranchise') {
        for (const option of [...q.duoOptions, ...q.squareOptions, ...q.cashSuggestions]) {
          expect(allowedFranchises).toContain(option);
        }
        continue;
      }

      for (const option of [...q.duoOptions, ...q.squareOptions, ...q.cashSuggestions]) {
        expect(allowedNames.has(option)).toBe(true);
      }
      for (const answer of q.correctAnswers) {
        expect(allowedNames.has(answer)).toBe(true);
      }
      if (q.type === 'seasonWinner') {
        expect(allowedFranchises).toContain(q.promptParams['franchise']);
      }
    }
  });

  it('skips franchise and season-winner questions when only one franchise is selected', () => {
    const questions = generateQuizQuestions(pool, {
      questionCount: 10,
      franchises: ["RuPaul's Drag Race"],
    });

    expect(questions.length).toBeGreaterThan(0);
    for (const q of questions) {
      expect(q.type).toBe('whoIsThis');
    }
  });

  it('attaches a franchise image on season-winner questions', () => {
    const questions = generateQuizQuestions(pool, {
      questionCount: 10,
      franchises: [],
    }).filter((q) => q.type === 'seasonWinner');

    expect(questions.length).toBeGreaterThan(0);
    for (const q of questions) {
      expect(q.imageUrl).toBeTruthy();
      expect(q.imageUrl).toContain('/assets/images/franchises/');
    }
  });

  it('attaches answerImages for correct answers and options', () => {
    const questions = generateQuizQuestions(pool, {
      questionCount: 10,
      franchises: [],
    });

    expect(questions.length).toBeGreaterThan(0);
    for (const q of questions) {
      expect(q.answerImages).toBeTruthy();
      for (const answer of q.correctAnswers) {
        expect(q.answerImages[answer]).toBeTruthy();
      }
      for (const option of q.duoOptions) {
        expect(q.answerImages[option]).toBeTruthy();
      }
      if (q.type === 'firstFranchise') {
        for (const option of q.duoOptions) {
          expect(q.answerImages[option]).toContain('/assets/images/franchises/');
        }
      } else {
        for (const answer of q.correctAnswers) {
          expect(q.answerImages[answer]).toContain('https://example.com/');
        }
      }
    }
  });

  it('uses only winners as season-winner proposals, preferring same franchise', () => {
    const enriched: Contestant[] = [
      ...pool,
      queen('RpdrS2', "RuPaul's Drag Race", { winner: true, season: '2' }),
      queen('RpdrS3', "RuPaul's Drag Race", { winner: true, season: '3' }),
      queen('RpdrS4', "RuPaul's Drag Race", { winner: true, season: '4' }),
      queen('NonWinner', "RuPaul's Drag Race", { season: '2' }),
      queen('UkS2', "RuPaul's Drag Race UK", { winner: true, season: '2' }),
    ];

    const questions = generateQuizQuestions(enriched, {
      questionCount: 10,
      franchises: [],
    }).filter((q) => q.type === 'seasonWinner');

    expect(questions.length).toBeGreaterThan(0);

    const allWinners = new Set([
      'Alpha',
      'Gamma',
      'Epsilon',
      'RpdrS2',
      'RpdrS3',
      'RpdrS4',
      'UkS2',
    ]);
    const rpdrWinners = new Set(['Alpha', 'RpdrS2', 'RpdrS3', 'RpdrS4']);

    for (const q of questions) {
      for (const option of [...q.duoOptions, ...q.squareOptions, ...q.cashSuggestions]) {
        expect(allWinners.has(option)).toBe(true);
      }
      expect(q.duoOptions).not.toContain('NonWinner');
      expect(q.squareOptions).not.toContain('NonWinner');
      expect(q.duoOptions).not.toContain('Beta');

      if (q.promptParams['franchise'] === "RuPaul's Drag Race" && q.squareOptions.length === 4) {
        for (const option of q.squareOptions) {
          expect(rpdrWinners.has(option)).toBe(true);
        }
      }
    }
  });
});
