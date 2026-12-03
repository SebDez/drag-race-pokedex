import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import type { QuizQuestion, QuizRecapItem } from '@app/core/quiz/models/quiz.model';
import { QuizStore } from '@app/core/quiz/store/quiz.store';
import { ImageLightboxService } from '@app/shared/ui/image-lightbox/image-lightbox.service';
import { provideTranslateMock } from '@app/testing/translate-mock';
import { QuizRecapComponent } from './quiz-recap.component';

function makeQuestion(): QuizQuestion {
  return {
    id: 'q1',
    type: 'whoIsThis',
    imageUrl: 'https://example.com/Alpha.jpg',
    promptKey: 'quiz.questions.whoIsThis',
    promptParams: {},
    correctAnswers: ['Alpha', 'Alyssa'],
    correctAnswerWikis: [],
    duoOptions: ['Alpha', 'Beta'],
    squareOptions: ['Alpha', 'Beta', 'Gamma', 'Delta'],
    cashSuggestions: ['Alpha', 'Beta'],
    answerImages: { Alpha: 'https://example.com/Alpha.jpg' },
  };
}

describe('QuizRecapComponent', () => {
  const score = signal(0);
  const maxScore = signal(100);
  const recapItems = signal<QuizRecapItem[]>([]);
  const correctCount = signal(0);
  const totalQuestions = signal(10);
  const replaySpy = vi.fn();
  const backSpy = vi.fn();

  beforeEach(async () => {
    score.set(80);
    maxScore.set(100);
    replaySpy.mockClear();
    backSpy.mockClear();

    await TestBed.configureTestingModule({
      imports: [QuizRecapComponent],
      providers: [
        provideRouter([]),
        provideTranslateMock({
          'quiz.play.mysteryAlt': 'Mystery',
          'quiz.recap.vibeHigh': 'high',
          'quiz.recap.vibeMid': 'mid',
          'quiz.recap.vibeLow': 'low',
        }),
        {
          provide: QuizStore,
          useValue: {
            score,
            maxScore,
            recapItems,
            correctCount,
            totalQuestions,
            replay: replaySpy,
            backToSetup: backSpy,
          },
        },
        ImageLightboxService,
      ],
    }).compileComponents();
  });

  function create(): QuizRecapComponent {
    const fixture = TestBed.createComponent(QuizRecapComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('maps vibe thresholds from score ratio', () => {
    const cmp = create();
    expect(cmp['vibeKey']()).toBe('quiz.recap.vibeHigh');

    score.set(50);
    expect(cmp['vibeKey']()).toBe('quiz.recap.vibeMid');

    score.set(10);
    expect(cmp['vibeKey']()).toBe('quiz.recap.vibeLow');
  });

  it('opens the shared lightbox and closes it before replay / setup', () => {
    const cmp = create();
    const lightbox = TestBed.inject(ImageLightboxService);

    cmp['openLightbox']('https://example.com/Alpha.jpg');
    expect(lightbox.active()?.src).toBe('https://example.com/Alpha.jpg');

    cmp['onReplay']();
    expect(lightbox.active()).toBeNull();
    expect(replaySpy).toHaveBeenCalled();

    cmp['openLightbox']('https://example.com/Alpha.jpg');
    cmp['onBackToSetup']();
    expect(lightbox.active()).toBeNull();
    expect(backSpy).toHaveBeenCalled();
  });

  it('joins multiple correct answers for display', () => {
    const cmp = create();
    expect(cmp['correctLabel'](makeQuestion().correctAnswers)).toBe('Alpha / Alyssa');
  });
});
