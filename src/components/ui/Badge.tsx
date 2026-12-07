import React from 'react';

export type BadgeVariant =
  | 'neutral'
  | 'amber'
  | 'olive'
  | 'charcoal'
  | 'danger'
  | 'info'
  | 'outline';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  dot?: boolean;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'border-border-subtle bg-surface-subtle text-ink-secondary',
  amber: 'border-brand-border bg-brand-soft text-brand-text',
  olive: 'border-olive-brand-border bg-olive-brand-soft text-olive-brand-deep',
  charcoal: 'border-charcoal-brand bg-charcoal-brand text-white',
  danger: 'border-red-200 bg-red-50 text-red-800',
  info: 'border-blue-200 bg-blue-50 text-blue-800',
  outline: 'border-border-strong bg-surface text-ink-secondary',
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-ink-muted',
  amber: 'bg-brand',
  olive: 'bg-olive-brand',
  charcoal: 'bg-brand-emblem',
  danger: 'bg-red-600',
  info: 'bg-blue-600',
  outline: 'bg-ink-muted',
};

export function Badge({
  children,
  variant = 'neutral',
  size = 'sm',
  dot = false,
  className = '',
}: BadgeProps) {
  const sizeClass =
    size === 'md' ? 'px-3 py-1 text-xs gap-1.5' : 'px-2.5 py-0.5 text-[11px] gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded-full border font-semibold leading-tight rtl:tracking-normal ${sizeClass} ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT_CLASSES[variant]}`}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
