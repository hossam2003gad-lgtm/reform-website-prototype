import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { LOCALE_METADATA, SUPPORTED_LOCALES, useI18n, type Locale } from '@/i18n';

export function LanguageSwitcher() {
  const { locale, meta, setLocale, dict } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={dict.nav.language}
        data-testid="language-switcher"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 text-xs font-bold text-ink transition hover:border-amber-brand hover:bg-amber-brand-soft/40 cursor-pointer"
      >
        <Globe className="h-3.5 w-3.5 text-amber-brand-deep" />
        <span>{meta.nativeName}</span>
        <span className="rounded bg-navy-brand-soft px-1.5 py-0.5 text-[10px] font-extrabold text-navy-brand">
          {meta.shortLabel}
        </span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute end-0 top-full z-50 mt-2 w-52 rounded-2xl border border-border-subtle bg-surface p-1.5 shadow-floating"
        >
          {SUPPORTED_LOCALES.map((code: Locale) => {
            const item = LOCALE_METADATA[code];
            const selected = code === locale;
            return (
              <li key={code} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    setLocale(code);
                    setOpen(false);
                  }}
                  data-testid={`lang-${code}`}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                    selected
                      ? 'bg-amber-brand-soft text-amber-brand-deep'
                      : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="font-bold">{item.nativeName}</span>
                    <span className="text-[10px] uppercase text-ink-muted">({item.dir})</span>
                  </span>
                  {selected && <Check className="h-3.5 w-3.5 text-amber-brand-deep" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
