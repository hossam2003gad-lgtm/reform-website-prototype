import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { formatLocaleNumber, type Locale } from '@/i18n/config';

export interface AnimatedCounterProps {
  value: number;
  prefix?: string;
  suffix?: string;
  locale?: Locale;
  durationMs?: number;
  className?: string;
}

function isDocumentMotionReduced(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.getAttribute('data-motion') === 'reduced';
}

/**
 * Scroll-triggered numeric counter that fixes the flash-to-0 bug:
 * initializes cleanly at 0 when motion is enabled (or `value` immediately
 * when reduced motion is preferred), animates smoothly once on viewport entry,
 * and formats numbers according to active locale with tabular numerals.
 */
export function AnimatedCounter({
  value,
  prefix = '',
  suffix = '',
  locale = 'en',
  durationMs = 900,
  className = '',
}: AnimatedCounterProps) {
  const osReduced = useReducedMotion();
  const shouldReduce = Boolean(osReduced) || isDocumentMotionReduced();

  const [display, setDisplay] = useState<number>(() => (shouldReduce ? value : 0));
  const ref = useRef<HTMLSpanElement | null>(null);
  const hasAnimatedRef = useRef<boolean>(shouldReduce);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const reducedNow = Boolean(osReduced) || isDocumentMotionReduced();
    if (reducedNow) {
      hasAnimatedRef.current = true;
      setDisplay(value);
      return;
    }

    if (hasAnimatedRef.current) {
      setDisplay(value);
      return;
    }

    const el = ref.current;
    if (!el) return;

    const runAnimation = () => {
      const start = performance.now();
      const from = 0;

      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / durationMs);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplay(Math.round(from + (value - from) * eased));
        if (progress < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          setDisplay(value);
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          hasAnimatedRef.current = true;
          runAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [value, osReduced, durationMs]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {formatLocaleNumber(display, locale)}
      {suffix}
    </span>
  );
}
