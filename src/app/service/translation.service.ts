import { Injectable, Pipe, PipeTransform } from '@angular/core';
import { en } from '../i18n/en';
import { hi } from '../i18n/hi';
import { mr } from '../i18n/mr';

const dictionaries: Record<string, Record<string, string>> = { en, hi, mr };

@Injectable({ providedIn: 'root' })
export class TranslationService {
  readonly languages = [
    { code: 'en', label: 'English' },
    { code: 'hi', label: 'हिन्दी' },
    { code: 'mr', label: 'मराठी' },
  ];
  language = 'en';

  constructor() {
    let saved = 'en';
    try { saved = localStorage.getItem('tedbus_language') || 'en'; } catch {}
    this.use(saved);
  }

  use(code: string): void {
    this.language = dictionaries[code] ? code : 'en';
    document.documentElement.lang = this.language;
    try { localStorage.setItem('tedbus_language', this.language); } catch {}
  }

  // Fallback order: selected language, then English, then the given fallback text.
  t(key: string, fallback: string = key): string {
    return dictionaries[this.language]?.[key] ?? dictionaries['en'][key] ?? fallback;
  }
}

// {{ 'nav.help' | t }}
@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  constructor(private i18n: TranslationService) {}
  transform(key: string): string { return this.i18n.t(key); }
}

// Dynamic values from the database: {{ city | tv:'city' }} (shows the original if not translated)
@Pipe({ name: 'tv', pure: false })
export class TranslateValuePipe implements PipeTransform {
  constructor(private i18n: TranslationService) {}
  transform(value: any, group: string): string {
    return this.i18n.t(`${group}.${value}`, String(value ?? ''));
  }
}
