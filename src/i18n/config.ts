export const SUPPORTED_LOCALES = ['ar', 'en', 'fr', 'es', 'it', 'de', 'tr'] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'ar';
export const LOCALE_STORAGE_KEY = 'reform_locale_v1';

export interface LocaleMeta {
  code: Locale;
  nativeName: string;
  englishName: string;
  shortLabel: string;
  dir: 'rtl' | 'ltr';
  htmlLang: string;
  intlLocale: string;
}

export const LOCALE_METADATA: Record<Locale, LocaleMeta> = {
  ar: {
    code: 'ar',
    nativeName: 'العربية',
    englishName: 'Arabic',
    shortLabel: 'AR',
    dir: 'rtl',
    htmlLang: 'ar',
    intlLocale: 'ar-PS',
  },
  en: {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    shortLabel: 'EN',
    dir: 'ltr',
    htmlLang: 'en',
    intlLocale: 'en-US',
  },
  fr: {
    code: 'fr',
    nativeName: 'Français',
    englishName: 'French',
    shortLabel: 'FR',
    dir: 'ltr',
    htmlLang: 'fr',
    intlLocale: 'fr-FR',
  },
  es: {
    code: 'es',
    nativeName: 'Español',
    englishName: 'Spanish',
    shortLabel: 'ES',
    dir: 'ltr',
    htmlLang: 'es',
    intlLocale: 'es-ES',
  },
  it: {
    code: 'it',
    nativeName: 'Italiano',
    englishName: 'Italian',
    shortLabel: 'IT',
    dir: 'ltr',
    htmlLang: 'it',
    intlLocale: 'it-IT',
  },
  de: {
    code: 'de',
    nativeName: 'Deutsch',
    englishName: 'German',
    shortLabel: 'DE',
    dir: 'ltr',
    htmlLang: 'de',
    intlLocale: 'de-DE',
  },
  tr: {
    code: 'tr',
    nativeName: 'Türkçe',
    englishName: 'Turkish',
    shortLabel: 'TR',
    dir: 'ltr',
    htmlLang: 'tr',
    intlLocale: 'tr-TR',
  },
};

export function isValidLocale(value: string | undefined | null): value is Locale {
  if (!value) return false;
  return (SUPPORTED_LOCALES as readonly string[]).includes(value.toLowerCase());
}

export function syncDocumentLocale(locale: Locale): void {
  if (typeof document === 'undefined') return;
  const meta = LOCALE_METADATA[locale];
  document.documentElement.lang = meta.htmlLang;
  document.documentElement.dir = meta.dir;
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // ignore storage errors
  }
}

export function readInitialLocale(): Locale {
  if (typeof window === 'undefined') return DEFAULT_LOCALE;
  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isValidLocale(stored)) return stored;
  } catch {
    // ignore
  }
  return DEFAULT_LOCALE;
}
