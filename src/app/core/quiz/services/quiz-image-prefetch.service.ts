import { Injectable } from '@angular/core';
import type { QuizQuestion } from '../models/quiz.model';
import { collectQuizImageUrls } from '../utils/collect-quiz-image-urls.util';

/**
 * Warms quiz images in the background while the player is already in-game.
 * Held Image handles are dropped on quit / back to setup (HTTP cache may remain).
 */
@Injectable({ providedIn: 'root' })
export class QuizImagePrefetchService {
  private readonly images = new Map<string, HTMLImageElement>();
  private session = 0;

  /**
   * Kick off warming without blocking play:
   * current question first, then the rest of the run.
   */
  startBackgroundWarming(questions: readonly QuizQuestion[]): void {
    this.clear();
    if (typeof Image === 'undefined' || questions.length === 0) {
      return;
    }

    const session = ++this.session;
    const currentUrls = collectQuizImageUrls(questions.slice(0, 1));
    const upcomingUrls = collectQuizImageUrls(questions.slice(1)).filter(
      (url) => !currentUrls.includes(url),
    );

    for (const url of currentUrls) {
      void this.loadOne(url, session);
    }

    // Yield so the first paint/play transition is not competing with the full batch.
    void this.scheduleUpcoming(upcomingUrls, session);
  }

  clear(): void {
    this.session += 1;
    for (const image of this.images.values()) {
      image.onload = null;
      image.onerror = null;
      image.src = '';
    }
    this.images.clear();
  }

  private async scheduleUpcoming(urls: readonly string[], session: number): Promise<void> {
    await this.delay(0);
    if (session !== this.session) {
      return;
    }
    for (const url of urls) {
      if (session !== this.session) {
        return;
      }
      void this.loadOne(url, session);
      // Tiny stagger to keep the main thread / network free for the active question.
      await this.delay(40);
    }
  }

  private loadOne(url: string, session: number): Promise<void> {
    return new Promise((resolve) => {
      if (session !== this.session) {
        resolve();
        return;
      }
      if (this.images.has(url)) {
        resolve();
        return;
      }

      const image = new Image();
      image.decoding = 'async';
      const settle = () => {
        image.onload = null;
        image.onerror = null;
        resolve();
      };
      image.onload = settle;
      image.onerror = settle;
      this.images.set(url, image);
      image.src = url;

      if (image.complete) {
        settle();
      }
    });
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
