import { useId } from 'react';
import type { Locale } from '@/i18n/config';

export interface ReformEmblemProps {
  size?: number;
  className?: string;
  inverted?: boolean;
}

/**
 * Faithful vector SVG recreation of REFORM's official open double-stroke
 * organic golden-amber oval ring emblem (per official RFQ letterhead).
 */
export function ReformEmblem({
  size = 44,
  className = '',
  inverted = false,
}: ReformEmblemProps) {
  const gradId = useId();
  const innerGradId = useId();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="12" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={inverted ? '#F8CB6C' : '#F3B749'} />
          <stop offset="52%" stopColor="#E59A1D" />
          <stop offset="100%" stopColor={inverted ? '#E59A1D' : '#D9880B'} />
        </linearGradient>
        <linearGradient id={innerGradId} x1="48" y1="10" x2="14" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={inverted ? '#FAD687' : '#F3B749'} />
          <stop offset="100%" stopColor={inverted ? '#D9880B' : '#C57606'} />
        </linearGradient>
      </defs>

      {/* Primary organic tilted open golden oval stroke */}
      <path
        d="M44.2 10.6C33.8 5.9 19.2 11.9 13.1 24.4C7.0 36.9 11.2 51.3 22.8 55.8C34.4 60.3 48.2 53.1 53.5 39.8C57.6 29.5 55.4 18.6 48.5 13.2"
        stroke={`url(#${gradId})`}
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Secondary overlapping fine double-ring arc */}
      <path
        d="M39.5 8.4C26.7 6.8 13.7 16.2 10.2 30.2C7.1 42.6 14.0 54.0 26.0 56.4C38.6 58.9 51.2 49.6 54.8 35.9C57.3 26.3 54.4 17.0 47.4 12.1"
        stroke={`url(#${innerGradId})`}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.9"
      />

      {/* Subtle inner upper-right calligraphy accent matching the letterhead ring */}
      <path
        d="M21.4 15.6C29.6 9.8 40.9 9.5 47.7 15.2"
        stroke={`url(#${gradId})`}
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.65"
      />
    </svg>
  );
}

export type ReformLogoVariant = 'full' | 'compact' | 'mark' | 'inverted';
export type ReformLogoSize = 'sm' | 'md' | 'lg';

export interface ReformLogoProps {
  variant?: ReformLogoVariant;
  locale?: Locale;
  size?: ReformLogoSize;
  showSubtitle?: boolean;
  className?: string;
}

const SIZE_MAP: Record<
  ReformLogoSize,
  { emblem: number; wordmark: string; subAr: string; subEn: string; gap: string }
> = {
  sm: {
    emblem: 34,
    wordmark: 'text-lg',
    subAr: 'text-[11px]',
    subEn: 'text-[10px]',
    gap: 'gap-2.5',
  },
  md: {
    emblem: 42,
    wordmark: 'text-xl',
    subAr: 'text-xs',
    subEn: 'text-[11px]',
    gap: 'gap-3',
  },
  lg: {
    emblem: 52,
    wordmark: 'text-2xl',
    subAr: 'text-sm',
    subEn: 'text-xs',
    gap: 'gap-3.5',
  },
};

export function ReformLogo({
  variant = 'compact',
  locale = 'ar',
  size = 'md',
  showSubtitle = false,
  className = '',
}: ReformLogoProps) {
  const dims = SIZE_MAP[size];
  const isInverted = variant === 'inverted';

  if (variant === 'mark') {
    return (
      <span className={`inline-flex items-center ${className}`}>
        <ReformEmblem size={dims.emblem} inverted={false} />
        <span className="sr-only">
          {locale === 'ar'
            ? 'ريفورم — المؤسسة الفلسطينية للتمكين والتنمية المحلية'
            : 'REFORM — The Palestinian Association for Empowerment and Local Development'}
        </span>
      </span>
    );
  }

  const wordmarkColor = isInverted ? 'text-white' : 'text-ink';
  const subColor = isInverted ? 'text-white/75' : 'text-ink-muted';

  if (variant === 'full') {
    return (
      <span className={`inline-flex items-center ${dims.gap} ${className}`}>
        <ReformEmblem size={dims.emblem} inverted={false} />
        <span className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
          <span
            dir="ltr"
            className={`${dims.wordmark} font-extrabold tracking-[0.06em] ${wordmarkColor} leading-none`}
            style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
          >
            REFORM
          </span>
          <span
            className="hidden h-7 w-[2px] rounded-full bg-amber-brand-emblem/80 sm:inline-block"
            aria-hidden="true"
          />
          <span className="flex flex-col leading-snug">
            <span
              dir="rtl"
              className={`${dims.subAr} font-bold text-ink`}
              style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif", letterSpacing: 0 }}
            >
              المؤسسة الفلسطينية للتمكين والتنمية المحلية
            </span>
            <span
              dir="ltr"
              className={`${dims.subEn} font-medium text-ink-muted`}
              style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
            >
              The Palestinian Association for Empowerment and Local Development
            </span>
          </span>
        </span>
      </span>
    );
  }

  // 'compact' or 'inverted'
  return (
    <span className={`inline-flex items-center ${dims.gap} ${className}`}>
      <ReformEmblem size={dims.emblem} inverted={isInverted} />
      <span className="flex flex-col leading-tight">
        <span
          dir="ltr"
          className={`${dims.wordmark} font-extrabold tracking-[0.06em] ${wordmarkColor} leading-none`}
          style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
        >
          REFORM
        </span>
        {showSubtitle && (
          <span className={`mt-1 ${locale === 'ar' ? dims.subAr : dims.subEn} font-medium ${subColor} line-clamp-1`}>
            {locale === 'ar'
              ? 'المؤسسة الفلسطينية للتمكين والتنمية المحلية'
              : 'Empowerment & Local Development'}
          </span>
        )}
      </span>
    </span>
  );
}

export interface ReformRingWatermarkProps {
  className?: string;
  size?: number;
  opacity?: number;
  withVerticalText?: boolean;
}

/**
 * Subtle translucent golden double-ring letterhead watermark motif
 * inspired by the bottom-right corner of REFORM's official stationery.
 */
export function ReformRingWatermark({
  className = '',
  size = 380,
  opacity = 0.09,
  withVerticalText = false,
}: ReformRingWatermarkProps) {
  return (
    <div
      aria-hidden="true"
      data-no-print="true"
      className={`pointer-events-none select-none ${className}`}
      style={{ opacity }}
    >
      <div className="relative inline-flex items-center justify-center">
        <svg
          width={size}
          height={size}
          viewBox="0 0 240 240"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M168 38C127 18 71 42 47 92C23 142 40 198 86 215C132 232 186 204 206 152C222 111 213 69 185 48"
            stroke="#E59A1D"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M149 29C99 22 49 59 35 113C23 161 50 206 97 216C147 226 196 190 210 137C219 100 208 63 181 44"
            stroke="#D9880B"
            strokeWidth="5.5"
            strokeLinecap="round"
            opacity="0.82"
          />
        </svg>
        {withVerticalText && (
          <span
            dir="ltr"
            className="absolute end-2 top-1/2 -translate-y-1/2 text-5xl font-extrabold tracking-[0.22em] text-ink/50"
            style={{
              writingMode: 'vertical-rl',
              transform: 'rotate(180deg)',
              fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
            }}
          >
            REFORM
          </span>
        )}
      </div>
    </div>
  );
}
