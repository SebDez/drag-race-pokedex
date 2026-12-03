import { Injectable, Inject, DOCUMENT } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

export const SUPPORTED_LANGS = ['fr', 'en', 'es'] as const;
export type SupportedLang = (typeof SUPPORTED_LANGS)[number];

const STORAGE_KEY = 'drag-race-queendex-lang';
const FALLBACK_DOCUMENT_TITLE = 'DRQ — Drag Race Queendex';

@Injectable({ providedIn: 'root' })
export class LangService {
  readonly supported: { code: SupportedLang; label: string }[] = [
    { code: 'fr', label: 'Français' },
    { code: 'en', label: 'English' },
    { code: 'es', label: 'Español' },
  ];

  constructor(
    private readonly translate: TranslateService,
    @Inject(DOCUMENT) private readonly document: Document,
  ) {}

  initLang(): void {
    this.translate.addLangs([...SUPPORTED_LANGS]);
    this.translate.setDefaultLang('en');
    this.translate.onLangChange.subscribe((event) => {
      this.applyDocumentMeta(this.normalizeLang(event.lang));
    });

    const stored =
      typeof localStorage !== 'undefined'
        ? (localStorage.getItem(STORAGE_KEY) as SupportedLang | null)
        : null;
    if (stored && SUPPORTED_LANGS.includes(stored)) {
      this.translate.use(stored);
      this.applyDocumentMeta(stored);
      return;
    }
    const browser = this.getBrowserLang();
    this.translate.use(browser);
    this.applyDocumentMeta(browser);
  }

  get currentLang(): SupportedLang {
    return this.normalizeLang(this.translate.currentLang);
  }

  setLang(lang: SupportedLang): void {
    this.translate.use(lang);
    this.applyDocumentMeta(lang);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, lang);
    }
  }

  private applyDocumentMeta(lang: SupportedLang): void {
    this.document.documentElement.lang = lang;
    const title = this.translate.instant('app.documentTitle');
    this.document.title =
      !title || title === 'app.documentTitle' ? FALLBACK_DOCUMENT_TITLE : title;

    const description = this.translate.instant('app.metaDescription');
    if (description && description !== 'app.metaDescription') {
      this.setMetaContent('description', description);
      this.setMetaProperty('og:description', description);
    }
    this.setMetaProperty('og:title', this.document.title);
  }

  private setMetaContent(name: string, content: string): void {
    const el =
      this.document.querySelector(`meta[name="${name}"]`) ??
      this.createMeta({ name });
    el.setAttribute('content', content);
  }

  private setMetaProperty(property: string, content: string): void {
    const el =
      this.document.querySelector(`meta[property="${property}"]`) ??
      this.createMeta({ property });
    el.setAttribute('content', content);
  }

  private createMeta(attrs: { name?: string; property?: string }): HTMLMetaElement {
    const el = this.document.createElement('meta');
    if (attrs.name) {
      el.setAttribute('name', attrs.name);
    }
    if (attrs.property) {
      el.setAttribute('property', attrs.property);
    }
    this.document.head.appendChild(el);
    return el;
  }

  private normalizeLang(raw: string | null | undefined): SupportedLang {
    const base = raw?.slice(0, 2).toLowerCase();
    return SUPPORTED_LANGS.includes(base as SupportedLang) ? (base as SupportedLang) : 'en';
  }

  private getBrowserLang(): SupportedLang {
    const raw = typeof navigator !== 'undefined' ? navigator.language : '';
    return this.normalizeLang(raw);
  }
}
