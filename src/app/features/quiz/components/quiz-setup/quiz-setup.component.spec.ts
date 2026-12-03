import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { FRANCHISE_NAMES } from '@app/core/contestants/constants/franchises.constants';
import { QuizStore } from '@app/core/quiz/store/quiz.store';
import { provideTranslateMock } from '@app/testing/translate-mock';
import { QuizSetupComponent } from './quiz-setup.component';

describe('QuizSetupComponent', () => {
  const showCustom = signal(false);
  const customFranchises = signal<string[]>([]);
  const loading = signal(false);
  const error = signal<string | null>(null);
  const startQuickSpy = vi.fn();
  const startCustomSpy = vi.fn();
  const setShowCustomSpy = vi.fn((open: boolean) => showCustom.set(open));
  const toggleFranchiseSpy = vi.fn((franchise: string) => {
    const next = new Set(customFranchises());
    if (next.has(franchise)) {
      next.delete(franchise);
    } else {
      next.add(franchise);
    }
    customFranchises.set([...next]);
  });

  beforeEach(async () => {
    showCustom.set(false);
    customFranchises.set([]);
    loading.set(false);
    error.set(null);
    startQuickSpy.mockClear();
    startCustomSpy.mockClear();
    setShowCustomSpy.mockClear();
    toggleFranchiseSpy.mockClear();

    await TestBed.configureTestingModule({
      imports: [QuizSetupComponent],
      providers: [
        provideTranslateMock(),
        {
          provide: QuizStore,
          useValue: {
            showCustom,
            customFranchises,
            loading,
            error,
            startQuick: startQuickSpy,
            startCustom: startCustomSpy,
            setShowCustom: setShowCustomSpy,
            toggleFranchise: toggleFranchiseSpy,
          },
        },
      ],
    }).compileComponents();
  });

  it('delegates quick/custom start and franchise toggles to the store', () => {
    const fixture = TestBed.createComponent(QuizSetupComponent);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    const franchise = FRANCHISE_NAMES[0];

    cmp['onQuickStart']();
    expect(startQuickSpy).toHaveBeenCalled();

    cmp['onToggleCustom']();
    expect(setShowCustomSpy).toHaveBeenCalledWith(true);

    cmp['onToggleFranchise'](franchise);
    expect(toggleFranchiseSpy).toHaveBeenCalledWith(franchise);
    expect(cmp['isFranchiseSelected'](franchise)).toBe(true);

    cmp['onStartCustom']();
    expect(startCustomSpy).toHaveBeenCalled();
  });
});
