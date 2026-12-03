import type { QuizQuestion } from '../models/quiz.model';
import { collectQuizImageUrls } from './collect-quiz-image-urls.util';

function question(partial: Partial<QuizQuestion>): QuizQuestion {
  return {
    id: 'q1',
    type: 'whoIsThis',
    imageUrl: null,
    promptKey: 'quiz.questions.whoIsThis',
    promptParams: {},
    correctAnswers: ['A'],
    correctAnswerWikis: [],
    duoOptions: ['A', 'B'],
    squareOptions: ['A', 'B', 'C', 'D'],
    cashSuggestions: ['A', 'B'],
    answerImages: {},
    ...partial,
  };
}

describe('collectQuizImageUrls', () => {
  it('collects unique prompt and answer image urls', () => {
    const urls = collectQuizImageUrls([
      question({
        imageUrl: 'https://cdn.example/a.jpg',
        answerImages: {
          A: 'https://cdn.example/a.jpg',
          B: 'https://cdn.example/b.jpg',
        },
      }),
      question({
        id: 'q2',
        imageUrl: '  https://cdn.example/c.jpg  ',
        answerImages: { C: 'https://cdn.example/c.jpg' },
      }),
      question({ id: 'q3', imageUrl: '   ', answerImages: { X: '' } }),
    ]);

    expect(urls.sort()).toEqual([
      'https://cdn.example/a.jpg',
      'https://cdn.example/b.jpg',
      'https://cdn.example/c.jpg',
    ]);
  });
});
