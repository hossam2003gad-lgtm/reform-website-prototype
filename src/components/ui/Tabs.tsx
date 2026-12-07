import React, { useId, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export interface TabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
  badge?: number | string;
  disabled?: boolean;
}

export interface TabsProps<T extends string = string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: 'pill' | 'underline';
  ariaLabel?: string;
  className?: string;
}

export function Tabs<T extends string = string>({
  items,
  value,
  onChange,
  variant = 'pill',
  ariaLabel = 'Tabs',
  className = '',
}: TabsProps<T>) {
  const groupId = useId();
  const prefersReduced = useReducedMotion();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const enabledIndices = items
      .map((item, idx) => (item.disabled ? -1 : idx))
      .filter((idx) => idx >= 0);

    if (enabledIndices.length === 0) return;

    const isRtl =
      typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    const nextKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const prevKey = isRtl ? 'ArrowRight' : 'ArrowLeft';

    let targetIndex: number | null = null;
    const currentPos = enabledIndices.indexOf(index);

    if (event.key === nextKey) {
      targetIndex = enabledIndices[(currentPos + 1) % enabledIndices.length];
    } else if (event.key === prevKey) {
      targetIndex =
        enabledIndices[(currentPos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (event.key === 'Home') {
      targetIndex = enabledIndices[0];
    } else if (event.key === 'End') {
      targetIndex = enabledIndices[enabledIndices.length - 1];
    }

    if (targetIndex !== null) {
      event.preventDefault();
      onChange(items[targetIndex].id);
      tabRefs.current[targetIndex]?.focus();
    }
  };

  if (variant === 'underline') {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={`table-scroll flex items-center gap-1 overflow-x-auto border-b border-border-subtle ${className}`}
      >
        {items.map((item, index) => {
          const isActive = item.id === value;
          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              disabled={item.disabled}
              onClick={() => !item.disabled && onChange(item.id)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`relative inline-flex min-h-[44px] shrink-0 items-center gap-2 px-3.5 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                isActive ? 'text-ink' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {item.icon && <span aria-hidden="true">{item.icon}</span>}
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span
                  className={`tabular-nums rounded-full px-2 py-0.5 text-xs font-bold ${
                    isActive
                      ? 'bg-brand-soft text-brand-text'
                      : 'bg-surface-subtle text-ink-muted'
                  }`}
                >
                  {item.badge}
                </span>
              )}
              {isActive && (
                <motion.span
                  layoutId={`tab-underline-${groupId}`}
                  transition={
                    prefersReduced
                      ? { duration: 0.08 }
                      : { type: 'spring', stiffness: 460, damping: 34, mass: 0.8 }
                  }
                  className="absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-brand"
                />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`table-scroll inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-border-subtle bg-surface-subtle/90 p-1 ${className}`}
    >
      {items.map((item, index) => {
        const isActive = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            disabled={item.disabled}
            onClick={() => !item.disabled && onChange(item.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`relative inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-xl px-3.5 py-1.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
              isActive ? 'text-ink' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={`tab-pill-${groupId}`}
                transition={
                  prefersReduced
                    ? { duration: 0.08 }
                    : { type: 'spring', stiffness: 460, damping: 34, mass: 0.8 }
                }
                className="absolute inset-0 rounded-xl border border-border-subtle bg-surface shadow-xs"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-2">
              {item.icon && <span aria-hidden="true">{item.icon}</span>}
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span
                  className={`tabular-nums rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                    isActive
                      ? 'bg-brand-soft text-brand-text'
                      : 'bg-surface text-ink-muted'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
