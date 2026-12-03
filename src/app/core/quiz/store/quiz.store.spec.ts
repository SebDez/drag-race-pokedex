import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import type { QuizQuestion } from '../models/quiz.model';
import { QUIZ_DATA_PROVIDER } from '../providers/quiz.provider';
import { QuizImagePrefetchService } from '../services/quiz-image-prefetch.service';
import { QuizPrefsService } from '../services/quiz-prefs.service';
import { QuizStore } from './quiz.store';

function question(id: string, correct: string): QuizQuestion {
  return {
    id,
    type: 'whoIsThis',
    imageUrl: `https://example.com/${correct}.jpg`,
    promptKey: 'quiz.questions.whoIsThis',
    promptParams: {},
    correctAnswers: [correct],
    correctAnswerWikis: [],
    duoOptions: [correct, 'Other'],
    squareOptions: [correct, 'Other', 'Third', 'Fourth'],
    cashSuggestions: [correct, 'Other', 'Third', 'Fourth'],
    answerImages: {
      [correct]: `https://example.com/${correct}.jpg`,
      Other: 'https://example.com/Other.jpg',
    },
  };
}

const prefetchMock = {
  startBackgroundWarming: () => undefined,
  clear: () => undefined,
};

describe('QuizStore feedback flow', () => {
  let store: QuizStore;
  let questions: QuizQuestion[];

  beforeEach(() => {
    questions = [question('q1', 'Alpha'), question('q2', 'Beta')];

    TestBed.configureTestingModule({
      providers: [
        QuizStore,
        {
          provide: QUIZ_DATA_PROVIDER,
          useValue: {
            generateQuestions: () => of(questions),
          },
        },
        {
          provide: QuizPrefsService,
          useValue: {
            load: () => ({ franchises: [] }),
            save: () => undefined,
          },
        },
        { provide: QuizImagePrefetchService, useValue: prefetchMock },
      ],
    });

    store = TestBed.inject(QuizStore);
  });

  function startAndAnswer(answer: string): void {
    store.startQuick();
    expect(store.phase()).toBe('playing');
    store.selectMode('duo');
    store.submitAnswer(answer);
  }

  it('moves to feedback without advancing the index on submitAnswer', () => {
    startAndAnswer('Alpha');

    expect(store.phase()).toBe('feedback');
    expect(store.currentIndex()).toBe(0);
    expect(store.lastAnswer()?.correct).toBe(true);
    expect(store.lastAnswer()?.points).toBe(2);
    expect(store.score()).toBe(2);
  });

  it('continueAfterFeedback advances to the next question', () => {
    startAndAnswer('Other');

    expect(store.phase()).toBe('feedback');
    expect(store.lastAnswer()?.correct).toBe(false);

    store.continueAfterFeedback();

    expect(store.phase()).toBe('playing');
    expect(store.currentIndex()).toBe(1);
    expect(store.selectedMode()).toBeNull();
    expect(store.currentQuestion()?.id).toBe('q2');
  });

  it('shows feedback on the last question then goes to recap', () => {
    startAndAnswer('Alpha');
    store.continueAfterFeedback();

    store.selectMode('cash');
    store.submitAnswer('Beta');

    expect(store.phase()).toBe('feedback');
    expect(store.currentIndex()).toBe(1);
    expect(store.lastAnswer()?.correct).toBe(true);
    expect(store.lastAnswer()?.points).toBe(10);

    store.continueAfterFeedback();

    expect(store.phase()).toBe('recap');
    expect(store.correctCount()).toBe(2);
    expect(store.score()).toBe(12);
  });

  it('ignores continueAfterFeedback outside feedback phase', () => {
    store.startQuick();
    store.continueAfterFeedback();
    expect(store.phase()).toBe('playing');
    expect(store.currentIndex()).toBe(0);
  });

  it('starts image warming in background then clears on setup', () => {
    const clear = vi.fn();
    const startBackgroundWarming = vi.fn();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        QuizStore,
        {
          provide: QUIZ_DATA_PROVIDER,
          useValue: { generateQuestions: () => of(questions) },
        },
        {
          provide: QuizPrefsService,
          useValue: { load: () => ({ franchises: [] }), save: () => undefined },
        },
        {
          provide: QuizImagePrefetchService,
          useValue: { startBackgroundWarming, clear },
        },
      ],
    });
    const localStore = TestBed.inject(QuizStore);
    localStore.startQuick();
    expect(startBackgroundWarming).toHaveBeenCalledWith(questions);
    expect(localStore.phase()).toBe('playing');
    clear.mockClear();
    localStore.backToSetup();
    expect(clear).toHaveBeenCalled();
    expect(localStore.phase()).toBe('setup');
  });
});

describe('QuizStore startQuiz concurrency', () => {
  it('keeps only the latest start request', () => {
    const first$ = new Subject<QuizQuestion[]>();
    const secondQuestions = [question('latest', 'Gamma')];
    let call = 0;

    TestBed.configureTestingModule({
      providers: [
        QuizStore,
        {
          provide: QUIZ_DATA_PROVIDER,
          useValue: {
            generateQuestions: () => {
              call += 1;
              return call === 1 ? first$.asObservable() : of(secondQuestions);
            },
          },
        },
        {
          provide: QuizPrefsService,
          useValue: {
            load: () => ({ franchises: [] }),
            save: () => undefined,
          },
        },
        { provide: QuizImagePrefetchService, useValue: prefetchMock },
      ],
    });

    const store = TestBed.inject(QuizStore);
    store.startQuick();
    store.startQuick();

    first$.next([question('stale', 'Alpha')]);
    first$.complete();

    expect(store.phase()).toBe('playing');
    expect(store.currentQuestion()?.id).toBe('latest');
    expect(store.totalQuestions()).toBe(1);
  });
});
