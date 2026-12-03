import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  Injector,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ContestantImageComponent } from '@app/shared/ui/contestant-image/contestant-image.component';
import { ImageLightboxService } from '@app/shared/ui/image-lightbox/image-lightbox.service';
import {
  ANSWER_MODE_EMOJI,
  ANSWER_MODE_POINTS,
  type AnswerMode,
} from '@app/core/quiz/models/quiz.model';
import { QuizStore } from '@app/core/quiz/store/quiz.store';
import { normalizeAnswer } from '@app/core/quiz/utils/answer-normalize.util';
import {
  rankCashSuggestions,
  resolveCashSubmitValue,
} from '@app/core/quiz/utils/cash-suggestions.util';

const MAX_CASH_RESULTS = 12;

@Component({
  selector: 'app-quiz-play',
  standalone: true,
  imports: [TranslateModule, FormsModule, ContestantImageComponent],
  templateUrl: './quiz-play.component.html',
  styleUrl: './quiz-play.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuizPlayComponent {
  private readonly cashInput = viewChild<ElementRef<HTMLInputElement>>('cashInput');
  private readonly quitStayBtn = viewChild<ElementRef<HTMLButtonElement>>('quitStayBtn');
  private readonly lightbox = inject(ImageLightboxService);

  protected readonly cashQuery = signal('');
  protected readonly cashActiveIndex = signal(-1);
  protected readonly quitConfirmOpen = signal(false);
  protected readonly modePoints = ANSWER_MODE_POINTS;
  protected readonly modeEmoji = ANSWER_MODE_EMOJI;
  protected readonly modes: AnswerMode[] = ['duo', 'square', 'cash'];

  protected readonly options = computed(() => {
    const question = this.store.currentQuestion();
    const mode = this.store.selectedMode();
    if (!question || !mode || mode === 'cash') {
      return [];
    }
    return mode === 'duo' ? question.duoOptions : question.squareOptions;
  });

  protected readonly lockedModeLabel = computed(() => {
    const mode = this.store.selectedMode();
    if (!mode) {
      return '';
    }
    const short = this.translate.instant('quiz.modes.' + mode + '.short');
    return `${ANSWER_MODE_EMOJI[mode]} ${short}`;
  });

  protected readonly cashResults = computed(() => {
    const question = this.store.currentQuestion();
    if (!question || this.store.selectedMode() !== 'cash') {
      return [];
    }

    return rankCashSuggestions(
      question.cashSuggestions,
      this.cashQuery(),
      question.correctAnswers,
      MAX_CASH_RESULTS,
    );
  });

  protected readonly cashActiveOptionId = computed(() => {
    const index = this.cashActiveIndex();
    if (index < 0) {
      return null;
    }
    return `quiz-cash-option-${index}`;
  });

  protected readonly canSubmitCash = computed(() => {
    return (
      this.store.selectedMode() === 'cash' && normalizeAnswer(this.cashQuery()).length >= 1
    );
  });

  protected readonly showCashEmpty = computed(() => {
    return this.canSubmitCash() && this.cashResults().length === 0;
  });

  constructor(
    protected readonly store: QuizStore,
    private readonly translate: TranslateService,
    private readonly injector: Injector,
  ) {
    effect(() => {
      if (!this.quitConfirmOpen()) {
        return;
      }
      afterNextRender(
        () => {
          this.quitStayBtn()?.nativeElement.focus();
        },
        { injector: this.injector },
      );
    });
  }

  @HostListener('document:keydown.escape', ['$event'])
  protected onEscape(event: Event): void {
    if (!this.quitConfirmOpen()) {
      return;
    }
    // Let the shared image lightbox consume Escape when stacked above this dialog.
    if (this.lightbox.active()) {
      return;
    }
    event.preventDefault();
    this.cancelQuit();
  }

  protected onQuit(): void {
    this.quitConfirmOpen.set(true);
  }

  protected cancelQuit(): void {
    this.quitConfirmOpen.set(false);
  }

  protected confirmQuit(): void {
    this.quitConfirmOpen.set(false);
    this.lightbox.close();
    this.cashQuery.set('');
    this.cashActiveIndex.set(-1);
    this.store.backToSetup();
  }

  protected openLightbox(): void {
    const question = this.store.currentQuestion();
    const url = question?.imageUrl?.trim();
    if (!question || !url) {
      return;
    }
    const alt =
      question.type === 'seasonWinner'
        ? String(question.promptParams['franchise'] ?? '')
        : this.translate.instant('quiz.play.mysteryAlt');
    this.lightbox.open(url, alt, {
      closeLabelKey: 'quiz.play.closePreview',
      dialogLabelKey: 'quiz.play.enlargeImage',
    });
  }

  protected onSelectMode(mode: AnswerMode): void {
    this.cashQuery.set('');
    this.cashActiveIndex.set(-1);
    this.store.selectMode(mode);
    if (mode !== 'cash') {
      return;
    }
    afterNextRender(
      () => {
        this.cashInput()?.nativeElement.focus();
      },
      { injector: this.injector },
    );
  }

  protected onSelectOption(option: string): void {
    this.lightbox.close();
    this.store.submitAnswer(option);
    this.cashQuery.set('');
    this.cashActiveIndex.set(-1);
  }

  protected onSelectCash(option: string): void {
    this.lightbox.close();
    this.store.submitAnswer(option);
    this.cashQuery.set('');
    this.cashActiveIndex.set(-1);
  }

  protected onCashQueryChange(value: string): void {
    this.cashQuery.set(value);
    this.cashActiveIndex.set(-1);
  }

  protected onCashKeydown(event: KeyboardEvent): void {
    const results = this.cashResults();
    if (event.key === 'ArrowDown' && results.length > 0) {
      event.preventDefault();
      const next = Math.min(this.cashActiveIndex() + 1, results.length - 1);
      this.cashActiveIndex.set(this.cashActiveIndex() < 0 ? 0 : next);
      return;
    }
    if (event.key === 'ArrowUp' && results.length > 0) {
      event.preventDefault();
      const current = this.cashActiveIndex();
      this.cashActiveIndex.set(current <= 0 ? -1 : current - 1);
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const active = this.cashActiveIndex();
      if (active >= 0 && results[active]) {
        this.onSelectCash(results[active]);
        return;
      }
      this.submitCashDraft();
    }
  }

  protected submitCashDraft(): void {
    const value = resolveCashSubmitValue(this.cashQuery(), this.cashResults());
    if (!value) {
      return;
    }
    this.onSelectCash(value);
  }
}
