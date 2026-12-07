import React from 'react';
import { formatLocaleNumber, type Locale } from '@/i18n/config';

export type KpiAccent = 'amber' | 'olive' | 'charcoal' | 'neutral';

export interface KpiStatCardProps {
  label: string;
  value: number | string;
  suffix?: string;
  sublabel?: string;
  trend?: string;
  trendDirection?: 'up' | 'down' | 'neutral';
  icon?: React.ReactNode;
  accent?: KpiAccent;
  active?: boolean;
  locale?: Locale;
  onClick?: () => void;
  className?: string;
}

const ACCENT_ICON: Record<KpiAccent, string> = {
  amber: 'bg-brand-soft text-brand-deep border-brand-border',
  olive: 'bg-olive-brand-soft text-olive-brand-deep border-olive-brand-border',
  charcoal: 'bg-charcoal-brand-soft text-charcoal-brand border-border-subtle',
  neutral: 'bg-surface-subtle text-ink-secondary border-border-subtle',
};

const TREND_TONE: Record<'up' | 'down' | 'neutral', string> = {
  up: 'text-olive-brand-deep bg-olive-brand-soft',
  down: 'text-red-800 bg-red-50',
  neutral: 'text-ink-muted bg-surface-subtle',
};

export function KpiStatCard({
  label,
  value,
  suffix = '',
  sublabel,
  trend,
  trendDirection = 'neutral',
  icon,
  accent = 'amber',
  active = false,
  locale = 'en',
  onClick,
  className = '',
}: KpiStatCardProps) {
  const formattedValue =
    typeof value === 'number' ? formatLocaleNumber(value, locale) : value;

  const interactiveClasses = onClick
    ? 'cursor-pointer transition-all hover:-translate-y-0.5 hover:border-brand-border hover:shadow-card-hover'
    : '';

  const activeClasses = active
    ? 'border-brand ring-2 ring-brand/20 bg-brand-tint/50'
    : 'border-border-subtle bg-surface';

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-semibold text-ink-muted">{label}</span>
        {icon && (
          <span
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${ACCENT_ICON[accent]}`}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-baseline gap-2">
        <span className="tabular-nums text-2xl font-extrabold tracking-tight text-ink sm:text-3xl rtl:tracking-normal">
          {formattedValue}
          {suffix}
        </span>
        {trend && (
          <span
            className={`tabular-nums inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${TREND_TONE[trendDirection]}`}
          >
            {trend}
          </span>
        )}
      </div>

      {sublabel && (
        <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{sublabel}</p>
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={`w-full rounded-2xl border p-4 text-start shadow-soft sm:p-5 ${activeClasses} ${interactiveClasses} ${className}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className={`rounded-2xl border p-4 shadow-soft sm:p-5 ${activeClasses} ${className}`}
    >
      {content}
    </div>
  );
}
