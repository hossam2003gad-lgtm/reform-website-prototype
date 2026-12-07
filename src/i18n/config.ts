/**
 * Strictly bilingual Arabic (RTL) & English (LTR) configuration for REFORM.
 * Includes URL-prefix routing helpers (/ar/... & /en/...) and locale-aware formatters.
 */

export const SUPPORTED_LOCALES = ['ar', 'en'] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'ar';
export const LOCALE_STORAGE_KEY = 'reform_locale_v2';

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
    shortLabel: 'عربي',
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
};

export function isValidLocale(value: string | undefined | null): value is Locale {
  if (!value) return false;
  return (SUPPORTED_LOCALES as readonly string[]).includes(value.toLowerCase());
}

export function getAlternateLocale(locale: Locale): Locale {
  return locale === 'ar' ? 'en' : 'ar';
}

/**
 * Extracts `/ar` or `/en` prefix from a pathname, or returns null if unprefixed.
 */
export function extractLocaleFromPath(pathname: string): Locale | null {
  const match = pathname.match(/^\/(ar|en)(?=\/|$)/i);
  if (!match) return null;
  const candidate = match[1].toLowerCase();
  return isValidLocale(candidate) ? candidate : null;
}

/**
 * Removes leading `/ar` or `/en` locale prefix from a pathname.
 * Examples:
 * - `/ar` -> `/`
 * - `/en/programs/governance` -> `/programs/governance`
 * - `/about` -> `/about`
 */
export function stripLocalePrefix(pathname: string): string {
  if (!pathname) return '/';
  const stripped = pathname.replace(/^\/(ar|en)(?=\/|$)/i, '');
  if (!stripped || stripped === '') return '/';
  return stripped.startsWith('/') ? stripped : `/${stripped}`;
}

/**
 * Prefixes an internal path with `/${locale}`, preserving query strings and hashes.
 * External URLs (http/https/mailto/tel) and pure `#hash` anchors are returned untouched.
 */
export function localizePath(path: string, locale: Locale): string {
  if (!path) return `/${locale}`;
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('mailto:') ||
    path.startsWith('tel:') ||
    path.startsWith('#')
  ) {
    return path;
  }

  const hashIdx = path.indexOf('#');
  const hash = hashIdx >= 0 ? path.slice(hashIdx) : '';
  const withoutHash = hashIdx >= 0 ? path.slice(0, hashIdx) : path;

  const queryIdx = withoutHash.indexOf('?');
  const query = queryIdx >= 0 ? withoutHash.slice(queryIdx) : '';
  const rawPathname = queryIdx >= 0 ? withoutHash.slice(0, queryIdx) : withoutHash;

  const normalizedPath = rawPathname.startsWith('/') ? rawPathname : `/${rawPathname}`;
  const cleanPath = stripLocalePrefix(normalizedPath);
  const suffix = cleanPath === '/' ? '' : cleanPath;

  return `/${locale}${suffix}${query}${hash}`;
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

  const fromUrl = extractLocaleFromPath(window.location.pathname);
  if (fromUrl) return fromUrl;

  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isValidLocale(stored)) return stored;
  } catch {
    // ignore
  }
  return DEFAULT_LOCALE;
}

export function formatLocaleDate(
  isoDate: string | Date,
  locale: Locale,
  options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  },
): string {
  try {
    const date = typeof isoDate === 'string' ? new Date(isoDate) : isoDate;
    if (Number.isNaN(date.getTime())) return String(isoDate);
    return new Intl.DateTimeFormat(LOCALE_METADATA[locale].intlLocale, options).format(date);
  } catch {
    return String(isoDate);
  }
}

export function formatLocaleNumber(value: number, locale: Locale): string {
  try {
    return new Intl.NumberFormat(LOCALE_METADATA[locale].intlLocale).format(value);
  } catch {
    return value.toLocaleString('en-US');
  }
}
