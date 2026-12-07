import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Calendar,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Film,
  Globe,
  Mail,
  MessageCircle,
  Phone,
  Play,
  Search,
  Share2,
  Subtitles,
  Video,
  X,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { formatLocaleDate, formatLocaleNumber } from '@/i18n/config';
import { usePlatform } from '@/context/PlatformContext';
import { Badge, EmptyState, Modal, Tabs, type TabItem } from '@/components/ui';
import { InteractiveCard3D } from '@/components/motion/InteractiveCard3D';
import { ScrollReveal } from '@/components/motion/ScrollReveal';
import { ReformRingWatermark } from '@/components/brand/ReformLogo';
import { matchesSmartSearch } from '@/lib/smartSearch';
import {
  isTrustedIframeUrl,
  parseVideoUrl,
  sanitizeExternalHref,
  sanitizeMediaUrl,
} from '@/lib/mediaSanitizer';
import { usePageMeta } from '@/lib/usePageMeta';
import { recordInteraction } from '@/lib/visitorAnalytics';
import type { VideoCategory, VideoItem } from '@/types/cms';

type VideoCategoryFilter = 'all' | VideoCategory;

const VIDEO_CATEGORY_LABELS: Record<VideoCategoryFilter, { ar: string; en: string }> = {
  all: { ar: 'جميع الفيديوهات', en: 'All Videos' },
  governance: { ar: 'الحوكمة والسياسات', en: 'Governance & Policy' },
  social_cohesion: { ar: 'التماسك الاجتماعي', en: 'Social Cohesion' },
  women_rights: { ar: 'حقوق المرأة', en: 'Women’s Rights' },
  youth: { ar: 'الشباب', en: 'Youth' },
  humanitarian: { ar: 'الشأن الإنساني', en: 'Humanitarian' },
  resilience: { ar: 'الصمود المجتمعي', en: 'Resilience' },
  documentary: { ar: 'توثيق ومؤتمرات', en: 'Documentaries' },
};

const VIDEO_CATEGORIES_ORDER: VideoCategory[] = [
  'governance',
  'social_cohesion',
  'women_rights',
  'resilience',
  'humanitarian',
  'documentary',
  'youth',
];

export function MediaPage() {
  const { locale, dict, localizePath, tCategory } = useI18n();
  const { state, videos, pages } = usePlatform();

  const pageDoc = pages.media;
  const [selectedCategory, setSelectedCategory] = useState<VideoCategoryFilter>('all');
  const [query, setQuery] = useState('');
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const [showCaptions, setShowCaptions] = useState(false);

  usePageMeta({
    title:
      locale === 'ar'
        ? pageDoc?.seoTitleAr || dict.nav.media
        : pageDoc?.seoTitleEn || dict.nav.media,
    description:
      locale === 'ar' ? pageDoc?.seoDescriptionAr : pageDoc?.seoDescriptionEn,
    locale,
    path: '/media',
  });

  const mediaVideos = useMemo(
    () =>
      videos
        .filter((v) => v.placements.mediaCenter !== false)
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
    [videos],
  );

  const categoryTabs = useMemo<TabItem<VideoCategoryFilter>[]>(() => {
    const counts: Record<string, number> = { all: mediaVideos.length };
    for (const v of mediaVideos) {
      counts[v.category] = (counts[v.category] ?? 0) + 1;
    }

    const items: TabItem<VideoCategoryFilter>[] = [
      {
        id: 'all',
        label: VIDEO_CATEGORY_LABELS.all[locale],
        badge: formatLocaleNumber(counts.all ?? 0, locale),
      },
    ];

    for (const cat of VIDEO_CATEGORIES_ORDER) {
      const count = counts[cat] ?? 0;
      if (count > 0) {
        items.push({
          id: cat,
          label: VIDEO_CATEGORY_LABELS[cat][locale],
          badge: formatLocaleNumber(count, locale),
        });
      }
    }
    return items;
  }, [mediaVideos, locale]);

  const filteredVideos = useMemo(() => {
    return mediaVideos.filter((video) => {
      if (selectedCategory !== 'all' && video.category !== selectedCategory) {
        return false;
      }
      if (!query.trim()) return true;
      return matchesSmartSearch(
        query,
        video.titleAr,
        video.titleEn,
        video.descriptionAr,
        video.descriptionEn,
        video.captionsAr,
        video.captionsEn,
        VIDEO_CATEGORY_LABELS[video.category]?.ar,
        VIDEO_CATEGORY_LABELS[video.category]?.en,
        video.sourceType,
      );
    });
  }, [mediaVideos, selectedCategory, query]);

  const hasActiveFilters = selectedCategory !== 'all' || query.trim().length > 0;

  const clearFilters = () => {
    setSelectedCategory('all');
    setQuery('');
  };

  const openVideoPlayer = (video: VideoItem) => {
    recordInteraction('video_play', locale === 'ar' ? video.titleAr : video.titleEn);
    setActiveVideo(video);
    setShowCaptions(false);
  };

  const parsedActiveVideo = activeVideo
    ? parseVideoUrl(activeVideo.url) ?? parseVideoUrl(activeVideo.embedUrl)
    : null;
  const activeVideoEmbedSafe =
    parsedActiveVideo && parsedActiveVideo.kind !== 'mp4'
      ? isTrustedIframeUrl(parsedActiveVideo.embedUrl)
      : false;
  const activeVideoPoster = activeVideo
    ? sanitizeMediaUrl(activeVideo.posterUrl || parsedActiveVideo?.thumbnailUrl)
    : null;

  const socialAccounts = state.siteSettings.socialAccounts ?? [];

  const eyebrow =
    locale === 'ar'
      ? pageDoc?.eyebrowAr || 'مركز الوسائط والفيديو'
      : pageDoc?.eyebrowEn || 'Video & Multimedia Center';
  const heading =
    locale === 'ar'
      ? pageDoc?.titleAr || dict.nav.media
      : pageDoc?.titleEn || dict.nav.media;
  const subtitle =
    locale === 'ar'
      ? pageDoc?.subtitleAr || dict.sections.videosSub
      : pageDoc?.subtitleEn || dict.sections.videosSub;

  return (
    <div className="min-h-screen bg-canvas">
      {/* Page Header */}
      <section className="relative overflow-hidden border-b border-border-subtle bg-surface">
        <ReformRingWatermark
          size={360}
          opacity={0.07}
          className="pointer-events-none absolute -end-20 -top-14"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="amber" size="md" dot>
                {eyebrow}
              </Badge>
              <Badge variant="neutral" size="md">
                <Film className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                <span className="tabular-nums">
                  {formatLocaleNumber(mediaVideos.length, locale)}
                </span>{' '}
                {locale === 'ar' ? 'فيديو موثق' : 'verified videos'}
              </Badge>
            </div>
            <div className="reform-accent-bar mt-5">
              <h1 className="text-3xl font-extrabold text-ink sm:text-4xl lg:text-[2.6rem]">
                {heading}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-ink-secondary sm:text-lg">
                {subtitle}
              </p>
            </div>
          </div>

          {/* Filter Tabs + Smart Search */}
          <div className="mt-8 space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <Tabs
                items={categoryTabs}
                value={selectedCategory}
                onChange={setSelectedCategory}
                variant="pill"
                ariaLabel={
                  locale === 'ar' ? 'تصنيفات الفيديو' : 'Video categories'
                }
              />

              <div className="relative w-full lg:max-w-xs">
                <label htmlFor="media-video-search" className="sr-only">
                  {dict.labels.searchPlaceholder}
                </label>
                <Search
                  className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  id="media-video-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    locale === 'ar'
                      ? 'ابحث في الحلقات والفيديوهات...'
                      : 'Search videos and episodes...'
                  }
                  className="h-11 w-full rounded-full border border-border-subtle bg-surface pe-9 ps-10 text-base text-ink placeholder:text-ink-muted transition-colors focus:border-brand focus:outline-none sm:text-sm"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label={dict.labels.clearFilters}
                    className="absolute end-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle hover:text-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Video Gallery */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-ink-muted">
            {locale === 'ar' ? 'عرض ' : 'Showing '}
            <span className="tabular-nums font-bold text-ink">
              {formatLocaleNumber(filteredVideos.length, locale)}
            </span>{' '}
            {dict.labels.resultsCount}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-deep hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.labels.clearFilters}</span>
            </button>
          )}
        </div>

        {filteredVideos.length === 0 ? (
          <EmptyState
            title={dict.labels.noResults}
            description={
              locale === 'ar'
                ? 'لا توجد فيديوهات مطابقة لبحثك حالياً. جرّب تصفح جميع الفيديوهات.'
                : 'No videos match your search criteria. Try clearing filters to view all official videos.'
            }
            icon={<Video className="h-5 w-5" />}
            action={
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-2 rounded-xl bg-charcoal-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-charcoal-brand-mid"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>{dict.labels.clearFilters}</span>
              </button>
            }
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredVideos.map((video, idx) => {
              const parsed = parseVideoUrl(video.url) ?? parseVideoUrl(video.embedUrl);
              const poster = sanitizeMediaUrl(
                video.posterUrl || parsed?.thumbnailUrl,
              );
              const title = locale === 'ar' ? video.titleAr : video.titleEn;
              const desc = locale === 'ar' ? video.descriptionAr : video.descriptionEn;

              return (
                <ScrollReveal key={video.id} delay={Math.min(idx * 0.04, 0.24)}>
                  <InteractiveCard3D glowColor="amber" className="h-full">
                    <article className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-border-subtle bg-surface shadow-card transition-all duration-300 hover:border-brand-border hover:shadow-card-hover">
                      <button
                        type="button"
                        onClick={() => openVideoPlayer(video)}
                        aria-label={`${dict.labels.watchVideo}: ${title}`}
                        className="relative block aspect-video w-full overflow-hidden bg-charcoal-brand text-start focus:outline-none"
                      >
                        {poster ? (
                          <img
                            src={poster}
                            alt={title}
                            className="h-full w-full object-cover opacity-92 transition-transform duration-500 group-hover:scale-[1.04]"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-charcoal-brand-mid">
                            <ReformRingWatermark size={140} opacity={0.25} />
                          </div>
                        )}

                        <div className="absolute inset-0 flex items-center justify-center bg-charcoal-brand-deep/25 transition-colors group-hover:bg-charcoal-brand-deep/40">
                          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/30 bg-brand text-white shadow-floating transition-transform duration-200 group-hover:scale-105">
                            <Play className="h-6 w-6 fill-current" aria-hidden="true" />
                          </span>
                        </div>

                        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                          <Badge variant="charcoal">
                            {tCategory(video.sourceType)}
                          </Badge>
                          <span className="rounded-full bg-charcoal-brand-deep/85 px-2.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
                            <bdi dir="ltr">{video.duration}</bdi>
                          </span>
                        </div>
                      </button>

                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                          <Badge variant="amber">
                            {VIDEO_CATEGORY_LABELS[video.category]?.[locale] ??
                              tCategory(video.category)}
                          </Badge>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Calendar className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                            <time dateTime={video.publishedAt}>
                              {formatLocaleDate(video.publishedAt, locale)}
                            </time>
                          </span>
                        </div>

                        <h2 className="mt-3 line-clamp-2 text-base font-extrabold leading-snug text-ink transition-colors group-hover:text-brand-deep">
                          <button
                            type="button"
                            onClick={() => openVideoPlayer(video)}
                            className="text-start focus:outline-none"
                          >
                            {title}
                          </button>
                        </h2>

                        <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-ink-secondary">
                          {desc}
                        </p>

                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-border-subtle pt-4">
                          <button
                            type="button"
                            onClick={() => openVideoPlayer(video)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-bold text-ink transition-colors hover:text-brand-deep"
                          >
                            <Play className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                            <span>{dict.labels.watchVideo}</span>
                          </button>

                          {(video.captionsAr || video.captionsEn) && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted">
                              <Subtitles className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{locale === 'ar' ? 'نص مرافق' : 'Transcript'}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </article>
                  </InteractiveCard3D>
                </ScrollReveal>
              );
            })}
          </div>
        )}
      </section>

      {/* Official Social Media Channels & Press Kit */}
      <section className="border-t border-border-subtle bg-surface py-12 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* 9 Official Verified Social Channels */}
            <div className="lg:col-span-8">
              <div className="reform-accent-bar">
                <h2 className="text-2xl font-extrabold text-ink">
                  {locale === 'ar'
                    ? 'القنوات الرقمية الرسمية لمؤسسة REFORM'
                    : 'Official REFORM Social Media Channels'}
                </h2>
                <p className="mt-1.5 text-sm text-ink-secondary">
                  {locale === 'ar'
                    ? 'تابع التغطيات اليومية وحلقات قضايا في المواطنة عبر قنواتنا الموثقة التسع.'
                    : 'Follow verified updates, field dialogues, and civic campaigns across our 9 official channels.'}
                </p>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {socialAccounts.map((acc) => {
                  const safeUrl = sanitizeExternalHref(acc.url);
                  if (!safeUrl) return null;
                  return (
                    <a
                      key={acc.platform}
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-start justify-between gap-3 rounded-2xl border border-border-subtle bg-canvas p-4 transition-all hover:-translate-y-0.5 hover:border-brand-border hover:bg-surface hover:shadow-soft"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Share2
                            className="h-4 w-4 shrink-0 text-brand-deep"
                            aria-hidden="true"
                          />
                          <span className="text-sm font-bold text-ink group-hover:text-brand-deep">
                            {locale === 'ar' ? acc.labelAr : acc.labelEn}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs text-ink-muted">
                          <bdi dir="ltr">{acc.handle}</bdi>
                        </p>
                      </div>
                      <ExternalLink
                        className="rtl-flip mt-0.5 h-4 w-4 shrink-0 text-ink-muted group-hover:text-brand-deep"
                        aria-hidden="true"
                      />
                    </a>
                  );
                })}
              </div>
            </div>

            {/* Media Contact & Press Kit Card */}
            <aside className="rounded-[1.75rem] border border-border-subtle bg-canvas p-6 shadow-organic lg:col-span-4">
              <Badge variant="amber" size="md">
                {locale === 'ar' ? 'وحدة الاتصال والإعلام' : 'Media & Press Desk'}
              </Badge>
              <h3 className="mt-4 text-xl font-extrabold text-ink">
                {locale === 'ar'
                  ? 'التواصل الصحفي والملف الإعلامي'
                  : 'Press Inquiries & Media Kit'}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                {locale === 'ar'
                  ? 'للمقابلات الصحفية، وطلبات التصريحات الرسمية، واستخدام الشعار والهوية البصرية لمؤسسة REFORM.'
                  : 'For press interviews, official statements, broadcast partnerships, and approved REFORM visual identity assets.'}
              </p>

              <div className="mt-5 space-y-3 border-t border-border-subtle pt-5 text-sm">
                <a
                  href={`mailto:${state.siteSettings.email}`}
                  className="flex items-center gap-2.5 font-semibold text-ink transition-colors hover:text-brand-deep"
                >
                  <Mail className="h-4 w-4 text-brand-deep" aria-hidden="true" />
                  <bdi dir="ltr">{state.siteSettings.email}</bdi>
                </a>
                <a
                  href={`tel:${state.siteSettings.phone.replace(/\s+/g, '')}`}
                  className="flex items-center gap-2.5 text-ink-secondary transition-colors hover:text-ink"
                >
                  <Phone className="h-4 w-4 text-brand-deep" aria-hidden="true" />
                  <bdi dir="ltr">{state.siteSettings.phone}</bdi>
                </a>
                {sanitizeExternalHref(state.siteSettings.whatsappUrl) && (
                  <a
                    href={sanitizeExternalHref(state.siteSettings.whatsappUrl) ?? '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 text-ink-secondary transition-colors hover:text-ink"
                  >
                    <MessageCircle
                      className="h-4 w-4 text-olive-brand"
                      aria-hidden="true"
                    />
                    <bdi dir="ltr">{state.siteSettings.whatsapp}</bdi>
                  </a>
                )}
                <div className="flex items-center gap-2.5 text-ink-secondary">
                  <Globe className="h-4 w-4 text-brand-deep" aria-hidden="true" />
                  <bdi dir="ltr">{dict.brand.website}</bdi>
                </div>
              </div>

              <Link
                to={localizePath('/contact')}
                className="mt-6 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-charcoal-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand"
              >
                <span>{dict.nav.contact}</span>
                <ArrowUpRight className="rtl-flip h-4 w-4" aria-hidden="true" />
              </Link>
            </aside>
          </div>
        </div>
      </section>

      {/* Accessible Lightbox Video Player Modal */}
      <Modal
        open={Boolean(activeVideo)}
        onClose={() => setActiveVideo(null)}
        size="xl"
        title={
          activeVideo
            ? locale === 'ar'
              ? activeVideo.titleAr
              : activeVideo.titleEn
            : ''
        }
        subtitle={
          activeVideo
            ? `${VIDEO_CATEGORY_LABELS[activeVideo.category]?.[locale] ?? ''} • ${formatLocaleDate(
                activeVideo.publishedAt,
                locale,
              )} • ${activeVideo.duration}`
            : undefined
        }
        closeLabel={dict.labels.close}
      >
        {activeVideo && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-border-subtle bg-charcoal-brand-deep">
              {parsedActiveVideo?.kind === 'mp4' ? (
                <video
                  controls
                  preload="metadata"
                  poster={activeVideoPoster ?? undefined}
                  className="aspect-video w-full"
                >
                  <source src={parsedActiveVideo.embedUrl} type="video/mp4" />
                </video>
              ) : parsedActiveVideo && activeVideoEmbedSafe ? (
                <iframe
                  src={parsedActiveVideo.embedUrl}
                  title={locale === 'ar' ? activeVideo.titleAr : activeVideo.titleEn}
                  className="aspect-video w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="flex aspect-video items-center justify-center p-6 text-sm text-white/80">
                  {locale === 'ar'
                    ? 'تعذر تضمين هذا الفيديو مباشرة. يرجى فتحه عبر المصدر الرسمي أدناه.'
                    : 'Direct embed unavailable for this video. Please open via the official link below.'}
                </div>
              )}
            </div>

            <p className="text-sm leading-relaxed text-ink-secondary">
              {locale === 'ar' ? activeVideo.descriptionAr : activeVideo.descriptionEn}
            </p>

            {(activeVideo.captionsAr || activeVideo.captionsEn) && (
              <div className="rounded-xl border border-border-subtle bg-canvas p-4">
                <button
                  type="button"
                  onClick={() => setShowCaptions((prev) => !prev)}
                  aria-expanded={showCaptions}
                  className="flex w-full items-center justify-between gap-2 text-xs font-bold text-ink"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Subtitles className="h-4 w-4 text-brand-deep" aria-hidden="true" />
                    <span>
                      {locale === 'ar'
                        ? 'النص المرافق وملخص الحلقة (AR/EN)'
                        : 'Bilingual Captions & Transcript Summary'}
                    </span>
                  </span>
                  {showCaptions ? (
                    <ChevronUp className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  )}
                </button>
                {showCaptions && (
                  <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
                    {locale === 'ar'
                      ? activeVideo.captionsAr || activeVideo.captionsEn
                      : activeVideo.captionsEn || activeVideo.captionsAr}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Badge variant="neutral">{tCategory(activeVideo.sourceType)}</Badge>
              {sanitizeExternalHref(activeVideo.url) && (
                <a
                  href={sanitizeExternalHref(activeVideo.url) ?? '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-brand-border hover:bg-brand-tint"
                >
                  <span>{dict.labels.openSource}</span>
                  <ExternalLink className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
