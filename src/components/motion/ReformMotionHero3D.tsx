import React, { useEffect, useId, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import type { Locale } from '@/i18n/config';

export interface HeroStatsHighlight {
  value: string | number;
  labelAr: string;
  labelEn: string;
  sublabelAr?: string;
  sublabelEn?: string;
}

export interface ReformMotionHero3DProps {
  imageUrl: string;
  imageAlt: string;
  caption?: string;
  badgeAr?: string;
  badgeEn?: string;
  statsHighlight?: HeroStatsHighlight | string;
  locale: Locale;
  className?: string;
}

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

function useFinePointer(): boolean {
  const [isFine, setIsFine] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setIsFine(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  return isFine;
}

/**
 * Editorial, museum-grade 3D depth & motion graphics hero showcase for REFORM.
 * Features gentle pointer-driven perspective (<= 4deg, desktop fine-pointer only),
 * dynamic golden light-sheen, animated SVG stroke-draw REFORM Double Golden Ring,
 * scroll-linked depth parallax, floating translateZ institutional layers, and
 * automatic offscreen & reduced-motion pausing.
 */
export function ReformMotionHero3D({
  imageUrl,
  imageAlt,
  caption,
  badgeAr = 'موثّق ميدانياً • رام الله وغزة',
  badgeEn = 'Field Verified • Ramallah & Gaza',
  statsHighlight,
  locale,
  className = '',
}: ReformMotionHero3DProps) {
  const isRtl = locale === 'ar';
  const reducedMotion = useEffectiveReducedMotion();
  const canHover = useFinePointer();
  const interactive3D = !reducedMotion && canHover;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  const ringGradId = useId();
  const innerRingGradId = useId();

  // Pause ambient motion automatically when offscreen
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.08 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Scroll-linked gentle architectural parallax
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.6,
  });

  const ringParallaxY = useTransform(smoothScroll, [0, 1], [-18, 22]);
  const ringParallaxRotate = useTransform(smoothScroll, [0, 1], [-5, 6]);
  const frameParallaxY = useTransform(smoothScroll, [0, 1], [10, -14]);
  const topBadgeParallaxY = useTransform(smoothScroll, [0, 1], [18, -18]);
  const bottomCardParallaxY = useTransform(smoothScroll, [0, 1], [24, -20]);

  // Pointer-driven gentle 3D tilt (capped smoothly at +/- 4deg)
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const sheenX = useMotionValue(50);
  const sheenY = useMotionValue(28);

  const rotateX = useSpring(rawRotateX, { stiffness: 150, damping: 24, mass: 0.9 });
  const rotateY = useSpring(rawRotateY, { stiffness: 150, damping: 24, mass: 0.9 });
  const smoothSheenX = useSpring(sheenX, { stiffness: 180, damping: 28 });
  const smoothSheenY = useSpring(sheenY, { stiffness: 180, damping: 28 });

  const sheenBackground = useMotionTemplate`radial-gradient(520px circle at ${smoothSheenX}% ${smoothSheenY}%, rgba(243, 183, 73, 0.22), rgba(229, 154, 29, 0.06) 36%, transparent 70%)`;

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive3D) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;

    const clampedX = Math.max(0, Math.min(1, px));
    const clampedY = Math.max(0, Math.min(1, py));

    // Smoothly capped at +/- 4 degrees
    rawRotateY.set((clampedX - 0.5) * 8);
    rawRotateX.set((0.5 - clampedY) * 8);
    sheenX.set(clampedX * 100);
    sheenY.set(clampedY * 100);
  };

  const handlePointerEnter = () => {
    if (!interactive3D) return;
    setIsHovered(true);
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    rawRotateX.set(0);
    rawRotateY.set(0);
    sheenX.set(50);
    sheenY.set(28);
  };

  const resolvedBadge = isRtl ? badgeAr : badgeEn;

  const resolvedStat: HeroStatsHighlight =
    typeof statsHighlight === 'string'
      ? {
          value: statsHighlight,
          labelAr: 'أثر مجتمعي موثّق',
          labelEn: 'Verified Civic Impact',
        }
      : statsHighlight ?? {
          value: '89+',
          labelAr: 'بلدية وهيئة محلية شريكة',
          labelEn: 'Partner Municipalities',
          sublabelAr: 'الضفة الغربية وقطاع غزة',
          sublabelEn: 'West Bank & Gaza Strip',
        };

  const animateAmbient = !reducedMotion && inView;

  return (
    <div
      ref={containerRef}
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`relative mx-auto w-full max-w-[600px] py-4 sm:py-6 ${className}`}
      style={{ perspective: interactive3D ? '1200px' : undefined }}
    >
      {/* Warm Editorial Halo Aura behind the frame (never neon) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 -z-20 rounded-[2.75rem] opacity-85"
        style={{
          background:
            'radial-gradient(65% 60% at 50% 48%, rgba(243, 183, 73, 0.22) 0%, rgba(33, 99, 75, 0.08) 54%, transparent 82%)',
        }}
      />

      {/* Animated SVG Stroke-Draw REFORM Double Golden Ring Layer (scroll + orbit) */}
      <motion.div
        aria-hidden="true"
        data-no-print="true"
        className="pointer-events-none absolute -inset-6 -z-10 flex items-center justify-center sm:-inset-10"
        style={
          reducedMotion
            ? undefined
            : {
                y: ringParallaxY,
                rotate: ringParallaxRotate,
              }
        }
      >
        <motion.svg
          viewBox="0 0 420 420"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-[112%] w-[112%] max-w-[560px] opacity-85"
          animate={
            animateAmbient
              ? {
                  rotate: [0, 3.2, -1.8, 0],
                  scale: [1, 1.018, 0.995, 1],
                }
              : { rotate: 0, scale: 1 }
          }
          transition={
            animateAmbient
              ? {
                  duration: 18,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
              : { duration: 0 }
          }
        >
          <defs>
            <linearGradient
              id={ringGradId}
              x1="56"
              y1="42"
              x2="370"
              y2="378"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#F3B749" stopOpacity="0.92" />
              <stop offset="50%" stopColor="#E59A1D" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#D9880B" stopOpacity="0.35" />
            </linearGradient>
            <linearGradient
              id={innerRingGradId}
              x1="350"
              y1="52"
              x2="78"
              y2="368"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#F3B749" stopOpacity="0.6" />
              <stop offset="55%" stopColor="#21634B" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#E59A1D" stopOpacity="0.55" />
            </linearGradient>
          </defs>

          {/* Primary organic tilted open golden oval stroke */}
          <motion.path
            d="M294 64C224 31 124 72 82 158C40 244 69 343 149 374C229 405 324 355 360 264C388 193 373 118 325 81"
            stroke={`url(#${ringGradId})`}
            strokeWidth="5"
            strokeLinecap="round"
            initial={reducedMotion ? { pathLength: 1, opacity: 0.85 } : { pathLength: 0.08, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.88 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { duration: 1.5, ease: [0.16, 1, 0.3, 1] }
            }
          />

          {/* Secondary overlapping fine double-ring arc */}
          <motion.path
            d="M262 50C174 39 85 104 61 200C39 286 87 364 170 381C256 398 343 334 368 239C385 173 365 109 317 75"
            stroke={`url(#${innerRingGradId})`}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeDasharray="6 10"
            initial={reducedMotion ? { pathLength: 1, opacity: 0.72 } : { pathLength: 0.04, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.74 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { duration: 1.85, delay: 0.18, ease: [0.16, 1, 0.3, 1] }
            }
          />

          {/* Orbiting warm golden bead accent */}
          {!reducedMotion && (
            <motion.circle
              cx="325"
              cy="81"
              r="5.5"
              fill="#E59A1D"
              animate={
                animateAmbient
                  ? {
                      scale: [1, 1.32, 1],
                      opacity: [0.7, 1, 0.7],
                    }
                  : { scale: 1, opacity: 0.85 }
              }
              transition={
                animateAmbient
                  ? { duration: 3.8, repeat: Infinity, ease: 'easeInOut' }
                  : { duration: 0 }
              }
            />
          )}
        </motion.svg>
      </motion.div>

      {/* Main 3D Perspective Stage */}
      <motion.div
        onPointerMove={handlePointerMove}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        style={
          interactive3D
            ? {
                rotateX,
                rotateY,
                y: frameParallaxY,
                transformStyle: 'preserve-3d',
              }
            : reducedMotion
              ? undefined
              : { y: frameParallaxY }
        }
        className="relative will-change-transform"
      >
        {/* Softly Rounded Editorial Photography Frame */}
        <div className="relative overflow-hidden rounded-[2rem] border border-brand-border/80 bg-surface p-2 shadow-3d-stage sm:p-2.5">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[1.55rem] bg-charcoal-brand sm:aspect-[16/12]">
            {/* Warm Placeholder Shimmer before Image Load */}
            {!imgLoaded && (
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-br from-charcoal-brand via-charcoal-brand-mid to-amber-brand-deep/40"
              />
            )}

            <img
              src={imageUrl}
              alt={imageAlt}
              loading="eager"
              decoding="async"
              onLoad={() => setImgLoaded(true)}
              className={`h-full w-full object-cover transition-all duration-700 ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              } ${interactive3D && isHovered ? 'scale-[1.03]' : 'scale-100'}`}
            />

            {/* Warm Architectural Bottom Vignette for Crisp Caption Readability */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal-brand-deep/82 via-charcoal-brand-deep/18 to-transparent"
            />

            {/* Dynamic Pointer-Tracked Golden Light-Sheen Reflection */}
            {interactive3D && (
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                style={{
                  background: sheenBackground,
                  opacity: isHovered ? 1 : 0.28,
                }}
              />
            )}

            {/* Inner Soft Alabaster Hairline Frame */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[1.55rem] ring-1 ring-inset ring-white/25"
            />

            {/* Editorial Caption Pill at Bottom-Start */}
            {caption && (
              <div className="absolute inset-x-3 bottom-3 z-10 sm:inset-x-4 sm:bottom-4">
                <div className="max-w-[85%] rounded-2xl border border-white/15 bg-charcoal-brand-deep/72 px-3.5 py-2.5 text-start backdrop-blur-md sm:max-w-[78%] sm:px-4">
                  <p className="border-s-2 border-amber-brand-emblem ps-2.5 text-xs font-medium leading-relaxed text-white/95 sm:text-[13px]">
                    {caption}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Floating Depth Layer 1: Top-Start Verified Live Impact Pill (translateZ) */}
        <motion.div
          style={{
            y: reducedMotion ? 0 : topBadgeParallaxY,
            transform: interactive3D ? 'translateZ(34px)' : undefined,
          }}
          className="absolute -top-3 start-3 z-20 sm:-top-4 sm:start-5"
        >
          <motion.div
            animate={animateAmbient ? { y: [0, -4, 0] } : { y: 0 }}
            transition={
              animateAmbient
                ? { duration: 5.2, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0 }
            }
            className="inline-flex items-center gap-2 rounded-full border border-brand-border/90 bg-surface/95 px-3.5 py-2 text-xs font-bold text-ink shadow-floating backdrop-blur-md"
          >
            <span className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center">
              {animateAmbient && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-olive-brand opacity-55" />
              )}
              <span className="relative inline-flex h-2 w-2 rounded-full bg-olive-brand" />
            </span>
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-olive-brand" aria-hidden="true" />
            <span className="whitespace-nowrap">{resolvedBadge}</span>
          </motion.div>
        </motion.div>

        {/* Floating Depth Layer 2: Bottom-End Architectural Impact Card (translateZ) */}
        <motion.div
          style={{
            y: reducedMotion ? 0 : bottomCardParallaxY,
            transform: interactive3D ? 'translateZ(44px)' : undefined,
          }}
          className="relative z-20 mt-3 flex justify-end sm:absolute sm:-bottom-5 sm:end-4 sm:mt-0"
        >
          <motion.div
            animate={animateAmbient ? { y: [0, 4, 0] } : { y: 0 }}
            transition={
              animateAmbient
                ? { duration: 6.2, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }
                : { duration: 0 }
            }
            className="flex items-center gap-3 rounded-[1.5rem] border border-brand-border/90 bg-surface/96 px-4 py-3 shadow-floating backdrop-blur-md"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-brand-soft text-amber-brand-deep ring-1 ring-amber-brand-border">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 text-start">
              <div className="flex items-baseline gap-1.5">
                <span className="tabular-nums text-lg font-extrabold leading-none text-ink sm:text-xl">
                  {resolvedStat.value}
                </span>
                <span className="text-[11px] font-bold text-amber-brand-deep">
                  {isRtl ? 'شريكاً' : 'Active'}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-ink-secondary">
                {isRtl ? resolvedStat.labelAr : resolvedStat.labelEn}
              </p>
              {(resolvedStat.sublabelAr || resolvedStat.sublabelEn) && (
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-muted">
                  <MapPin className="h-3 w-3 shrink-0 text-olive-brand" aria-hidden="true" />
                  <span>{isRtl ? resolvedStat.sublabelAr : resolvedStat.sublabelEn}</span>
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  );
}
