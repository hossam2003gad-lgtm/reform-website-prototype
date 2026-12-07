import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  LOCALE_METADATA,
  readInitialLocale,
  syncDocumentLocale,
  type Locale,
  type LocaleMeta,
} from './config';
import { TRANSLATIONS, type TranslationDict } from './translations';

interface I18nContextValue {
  locale: Locale;
  meta: LocaleMeta;
  isRtl: boolean;
  setLocale: (next: Locale) => void;
  dict: TranslationDict;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => readInitialLocale());

  useEffect(() => {
    syncDocumentLocale(locale);
  }, [locale]);

  const value = useMemo<I18nContextValue>(() => {
    const meta = LOCALE_METADATA[locale];
    return {
      locale,
      meta,
      isRtl: meta.dir === 'rtl',
      setLocale: setLocaleState,
      dict: TRANSLATIONS[locale],
    };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside I18nProvider');
  }
  return ctx;
}
