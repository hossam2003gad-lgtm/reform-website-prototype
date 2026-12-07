import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Handshake,
  Layers,
  MapPin,
  Newspaper,
  Play,
  PlayCircle,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { ReformRingWatermark } from '@/components/brand/ReformLogo';
import { AnimatedCounter } from '@/components/motion/AnimatedCounter';
import { InteractiveCard3D } from '@/components/motion/InteractiveCard3D';
import {
  MotionGraphicsBanner,
  OrganicWaveDivider,
} from '@/components/motion/MotionGraphicsBanner';
import { ReformMotionHero3D } from '@/components/motion/ReformMotionHero3D';
import { ScrollReveal } from '@/components/motion/ScrollReveal';
import { StoriesRingCarousel } from '@/components/motion/StoriesRingCarousel';
import { InlineEditButton } from '@/components/portal/InlinePageEditorBar';
import { Badge, Modal, useToast } from '@/components/ui';
import { usePlatform } from '@/context/PlatformContext';
import { PORTAL_DEFINITIONS } from '@/data/seedData';
import { useI18n } from '@/i18n/I18nContext';
import { formatLocaleDate, formatLocaleNumber } from '@/i18n/config';
import {
  isTrustedIframeUrl,
  parseVideoUrl,
  sanitizeExternalHref,
  sanitizeMediaUrl,
} from '@/lib/mediaSanitizer';
import { usePageMeta } from '@/lib/usePageMeta';
import { recordInteraction } from '@/lib/visitorAnalytics';
import type { HeroSlideItem, ImpactMetric, PortalRole, VideoItem } from '@/types/cms';

export function HomePage() {
  const { locale, dict, localizePath, tCategory, tPlatform, tStatus, tRole } = useI18n();
  const {
    siteSettings,
    heroSlides,
    pages,
    metrics,
    programs,
    publishedPosts,
    partners,
    opportunities,
    activeStories,
    inlineEditMode,
    getVideosForHome,
    incrementPostDownload,
    loginWithDemoRole,
    searchSite,
    quickUpdateHeroSlide,
    quickUpdateMetric,
    quickUpdatePageHeader,
  } = usePlatform();
  const toast = useToast();
  const navigate = useNavigate();

  const homeCms = pages.home;
  const hiddenSections = useMemo(
    () => new Set(homeCms?.hiddenSectionIds ?? []),
    [homeCms?.hiddenSectionIds],
  );

  usePageMeta({
    title:
      (locale === 'ar' ? homeCms?.seoTitleAr : homeCms?.seoTitleEn) ||
      (locale === 'ar' ? siteSettings.nameAr : siteSettings.nameEn),
    description:
      (locale === 'ar' ? homeCms?.seoDescriptionAr : homeCms?.seoDescriptionEn) ||
      (locale === 'ar' ? siteSettings.aboutAr : siteSettings.aboutEn),
    locale,
    path: '/',
  });

  // Active Hero Slides
  const activeSlides = useMemo(
    () => [...heroSlides].filter((s) => s.active).sort((a, b) => a.order - b.order),
    [heroSlides],
  );
  const [slideIndex, setSlideIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [heroSearchQuery, setHeroSearchQuery] = useState('');
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);

  // Direct Visual Edit Mode inline editor modals state
  const [editingSlide, setEditingSlide] = useState<HeroSlideItem | null>(null);
  const [slideDraft, setSlideDraft] = useState({
    badgeAr: '',
    badgeEn: '',
    titleAr: '',
    titleEn: '',
    subtitleAr: '',
    subtitleEn: '',
    imageUrl: '',
  });

  const [editingMetric, setEditingMetric] = useState<ImpactMetric | null>(null);
  const [metricDraft, setMetricDraft] = useState({
    value: '',
    suffix: '',
    labelAr: '',
    labelEn: '',
    sourceNoteAr: '',
    sourceNoteEn: '',
  });

  const [editingHomeHeader, setEditingHomeHeader] = useState(false);
  const [homeHeaderDraft, setHomeHeaderDraft] = useState({
    eyebrowAr: '',
    eyebrowEn: '',
    titleAr: '',
    titleEn: '',
    subtitleAr: '',
    subtitleEn: '',
  });

  const openHeroInlineEditor = (slide: HeroSlideItem) => {
    setEditingSlide(slide);
    setSlideDraft({
      badgeAr: slide.badgeAr,
      badgeEn: slide.badgeEn,
      titleAr: slide.titleAr,
      titleEn: slide.titleEn,
      subtitleAr: slide.subtitleAr,
      subtitleEn: slide.subtitleEn,
      imageUrl: slide.imageUrl,
    });
  };

  const handleSaveHeroInline = (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingSlide) return;
    const res = quickUpdateHeroSlide(editingSlide.id, {
      badgeAr: slideDraft.badgeAr.trim() || editingSlide.badgeAr,
      badgeEn: slideDraft.badgeEn.trim() || editingSlide.badgeEn,
      titleAr: slideDraft.titleAr.trim() || editingSlide.titleAr,
      titleEn: slideDraft.titleEn.trim() || editingSlide.titleEn,
      subtitleAr: slideDraft.subtitleAr.trim() || editingSlide.subtitleAr,
      subtitleEn: slideDraft.subtitleEn.trim() || editingSlide.subtitleEn,
      imageUrl: slideDraft.imageUrl.trim() || editingSlide.imageUrl,
    });
    if (res.ok) {
      setEditingSlide(null);
      toast.success(
        locale === 'ar'
          ? 'تم تحديث الواجهة الرئيسية مباشرة بنجاح!'
          : 'Hero headline & visual updated live!',
      );
    } else {
      toast.error(
        locale === 'ar'
          ? (res.errorAr ?? 'تعذر حفظ التعديلات.')
          : (res.errorEn ?? 'Could not save hero changes.'),
      );
    }
  };

  const openMetricInlineEditor = (metric: ImpactMetric) => {
    setEditingMetric(metric);
    setMetricDraft({
      value: String(metric.value),
      suffix: metric.suffix,
      labelAr: metric.labelAr,
      labelEn: metric.labelEn,
      sourceNoteAr: metric.sourceNoteAr,
      sourceNoteEn: metric.sourceNoteEn,
    });
  };

  const handleSaveMetricInline = (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingMetric) return;
    const numericValue = Number(metricDraft.value);
    if (!Number.isFinite(numericValue) || numericValue < 0) {
      toast.error(
        locale === 'ar' ? 'يرجى إدخال رقم صحيح للمؤشر.' : 'Please enter a valid number.',
      );
      return;
    }
    const res = quickUpdateMetric(editingMetric.id, {
      value: numericValue,
      suffix: metricDraft.suffix.trim(),
      labelAr: metricDraft.labelAr.trim() || editingMetric.labelAr,
      labelEn: metricDraft.labelEn.trim() || editingMetric.labelEn,
      sourceNoteAr: metricDraft.sourceNoteAr.trim(),
      sourceNoteEn: metricDraft.sourceNoteEn.trim(),
    });
    if (res.ok) {
      setEditingMetric(null);
      toast.success(
        locale === 'ar'
          ? 'تم تحديث رقم ومؤشر الأثر بنجاح!'
          : 'Impact counter updated live!',
      );
    } else {
      toast.error(
        locale === 'ar'
          ? (res.errorAr ?? 'تعذر تحديث المؤشر.')
          : (res.errorEn ?? 'Could not update metric.'),
      );
    }
  };

  const openHomeHeaderEditor = () => {
    const hasCustomHomeHeading = Boolean(homeCms?.updatedAt);
    setHomeHeaderDraft({
      eyebrowAr: homeCms?.eyebrowAr || '',
      eyebrowEn: homeCms?.eyebrowEn || '',
      titleAr: hasCustomHomeHeading && homeCms?.titleAr ? homeCms.titleAr : dict.sections.impactTitle,
      titleEn: hasCustomHomeHeading && homeCms?.titleEn ? homeCms.titleEn : dict.sections.impactTitle,
      subtitleAr:
        hasCustomHomeHeading && homeCms?.subtitleAr ? homeCms.subtitleAr : dict.sections.impactSub,
      subtitleEn:
        hasCustomHomeHeading && homeCms?.subtitleEn ? homeCms.subtitleEn : dict.sections.impactSub,
    });
    setEditingHomeHeader(true);
  };

  const handleSaveHomeHeader = (event: React.FormEvent) => {
    event.preventDefault();
    const res = quickUpdatePageHeader('home', {
      eyebrowAr: homeHeaderDraft.eyebrowAr.trim(),
      eyebrowEn: homeHeaderDraft.eyebrowEn.trim(),
      titleAr: homeHeaderDraft.titleAr.trim(),
      titleEn: homeHeaderDraft.titleEn.trim(),
      subtitleAr: homeHeaderDraft.subtitleAr.trim(),
      subtitleEn: homeHeaderDraft.subtitleEn.trim(),
    });
    if (res.ok) {
      setEditingHomeHeader(false);
      toast.success(
        locale === 'ar'
          ? 'تم تحديث عناوين القسم مباشرة بنجاح!'
          : 'Section headings updated live!',
      );
    } else {
      toast.error(
        locale === 'ar'
          ? (res.errorAr ?? 'تعذر حفظ العناوين.')
          : (res.errorEn ?? 'Could not update headings.'),
      );
    }
  };

  const openVideoLightbox = (video: VideoItem) => {
    recordInteraction('video_play', locale === 'ar' ? video.titleAr : video.titleEn);
    setActiveVideo(video);
  };

  useEffect(() => {
    if (slideIndex >= activeSlides.length && activeSlides.length > 0) {
      setSlideIndex(0);
    }
  }, [activeSlides.length, slideIndex]);

  const currentSlide = activeSlides[slideIndex] ?? activeSlides[0];

  const heroQuickResults = useMemo(() => {
    if (!heroSearchQuery.trim()) return [];
    return searchSite(heroSearchQuery, locale).slice(0, 5);
  }, [heroSearchQuery, searchSite, locale]);

  // Core Programmes & Featured Field Projects
  const overarchingProgrammes = useMemo(
    () => programs.filter((p) => p.isOverarching),
    [programs],
  );
  const featuredProjects = useMemo(
    () => programs.filter((p) => !p.isOverarching && p.featured).slice(0, 4),
    [programs],
  );

  // Latest News & Social Updates
  const latestNews = useMemo(
    () =>
      publishedPosts
        .filter((p) => p.type === 'news' || p.type === 'social' || p.type === 'campaign')
        .slice(0, 4),
    [publishedPosts],
  );

  // Featured Publications
  const featuredPublications = useMemo(() => {
    const pubs = publishedPosts.filter((p) => p.type === 'publication');
    const featured = pubs.filter((p) => p.isFeatured);
    return (featured.length >= 4 ? featured : pubs).slice(0, 4);
  }, [publishedPosts]);

  // Official REFORM Videos placed on Home
  const homeVideos = useMemo(() => getVideosForHome().slice(0, 4), [getVideosForHome]);

  // Open Opportunities preview
  const openOpportunities = useMemo(
    () => opportunities.filter((o) => o.status === 'open').slice(0, 3),
    [opportunities],
  );

  const visibleCustomBlocks = useMemo(
    () =>
      [...(homeCms?.customBlocks ?? [])]
        .filter((b) => b.visible)
        .sort((a, b) => a.order - b.order),
    [homeCms?.customBlocks],
  );

  const handlePortalQuickEnter = (role: PortalRole) => {
    const res = loginWithDemoRole(role);
    if (res.ok) {
      toast.success(
        locale === 'ar'
          ? `مرحباً بك في ${tRole(role)}`
          : `Entered ${tRole(role)}`,
      );
      navigate(localizePath('/portal'));
    }
  };

  const activeVideoParsed = useMemo(
    () => (activeVideo ? parseVideoUrl(activeVideo.url) : null),
    [activeVideo],
  );

  const slideImgSrc = currentSlide
    ? sanitizeMediaUrl(currentSlide.imageUrl, { allowDataImage: true })
    : null;

  const heroStatsHighlight = useMemo(() => {
    const primaryMetric = metrics[0];
    if (primaryMetric) {
      return {
        value: `${formatLocaleNumber(primaryMetric.value, locale)}${primaryMetric.suffix}`,
        labelAr: primaryMetric.labelAr,
        labelEn: primaryMetric.labelEn,
        sublabelAr: 'بيانات موثّقة • التقرير السنوي',
        sublabelEn: 'Verified Data • Annual Report',
      };
    }
    return {
      value: '89+',
      labelAr: 'بلدية وهيئة محلية شريكة',
      labelEn: 'Partner Municipalities & LGUs',
      sublabelAr: 'الضفة الغربية وغزة',
      sublabelEn: 'West Bank & Gaza',
    };
  }, [metrics, locale]);

  return (
    <div className="bg-canvas">
      {/* 1. LOGO-INSPIRED MINIMALIST EDITORIAL HERO CAROUSEL */}
      {!hiddenSections.has('hero') && currentSlide && (
        <section className="relative overflow-hidden border-b border-border-subtle bg-gradient-to-b from-surface via-canvas to-canvas-warm/45">
          <ReformRingWatermark
            size={460}
            opacity={0.075}
            withVerticalText
            className="pointer-events-none absolute -top-16 end-0 hidden lg:block"
          />

          <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Editorial Narrative Column */}
              <div className="lg:col-span-7">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="reform-accent-bar inline-flex items-center gap-2">
                    <Badge variant="amber" size="md" dot>
                      {locale === 'ar' ? currentSlide.badgeAr : currentSlide.badgeEn}
                    </Badge>
                  </div>
                  <InlineEditButton
                    labelAr="تعديل عنوان الواجهة"
                    labelEn="Edit Hero Headline"
                    onClick={() => openHeroInlineEditor(currentSlide)}
                  />
                </div>

                <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl lg:text-[2.75rem] lg:leading-[1.18] rtl:tracking-normal">
                  {locale === 'ar' ? currentSlide.titleAr : currentSlide.titleEn}
                </h1>

                <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
                  {locale === 'ar' ? currentSlide.subtitleAr : currentSlide.subtitleEn}
                </p>

                {/* Primary & Secondary CTAs (public routes only — never redirects visitors to login) */}
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    to={localizePath(currentSlide.primaryCta.path || '/programs')}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-charcoal-brand px-6 py-2.5 text-sm font-bold text-white shadow-soft transition-all hover:bg-brand"
                  >
                    <span>
                      {locale === 'ar'
                        ? currentSlide.primaryCta.labelAr
                        : currentSlide.primaryCta.labelEn}
                    </span>
                    <ArrowRight className="rtl-flip h-4 w-4" aria-hidden="true" />
                  </Link>

                  {currentSlide.secondaryCta && (
                    <Link
                      to={localizePath(currentSlide.secondaryCta.path || '/publications')}
                      className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-border-strong bg-surface px-6 py-2.5 text-sm font-bold text-ink transition-colors hover:border-brand-border hover:bg-brand-tint hover:text-brand-text"
                    >
                      <BookOpen className="h-4 w-4 text-brand-deep" aria-hidden="true" />
                      <span>
                        {locale === 'ar'
                          ? currentSlide.secondaryCta.labelAr
                          : currentSlide.secondaryCta.labelEn}
                      </span>
                    </Link>
                  )}
                </div>

                {/* Inline Quick Bilingual Search Bar */}
                <div className="relative mt-7 max-w-xl">
                  <label htmlFor="home-hero-quick-search" className="sr-only">
                    {dict.nav.search}
                  </label>
                  <Search
                    className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-deep"
                    aria-hidden="true"
                  />
                  <input
                    id="home-hero-quick-search"
                    type="search"
                    value={heroSearchQuery}
                    onChange={(e) => setHeroSearchQuery(e.target.value)}
                    placeholder={dict.labels.searchPlaceholder}
                    className="h-12 w-full rounded-full border border-border-strong bg-surface ps-11 pe-5 text-base text-ink shadow-xs placeholder:text-ink-muted focus:border-brand focus:outline-none sm:text-sm"
                  />

                  {heroSearchQuery.trim() && (
                    <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-[1.5rem] border border-border-subtle bg-surface p-2 shadow-floating">
                      {heroQuickResults.length === 0 ? (
                        <p className="px-3 py-4 text-center text-xs text-ink-muted">
                          {dict.labels.searchEmpty}
                        </p>
                      ) : (
                        <ul className="space-y-1">
                          {heroQuickResults.map((item) => (
                            <li key={`${item.type}-${item.id}`}>
                              <Link
                                to={localizePath(item.path)}
                                onClick={() => {
                                  recordInteraction('search', heroSearchQuery.trim());
                                  setHeroSearchQuery('');
                                }}
                                className="flex items-center justify-between gap-2 rounded-2xl px-3 py-2 text-start text-sm transition-colors hover:bg-brand-tint"
                              >
                                <span className="truncate font-semibold text-ink">
                                  {locale === 'ar' ? item.titleAr : item.titleEn}
                                </span>
                                <Badge variant="amber" size="sm">
                                  {locale === 'ar' ? item.badgeAr : item.badgeEn}
                                </Badge>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>

                {/* Minimal Slide Switcher Controls */}
                {activeSlides.length > 1 && (
                  <div className="mt-7 flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setSlideIndex(
                            (prev) => (prev - 1 + activeSlides.length) % activeSlides.length,
                          )
                        }
                        aria-label={locale === 'ar' ? 'الشريحة السابقة' : 'Previous slide'}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border-subtle bg-surface text-ink-secondary transition-colors hover:border-brand-border hover:text-brand-text"
                      >
                        <ChevronLeft className="rtl-flip h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSlideIndex((prev) => (prev + 1) % activeSlides.length)}
                        aria-label={locale === 'ar' ? 'الشريحة التالية' : 'Next slide'}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border-subtle bg-surface text-ink-secondary transition-colors hover:border-brand-border hover:text-brand-text"
                      >
                        <ChevronRight className="rtl-flip h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div
                      className="flex items-center gap-1.5"
                      role="tablist"
                      aria-label={locale === 'ar' ? 'شرائح الواجهة الرئيسية' : 'Hero slides'}
                    >
                      {activeSlides.map((slide, idx) => {
                        const active = idx === slideIndex;
                        return (
                          <button
                            key={slide.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            aria-label={`${locale === 'ar' ? 'الشريحة' : 'Slide'} ${idx + 1}`}
                            onClick={() => setSlideIndex(idx)}
                            className={`h-2 rounded-full transition-all ${
                              active
                                ? 'w-7 bg-brand'
                                : 'w-2 bg-border-strong hover:bg-brand-emblem'
                            }`}
                          />
                        );
                      })}
                    </div>

                    <span className="tabular-nums text-xs font-semibold text-ink-muted">
                      {slideIndex + 1} / {activeSlides.length}
                    </span>
                  </div>
                )}
              </div>

              {/* Museum-Grade 3D Motion Graphics Hero Showcase */}
              <div className="lg:col-span-5">
                <ReformMotionHero3D
                  imageUrl={slideImgSrc || ''}
                  imageAlt={locale === 'ar' ? currentSlide.titleAr : currentSlide.titleEn}
                  caption={
                    locale === 'ar'
                      ? siteSettings.heroStatementAr
                      : siteSettings.heroStatementEn
                  }
                  badgeAr={currentSlide.badgeAr}
                  badgeEn={currentSlide.badgeEn}
                  statsHighlight={heroStatsHighlight}
                  locale={locale}
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 1.5 INTERACTIVE FIELD & STAFF STORIES RING CAROUSEL */}
      {!hiddenSections.has('stories') && activeStories.length > 0 && (
        <section className="border-b border-border-subtle bg-surface/95 py-6 sm:py-8">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <StoriesRingCarousel
              stories={activeStories}
              locale={locale}
              onNavigate={(path) => navigate(localizePath(path))}
            />
          </div>
        </section>
      )}

      {/* 2. ANIMATED IMPACT STATISTICS BAND */}
      {!hiddenSections.has('metrics') && metrics.length > 0 && (
        <section className="bg-surface py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div className="reform-accent-bar">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-2xl font-extrabold text-ink sm:text-3xl">
                      {homeCms?.updatedAt
                        ? (locale === 'ar' ? homeCms.titleAr : homeCms.titleEn) ||
                          dict.sections.impactTitle
                        : dict.sections.impactTitle}
                    </h2>
                    <InlineEditButton
                      labelAr="تعديل عنوان القسم"
                      labelEn="Edit Section Heading"
                      onClick={openHomeHeaderEditor}
                    />
                  </div>
                  <p className="mt-1.5 max-w-2xl text-sm text-ink-muted">
                    {homeCms?.updatedAt
                      ? (locale === 'ar' ? homeCms.subtitleAr : homeCms.subtitleEn) ||
                        dict.sections.impactSub
                      : dict.sections.impactSub}
                  </p>
                </div>
                <Link
                  to={localizePath('/publications/annual-report-2024')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-4 py-1.5 text-xs font-bold text-brand-text transition-colors hover:border-brand-border hover:bg-brand-soft hover:text-brand-deep"
                >
                  <span>
                    {locale === 'ar' ? 'اطلع على التقرير السنوي 2024' : 'Read Annual Report 2024'}
                  </span>
                  <ArrowRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </ScrollReveal>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {metrics.slice(0, 8).map((metric, idx) => (
                <ScrollReveal key={metric.id} delay={idx * 0.04}>
                  <div className="group relative flex h-full flex-col justify-between rounded-[1.75rem] border border-border-subtle bg-canvas/70 p-5 transition-all hover:border-brand-border hover:bg-surface hover:shadow-card">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-3xl font-extrabold text-ink sm:text-[2rem]">
                          <AnimatedCounter
                            value={metric.value}
                            suffix={metric.suffix}
                            locale={locale}
                            className="text-charcoal-brand"
                          />
                        </p>
                        {inlineEditMode && (
                          <InlineEditButton
                            labelAr="تعديل"
                            labelEn="Edit"
                            onClick={() => openMetricInlineEditor(metric)}
                          />
                        )}
                      </div>
                      <h3 className="mt-2 text-sm font-bold text-ink">
                        {locale === 'ar' ? metric.labelAr : metric.labelEn}
                      </h3>
                    </div>
                    <p
                      title={locale === 'ar' ? metric.sourceNoteAr : metric.sourceNoteEn}
                      className="mt-3 border-t border-border-subtle/80 pt-2.5 text-[11px] leading-relaxed text-ink-muted"
                    >
                      {locale === 'ar' ? metric.sourceNoteAr : metric.sourceNoteEn}
                    </p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Organic Wave Transition & Kinetic Motion Graphics Editorial Banner */}
      <div className="bg-surface">
        <OrganicWaveDivider fillClassName="fill-canvas" />
      </div>
      <section className="bg-canvas py-6 sm:py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <MotionGraphicsBanner
            locale={locale}
            onExploreClick={() => navigate(localizePath('/programs'))}
          />
        </div>
      </section>
      <div className="bg-canvas">
        <OrganicWaveDivider flip fillClassName="fill-canvas" accentLine />
      </div>

      {/* 3. OUR TWO CORE PROGRAMMES & FLAGSHIP PROJECTS */}
      {!hiddenSections.has('programs') && (
        <section className="py-14 sm:py-18">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="reform-accent-bar">
                  <p className="text-xs font-bold uppercase text-brand-text rtl:tracking-normal">
                    {locale === 'ar' ? 'البرنامجان المحوريان والمشاريع الميدانية' : 'Core Pillars & Field Impact'}
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">
                    {dict.sections.programsTitle}
                  </h2>
                  <p className="mt-1.5 max-w-2xl text-sm text-ink-muted">
                    {dict.sections.programsSub}
                  </p>
                </div>
                <Link
                  to={localizePath('/programs')}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-4.5 py-2 text-xs font-bold text-ink transition-colors hover:border-brand-border hover:bg-brand-tint hover:text-brand-text"
                >
                  <span>{dict.sections.viewAllPrograms}</span>
                  <ArrowRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </ScrollReveal>

            {/* Two Overarching Strategic Programmes */}
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {overarchingProgrammes.map((prog, idx) => (
                <ScrollReveal key={prog.id} delay={idx * 0.06}>
                  <InteractiveCard3D glowColor="amber" className="h-full">
                    <Link
                      to={localizePath(`/programs/${prog.slug}`)}
                      className="group flex h-full flex-col justify-between rounded-[1.75rem] border border-border-subtle bg-surface p-6 shadow-organic transition-all hover:border-brand-border sm:p-7"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant="amber" size="md" dot>
                            {tCategory(prog.pillar)}
                          </Badge>
                          <span className="tabular-nums text-xs font-semibold text-ink-muted">
                            {formatLocaleNumber(prog.beneficiariesCount, locale)}{' '}
                            {locale === 'ar' ? 'مستفيد/ة' : 'beneficiaries'}
                          </span>
                        </div>

                        <h3 className="mt-4 text-xl font-extrabold text-ink transition-colors group-hover:text-brand-text">
                          {locale === 'ar' ? prog.titleAr : prog.titleEn}
                        </h3>
                        <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                          {locale === 'ar' ? prog.summaryAr : prog.summaryEn}
                        </p>
                      </div>

                      <div className="mt-6 flex items-center justify-between border-t border-border-subtle pt-4 text-xs">
                        <span className="inline-flex items-center gap-1.5 text-ink-muted">
                          <MapPin className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                          <span className="line-clamp-1">
                            {locale === 'ar' ? prog.locationsAr : prog.locationsEn}
                          </span>
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 font-bold text-brand-text">
                          <span>{dict.labels.readMore}</span>
                          <ArrowRight className="rtl-flip h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  </InteractiveCard3D>
                </ScrollReveal>
              ))}
            </div>

            {/* Flagship Field Projects Grid (Snap-Scroll on Mobile, 2-Col Tablet, 4-Col Desktop) */}
            {featuredProjects.length > 0 && (
              <div className="mobile-snap-row mt-6 gap-4 pb-2 md:grid! md:grid-cols-2 md:overflow-visible! md:pb-0! lg:grid-cols-4">
                {featuredProjects.map((proj, idx) => (
                  <ScrollReveal
                    key={proj.id}
                    delay={idx * 0.05}
                    className="mobile-snap-item w-[82vw] max-w-[310px] md:w-auto! md:max-w-none!"
                  >
                    <InteractiveCard3D glowColor="olive" className="h-full">
                      <Link
                        to={localizePath(`/programs/${proj.slug}`)}
                        className="group flex h-full flex-col justify-between rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-xs transition-all hover:border-brand-border hover:shadow-card"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant="neutral" size="sm">
                              {tCategory(proj.pillar)}
                            </Badge>
                            {proj.year && (
                              <span className="tabular-nums text-[11px] font-semibold text-ink-muted">
                                {proj.year}
                              </span>
                            )}
                          </div>
                          <h3 className="mt-3 line-clamp-2 text-sm font-bold text-ink group-hover:text-brand-text">
                            {locale === 'ar' ? proj.titleAr : proj.titleEn}
                          </h3>
                          <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-ink-muted">
                            {locale === 'ar' ? proj.summaryAr : proj.summaryEn}
                          </p>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-border-subtle/80 pt-3 text-xs font-bold text-brand-text">
                          <span>{dict.labels.readMore}</span>
                          <ArrowRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                        </div>
                      </Link>
                    </InteractiveCard3D>
                  </ScrollReveal>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 4. LATEST NEWS & VERIFIED SOCIAL UPDATES */}
      {!hiddenSections.has('news') && latestNews.length > 0 && (
        <section className="border-y border-border-subtle bg-surface py-14 sm:py-18">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="reform-accent-bar">
                  <p className="text-xs font-bold uppercase text-brand-text rtl:tracking-normal">
                    {locale === 'ar' ? 'تغطيات ميدانية وحملات 2026' : 'Verified 2026 Updates'}
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">
                    {dict.sections.newsTitle}
                  </h2>
                  <p className="mt-1.5 max-w-2xl text-sm text-ink-muted">
                    {dict.sections.newsSub}
                  </p>
                </div>
                <Link
                  to={localizePath('/news')}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-4.5 py-2 text-xs font-bold text-ink transition-colors hover:border-brand-border hover:bg-brand-tint hover:text-brand-text"
                >
                  <span>{dict.sections.viewAllNews}</span>
                  <ArrowRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </ScrollReveal>

            <div className="mobile-snap-row mt-8 gap-5 pb-2 md:grid! md:grid-cols-2 md:overflow-visible! md:pb-0! lg:grid-cols-4">
              {latestNews.map((post, idx) => {
                const imgSrc = sanitizeMediaUrl(post.imageUrl, { allowDataImage: true });
                const sourceHref = sanitizeExternalHref(
                  locale === 'ar' ? post.sourceUrlAr || post.sourceUrl : post.sourceUrl,
                );
                return (
                  <ScrollReveal
                    key={post.id}
                    delay={idx * 0.05}
                    className="mobile-snap-item w-[84vw] max-w-[320px] md:w-auto! md:max-w-none!"
                  >
                    <InteractiveCard3D glowColor="amber" className="h-full">
                      <article className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-border-subtle bg-canvas/40 transition-all hover:border-brand-border hover:bg-surface hover:shadow-card">
                        <Link
                          to={localizePath(`/news/${post.slug}`)}
                          className="block aspect-[16/10] overflow-hidden bg-canvas-warm"
                        >
                          {imgSrc && !failedImages[post.id] ? (
                            <img
                              src={imgSrc}
                              alt={locale === 'ar' ? post.titleAr : post.titleEn}
                              loading="lazy"
                              onError={() =>
                                setFailedImages((prev) => ({ ...prev, [post.id]: true }))
                              }
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <Newspaper className="h-8 w-8 text-brand-emblem/60" aria-hidden="true" />
                            </div>
                          )}
                        </Link>

                        <div className="flex flex-1 flex-col justify-between p-5">
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <Badge variant="amber" size="sm">
                                {tPlatform(post.platform)}
                              </Badge>
                              <time
                                dateTime={post.publishedAt}
                                className="tabular-nums inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted"
                              >
                                <Calendar className="h-3 w-3" aria-hidden="true" />
                                {formatLocaleDate(post.publishedAt, locale)}
                              </time>
                            </div>

                            <h3 className="mt-3 line-clamp-2 text-sm font-bold leading-snug text-ink group-hover:text-brand-text">
                              <Link to={localizePath(`/news/${post.slug}`)}>
                                {locale === 'ar' ? post.titleAr : post.titleEn}
                              </Link>
                            </h3>
                            <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-ink-muted">
                              {locale === 'ar' ? post.summaryAr : post.summaryEn}
                            </p>
                          </div>

                          <div className="mt-4 flex items-center justify-between border-t border-border-subtle/80 pt-3">
                            <Link
                              to={localizePath(`/news/${post.slug}`)}
                              className="inline-flex items-center gap-1 text-xs font-bold text-brand-text hover:text-brand-deep"
                            >
                              <span>{dict.labels.readMore}</span>
                              <ArrowRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                            {sourceHref && (
                              <a
                                href={sourceHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={dict.labels.openSource}
                                title={dict.labels.openSource}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle bg-surface text-ink-muted transition-colors hover:border-brand-border hover:text-brand-text"
                              >
                                <ExternalLink className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </div>
                      </article>
                    </InteractiveCard3D>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 5. FEATURED PUBLICATIONS & POLICY RESEARCH */}
      {!hiddenSections.has('publications') && featuredPublications.length > 0 && (
        <section className="py-14 sm:py-18">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="reform-accent-bar">
                  <p className="text-xs font-bold uppercase text-brand-text rtl:tracking-normal">
                    {locale === 'ar' ? 'المعرفة وأوراق السياسات (PDF)' : 'Evidence-Based Research'}
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">
                    {dict.sections.pubsTitle}
                  </h2>
                  <p className="mt-1.5 max-w-2xl text-sm text-ink-muted">
                    {dict.sections.pubsSub}
                  </p>
                </div>
                <Link
                  to={localizePath('/publications')}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-4.5 py-2 text-xs font-bold text-ink transition-colors hover:border-brand-border hover:bg-brand-tint hover:text-brand-text"
                >
                  <span>{dict.sections.viewAllPubs}</span>
                  <ArrowRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </ScrollReveal>

            <div className="mobile-snap-row mt-8 gap-5 pb-2 md:grid! md:grid-cols-2 md:overflow-visible! md:pb-0!">
              {featuredPublications.map((pub, idx) => {
                const safePdf = sanitizeExternalHref(pub.pdfUrl);
                return (
                  <ScrollReveal
                    key={pub.id}
                    delay={idx * 0.05}
                    className="mobile-snap-item w-[86vw] max-w-[340px] md:w-auto! md:max-w-none!"
                  >
                    <InteractiveCard3D glowColor="olive" className="h-full">
                      <article className="flex h-full flex-col justify-between rounded-[1.75rem] border border-border-subtle bg-surface p-6 shadow-xs transition-all hover:border-brand-border hover:shadow-card">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Badge variant="olive" size="sm">
                              {(locale === 'ar' ? pub.categoryLabelAr : pub.categoryLabelEn) ||
                                tCategory(pub.category)}
                            </Badge>
                            <div className="tabular-nums flex items-center gap-2 text-xs text-ink-muted">
                              <time dateTime={pub.publishedAt}>
                                {formatLocaleDate(pub.publishedAt, locale)}
                              </time>
                              {pub.pagesCount && (
                                <span>
                                  • {pub.pagesCount} {locale === 'ar' ? 'صفحة' : 'pp.'}
                                </span>
                              )}
                            </div>
                          </div>

                          <h3 className="mt-3.5 text-base font-bold leading-snug text-ink hover:text-brand-text sm:text-lg">
                            <Link to={localizePath(`/publications/${pub.slug}`)}>
                              {locale === 'ar' ? pub.titleAr : pub.titleEn}
                            </Link>
                          </h3>
                          <p className="mt-1.5 text-xs font-semibold text-ink-muted">
                            {locale === 'ar' ? pub.authorAr : pub.authorEn}
                          </p>
                          <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-ink-secondary">
                            {locale === 'ar' ? pub.summaryAr : pub.summaryEn}
                          </p>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
                          <Link
                            to={localizePath(`/publications/${pub.slug}`)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-bold text-ink hover:text-brand-text"
                          >
                            <FileText className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                            <span>{locale === 'ar' ? 'قراءة التفاصيل' : 'Read Details'}</span>
                          </Link>

                          {safePdf && (
                            <a
                              href={safePdf}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => {
                                incrementPostDownload(pub.id);
                                recordInteraction(
                                  'pdf_download',
                                  locale === 'ar' ? pub.titleAr : pub.titleEn,
                                );
                              }}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-4 py-2 text-xs font-bold text-brand-text transition-colors hover:bg-brand hover:text-white"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{dict.labels.downloadPdf}</span>
                            </a>
                          )}
                        </div>
                      </article>
                    </InteractiveCard3D>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 6. OFFICIAL REFORM VIDEO SHOWCASE (CROSS-SITE VIDEO PLACEMENTS) */}
      {!hiddenSections.has('videos') && homeVideos.length > 0 && (
        <section className="border-y border-border-subtle bg-surface py-14 sm:py-18">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="reform-accent-bar">
                  <p className="text-xs font-bold uppercase text-brand-text rtl:tracking-normal">
                    {locale === 'ar' ? 'القناة الرسمية @REFORMAssociation' : 'Official @REFORMAssociation Media'}
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">
                    {dict.sections.videosTitle}
                  </h2>
                  <p className="mt-1.5 max-w-2xl text-sm text-ink-muted">
                    {dict.sections.videosSub}
                  </p>
                </div>
                <Link
                  to={localizePath('/media')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-canvas px-4 py-2.5 text-xs font-bold text-ink transition-colors hover:border-brand-border hover:bg-brand-tint hover:text-brand-text"
                >
                  <PlayCircle className="h-4 w-4 text-brand-deep" aria-hidden="true" />
                  <span>{dict.sections.viewAllVideos}</span>
                </Link>
              </div>
            </ScrollReveal>

            <div className="mobile-snap-row mt-8 gap-5 pb-2 md:grid! md:grid-cols-2 md:overflow-visible! md:pb-0! lg:grid-cols-4">
              {homeVideos.map((video, idx) => {
                const parsed = parseVideoUrl(video.url);
                const poster =
                  sanitizeMediaUrl(video.posterUrl, { allowDataImage: true }) ||
                  parsed?.thumbnailUrl ||
                  null;
                return (
                  <ScrollReveal
                    key={video.id}
                    delay={idx * 0.05}
                    className="mobile-snap-item w-[82vw] max-w-[310px] md:w-auto! md:max-w-none!"
                  >
                    <button
                      type="button"
                      onClick={() => openVideoLightbox(video)}
                      className="group flex h-full w-full flex-col overflow-hidden rounded-[1.75rem] border border-border-subtle bg-canvas/50 text-start transition-all hover:-translate-y-0.5 hover:border-brand-border hover:bg-surface hover:shadow-card"
                    >
                      <div className="relative aspect-video w-full overflow-hidden bg-charcoal-brand">
                        {poster && !failedImages[video.id] ? (
                          <img
                            src={poster}
                            alt={locale === 'ar' ? video.titleAr : video.titleEn}
                            loading="lazy"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [video.id]: true }))
                            }
                            className="h-full w-full object-cover opacity-90 transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <PlayCircle className="h-10 w-10 text-brand-emblem" aria-hidden="true" />
                          </div>
                        )}
                        <div className="absolute inset-0 flex items-center justify-center bg-charcoal-brand-deep/25 transition-colors group-hover:bg-charcoal-brand-deep/40">
                          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-surface/95 text-charcoal-brand shadow-floating transition-transform group-hover:scale-105">
                            <Play className="h-5 w-5 fill-current text-brand-deep" aria-hidden="true" />
                          </span>
                        </div>
                        <span className="tabular-nums absolute bottom-2.5 end-2.5 rounded-lg bg-charcoal-brand/85 px-2 py-0.5 text-[11px] font-bold text-white">
                          {video.duration}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <Badge variant="neutral" size="sm">
                            {tCategory(video.category)}
                          </Badge>
                          <h3 className="mt-2.5 line-clamp-2 text-sm font-bold text-ink group-hover:text-brand-text">
                            {locale === 'ar' ? video.titleAr : video.titleEn}
                          </h3>
                        </div>
                        <p className="mt-2 line-clamp-2 text-xs text-ink-muted">
                          {locale === 'ar' ? video.descriptionAr : video.descriptionEn}
                        </p>
                      </div>
                    </button>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 7. VERIFIED DONORS & PARTNERS STRIP */}
      {!hiddenSections.has('partners') && partners.length > 0 && (
        <section className="py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="reform-accent-bar">
                  <h2 className="text-2xl font-extrabold text-ink sm:text-3xl">
                    {dict.sections.partnersTitle}
                  </h2>
                  <p className="mt-1.5 max-w-2xl text-sm text-ink-muted">
                    {dict.sections.partnersSub}
                  </p>
                </div>
                <Link
                  to={localizePath('/partners')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-xs font-bold text-ink transition-colors hover:border-brand-border hover:bg-brand-tint hover:text-brand-text"
                >
                  <Handshake className="h-4 w-4 text-brand-deep" aria-hidden="true" />
                  <span>
                    {dict.sections.viewAllPartners} ({formatLocaleNumber(partners.length, locale)})
                  </span>
                </Link>
              </div>
            </ScrollReveal>

            <div className="mt-8 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {partners.slice(0, 12).map((partner) => (
                <div
                  key={partner.id}
                  className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface p-4 transition-colors hover:border-brand-border"
                >
                  <div>
                    <Badge variant="outline" size="sm">
                      {tCategory(partner.category)}
                    </Badge>
                    <h3 className="mt-2.5 text-sm font-bold text-ink">
                      {locale === 'ar' ? partner.nameAr : partner.nameEn}
                    </h3>
                  </div>
                  <p className="mt-2 line-clamp-1 text-xs text-ink-muted">
                    {locale === 'ar' ? partner.focusAr : partner.focusEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. ACTIVE OPPORTUNITIES & PORTALS GATEWAY BAND */}
      {!hiddenSections.has('opportunities') && (
        <section className="border-t border-border-subtle bg-surface py-14 sm:py-18">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-12">
              {/* Open Tenders, Vacancies & Volunteering */}
              <div className="lg:col-span-7">
                <div className="flex items-end justify-between gap-3">
                  <div className="reform-accent-bar">
                    <h2 className="text-2xl font-extrabold text-ink">
                      {dict.sections.opportunitiesTitle}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">
                      {dict.sections.opportunitiesSub}
                    </p>
                  </div>
                  <Link
                    to={localizePath('/opportunities')}
                    className="shrink-0 text-xs font-bold text-brand-text hover:text-brand-deep"
                  >
                    {dict.sections.viewAllOpportunities}
                  </Link>
                </div>

                <div className="mt-6 space-y-3">
                  {openOpportunities.map((opp) => (
                    <Link
                      key={opp.id}
                      to={localizePath(`/opportunities?type=${opp.type}`)}
                      className="group flex flex-col justify-between gap-3 rounded-2xl border border-border-subtle bg-canvas/60 p-4 transition-all hover:border-brand-border hover:bg-surface hover:shadow-xs sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="amber" size="sm">
                            {opp.type === 'tender'
                              ? locale === 'ar'
                                ? 'عطاء / RFQ'
                                : 'Tender / RFQ'
                              : opp.type === 'vacancy'
                                ? locale === 'ar'
                                  ? 'وظيفة'
                                  : 'Vacancy'
                                : locale === 'ar'
                                  ? 'تطوع / زمالة'
                                  : 'Volunteer'}
                          </Badge>
                          <Badge variant="olive" size="sm">
                            {tStatus(opp.status)}
                          </Badge>
                          <span className="tabular-nums text-[11px] font-semibold text-ink-muted">
                            <bdi dir="ltr">{opp.refCode}</bdi>
                          </span>
                        </div>
                        <h3 className="mt-2 truncate text-sm font-bold text-ink group-hover:text-brand-text">
                          {locale === 'ar' ? opp.titleAr : opp.titleEn}
                        </h3>
                        <p className="mt-1 text-xs text-ink-muted">
                          {locale === 'ar' ? opp.locationAr : opp.locationEn} •{' '}
                          {locale === 'ar' ? 'آخر موعد:' : 'Deadline:'}{' '}
                          <span className="tabular-nums font-semibold">
                            {formatLocaleDate(opp.deadline, locale)}
                          </span>
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-brand-text">
                        <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{locale === 'ar' ? 'التفاصيل والتقديم' : 'Apply'}</span>
                        <ArrowRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Clean Quick-Entry Strip for REFORM's 5 Institutional Portals */}
              <div className="lg:col-span-5">
                <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-border-subtle bg-canvas p-6 shadow-xs">
                  <ReformRingWatermark
                    size={240}
                    opacity={0.07}
                    className="pointer-events-none absolute -bottom-16 end-0"
                  />
                  <div className="relative">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-5 w-5 text-brand-deep" aria-hidden="true" />
                      <h2 className="text-lg font-extrabold text-ink">
                        {dict.sections.portalsBannerTitle}
                      </h2>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                      {dict.sections.portalsBannerSub}
                    </p>

                    <div className="mt-5 space-y-2">
                      {PORTAL_DEFINITIONS.map((portal) => (
                        <button
                          key={portal.role}
                          type="button"
                          onClick={() => handlePortalQuickEnter(portal.role)}
                          className="flex w-full items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-start transition-colors hover:border-brand-border hover:bg-brand-tint"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-ink">
                              {locale === 'ar' ? portal.titleAr : portal.titleEn}
                            </p>
                            <p className="truncate text-[11px] text-ink-muted">
                              {locale === 'ar' ? portal.badgeAr : portal.badgeEn}
                            </p>
                          </div>
                          <ArrowRight className="rtl-flip h-3.5 w-3.5 shrink-0 text-brand-deep" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="relative mt-5 flex flex-wrap items-center gap-2.5 border-t border-border-subtle pt-4">
                    <Link
                      to={localizePath('/portals')}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-charcoal-brand px-4 text-xs font-bold text-white transition-colors hover:bg-brand"
                    >
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{dict.sections.portalsBannerBtn}</span>
                    </Link>
                    <Link
                      to={localizePath('/track')}
                      className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-border-strong bg-surface px-3.5 text-xs font-bold text-ink hover:border-brand-border hover:text-brand-text"
                    >
                      {locale === 'ar' ? 'تتبع طلب' : 'Track Status'}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Optional CMS Custom Content Blocks for Home */}
      {visibleCustomBlocks.length > 0 && (
        <section className="border-t border-border-subtle bg-canvas py-12">
          <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
            {visibleCustomBlocks.map((block) => (
              <div
                key={block.id}
                className="rounded-3xl border border-border-subtle bg-surface p-6 shadow-xs sm:p-8"
              >
                <div className="reform-accent-bar">
                  <h2 className="text-xl font-extrabold text-ink">
                    {locale === 'ar' ? block.titleAr : block.titleEn}
                  </h2>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
                  {locale === 'ar' ? block.bodyAr : block.bodyEn}
                </p>
                {block.ctaPath && (block.ctaLabelAr || block.ctaLabelEn) && (
                  <Link
                    to={localizePath(block.ctaPath)}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-charcoal-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand"
                  >
                    <span>{locale === 'ar' ? block.ctaLabelAr : block.ctaLabelEn}</span>
                    <ArrowRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Accessible Video Lightbox Modal */}
      <Modal
        open={Boolean(activeVideo)}
        onClose={() => setActiveVideo(null)}
        size="xl"
        title={activeVideo ? (locale === 'ar' ? activeVideo.titleAr : activeVideo.titleEn) : ''}
        subtitle={
          activeVideo
            ? `${tCategory(activeVideo.category)} • ${activeVideo.duration}`
            : undefined
        }
        closeLabel={dict.labels.close}
      >
        {activeVideo && (
          <div className="space-y-4">
            <div className="aspect-video overflow-hidden rounded-2xl border border-border-subtle bg-charcoal-brand">
              {activeVideoParsed?.kind === 'mp4' ? (
                <video
                  controls
                  preload="metadata"
                  poster={
                    sanitizeMediaUrl(activeVideo.posterUrl, { allowDataImage: true }) ?? undefined
                  }
                  className="h-full w-full"
                >
                  <source src={activeVideoParsed.embedUrl} />
                </video>
              ) : activeVideoParsed && isTrustedIframeUrl(activeVideoParsed.embedUrl) ? (
                <iframe
                  src={activeVideoParsed.embedUrl}
                  title={locale === 'ar' ? activeVideo.titleAr : activeVideo.titleEn}
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-white">
                  <Layers className="h-8 w-8 text-brand-emblem" aria-hidden="true" />
                  <p className="text-sm font-semibold">
                    {locale === 'ar'
                      ? 'يمكنك مشاهدة هذا الفيديو مباشرة على القناة الرسمية.'
                      : 'Watch this video directly on the official channel.'}
                  </p>
                </div>
              )}
            </div>

            <p className="text-sm leading-relaxed text-ink-secondary">
              {locale === 'ar' ? activeVideo.descriptionAr : activeVideo.descriptionEn}
            </p>

            {(activeVideo.captionsAr || activeVideo.captionsEn) && (
              <details className="rounded-2xl border border-border-subtle bg-canvas p-4">
                <summary className="cursor-pointer text-xs font-bold text-ink">
                  {locale === 'ar' ? 'النص والوصف التوضيحي (Captions)' : 'Bilingual Captions / Summary'}
                </summary>
                <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
                  {locale === 'ar'
                    ? activeVideo.captionsAr || activeVideo.descriptionAr
                    : activeVideo.captionsEn || activeVideo.descriptionEn}
                </p>
              </details>
            )}
          </div>
        )}
      </Modal>

      {/* Inline Visual Edit Modal 1: Hero Slide */}
      <Modal
        open={Boolean(editingSlide)}
        onClose={() => setEditingSlide(null)}
        size="lg"
        title={locale === 'ar' ? 'تعديل الواجهة الرئيسية مباشرة' : 'Edit Hero Headline & Visual'}
        subtitle={
          locale === 'ar'
            ? 'عدّل العنوان والوصف أو رابط الصورة ليظهر التغيير للزوار فوراً.'
            : 'Update the headline, subtitle, badge, or cover image — changes apply immediately.'
        }
        closeLabel={dict.labels.close}
      >
        <form onSubmit={handleSaveHeroInline} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="inline-hero-badge-ar" className="mb-1 block text-xs font-bold text-ink">
                {locale === 'ar' ? 'الشارة العلوية (عربي)' : 'Top Badge (AR)'}
              </label>
              <input
                id="inline-hero-badge-ar"
                type="text"
                dir="rtl"
                value={slideDraft.badgeAr}
                onChange={(e) => setSlideDraft((d) => ({ ...d, badgeAr: e.target.value }))}
                className="h-10 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inline-hero-badge-en" className="mb-1 block text-xs font-bold text-ink">
                {locale === 'ar' ? 'الشارة العلوية (إنجليزي)' : 'Top Badge (EN)'}
              </label>
              <input
                id="inline-hero-badge-en"
                type="text"
                dir="ltr"
                value={slideDraft.badgeEn}
                onChange={(e) => setSlideDraft((d) => ({ ...d, badgeEn: e.target.value }))}
                className="h-10 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="inline-hero-title-ar" className="mb-1 block text-xs font-bold text-ink">
                {locale === 'ar' ? 'العنوان الرئيسي (عربي)' : 'Main Headline (AR)'}
              </label>
              <textarea
                id="inline-hero-title-ar"
                rows={2}
                dir="rtl"
                value={slideDraft.titleAr}
                onChange={(e) => setSlideDraft((d) => ({ ...d, titleAr: e.target.value }))}
                className="w-full rounded-2xl border border-border-strong bg-canvas p-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inline-hero-title-en" className="mb-1 block text-xs font-bold text-ink">
                {locale === 'ar' ? 'العنوان الرئيسي (إنجليزي)' : 'Main Headline (EN)'}
              </label>
              <textarea
                id="inline-hero-title-en"
                rows={2}
                dir="ltr"
                value={slideDraft.titleEn}
                onChange={(e) => setSlideDraft((d) => ({ ...d, titleEn: e.target.value }))}
                className="w-full rounded-2xl border border-border-strong bg-canvas p-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="inline-hero-sub-ar" className="mb-1 block text-xs font-bold text-ink">
                {locale === 'ar' ? 'الوصف المختصر (عربي)' : 'Subtitle (AR)'}
              </label>
              <textarea
                id="inline-hero-sub-ar"
                rows={3}
                dir="rtl"
                value={slideDraft.subtitleAr}
                onChange={(e) => setSlideDraft((d) => ({ ...d, subtitleAr: e.target.value }))}
                className="w-full rounded-2xl border border-border-strong bg-canvas p-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inline-hero-sub-en" className="mb-1 block text-xs font-bold text-ink">
                {locale === 'ar' ? 'الوصف المختصر (إنجليزي)' : 'Subtitle (EN)'}
              </label>
              <textarea
                id="inline-hero-sub-en"
                rows={3}
                dir="ltr"
                value={slideDraft.subtitleEn}
                onChange={(e) => setSlideDraft((d) => ({ ...d, subtitleEn: e.target.value }))}
                className="w-full rounded-2xl border border-border-strong bg-canvas p-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="inline-hero-img" className="mb-1 block text-xs font-bold text-ink">
              {locale === 'ar' ? 'رابط صورة الواجهة' : 'Hero Visual Image URL'}
            </label>
            <input
              id="inline-hero-img"
              type="url"
              dir="ltr"
              value={slideDraft.imageUrl}
              onChange={(e) => setSlideDraft((d) => ({ ...d, imageUrl: e.target.value }))}
              className="h-10 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-border-subtle pt-4">
            <button
              type="button"
              onClick={() => setEditingSlide(null)}
              className="rounded-full border border-border-strong bg-surface px-4 py-2 text-xs font-bold text-ink hover:bg-canvas"
            >
              {dict.labels.cancel}
            </button>
            <button
              type="submit"
              className="rounded-full bg-charcoal-brand px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-brand"
            >
              {locale === 'ar' ? 'حفظ التعديلات فوراً' : 'Save Changes Live'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Inline Visual Edit Modal 2: Impact Counter Metric */}
      <Modal
        open={Boolean(editingMetric)}
        onClose={() => setEditingMetric(null)}
        size="md"
        title={locale === 'ar' ? 'تحديث مؤشر الأثر' : 'Update Impact Counter'}
        subtitle={
          locale === 'ar'
            ? 'عدّل الرقم أو التسمية ليظهر فوراً في قسم الأثر بالأرقام.'
            : 'Update the verified figure, suffix, or label live.'
        }
        closeLabel={dict.labels.close}
      >
        <form onSubmit={handleSaveMetricInline} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="inline-metric-val" className="mb-1 block text-xs font-bold text-ink">
                {locale === 'ar' ? 'الرقم' : 'Value'}
              </label>
              <input
                id="inline-metric-val"
                type="number"
                min={0}
                required
                dir="ltr"
                value={metricDraft.value}
                onChange={(e) => setMetricDraft((d) => ({ ...d, value: e.target.value }))}
                className="h-11 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm font-bold text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inline-metric-suffix" className="mb-1 block text-xs font-bold text-ink">
                {locale === 'ar' ? 'اللاحقة (مثل + أو %)' : 'Suffix (e.g. +, %)'}
              </label>
              <input
                id="inline-metric-suffix"
                type="text"
                dir="ltr"
                value={metricDraft.suffix}
                onChange={(e) => setMetricDraft((d) => ({ ...d, suffix: e.target.value }))}
                className="h-11 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="inline-metric-ar" className="mb-1 block text-xs font-bold text-ink">
                {locale === 'ar' ? 'اسم المؤشر (عربي)' : 'Label (AR)'}
              </label>
              <input
                id="inline-metric-ar"
                type="text"
                dir="rtl"
                value={metricDraft.labelAr}
                onChange={(e) => setMetricDraft((d) => ({ ...d, labelAr: e.target.value }))}
                className="h-10 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inline-metric-en" className="mb-1 block text-xs font-bold text-ink">
                {locale === 'ar' ? 'اسم المؤشر (إنجليزي)' : 'Label (EN)'}
              </label>
              <input
                id="inline-metric-en"
                type="text"
                dir="ltr"
                value={metricDraft.labelEn}
                onChange={(e) => setMetricDraft((d) => ({ ...d, labelEn: e.target.value }))}
                className="h-10 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="inline-metric-note-ar" className="mb-1 block text-xs font-bold text-ink">
                {locale === 'ar' ? 'ملاحظة المصدر (عربي)' : 'Source Note (AR)'}
              </label>
              <input
                id="inline-metric-note-ar"
                type="text"
                dir="rtl"
                value={metricDraft.sourceNoteAr}
                onChange={(e) => setMetricDraft((d) => ({ ...d, sourceNoteAr: e.target.value }))}
                className="h-10 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inline-metric-note-en" className="mb-1 block text-xs font-bold text-ink">
                {locale === 'ar' ? 'ملاحظة المصدر (إنجليزي)' : 'Source Note (EN)'}
              </label>
              <input
                id="inline-metric-note-en"
                type="text"
                dir="ltr"
                value={metricDraft.sourceNoteEn}
                onChange={(e) => setMetricDraft((d) => ({ ...d, sourceNoteEn: e.target.value }))}
                className="h-10 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-border-subtle pt-4">
            <button
              type="button"
              onClick={() => setEditingMetric(null)}
              className="rounded-full border border-border-strong bg-surface px-4 py-2 text-xs font-bold text-ink hover:bg-canvas"
            >
              {dict.labels.cancel}
            </button>
            <button
              type="submit"
              className="rounded-full bg-charcoal-brand px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-brand"
            >
              {locale === 'ar' ? 'حفظ المؤشر' : 'Save Metric'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Inline Visual Edit Modal 3: Home Impact Section Headings */}
      <Modal
        open={editingHomeHeader}
        onClose={() => setEditingHomeHeader(false)}
        size="md"
        title={locale === 'ar' ? 'تعديل عنوان ووصف القسم' : 'Edit Section Heading & Subtitle'}
        closeLabel={dict.labels.close}
      >
        <form onSubmit={handleSaveHomeHeader} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="inline-home-title-ar" className="mb-1 block text-xs font-bold text-ink">
                {locale === 'ar' ? 'العنوان (عربي)' : 'Heading (AR)'}
              </label>
              <input
                id="inline-home-title-ar"
                type="text"
                dir="rtl"
                value={homeHeaderDraft.titleAr}
                onChange={(e) => setHomeHeaderDraft((d) => ({ ...d, titleAr: e.target.value }))}
                className="h-10 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inline-home-title-en" className="mb-1 block text-xs font-bold text-ink">
                {locale === 'ar' ? 'العنوان (إنجليزي)' : 'Heading (EN)'}
              </label>
              <input
                id="inline-home-title-en"
                type="text"
                dir="ltr"
                value={homeHeaderDraft.titleEn}
                onChange={(e) => setHomeHeaderDraft((d) => ({ ...d, titleEn: e.target.value }))}
                className="h-10 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="inline-home-sub-ar" className="mb-1 block text-xs font-bold text-ink">
                {locale === 'ar' ? 'الوصف (عربي)' : 'Subtitle (AR)'}
              </label>
              <textarea
                id="inline-home-sub-ar"
                rows={3}
                dir="rtl"
                value={homeHeaderDraft.subtitleAr}
                onChange={(e) => setHomeHeaderDraft((d) => ({ ...d, subtitleAr: e.target.value }))}
                className="w-full rounded-2xl border border-border-strong bg-canvas p-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inline-home-sub-en" className="mb-1 block text-xs font-bold text-ink">
                {locale === 'ar' ? 'الوصف (إنجليزي)' : 'Subtitle (EN)'}
              </label>
              <textarea
                id="inline-home-sub-en"
                rows={3}
                dir="ltr"
                value={homeHeaderDraft.subtitleEn}
                onChange={(e) => setHomeHeaderDraft((d) => ({ ...d, subtitleEn: e.target.value }))}
                className="w-full rounded-2xl border border-border-strong bg-canvas p-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-border-subtle pt-4">
            <button
              type="button"
              onClick={() => setEditingHomeHeader(false)}
              className="rounded-full border border-border-strong bg-surface px-4 py-2 text-xs font-bold text-ink hover:bg-canvas"
            >
              {dict.labels.cancel}
            </button>
            <button
              type="submit"
              className="rounded-full bg-charcoal-brand px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-brand"
            >
              {locale === 'ar' ? 'حفظ العناوين' : 'Save Headings'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
