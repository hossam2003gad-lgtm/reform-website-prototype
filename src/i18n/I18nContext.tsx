import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  getAlternateLocale,
  LOCALE_METADATA,
  localizePath as localizePathForLocale,
  readInitialLocale,
  syncDocumentLocale,
  type Locale,
  type LocaleMeta,
} from './config';
import {
  TRANSLATIONS,
  translateCategory,
  translatePlatform,
  translateRole,
  translateStatus,
  translateSubmissionType,
  type TranslationDict,
} from './translations';

export interface I18nContextValue {
  locale: Locale;
  meta: LocaleMeta;
  isRtl: boolean;
  dir: 'rtl' | 'ltr';
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  dict: TranslationDict;
  localizePath: (path: string) => string;
  tCategory: (key: string) => string;
  tStatus: (key: string) => string;
  tRole: (key: string) => string;
  tPlatform: (key: string) => string;
  tSubmissionType: (key: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export interface I18nProviderProps {
  children: React.ReactNode;
  /** Optional externally synced locale (e.g. from `:lang` route param). */
  localeOverride?: Locale;
}

export function I18nProvider({ children, localeOverride }: I18nProviderProps) {
  const [locale, setLocaleState] = useState<Locale>(() => localeOverride ?? readInitialLocale());

  useEffect(() => {
    if (localeOverride && localeOverride !== locale) {
      setLocaleState(localeOverride);
    }
  }, [localeOverride, locale]);

  useEffect(() => {
    syncDocumentLocale(locale);
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => getAlternateLocale(prev));
  }, []);

  const value = useMemo<I18nContextValue>(() => {
    const meta = LOCALE_METADATA[locale];
    return {
      locale,
      meta,
      isRtl: meta.dir === 'rtl',
      dir: meta.dir,
      setLocale,
      toggleLocale,
      dict: TRANSLATIONS[locale],
      localizePath: (path: string) => localizePathForLocale(path, locale),
      tCategory: (key: string) => translateCategory(key, locale),
      tStatus: (key: string) => translateStatus(key, locale),
      tRole: (key: string) => translateRole(key, locale),
      tPlatform: (key: string) => translatePlatform(key, locale),
      tSubmissionType: (key: string) => translateSubmissionType(key, locale),
    };
  }, [locale, setLocale, toggleLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside I18nProvider');
  }
  return ctx;
}
