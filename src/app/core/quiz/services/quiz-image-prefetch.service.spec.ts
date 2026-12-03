import { QuizImagePrefetchService } from './quiz-image-prefetch.service';
import type { QuizQuestion } from '../models/quiz.model';

function question(id: string, url: string): QuizQuestion {
  return {
    id,
    type: 'whoIsThis',
    imageUrl: url,
    promptKey: 'quiz.questions.whoIsThis',
    promptParams: {},
    correctAnswers: ['A'],
    correctAnswerWikis: [],
    duoOptions: ['A', 'B'],
    squareOptions: ['A', 'B', 'C', 'D'],
    cashSuggestions: ['A'],
    answerImages: { A: url },
  };
}

describe('QuizImagePrefetchService', () => {
  it('starts current question urls immediately then clears handles', async () => {
    const service = new QuizImagePrefetchService();
    const originalImage = globalThis.Image;
    const created: Array<{ src: string }> = [];

    class FakeImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      decoding = '';
      complete = false;
      #src = '';
      get src(): string {
        return this.#src;
      }
      set src(value: string) {
        this.#src = value;
        created.push(this);
        queueMicrotask(() => this.onload?.());
      }
    }

    globalThis.Image = FakeImage as unknown as typeof Image;
    try {
      service.startBackgroundWarming([
        question('q1', 'https://cdn.example/a.jpg'),
        question('q2', 'https://cdn.example/b.jpg'),
      ]);

      expect(created.some((img) => img.src === 'https://cdn.example/a.jpg')).toBe(true);

      await new Promise((resolve) => setTimeout(resolve, 80));
      expect(created.some((img) => img.src === 'https://cdn.example/b.jpg')).toBe(true);

      service.clear();
      expect(created.every((img) => img.src === '')).toBe(true);
    } finally {
      globalThis.Image = originalImage;
    }
  });
});
