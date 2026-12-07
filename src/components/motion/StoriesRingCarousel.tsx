import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import { formatLocaleDate, type Locale } from '@/i18n/config';

export interface StoryViewItem {
  id: string;
  titleAr: string;
  titleEn: string;
  captionAr: string;
  captionEn: string;
  categoryAr: string;
  categoryEn: string;
  imageUrl?: string;
  accentTheme: 'amber' | 'olive' | 'charcoal' | 'terracotta';
  authorNameAr: string;
  authorNameEn: string;
  authorRoleAr: string;
  authorRoleEn: string;
  publishedAt: string;
  durationSec?: number;
  linkedPath?: string;
}

export interface StoriesRingCarouselProps {
  stories: StoryViewItem[];
  locale: Locale;
  onNavigate?: (path: string) => void;
  titleAr?: string;
  titleEn?: string;
  className?: string;
}

const ACCENT_THEME_MAP: Record<
  StoryViewItem['accentTheme'],
  {
    backdrop: string;
    badge: string;
    avatarBg: string;
    monogramBg: string;
  }
> = {
  amber: {
    backdrop: 'from-[#3B2505] via-[#1C1812] to-[#11151B]',
    badge: 'bg-amber-brand-emblem/22 text-amber-brand-light border-amber-brand-emblem/40',
    avatarBg: 'bg-amber-brand-emblem text-charcoal-brand-deep',
    monogramBg: 'from-[#F3B749] via-[#E59A1D] to-[#B46A04]',
  },
  olive: {
    backdrop: 'from-[#10382A] via-[#13241E] to-[#11151B]',
    badge: 'bg-olive-brand/35 text-[#A7E8D0] border-olive-brand/55',
    avatarBg: 'bg-olive-brand text-white',
    monogramBg: 'from-[#2D7E60] via-[#21634B] to-[#144332]',
  },
  charcoal: {
    backdrop: 'from-[#232B36] via-[#171C23] to-[#0D1015]',
    badge: 'bg-white/14 text-white border-white/25',
    avatarBg: 'bg-charcoal-brand-mid text-amber-brand-light',
    monogramBg: 'from-[#333C4A] via-[#222933] to-[#11151B]',
  },
  terracotta: {
    backdrop: 'from-[#4B2314] via-[#251713] to-[#11151B]',
    badge: 'bg-[#D97745]/25 text-[#FBCBB0] border-[#D97745]/45',
    avatarBg: 'bg-[#C25E32] text-white',
    monogramBg: 'from-[#DF8154] via-[#B8572B] to-[#7D3617]',
  },
};

function readReducedMotionAttr(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.getAttribute('data-motion') === 'reduced';
}

function useEffectiveReducedMotion(): boolean {
  const osReduced = useReducedMotion();
  const [attrReduced, setAttrReduced] = useState<boolean>(() => readReducedMotionAttr());

  useEffect(() => {
    if (typeof document === 'undefined') return;
    setAttrReduced(readReducedMotionAttr());
    const observer = new MutationObserver(() => {
      setAttrReduced(readReducedMotionAttr());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-motion'],
    });
    return () => observer.disconnect();
  }, []);

  return Boolean(osReduced) || attrReduced;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'R';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`;
}

/**
 * Interactive Stories Ring Carousel with REFORM golden-gradient circular rings
 * and an accessible full-screen Story Viewer dialog featuring segmented progress
 * bars, pause/play auto-advance, RTL-aware tap & keyboard navigation, and deep-link CTA.
 */
export function StoriesRingCarousel({
  stories,
  locale,
  onNavigate,
  titleAr = 'قصص ميدانية ومستجدات حية',
  titleEn = 'Field Stories & Live Highlights',
  className = '',
}: StoriesRingCarouselProps) {
  const isRtl = locale === 'ar';
  const reducedMotion = useEffectiveReducedMotion();

  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [viewedIds, setViewedIds] = useState<Record<string, boolean>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const railRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const triggerBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lastOpenedIdxRef = useRef<number | null>(null);
  const elapsedMsRef = useRef<number>(0);

  const isOpen = activeIndex !== null && stories[activeIndex] !== undefined;
  const activeStory = isOpen && activeIndex !== null ? stories[activeIndex] : null;
  const durationMs = ((activeStory?.durationSec && activeStory.durationSec > 0 ? activeStory.durationSec : 7) * 1000);

  const markViewed = useCallback((storyId: string) => {
    setViewedIds((prev) => (prev[storyId] ? prev : { ...prev, [storyId]: true }));
  }, []);

  const openStory = useCallback(
    (index: number) => {
      const target = stories[index];
      if (!target) return;
      lastOpenedIdxRef.current = index;
      markViewed(target.id);
      elapsedMsRef.current = 0;
      setActiveIndex(index);
      setProgress(0);
      setIsPaused(false);
    },
    [stories, markViewed],
  );

  const closeViewer = useCallback(() => {
    elapsedMsRef.current = 0;
    setActiveIndex(null);
    setProgress(0);
    setIsPaused(false);
    const returnIdx = lastOpenedIdxRef.current;
    if (returnIdx !== null) {
      window.setTimeout(() => {
        triggerBtnRefs.current[returnIdx]?.focus();
      }, 20);
    }
  }, []);

  const goNext = useCallback(() => {
    elapsedMsRef.current = 0;
    setProgress(0);
    if (activeIndex === null) return;
    if (activeIndex + 1 < stories.length) {
      const nextStory = stories[activeIndex + 1];
      if (nextStory) markViewed(nextStory.id);
      setActiveIndex(activeIndex + 1);
      return;
    }
    closeViewer();
  }, [activeIndex, stories, markViewed, closeViewer]);

  const goPrev = useCallback(() => {
    elapsedMsRef.current = 0;
    setProgress(0);
    if (activeIndex === null) return;
    if (activeIndex > 0) {
      const prevStory = stories[activeIndex - 1];
      if (prevStory) markViewed(prevStory.id);
      setActiveIndex(activeIndex - 1);
    }
  }, [activeIndex, stories, markViewed]);

  // Body scroll lock while Story Viewer dialog is open
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Keyboard navigation (RTL-aware ArrowLeft / ArrowRight, Space pause, Escape close)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeViewer();
        return;
      }
      if (event.key === ' ' || event.code === 'Space') {
        event.preventDefault();
        setIsPaused((prev) => !prev);
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (isRtl) {
          goPrev();
        } else {
          goNext();
        }
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        if (isRtl) {
          goNext();
        } else {
          goPrev();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isRtl, closeViewer, goNext, goPrev]);

  // Auto-advance segmented progress timer (React 19 StrictMode safe)
  useEffect(() => {
    if (!isOpen || isPaused) return;

    let rafId: number | null = null;
    let lastTime = performance.now();
    let cancelled = false;

    const step = (now: number) => {
      if (cancelled) return;
      const delta = Math.min(120, Math.max(0, now - lastTime));
      lastTime = now;
      elapsedMsRef.current += delta;

      const ratio = Math.min(1, elapsedMsRef.current / durationMs);
      setProgress(ratio);

      if (elapsedMsRef.current >= durationMs) {
        goNext();
        return;
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isOpen, isPaused, activeIndex, durationMs, goNext]);

  const scrollRail = (direction: 'start' | 'end') => {
    const rail = railRef.current;
    if (!rail) return;
    const distance = Math.max(220, rail.clientWidth * 0.65);
    const delta =
      direction === 'end'
        ? isRtl
          ? -distance
          : distance
        : isRtl
          ? distance
          : -distance;
    rail.scrollBy({
      left: delta,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  if (!stories || stories.length === 0) return null;

  const handleCtaClick = (path: string) => {
    closeViewer();
    onNavigate?.(path);
  };

  const handleStageTap = (event: React.MouseEvent<HTMLDivElement>) => {
    // Ignore clicks originating from interactive buttons/links inside the viewer
    if ((event.target as HTMLElement).closest('button, a')) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const clickRatio = (event.clientX - rect.left) / rect.width;

    // Left 35% vs Right 65% (mirrored naturally for Arabic RTL story reading direction)
    if (isRtl) {
      if (clickRatio > 0.65) {
        goPrev();
      } else {
        goNext();
      }
    } else {
      if (clickRatio < 0.35) {
        goPrev();
      } else {
        goNext();
      }
    }
  };

  const modalPortal =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {isOpen && activeStory && activeIndex !== null && (
              <motion.div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-label={isRtl ? activeStory.titleAr : activeStory.titleEn}
                tabIndex={-1}
                dir={isRtl ? 'rtl' : 'ltr'}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
                transition={{ duration: reducedMotion ? 0.01 : 0.2 }}
                onClick={(event) => {
                  if (event.target === event.currentTarget) closeViewer();
                }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal-brand-deep/90 p-2 backdrop-blur-xl outline-none sm:p-6"
              >
                {/* Desktop Prev Button (Start Side) */}
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={activeIndex === 0}
                  aria-label={isRtl ? 'القصة السابقة' : 'Previous story'}
                  className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20 disabled:pointer-events-none disabled:opacity-25 sm:me-5 sm:inline-flex"
                >
                  {isRtl ? (
                    <ChevronRight className="h-6 w-6" aria-hidden="true" />
                  ) : (
                    <ChevronLeft className="h-6 w-6" aria-hidden="true" />
                  )}
                </button>

                {/* Portrait Story Card Stage */}
                <motion.div
                  key={activeStory.id}
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0.72, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0.6, scale: 0.98 }}
                  transition={{
                    duration: reducedMotion ? 0.01 : 0.24,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  onClick={handleStageTap}
                  className={`relative flex h-[min(88vh,740px)] w-full max-w-[430px] cursor-pointer flex-col justify-between overflow-hidden rounded-[2rem] border border-white/15 bg-gradient-to-b ${
                    ACCENT_THEME_MAP[activeStory.accentTheme].backdrop
                  } shadow-3d-stage select-none`}
                >
                  {/* Full-Bleed Image or Bespoke Editorial Pattern Backdrop */}
                  {activeStory.imageUrl && !failedImages[activeStory.id] ? (
                    <motion.img
                      src={activeStory.imageUrl}
                      alt={isRtl ? activeStory.titleAr : activeStory.titleEn}
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [activeStory.id]: true }))
                      }
                      initial={reducedMotion ? { scale: 1 } : { scale: 1.05 }}
                      animate={{ scale: 1 }}
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : { duration: (activeStory.durationSec ?? 7) + 1, ease: 'easeOut' }
                      }
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-20"
                    >
                      <svg width="260" height="260" viewBox="0 0 240 240" fill="none">
                        <path
                          d="M168 38C127 18 71 42 47 92C23 142 40 198 86 215C132 232 186 204 206 152C222 111 213 69 185 48"
                          stroke="#F3B749"
                          strokeWidth="10"
                          strokeLinecap="round"
                        />
                        <path
                          d="M149 29C99 22 49 59 35 113C23 161 50 206 97 216C147 226 196 190 210 137C219 100 208 63 181 44"
                          stroke="#E59A1D"
                          strokeWidth="4.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  )}

                  {/* Top & Bottom Editorial Legibility Scrims */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/78 via-black/38 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-black/92 via-black/68 to-transparent"
                  />

                  {/* Top Segmented Progress Bars + Author Header */}
                  <div className="relative z-10 px-4 pt-3.5">
                    {/* Segmented Progress Bars */}
                    <div
                      className="flex items-center gap-1.5"
                      role="progressbar"
                      aria-valuemin={1}
                      aria-valuemax={stories.length}
                      aria-valuenow={activeIndex + 1}
                      aria-label={
                        isRtl
                          ? `قصة ${activeIndex + 1} من ${stories.length}`
                          : `Story ${activeIndex + 1} of ${stories.length}`
                      }
                    >
                      {stories.map((story, idx) => {
                        const fillPercent =
                          idx < activeIndex
                            ? 100
                            : idx === activeIndex
                              ? Math.min(100, Math.max(0, progress * 100))
                              : 0;
                        return (
                          <div
                            key={story.id}
                            className="h-1 flex-1 overflow-hidden rounded-full bg-white/25"
                          >
                            <div
                              className="h-full rounded-full bg-amber-brand-light transition-[width] duration-75 ease-linear"
                              style={{ width: `${fillPercent}%` }}
                            />
                          </div>
                        );
                      })}
                    </div>

                    {/* Author Info & Controls */}
                    <div className="mt-3.5 flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold shadow-sm ring-2 ring-white/25 ${
                            ACCENT_THEME_MAP[activeStory.accentTheme].avatarBg
                          }`}
                        >
                          {getInitials(
                            isRtl ? activeStory.authorNameAr : activeStory.authorNameEn,
                          )}
                        </div>
                        <div className="min-w-0 text-start">
                          <p className="truncate text-xs font-bold text-white">
                            {isRtl ? activeStory.authorNameAr : activeStory.authorNameEn}
                          </p>
                          <p className="truncate text-[11px] text-white/72">
                            {isRtl ? activeStory.authorRoleAr : activeStory.authorRoleEn}
                            {' · '}
                            <span className="tabular-nums">
                              {formatLocaleDate(activeStory.publishedAt, locale)}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setIsPaused((prev) => !prev);
                          }}
                          aria-label={
                            isPaused
                              ? isRtl
                                ? 'استئناف العرض التلقائي'
                                : 'Resume story'
                              : isRtl
                                ? 'إيقاف مؤقت'
                                : 'Pause story'
                          }
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md transition hover:bg-black/55"
                        >
                          {/* Media playback icons are NEVER mirrored in RTL */}
                          {isPaused ? (
                            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                          ) : (
                            <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            closeViewer();
                          }}
                          aria-label={isRtl ? 'إغلاق القصة' : 'Close story viewer'}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md transition hover:bg-black/55"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Story Editorial Content & CTA */}
                  <div className="relative z-10 px-5 pb-6 pt-6 text-start">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold backdrop-blur-sm ${
                        ACCENT_THEME_MAP[activeStory.accentTheme].badge
                      }`}
                    >
                      <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{isRtl ? activeStory.categoryAr : activeStory.categoryEn}</span>
                    </span>

                    <h3 className="mt-3 text-xl font-extrabold leading-snug text-white sm:text-2xl">
                      {isRtl ? activeStory.titleAr : activeStory.titleEn}
                    </h3>

                    <p className="mt-2.5 text-sm leading-relaxed text-white/85">
                      {isRtl ? activeStory.captionAr : activeStory.captionEn}
                    </p>

                    <div className="mt-5 flex items-center justify-between gap-3">
                      {activeStory.linkedPath ? (
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            if (activeStory.linkedPath) {
                              handleCtaClick(activeStory.linkedPath);
                            }
                          }}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-amber-brand-emblem px-5 py-2.5 text-sm font-bold text-charcoal-brand-deep shadow-gold-glow transition hover:bg-amber-brand-light"
                        >
                          <span>{isRtl ? 'اقرأ التفاصيل' : 'Read More'}</span>
                          <ArrowUpRight className="rtl-flip h-4 w-4 shrink-0" aria-hidden="true" />
                        </button>
                      ) : (
                        <span className="text-xs text-white/60">
                          {isRtl
                            ? 'انقر للتنقل بين القصص'
                            : 'Tap sides or use arrow keys to navigate'}
                        </span>
                      )}

                      <span className="tabular-nums rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/80">
                        {activeIndex + 1} / {stories.length}
                      </span>
                    </div>
                  </div>
                </motion.div>

                {/* Desktop Next Button (End Side) */}
                <button
                  type="button"
                  onClick={goNext}
                  aria-label={isRtl ? 'القصة التالية' : 'Next story'}
                  className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20 sm:ms-5 sm:inline-flex"
                >
                  {isRtl ? (
                    <ChevronLeft className="h-6 w-6" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="h-6 w-6" aria-hidden="true" />
                  )}
                </button>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )
      : null;

  return (
    <section
      dir={isRtl ? 'rtl' : 'ltr'}
      aria-label={isRtl ? titleAr : titleEn}
      className={`relative w-full ${className}`}
    >
      {/* Header Row with Subtle Desktop Scroll Chevrons */}
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-amber-brand-soft text-amber-brand-deep ring-1 ring-amber-brand-border"
          >
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <h2 className="text-sm font-bold text-ink sm:text-base">
            {isRtl ? titleAr : titleEn}
          </h2>
          <span className="hidden rounded-full bg-surface-subtle px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted sm:inline-block tabular-nums">
            {stories.length}
          </span>
        </div>

        <div className="hidden items-center gap-1.5 sm:flex">
          <button
            type="button"
            onClick={() => scrollRail('start')}
            aria-label={isRtl ? 'تمرير إلى البداية' : 'Scroll stories back'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface text-ink-secondary shadow-xs transition hover:border-brand-border hover:text-ink"
          >
            {isRtl ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => scrollRail('end')}
            aria-label={isRtl ? 'تمرير إلى المزيد' : 'Scroll stories forward'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface text-ink-secondary shadow-xs transition hover:border-brand-border hover:text-ink"
          >
            {isRtl ? (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Horizontal Snap-Scroll Story Rings Rail */}
      <div
        ref={railRef}
        className="mobile-snap-row items-start gap-4 pb-2 pt-1 sm:gap-5"
      >
        {stories.map((story, idx) => {
          const isViewed = Boolean(viewedIds[story.id]);
          const title = isRtl ? story.titleAr : story.titleEn;
          const category = isRtl ? story.categoryAr : story.categoryEn;
          const theme = ACCENT_THEME_MAP[story.accentTheme];
          const hasValidImage = Boolean(story.imageUrl) && !failedImages[story.id];

          return (
            <motion.button
              key={story.id}
              ref={(el) => {
                triggerBtnRefs.current[idx] = el;
              }}
              type="button"
              onClick={() => openStory(idx)}
              whileHover={reducedMotion ? undefined : { scale: 1.05, y: -2 }}
              whileTap={reducedMotion ? undefined : { scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
              aria-label={`${title} — ${category}`}
              className="mobile-snap-item group flex w-[92px] flex-col items-center text-center focus-visible:outline-none sm:w-[104px]"
            >
              {/* Signature REFORM Golden-Gradient Ring Wrapper */}
              <span
                className={`relative flex h-[78px] w-[78px] items-center justify-center rounded-full p-[3px] shadow-soft transition-shadow duration-200 group-hover:shadow-gold-glow group-focus-visible:ring-2 group-focus-visible:ring-amber-brand group-focus-visible:ring-offset-2 sm:h-[86px] sm:w-[86px] ${
                  isViewed ? 'bg-border-strong/70' : 'story-ring-gradient'
                }`}
              >
                <span className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-canvas p-[3px]">
                  {hasValidImage ? (
                    <img
                      src={story.imageUrl}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [story.id]: true }))
                      }
                      className="h-full w-full rounded-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <span
                      className={`flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br ${theme.monogramBg} text-sm font-extrabold text-white`}
                    >
                      {getInitials(isRtl ? story.authorNameAr : story.authorNameEn)}
                    </span>
                  )}
                </span>

                {/* Live / Category Subtle Dot Badge */}
                {!isViewed && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0.5 end-0.5 h-3.5 w-3.5 rounded-full border-2 border-canvas bg-amber-brand-emblem shadow-xs"
                  />
                )}
              </span>

              {/* Story Ring Label */}
              <span className="mt-2 line-clamp-2 w-full text-xs font-bold leading-snug text-ink transition-colors group-hover:text-brand-text">
                {title}
              </span>
              <span className="mt-0.5 line-clamp-1 w-full text-[10px] font-medium text-ink-muted">
                {category}
              </span>
            </motion.button>
          );
        })}
      </div>

      {modalPortal}
    </section>
  );
}
