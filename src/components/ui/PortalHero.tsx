import React from 'react';
import { ReformRingWatermark } from '@/components/brand/ReformLogo';

export interface PortalHeroProps {
  eyebrow?: React.ReactNode;
  statusBadge?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
  variant?: 'light' | 'charcoal';
  className?: string;
}

/**
 * Clean minimalist institutional header banner inspired by REFORM's official
 * letterhead: warm alabaster/white surface, thin golden vertical accent bar,
 * and a delicate translucent golden double-ring watermark.
 */
export function PortalHero({
  eyebrow,
  statusBadge,
  title,
  subtitle,
  actions,
  meta,
  variant = 'light',
  className = '',
}: PortalHeroProps) {
  const isDark = variant === 'charcoal';

  return (
    <section
      className={`relative overflow-hidden rounded-3xl border px-5 py-6 shadow-soft sm:px-7 sm:py-7 ${
        isDark
          ? 'border-charcoal-brand-mid bg-charcoal-brand text-white'
          : 'border-border-subtle bg-gradient-to-br from-surface via-surface to-brand-tint text-ink'
      } ${className}`}
    >
      <ReformRingWatermark
        size={260}
        opacity={isDark ? 0.14 : 0.11}
        className="absolute -bottom-16 -end-10"
      />

      <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1 border-s-[3px] border-amber-brand-emblem ps-4 sm:ps-5">
          {(eyebrow || statusBadge) && (
            <div className="mb-2.5 flex flex-wrap items-center gap-2">
              {eyebrow && (
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    isDark
                      ? 'bg-white/10 text-amber-brand-light'
                      : 'bg-brand-soft text-brand-text'
                  }`}
                >
                  {eyebrow}
                </span>
              )}
              {statusBadge}
            </div>
          )}

          <h1
            className={`text-xl font-extrabold sm:text-2xl lg:text-[1.75rem] ${
              isDark ? 'text-white' : 'text-ink'
            }`}
          >
            {title}
          </h1>

          {subtitle && (
            <p
              className={`mt-2 max-w-3xl text-sm leading-relaxed sm:text-[15px] ${
                isDark ? 'text-white/80' : 'text-ink-secondary'
              }`}
            >
              {subtitle}
            </p>
          )}

          {meta && <div className="mt-3.5 flex flex-wrap items-center gap-3">{meta}</div>}
        </div>

        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>
        )}
      </div>
    </section>
  );
}
