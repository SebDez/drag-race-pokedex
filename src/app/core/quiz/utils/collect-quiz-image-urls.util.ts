import type { QuizQuestion } from '../models/quiz.model';

/** Unique non-empty image URLs used by a quiz run (prompts + feedback portraits). */
export function collectQuizImageUrls(questions: readonly QuizQuestion[]): string[] {
  const urls = new Set<string>();
  for (const question of questions) {
    const main = question.imageUrl?.trim();
    if (main) {
      urls.add(main);
    }
    for (const value of Object.values(question.answerImages ?? {})) {
      const url = value?.trim();
      if (url) {
        urls.add(url);
      }
    }
  }
  return [...urls];
}
