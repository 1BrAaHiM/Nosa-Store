import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';
import { Lang } from './models';
import { DICTIONARY } from './dictionary';

const STORAGE_KEY = 'nosa.lang';

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly doc = inject(DOCUMENT);
  readonly lang = signal<Lang>(this.initialLang());

  constructor() {
    effect(() => {
      const lang = this.lang();
      const html = this.doc.documentElement;
      html.lang = lang;
      html.dir = lang === 'ar' ? 'rtl' : 'ltr';
      try {
        localStorage.setItem(STORAGE_KEY, lang);
      } catch {
        /* private mode */
      }
    });
  }

  toggle(): void {
    this.lang.set(this.lang() === 'en' ? 'ar' : 'en');
  }

  get isAr(): boolean {
    return this.lang() === 'ar';
  }

  /** Translate a key, replacing {name} placeholders. Falls back to English, then to the key. */
  t(key: string, params?: Record<string, string | number>): string {
    const entry = DICTIONARY[key];
    let text = entry ? entry[this.lang()] ?? entry.en : key;
    if (params) {
      for (const [k, v] of Object.entries(params)) text = text.replaceAll(`{${k}}`, String(v));
    }
    return text;
  }

  /** Pick the English or Arabic field of an object, e.g. pick(product, 'name'). */
  pick<T extends object>(obj: T, field: string): string {
    const record = obj as Record<string, unknown>;
    const ar = record[`${field}Ar`];
    const en = record[`${field}En`];
    const value = this.lang() === 'ar' ? ar || en : en || ar;
    return typeof value === 'string' ? value : '';
  }

  formatMoney(amount: number, currency = 'EGP'): string {
    const lang = this.lang();
    const digits = Number.isInteger(amount) ? 0 : 2;
    const num = new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    }).format(amount);
    if (currency === 'EGP') return lang === 'ar' ? `${num} ج.م` : `EGP ${num}`;
    return `${num} ${currency}`;
  }

  private initialLang(): Lang {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'ar') return saved;
    } catch {
      /* ignore */
    }
    return navigator.language?.toLowerCase().startsWith('ar') ? 'ar' : 'en';
  }
}
