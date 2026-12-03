import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { QuizStore } from '@app/core/quiz/store/quiz.store';
import { ImageLightboxService } from '@app/shared/ui/image-lightbox/image-lightbox.service';

@Component({
  selector: 'app-quiz-recap',
  standalone: true,
  imports: [TranslateModule, RouterLink],
  templateUrl: './quiz-recap.component.html',
  styleUrl: './quiz-recap.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuizRecapComponent {
  private readonly lightbox = inject(ImageLightboxService);
  private readonly translate = inject(TranslateService);

  protected readonly scoreRatio = computed(() => {
    const max = this.store.maxScore();
    if (max <= 0) {
      return 0;
    }
    return this.store.score() / max;
  });

  protected readonly vibeKey = computed(() => {
    const ratio = this.scoreRatio();
    if (ratio >= 0.8) {
      return 'quiz.recap.vibeHigh';
    }
    if (ratio >= 0.45) {
      return 'quiz.recap.vibeMid';
    }
    return 'quiz.recap.vibeLow';
  });

  constructor(protected readonly store: QuizStore) {}

  protected onReplay(): void {
    this.lightbox.close();
    this.store.replay();
  }

  protected onBackToSetup(): void {
    this.lightbox.close();
    this.store.backToSetup();
  }

  protected openLightbox(url: string): void {
    this.lightbox.open(url, this.translate.instant('quiz.play.mysteryAlt'), {
      closeLabelKey: 'quiz.play.closePreview',
      dialogLabelKey: 'quiz.recap.reviewImage',
    });
  }

  protected correctLabel(answers: string[]): string {
    return answers.join(' / ');
  }
}
