import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { DOCUMENT } from '@angular/core';
import { of, Subject } from 'rxjs';
import { vi } from 'vitest';
import { LangService } from './lang.service';

describe('LangService', () => {
  let service: LangService;
  let translate: {
    addLangs: ReturnType<typeof vi.fn>;
    setDefaultLang: ReturnType<typeof vi.fn>;
    use: ReturnType<typeof vi.fn>;
    instant: ReturnType<typeof vi.fn>;
    onLangChange: Subject<{ lang: string }>;
    currentLang: string;
  };
  let documentMock: Document;

  beforeEach(() => {
    localStorage.clear();
    translate = {
      addLangs: vi.fn(),
      setDefaultLang: vi.fn(),
      use: vi.fn((lang: string) => {
        translate.currentLang = lang;
        return of(lang);
      }),
      instant: vi.fn((key: string) => {
        if (key === 'app.documentTitle') {
          return 'DRQ — Drag Race Queendex';
        }
        if (key === 'app.metaDescription') {
          return 'Meta desc';
        }
        return key;
      }),
      onLangChange: new Subject<{ lang: string }>(),
      currentLang: 'en',
    };

    documentMock = document.implementation.createHTMLDocument('test');
    documentMock.head.appendChild(documentMock.createElement('meta')).setAttribute(
      'name',
      'description',
    );
    const ogTitle = documentMock.createElement('meta');
    ogTitle.setAttribute('property', 'og:title');
    documentMock.head.appendChild(ogTitle);
    const ogDesc = documentMock.createElement('meta');
    ogDesc.setAttribute('property', 'og:description');
    documentMock.head.appendChild(ogDesc);

    TestBed.configureTestingModule({
      providers: [
        LangService,
        { provide: TranslateService, useValue: translate },
        { provide: DOCUMENT, useValue: documentMock },
      ],
    });
    service = TestBed.inject(LangService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('sets default lang to en and applies stored preference', () => {
    localStorage.setItem('drag-race-queendex-lang', 'fr');
    service.initLang();
    expect(translate.setDefaultLang).toHaveBeenCalledWith('en');
    expect(translate.use).toHaveBeenCalledWith('fr');
    expect(documentMock.documentElement.lang).toBe('fr');
    expect(documentMock.title).toBe('DRQ — Drag Race Queendex');
  });

  it('persists language changes and updates document meta', () => {
    service.initLang();
    service.setLang('es');
    expect(localStorage.getItem('drag-race-queendex-lang')).toBe('es');
    expect(documentMock.documentElement.lang).toBe('es');
    expect(
      documentMock.querySelector('meta[name="description"]')?.getAttribute('content'),
    ).toBe('Meta desc');
  });
});
