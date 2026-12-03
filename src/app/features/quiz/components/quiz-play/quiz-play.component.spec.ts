import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import type { AnswerMode, QuizQuestion } from '@app/core/quiz/models/quiz.model';
import { QuizStore } from '@app/core/quiz/store/quiz.store';
import { ImageLightboxService } from '@app/shared/ui/image-lightbox/image-lightbox.service';
import { provideTranslateMock } from '@app/testing/translate-mock';
import { QuizPlayComponent } from './quiz-play.component';

function makeQuestion(overrides: Partial<QuizQuestion> = {}): QuizQuestion {
  return {
    id: 'q1',
    type: 'whoIsThis',
    imageUrl: 'https://example.com/Alpha.jpg',
    promptKey: 'quiz.questions.whoIsThis',
    promptParams: {},
    correctAnswers: ['Alpha'],
    correctAnswerWikis: [],
    duoOptions: ['Alpha', 'Beta'],
    squareOptions: ['Alpha', 'Beta', 'Gamma', 'Delta'],
    cashSuggestions: ['Alpha', 'Alaska', 'Alyssa Edwards'],
    answerImages: {
      Alpha: 'https://example.com/Alpha.jpg',
      Beta: 'https://example.com/Beta.jpg',
    },
    ...overrides,
  };
}

describe('QuizPlayComponent', () => {
  const currentQuestion = signal<QuizQuestion | null>(makeQuestion());
  const selectedMode = signal<AnswerMode | null>(null);
  const currentIndex = signal(0);
  const totalQuestions = signal(10);
  const selectModeSpy = vi.fn((mode: AnswerMode) => selectedMode.set(mode));
  const submitAnswerSpy = vi.fn();
  const backToSetupSpy = vi.fn();

  beforeEach(async () => {
    currentQuestion.set(makeQuestion());
    selectedMode.set(null);
    currentIndex.set(0);
    selectModeSpy.mockClear();
    submitAnswerSpy.mockClear();
    backToSetupSpy.mockClear();

    await TestBed.configureTestingModule({
      imports: [QuizPlayComponent],
      providers: [
        provideTranslateMock({
          'quiz.play.mysteryAlt': 'Mystery queen',
          'quiz.modes.duo.short': 'Duo',
          'quiz.modes.cash.short': 'Cash',
        }),
        {
          provide: QuizStore,
          useValue: {
            currentQuestion,
            selectedMode,
            currentIndex,
            totalQuestions,
            selectMode: selectModeSpy,
            submitAnswer: submitAnswerSpy,
            backToSetup: backToSetupSpy,
          },
        },
        ImageLightboxService,
      ],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.inject(ImageLightboxService).close();
  });

  function create(): { fixture: ReturnType<typeof TestBed.createComponent<QuizPlayComponent>>; cmp: QuizPlayComponent } {
    const fixture = TestBed.createComponent(QuizPlayComponent);
    fixture.detectChanges();
    return { fixture, cmp: fixture.componentInstance };
  }

  it('exposes duo/square options from the selected mode', () => {
    const { cmp } = create();
    expect(cmp['options']()).toEqual([]);

    selectedMode.set('duo');
    expect(cmp['options']()).toEqual(['Alpha', 'Beta']);

    selectedMode.set('square');
    expect(cmp['options']()).toEqual(['Alpha', 'Beta', 'Gamma', 'Delta']);

    selectedMode.set('cash');
    expect(cmp['options']()).toEqual([]);
  });

  it('opens lightbox with mystery alt, and franchise alt for season winners', () => {
    const { cmp } = create();
    const lightbox = TestBed.inject(ImageLightboxService);

    cmp['openLightbox']();
    expect(lightbox.active()?.alt).toBe('Mystery queen');

    currentQuestion.set(
      makeQuestion({
        type: 'seasonWinner',
        promptParams: { franchise: "RuPaul's Drag Race UK" },
      }),
    );
    cmp['openLightbox']();
    expect(lightbox.active()?.alt).toBe("RuPaul's Drag Race UK");
  });

  it('submits duo answers and clears cash draft state', () => {
    const { cmp } = create();
    selectedMode.set('duo');
    cmp['cashQuery'].set('draft');
    cmp['cashActiveIndex'].set(1);

    cmp['onSelectOption']('Alpha');
    expect(submitAnswerSpy).toHaveBeenCalledWith('Alpha');
    expect(cmp['cashQuery']()).toBe('');
    expect(cmp['cashActiveIndex']()).toBe(-1);
  });

  it('confirms quit by resetting local state and returning to setup', () => {
    const { cmp, fixture } = create();
    const lightbox = TestBed.inject(ImageLightboxService);
    lightbox.open('https://example.com/Alpha.jpg');
    cmp['cashQuery'].set('Ala');
    cmp['onQuit']();
    fixture.detectChanges();
    expect(cmp['quitConfirmOpen']()).toBe(true);

    cmp['confirmQuit']();
    expect(cmp['quitConfirmOpen']()).toBe(false);
    expect(cmp['cashQuery']()).toBe('');
    expect(lightbox.active()).toBeNull();
    expect(backToSetupSpy).toHaveBeenCalled();
  });

  it('cancels quit on Escape when lightbox is closed', () => {
    const { cmp } = create();
    cmp['onQuit']();
    const event = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
    cmp['onEscape'](event);
    expect(cmp['quitConfirmOpen']()).toBe(false);
  });

  it('navigates cash suggestions with arrows and submits on Enter', () => {
    const { cmp } = create();
    selectedMode.set('cash');
    cmp['onCashQueryChange']('Al');
    expect(cmp['cashResults']().length).toBeGreaterThan(0);

    cmp['onCashKeydown'](new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    expect(cmp['cashActiveIndex']()).toBe(0);

    cmp['onCashKeydown'](new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(submitAnswerSpy).toHaveBeenCalled();
  });
});
