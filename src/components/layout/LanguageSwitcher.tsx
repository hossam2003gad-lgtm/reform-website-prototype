import { Globe } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nContext';
import {
  getAlternateLocale,
  LOCALE_METADATA,
  localizePath as localizeForLocale,
  stripLocalePrefix,
  type Locale,
} from '@/i18n/config';

export interface LanguageSwitcherProps {
  compact?: boolean;
  className?: string;
}

export function LanguageSwitcher({
  compact = false,
  className = '',
}: LanguageSwitcherProps) {
  const { locale, setLocale, dict } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();

  const switchToLocale = (target: Locale) => {
    if (target === locale) return;
    const cleanPath = stripLocalePrefix(location.pathname);
    const nextUrl = `${localizeForLocale(cleanPath, target)}${location.search}${location.hash}`;
    setLocale(target);
    navigate(nextUrl);
  };

  if (compact) {
    const nextLocale = getAlternateLocale(locale);
    const nextMeta = LOCALE_METADATA[nextLocale];
    const ariaLabel =
      locale === 'ar'
        ? `تغيير اللغة إلى ${nextMeta.nativeName}`
        : `Switch language to ${nextMeta.nativeName}`;

    return (
      <button
        type="button"
        onClick={() => switchToLocale(nextLocale)}
        aria-label={ariaLabel}
        title={ariaLabel}
        className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 text-xs font-bold text-ink-secondary transition-colors hover:border-brand-border hover:bg-brand-tint hover:text-brand-text ${className}`}
      >
        <Globe className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
        <span dir={nextMeta.dir} className="leading-none">
          {nextMeta.shortLabel}
        </span>
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label={dict.nav.language}
      className={`grid grid-cols-2 gap-1.5 rounded-2xl border border-border-subtle bg-canvas p-1 ${className}`}
    >
      {(['ar', 'en'] as const).map((code) => {
        const meta = LOCALE_METADATA[code];
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            dir={meta.dir}
            aria-pressed={active}
            onClick={() => switchToLocale(code)}
            className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition-colors ${
              active
                ? 'bg-charcoal-brand text-white shadow-xs'
                : 'text-ink-secondary hover:bg-surface hover:text-ink'
            }`}
          >
            <Globe
              className={`h-3.5 w-3.5 ${active ? 'text-brand-emblem' : 'text-ink-muted'}`}
              aria-hidden="true"
            />
            <span>{meta.nativeName}</span>
          </button>
        );
      })}
    </div>
  );
}
