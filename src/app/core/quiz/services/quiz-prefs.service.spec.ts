import { TestBed } from '@angular/core/testing';
import { FRANCHISE_NAMES } from '@app/core/contestants/constants/franchises.constants';
import { QuizPrefsService } from './quiz-prefs.service';

const STORAGE_KEY = 'drag-race-queendex-quiz-prefs';

describe('QuizPrefsService', () => {
  let service: QuizPrefsService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [QuizPrefsService],
    });
    service = TestBed.inject(QuizPrefsService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('returns empty franchises when nothing is stored', () => {
    expect(service.load()).toEqual({ franchises: [] });
  });

  it('persists and reloads known franchises only, without duplicates', () => {
    const known = FRANCHISE_NAMES[0];
    service.save({
      franchises: [known, 'Not A Franchise', known, FRANCHISE_NAMES[1]],
    });

    expect(service.load()).toEqual({
      franchises: [known, FRANCHISE_NAMES[1]],
    });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')).toEqual({
      franchises: [known, FRANCHISE_NAMES[1]],
    });
  });

  it('falls back to defaults when storage JSON is corrupt', () => {
    localStorage.setItem(STORAGE_KEY, '{not-json');
    expect(service.load()).toEqual({ franchises: [] });
  });

  it('ignores non-array franchises payloads', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ franchises: 'all' }));
    expect(service.load()).toEqual({ franchises: [] });
  });
});
