import { useEffect, useId, useRef, useState } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ArrowRight,
  Building2,
  Compass,
  HeartHandshake,
  Landmark,
  Sparkles,
  Users,
} from 'lucide-react';
import type { Locale } from '@/i18n/config';

export interface OrganicWaveDividerProps {
  flip?: boolean;
  fillClassName?: string;
  accentLine?: boolean;
  className?: string;
}

/**
 * Subtle flowing organic SVG curve separating major page bands so sections
 * transition with architectural warmth instead of hard flat horizontal rules.
 */
export function OrganicWaveDivider({
  flip = false,
  fillClassName = 'fill-canvas',
  accentLine = true,
  className = '',
}: OrganicWaveDividerProps) {
  const accentId = useId();

  return (
    <div
      aria-hidden="true"
      data-no-print="true"
      className={`pointer-events-none relative w-full overflow-hidden leading-none select-none ${
        flip ? 'scale-y-[-1]' : ''
      } ${className}`}
    >
      <svg
        viewBox="0 0 1440 72"
        fill="none"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
        className="block h-9 w-full sm:h-12 lg:h-16"
      >
        <defs>
          <linearGradient id={accentId} x1="0" y1="36" x2="1440" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E59A1D" stopOpacity="0" />
            <stop offset="28%" stopColor="#E59A1D" stopOpacity="0.34" />
            <stop offset="56%" stopColor="#21634B" stopOpacity="0.28" />
            <stop offset="82%" stopColor="#F3B749" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#E59A1D" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Soft organic wave body */}
        <path
          d="M0 32C210 68 440 6 720 34C1000 62 1230 14 1440 40V72H0V32Z"
          className={fillClassName}
        />

        {/* Whisper-thin golden-olive letterhead thread tracing the organic crest */}
        {accentLine && (
          <path
            d="M0 30C210 66 440 4 720 32C1000 60 1230 12 1440 38"
            stroke={`url(#${accentId})`}
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        )}
      </svg>
    </div>
  );
}

export interface MotionGraphicsBannerProps {
  locale: Locale;
  onExploreClick?: () => void;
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

interface PillarCardDef {
  id: string;
  number: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  metricAr: string;
  metricEn: string;
  accentBg: string;
  accentText: string;
  accentRing: string;
  icon: typeof Users;
}

const STRATEGIC_PILLARS: PillarCardDef[] = [
  {
    id: 'empowerment',
    number: '01',
    titleAr: 'التمكين الاقتصادي والاجتماعي',
    titleEn: 'Empowerment & Youth Leadership',
    descAr:
      'تمكين الشباب والنساء والمجموعات المهمشة بأدوات القيادة والمبادرة الاقتصادية والابتكار المجتمعي المستدام.',
    descEn:
      'Equipping youth, women, and underserved communities with civic leadership, creative livelihoods, and resilient social enterprise.',
    metricAr: '450+ مبادرة شبابية ومجتمعية',
    metricEn: '450+ Youth & Civic Initiatives',
    accentBg: 'bg-amber-brand-emblem/18',
    accentText: 'text-amber-brand-light',
    accentRing: 'ring-amber-brand-emblem/35',
    icon: Users,
  },
  {
    id: 'governance',
    number: '02',
    titleAr: 'الحكم المحلي والمساءلة المجتمعية',
    titleEn: 'Local Governance & Accountability',
    descAr:
      'شراكة مؤسسية مع الهيئات المحلية لتعزيز الموازنات التشاركية، الشفافية، ومواثيق الخدمة المستجيبة للمواطن.',
    descEn:
      'Partnering with Palestinian municipalities to embed participatory budgeting, transparent charters, and responsive local public services.',
    metricAr: '89 بلدية وهيئة محلية شريكة',
    metricEn: '89 Partner Palestinian Municipalities',
    accentBg: 'bg-olive-brand/28',
    accentText: 'text-[#8ad4b8]',
    accentRing: 'ring-olive-brand/45',
    icon: Landmark,
  },
  {
    id: 'pluralism',
    number: '03',
    titleAr: 'التعددية والسلم الأهلي',
    titleEn: 'Pluralism & Social Cohesion',
    descAr:
      'بناء مساحات حوار مدني آمنة ترسّخ التماسك الاجتماعي، ثقافة الحوار، والعدالة التشاركية بين فئات المجتمع.',
    descEn:
      'Cultivating inclusive civic dialogue forums and shared public spaces that anchor dignity, social cohesion, and peaceful pluralism.',
    metricAr: 'رام الله وغزة والمحافظات',
    metricEn: 'Ramallah, Gaza & All Governorates',
    accentBg: 'bg-amber-brand-light/16',
    accentText: 'text-[#fbd38d]',
    accentRing: 'ring-amber-brand-light/30',
    icon: HeartHandshake,
  },
];

/**
 * Professional kinetic motion graphics narrative band inspired by REFORM's mission:
 * Animated SVG golden connection pathways linking Ramallah, Gaza, and 89 Palestinian
 * Municipalities, soft pulsing civic nodes, editorial pull-quote, and scroll-linked
 * kinetic strategic pillar cards with automatic offscreen & reduced-motion pausing.
 */
export function MotionGraphicsBanner({
  locale,
  onExploreClick,
  className = '',
}: MotionGraphicsBannerProps) {
  const isRtl = locale === 'ar';
  const reducedMotion = useEffectiveReducedMotion();

  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);

  const pathGradGold = useId();
  const pathGradOlive = useId();
  const auraGrad = useId();

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        setInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Scroll-linked subtle kinetic depth choreography for the 3 pillar cards
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 24,
    mass: 0.7,
  });

  const card0Y = useTransform(smoothProgress, [0, 1], [16, -12]);
  const card1Y = useTransform(smoothProgress, [0, 1], [28, -22]);
  const card2Y = useTransform(smoothProgress, [0, 1], [18, -14]);
  const mapFloatY = useTransform(smoothProgress, [0, 1], [-10, 14]);
  const cardParallaxOffsets = [card0Y, card1Y, card2Y];

  const animateContinuous = !reducedMotion && inView;

  return (
    <section
      ref={sectionRef}
      dir={isRtl ? 'rtl' : 'ltr'}
      aria-label={
        isRtl
          ? 'خريطة الأثر والركائز الاستراتيجية لمؤسسة ريفورم'
          : 'REFORM Impact Pathways and Strategic Pillars'
      }
      className={`relative mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 ${className}`}
    >
      <div className="relative overflow-hidden rounded-[2.25rem] border border-white/10 bg-charcoal-brand px-5 py-9 text-white shadow-3d-stage sm:px-9 sm:py-12 lg:px-12 lg:py-14">
        {/* Warm Editorial Ambient Radial Glows (Muted Gold & Calm Olive, Zero Neon) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 start-0 h-80 w-80 rounded-full opacity-35 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(229, 154, 29, 0.42) 0%, transparent 72%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 end-0 h-80 w-80 rounded-full opacity-35 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(33, 99, 75, 0.48) 0%, transparent 72%)',
          }}
        />

        {/* Top Editorial Narrative + Animated SVG Pathways Network */}
        <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Editorial Pull-Quote & Mission Narrative */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-brand-emblem/35 bg-amber-brand-emblem/12 px-3.5 py-1.5 text-xs font-bold text-amber-brand-light">
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {isRtl
                  ? 'مسارات الأثر المؤسسي • منذ عام 2012'
                  : 'Institutional Impact Architecture • Since 2012'}
              </span>
            </div>

            <h2 className="mt-4 text-2xl font-extrabold leading-snug text-white sm:text-3xl lg:text-[2.15rem]">
              {isRtl
                ? 'شبكة وطنية تصل رام الله بغزة و89 بلدية وهيئة محلية فلسطينية'
                : 'A Civic Network Connecting Ramallah, Gaza & 89 Palestinian Municipalities'}
            </h2>

            {/* Editorial Pull-Quote with Signature REFORM Golden Bar */}
            <blockquote className="mt-5 rounded-[1.5rem] border border-white/10 bg-white/[0.04] p-4 sm:p-5">
              <p className="border-s-[3px] border-amber-brand-emblem ps-3.5 text-sm font-medium leading-relaxed text-white/90 sm:text-base">
                {isRtl
                  ? '«من الحوار المجتمعي القاعدي إلى السياسة المحلية الفاعلة: نربط طاقات الشباب والنساء بمؤسسات الحكم المحلي لبناء مجتمع فلسطيني أكثر عدالة ومرونة.»'
                  : '“From grassroots dialogue to accountable local policy: linking youth and women leadership with municipal institutions to build a resilient, pluralistic Palestine.”'}
              </p>
            </blockquote>

            {/* Action & Quick Telemetry Row */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {onExploreClick && (
                <button
                  type="button"
                  onClick={onExploreClick}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-amber-brand-emblem px-6 py-2.5 text-sm font-bold text-charcoal-brand-deep shadow-gold-glow transition-all duration-200 hover:bg-amber-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-brand-light"
                >
                  <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isRtl ? 'استكشف برامجنا ومنهجيتنا' : 'Explore Programs & Methodology'}
                  </span>
                  <ArrowRight className="rtl-flip h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              )}

              <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-white/80">
                <Building2 className="h-3.5 w-3.5 text-amber-brand-light" aria-hidden="true" />
                <span className="tabular-nums">
                  {isRtl ? 'مكتبان رئيسيان • 89 هيئة محلية' : '2 Regional Hubs • 89 Local Councils'}
                </span>
              </div>
            </div>
          </div>

          {/* Kinetic Motion Graphics SVG Network Visualization */}
          <motion.div
            style={reducedMotion ? undefined : { y: mapFloatY }}
            className="lg:col-span-6"
          >
            <div className="relative overflow-hidden rounded-[1.85rem] border border-white/12 bg-charcoal-brand-deep/75 p-4 backdrop-blur-sm sm:p-6">
              {/* Soft Architectural Contour Grid */}
              <svg
                viewBox="0 0 540 310"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                role="img"
                aria-label={
                  isRtl
                    ? 'رسم حركي يوضح الروابط بين رام الله وغزة و89 بلدية فلسطينية'
                    : 'Animated pathway diagram linking Ramallah, Gaza, and 89 Palestinian municipalities'
                }
                className="h-auto w-full"
              >
                <defs>
                  <linearGradient id={pathGradGold} x1="40" y1="60" x2="500" y2="250" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#F3B749" />
                    <stop offset="50%" stopColor="#E59A1D" />
                    <stop offset="100%" stopColor="#D9880B" />
                  </linearGradient>
                  <linearGradient id={pathGradOlive} x1="80" y1="260" x2="470" y2="50" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#5BB996" />
                    <stop offset="55%" stopColor="#21634B" />
                    <stop offset="100%" stopColor="#F3B749" />
                  </linearGradient>
                  <radialGradient id={auraGrad} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#E59A1D" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#E59A1D" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Subtle organic topographic ellipses */}
                <ellipse
                  cx="270"
                  cy="155"
                  rx="224"
                  ry="118"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="1"
                  strokeDasharray="4 8"
                />
                <ellipse
                  cx="270"
                  cy="155"
                  rx="148"
                  ry="78"
                  stroke="rgba(243,183,73,0.12)"
                  strokeWidth="1"
                />
                <circle cx="270" cy="155" r="76" fill={`url(#${auraGrad})`} />

                {/* Connection Pathway 1: Ramallah Hub -> Central REFORM Ring -> Gaza Hub */}
                <motion.path
                  d="M112 96 C 185 68, 222 126, 270 155 C 325 186, 368 232, 434 218"
                  stroke={`url(#${pathGradGold})`}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
                  animate={inView || reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : { duration: 1.4, ease: [0.16, 1, 0.3, 1] }
                  }
                />

                {/* Travelling golden pulse overlay along Ramallah <-> Gaza arc */}
                {animateContinuous && (
                  <motion.path
                    d="M112 96 C 185 68, 222 126, 270 155 C 325 186, 368 232, 434 218"
                    stroke="#FFF4D6"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeDasharray="18 280"
                    animate={{ strokeDashoffset: [298, 0] }}
                    transition={{
                      duration: 4.8,
                      repeat: Infinity,
                      ease: 'linear',
                    }}
                  />
                )}

                {/* Connection Pathway 2: 89 Municipalities -> Central Hub -> Youth Labs */}
                <motion.path
                  d="M428 84 C 362 70, 318 122, 270 155 C 216 192, 168 236, 108 214"
                  stroke={`url(#${pathGradOlive})`}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
                  animate={inView || reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : { duration: 1.55, delay: 0.2, ease: [0.16, 1, 0.3, 1] }
                  }
                />

                {animateContinuous && (
                  <motion.path
                    d="M428 84 C 362 70, 318 122, 270 155 C 216 192, 168 236, 108 214"
                    stroke="#A7E8D0"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeDasharray="16 290"
                    animate={{ strokeDashoffset: [0, 306] }}
                    transition={{
                      duration: 5.6,
                      repeat: Infinity,
                      ease: 'linear',
                    }}
                  />
                )}

                {/* Outer subtle municipal solidarity arc */}
                <motion.path
                  d="M112 96 C 210 30, 336 28, 428 84"
                  stroke="rgba(243, 183, 73, 0.32)"
                  strokeWidth="1.5"
                  strokeDasharray="5 7"
                  initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
                  animate={inView || reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={reducedMotion ? { duration: 0 } : { duration: 1.3, delay: 0.35 }}
                />
                <motion.path
                  d="M108 214 C 206 276, 338 278, 434 218"
                  stroke="rgba(91, 185, 150, 0.28)"
                  strokeWidth="1.5"
                  strokeDasharray="5 7"
                  initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
                  animate={inView || reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={reducedMotion ? { duration: 0 } : { duration: 1.3, delay: 0.45 }}
                />

                {/* Central REFORM Double-Ring Core Emblem */}
                <g transform="translate(232 117)">
                  <circle cx="38" cy="38" r="34" fill="#171C23" stroke="rgba(243,183,73,0.35)" strokeWidth="1.5" />
                  <motion.g
                    style={{ originX: '38px', originY: '38px' }}
                    animate={
                      animateContinuous
                        ? { rotate: [0, 6, -4, 0] }
                        : { rotate: 0 }
                    }
                    transition={
                      animateContinuous
                        ? { duration: 12, repeat: Infinity, ease: 'easeInOut' }
                        : { duration: 0 }
                    }
                  >
                    <path
                      d="M52 14C40 8 24 15 17 29C10 43 15 59 28 64C41 69 57 61 63 46C68 34 65 22 57 16"
                      stroke="#E59A1D"
                      strokeWidth="3.6"
                      strokeLinecap="round"
                    />
                    <path
                      d="M47 12C33 10 18 20 14 35C11 49 18 62 32 65C46 68 60 57 64 42C67 31 63 21 56 15"
                      stroke="#F3B749"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      opacity="0.85"
                    />
                  </motion.g>
                </g>

                {/* Pulsing Impact Nodes: Ramallah, 89 Municipalities, Gaza, Civic Labs */}
                {[
                  { cx: 112, cy: 96, fill: '#F3B749', delay: 0 },
                  { cx: 428, cy: 84, fill: '#5BB996', delay: 0.7 },
                  { cx: 434, cy: 218, fill: '#E59A1D', delay: 1.3 },
                  { cx: 108, cy: 214, fill: '#5BB996', delay: 1.9 },
                ].map((node, idx) => (
                  <g key={idx}>
                    {animateContinuous && (
                      <motion.circle
                        cx={node.cx}
                        cy={node.cy}
                        r="14"
                        stroke={node.fill}
                        strokeWidth="1.5"
                        fill="none"
                        animate={{
                          r: [9, 20, 9],
                          opacity: [0.65, 0, 0.65],
                        }}
                        transition={{
                          duration: 3.4,
                          repeat: Infinity,
                          delay: node.delay,
                          ease: 'easeOut',
                        }}
                      />
                    )}
                    <circle cx={node.cx} cy={node.cy} r="7.5" fill="#171C23" stroke={node.fill} strokeWidth="2.5" />
                    <circle cx={node.cx} cy={node.cy} r="3" fill={node.fill} />
                  </g>
                ))}
              </svg>

              {/* Crisp Bilingual Node Badges Below SVG (Accessible HTML text, never blurry SVG text) */}
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  {
                    dot: 'bg-amber-brand-light',
                    title: isRtl ? 'رام الله' : 'Ramallah',
                    sub: isRtl ? 'المقر الرئيسي' : 'Headquarters',
                  },
                  {
                    dot: 'bg-[#5BB996]',
                    title: isRtl ? '89 بلدية' : '89 Councils',
                    sub: isRtl ? 'هيئات شريكة' : 'Municipalities',
                  },
                  {
                    dot: 'bg-amber-brand-emblem',
                    title: isRtl ? 'غزة' : 'Gaza',
                    sub: isRtl ? 'المكتب الإقليمي' : 'Regional Office',
                  },
                  {
                    dot: 'bg-[#5BB996]',
                    title: isRtl ? '450+ مبادرة' : '450+ Labs',
                    sub: isRtl ? 'تمكين مجتمعي' : 'Youth & Civic',
                  },
                ].map((pill) => (
                  <div
                    key={pill.title}
                    className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2 text-start"
                  >
                    <span className={`h-2 w-2 shrink-0 rounded-full ${pill.dot}`} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white tabular-nums">{pill.title}</p>
                      <p className="truncate text-[10px] text-white/65">{pill.sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Scroll-Linked Kinetic Strategic Pillar Cards */}
        <div className="relative z-10 mt-9 grid grid-cols-1 gap-4 md:grid-cols-3 lg:mt-11 lg:gap-5">
          {STRATEGIC_PILLARS.map((pillar, index) => {
            const Icon = pillar.icon;
            return (
              <motion.article
                key={pillar.id}
                style={reducedMotion ? undefined : { y: cardParallaxOffsets[index] }}
                initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { duration: 0.48, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }
                }
                className="group relative flex flex-col justify-between rounded-[1.75rem] border border-white/12 bg-white/[0.045] p-5 backdrop-blur-sm transition-colors duration-300 hover:border-amber-brand-emblem/40 hover:bg-white/[0.07] sm:p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl ${pillar.accentBg} ${pillar.accentText} ring-1 ${pillar.accentRing}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span
                      dir="ltr"
                      className="tabular-nums text-xs font-extrabold text-white/35 transition-colors group-hover:text-amber-brand-light/70"
                    >
                      {pillar.number}
                    </span>
                  </div>

                  <h3 className="mt-4 text-base font-bold text-white sm:text-lg">
                    {isRtl ? pillar.titleAr : pillar.titleEn}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-white/75 sm:text-sm">
                    {isRtl ? pillar.descAr : pillar.descEn}
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-3.5 text-xs font-semibold text-amber-brand-light">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-brand-emblem" aria-hidden="true" />
                  <span className="tabular-nums">{isRtl ? pillar.metricAr : pillar.metricEn}</span>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
