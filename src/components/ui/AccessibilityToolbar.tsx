import { useEffect, useId, useRef, useState } from 'react';
import { Accessibility, Contrast, Link2, RotateCcw, Sparkles, Type } from 'lucide-react';
import { useI18n } from '@/i18n/I18nContext';

export type FontScale = 90 | 100 | 110 | 120 | 130;

export interface AccessibilityPreferences {
  fontScale: FontScale;
  highContrast: boolean;
  reducedMotion: boolean;
  readableLinks: boolean;
}

const STORAGE_KEY = 'reform_a11y_v1';

const DEFAULT_PREFS: AccessibilityPreferences = {
  fontScale: 100,
  highContrast: false,
  reducedMotion: false,
  readableLinks: false,
};

const FONT_SCALES: FontScale[] = [90, 100, 110, 120, 130];

export function readAccessibilityPreferences(): AccessibilityPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<AccessibilityPreferences>;
    const fontScale = FONT_SCALES.includes(parsed.fontScale as FontScale)
      ? (parsed.fontScale as FontScale)
      : 100;
    return {
      fontScale,
      highContrast: Boolean(parsed.highContrast),
      reducedMotion: Boolean(parsed.reducedMotion),
      readableLinks: Boolean(parsed.readableLinks),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function applyAccessibilityPreferences(prefs: AccessibilityPreferences): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-font-scale', String(prefs.fontScale));

  if (prefs.highContrast) root.setAttribute('data-contrast', 'high');
  else root.removeAttribute('data-contrast');

  if (prefs.reducedMotion) root.setAttribute('data-motion', 'reduced');
  else root.removeAttribute('data-motion');

  if (prefs.readableLinks) root.setAttribute('data-readable-links', 'true');
  else root.removeAttribute('data-readable-links');

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

export function initAccessibilityPreferences(): AccessibilityPreferences {
  const prefs = readAccessibilityPreferences();
  applyAccessibilityPreferences(prefs);
  return prefs;
}

export interface AccessibilityToolbarProps {
  variant?: 'popover' | 'inline';
  className?: string;
}

export function AccessibilityToolbar({
  variant = 'popover',
  className = '',
}: AccessibilityToolbarProps) {
  const { dict } = useI18n();
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<AccessibilityPreferences>(() =>
    readAccessibilityPreferences(),
  );
  const containerRef = useRef<HTMLDivElement | null>(null);
  const panelId = useId();

  useEffect(() => {
    applyAccessibilityPreferences(prefs);
  }, [prefs]);

  useEffect(() => {
    if (!open || variant !== 'popover') return;

    const onPointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, variant]);

  const hasCustomPrefs =
    prefs.fontScale !== 100 ||
    prefs.highContrast ||
    prefs.reducedMotion ||
    prefs.readableLinks;

  const updatePref = <K extends keyof AccessibilityPreferences>(
    key: K,
    value: AccessibilityPreferences[K],
  ) => {
    setPrefs((prev) => ({ ...prev, [key]: value }));
  };

  const resetPrefs = () => setPrefs(DEFAULT_PREFS);

  const controlsBody = (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Accessibility className="h-4 w-4 text-brand-deep" aria-hidden="true" />
          <span className="text-sm font-bold text-ink">{dict.accessibility.title}</span>
        </div>
        {hasCustomPrefs && (
          <button
            type="button"
            onClick={resetPrefs}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-brand-text hover:bg-brand-soft"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{dict.accessibility.reset}</span>
          </button>
        )}
      </div>

      {/* Font Scale Selector */}
      <div>
        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <Type className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            {dict.accessibility.fontSize}
          </span>
          <span className="tabular-nums font-bold text-brand-text">
            {prefs.fontScale}%
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5" role="group" aria-label={dict.accessibility.fontSize}>
          {FONT_SCALES.map((scale) => {
            const active = prefs.fontScale === scale;
            return (
              <button
                key={scale}
                type="button"
                aria-pressed={active}
                onClick={() => updatePref('fontScale', scale)}
                className={`tabular-nums min-h-[36px] rounded-xl border text-xs font-bold transition-colors ${
                  active
                    ? 'border-brand bg-brand text-white'
                    : 'border-border-subtle bg-canvas text-ink-secondary hover:border-border-strong hover:text-ink'
                }`}
              >
                {scale}%
              </button>
            );
          })}
        </div>
      </div>

      {/* Toggle Switches */}
      <div className="space-y-2">
        <button
          type="button"
          role="switch"
          aria-checked={prefs.highContrast}
          onClick={() => updatePref('highContrast', !prefs.highContrast)}
          className="flex min-h-[42px] w-full items-center justify-between gap-3 rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-start text-sm transition-colors hover:border-border-strong"
        >
          <span className="inline-flex items-center gap-2 font-semibold text-ink">
            <Contrast className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            {dict.accessibility.highContrast}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
              prefs.highContrast
                ? 'bg-charcoal-brand text-white'
                : 'bg-surface-subtle text-ink-muted'
            }`}
          >
            {prefs.highContrast ? dict.accessibility.on : dict.accessibility.off}
          </span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={prefs.reducedMotion}
          onClick={() => updatePref('reducedMotion', !prefs.reducedMotion)}
          className="flex min-h-[42px] w-full items-center justify-between gap-3 rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-start text-sm transition-colors hover:border-border-strong"
        >
          <span className="inline-flex items-center gap-2 font-semibold text-ink">
            <Sparkles className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            {dict.accessibility.reducedMotion}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
              prefs.reducedMotion
                ? 'bg-charcoal-brand text-white'
                : 'bg-surface-subtle text-ink-muted'
            }`}
          >
            {prefs.reducedMotion ? dict.accessibility.on : dict.accessibility.off}
          </span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={prefs.readableLinks}
          onClick={() => updatePref('readableLinks', !prefs.readableLinks)}
          className="flex min-h-[42px] w-full items-center justify-between gap-3 rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-start text-sm transition-colors hover:border-border-strong"
        >
          <span className="inline-flex items-center gap-2 font-semibold text-ink">
            <Link2 className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            {dict.accessibility.underlineLinks}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
              prefs.readableLinks
                ? 'bg-charcoal-brand text-white'
                : 'bg-surface-subtle text-ink-muted'
            }`}
          >
            {prefs.readableLinks ? dict.accessibility.on : dict.accessibility.off}
          </span>
        </button>
      </div>
    </div>
  );

  if (variant === 'inline') {
    return (
      <div
        data-no-print="true"
        className={`rounded-2xl border border-border-subtle bg-surface p-4 ${className}`}
      >
        {controlsBody}
      </div>
    );
  }

  return (
    <div ref={containerRef} data-no-print="true" className={`relative ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={dict.accessibility.buttonLabel}
        title={dict.accessibility.title}
        onClick={() => setOpen((prev) => !prev)}
        className={`relative inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
          open || hasCustomPrefs
            ? 'border-brand-border bg-brand-soft text-brand-text'
            : 'border-border-subtle bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
        }`}
      >
        <Accessibility className="h-4 w-4" aria-hidden="true" />
        {hasCustomPrefs && (
          <span
            className="absolute -top-0.5 end-0.5 h-2 w-2 rounded-full bg-brand"
            aria-hidden="true"
          />
        )}
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={dict.accessibility.title}
          className="absolute end-0 top-full z-50 mt-2.5 w-[min(320px,calc(100vw-2rem))] rounded-2xl border border-border-subtle bg-surface p-4 shadow-floating"
        >
          {controlsBody}
        </div>
      )}
    </div>
  );
}
