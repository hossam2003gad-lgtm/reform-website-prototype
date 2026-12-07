import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Calendar,
  Clock,
  ExternalLink,
  Filter,
  Globe,
  Lock,
  Megaphone,
  Newspaper,
  Search,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { formatLocaleDate, formatLocaleNumber } from '@/i18n/config';
import { usePlatform } from '@/context/PlatformContext';
import { Badge, EmptyState } from '@/components/ui';
import { InteractiveCard3D } from '@/components/motion/InteractiveCard3D';
import { ScrollReveal } from '@/components/motion/ScrollReveal';
import { StoriesRingCarousel } from '@/components/motion/StoriesRingCarousel';
import { ReformRingWatermark } from '@/components/brand/ReformLogo';
import { matchesSmartSearch } from '@/lib/smartSearch';
import { sanitizeExternalHref, sanitizeMediaUrl } from '@/lib/mediaSanitizer';
import { usePageMeta } from '@/lib/usePageMeta';
import type { ContentPlatform, ContentType, PublishingItem } from '@/types/cms';

type NewsContentFilter = 'all' | 'news' | 'social' | 'campaign';
type PlatformFilter = 'all' | ContentPlatform;

const PLATFORM_CHIPS: PlatformFilter[] = [
  'all',
  'website',
  'facebook',
  'instagram',
  'linkedin',
  'youtube',
  'x',
  'tiktok',
];

const CONTENT_TYPE_OPTIONS: NewsContentFilter[] = ['all', 'news', 'social', 'campaign'];

function getCategoryLabel(
  post: PublishingItem,
  locale: 'ar' | 'en',
  tCategory: (key: string) => string,
): string {
  const custom = locale === 'ar' ? post.categoryLabelAr : post.categoryLabelEn;
  if (custom && custom.trim()) return custom;
  return tCategory(post.category);
}

function getTypeLabel(type: NewsContentFilter, locale: 'ar' | 'en'): string {
  const labels: Record<NewsContentFilter, { ar: string; en: string }> = {
    all: { ar: 'كل الأنواع', en: 'All Types' },
    news: { ar: 'أخبار وتغطيات', en: 'News & Reports' },
    social: { ar: 'منصات التواصل', en: 'Social Posts' },
    campaign: { ar: 'حملات ومناصرة', en: 'Campaigns' },
  };
  return labels[type][locale];
}

function getPlatformBadgeVariant(
  platform: ContentPlatform,
): 'amber' | 'olive' | 'charcoal' | 'info' | 'neutral' {
  switch (platform) {
    case 'website':
      return 'amber';
    case 'youtube':
      return 'charcoal';
    case 'linkedin':
    case 'facebook':
      return 'info';
    case 'instagram':
    case 'x':
    case 'tiktok':
      return 'olive';
    default:
      return 'neutral';
  }
}

export function NewsPage() {
  const { locale, dict, localizePath, tCategory, tPlatform } = useI18n();
  const { publishedPosts, pages, activeStories } = usePlatform();
  const navigate = useNavigate();

  const pageDoc = pages.news;
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformFilter>('all');
  const [selectedType, setSelectedType] = useState<NewsContentFilter>('all');
  const [query, setQuery] = useState('');

  usePageMeta({
    title:
      locale === 'ar'
        ? pageDoc?.seoTitleAr || dict.nav.news
        : pageDoc?.seoTitleEn || dict.nav.news,
    description:
      locale === 'ar' ? pageDoc?.seoDescriptionAr : pageDoc?.seoDescriptionEn,
    locale,
    path: '/news',
  });

  const newsFeed = useMemo(
    () =>
      publishedPosts.filter(
        (post): post is PublishingItem & { type: Exclude<ContentType, 'publication'> } =>
          post.type === 'news' || post.type === 'social' || post.type === 'campaign',
      ),
    [publishedPosts],
  );

  const platformCounts = useMemo(() => {
    const counts: Record<string, number> = { all: newsFeed.length };
    for (const item of newsFeed) {
      counts[item.platform] = (counts[item.platform] ?? 0) + 1;
    }
    return counts;
  }, [newsFeed]);

  const filteredPosts = useMemo(() => {
    return newsFeed.filter((post) => {
      if (selectedPlatform !== 'all' && post.platform !== selectedPlatform) {
        return false;
      }
      if (selectedType !== 'all' && post.type !== selectedType) {
        return false;
      }
      if (!query.trim()) return true;
      return matchesSmartSearch(
        query,
        post.titleAr,
        post.titleEn,
        post.summaryAr,
        post.summaryEn,
        post.bodyAr,
        post.bodyEn,
        post.authorAr,
        post.authorEn,
        post.category,
        post.categoryLabelAr,
        post.categoryLabelEn,
        post.platform,
        ...(post.tags ?? []),
      );
    });
  }, [newsFeed, selectedPlatform, selectedType, query]);

  const hasActiveFilters =
    selectedPlatform !== 'all' || selectedType !== 'all' || query.trim().length > 0;

  const leadStory = useMemo(() => {
    if (filteredPosts.length === 0) return null;
    return (
      filteredPosts.find((p) => p.pinnedToHero || p.isFeatured) ?? filteredPosts[0]
    );
  }, [filteredPosts]);

  const remainingPosts = useMemo(() => {
    if (!leadStory) return [];
    return filteredPosts.filter((p) => p.id !== leadStory.id);
  }, [filteredPosts, leadStory]);

  const clearFilters = () => {
    setSelectedPlatform('all');
    setSelectedType('all');
    setQuery('');
  };

  const eyebrow =
    locale === 'ar'
      ? pageDoc?.eyebrowAr || 'الأخبار والمنصات الرسمية'
      : pageDoc?.eyebrowEn || 'Field Updates & Verified Social Channels';
  const heading =
    locale === 'ar'
      ? pageDoc?.titleAr || dict.nav.news
      : pageDoc?.titleEn || dict.nav.news;
  const subtitle =
    locale === 'ar'
      ? pageDoc?.subtitleAr || dict.sections.newsSub
      : pageDoc?.subtitleEn || dict.sections.newsSub;

  const leadImage = leadStory ? sanitizeMediaUrl(leadStory.imageUrl) : null;
  const leadSourceHref = leadStory
    ? sanitizeExternalHref(
        locale === 'ar'
          ? leadStory.sourceUrlAr || leadStory.sourceUrl
          : leadStory.sourceUrl,
      )
    : null;

  return (
    <div className="min-h-screen bg-canvas">
      {/* Minimalist Institutional Page Header */}
      <section className="relative overflow-hidden border-b border-border-subtle bg-surface">
        <ReformRingWatermark
          size={360}
          opacity={0.07}
          className="pointer-events-none absolute -end-20 -top-16"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="amber" size="md" dot>
                {eyebrow}
              </Badge>
              <Badge variant="neutral" size="md">
                <span className="tabular-nums">
                  {formatLocaleNumber(newsFeed.length, locale)}
                </span>{' '}
                {locale === 'ar' ? 'تحديثاً موثقاً' : 'verified updates'}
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

          {/* Smart Search & Filters Panel */}
          <div className="mt-8 rounded-[1.75rem] border border-border-subtle bg-canvas/80 p-4 shadow-xs sm:p-5">
            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="relative">
                <label htmlFor="news-smart-search" className="sr-only">
                  {dict.labels.searchPlaceholder}
                </label>
                <Search
                  className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  id="news-smart-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    locale === 'ar'
                      ? 'ابحث في الأخبار، البيانات، قضايا في المواطنة، أو الوسوم...'
                      : 'Search news, statements, Citizenship Issues, or tags...'
                  }
                  className="h-11 w-full rounded-full border border-border-subtle bg-surface pe-10 ps-10 text-base text-ink placeholder:text-ink-muted transition-colors focus:border-brand focus:outline-none sm:text-sm"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label={dict.labels.clearFilters}
                    className="absolute end-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Content Type Segmented Pills */}
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label={locale === 'ar' ? 'تصفية حسب النوع' : 'Filter by content type'}
              >
                {CONTENT_TYPE_OPTIONS.map((typeOption) => {
                  const active = selectedType === typeOption;
                  return (
                    <button
                      key={typeOption}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedType(typeOption)}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-charcoal-brand bg-charcoal-brand text-white shadow-xs'
                          : 'border-border-subtle bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
                      }`}
                    >
                      {typeOption === 'news' && (
                        <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {typeOption === 'social' && (
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {typeOption === 'campaign' && (
                        <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {typeOption === 'all' && (
                        <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{getTypeLabel(typeOption, locale)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Platform Filter Chips */}
            <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3.5">
              <span className="text-xs font-semibold text-ink-muted">
                {locale === 'ar' ? 'المنصة:' : 'Channel:'}
              </span>
              {PLATFORM_CHIPS.map((platform) => {
                const count = platformCounts[platform] ?? 0;
                const active = selectedPlatform === platform;
                const label =
                  platform === 'all' ? dict.labels.all : tPlatform(platform);
                return (
                  <button
                    key={platform}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedPlatform(platform)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-brand bg-brand-soft text-brand-text'
                        : 'border-border-subtle bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
                    }`}
                  >
                    <span>{label}</span>
                    <span
                      className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? 'bg-brand text-white'
                          : 'bg-surface-subtle text-ink-muted'
                      }`}
                    >
                      {formatLocaleNumber(count, locale)}
                    </span>
                  </button>
                );
              })}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="ms-auto inline-flex items-center gap-1 text-xs font-semibold text-brand-deep transition-colors hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{dict.labels.clearFilters}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Field & Staff Stories Strip */}
      {activeStories.length > 0 && (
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

      {/* Main Feed Content */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium text-ink-muted">
            {locale === 'ar' ? 'عرض ' : 'Showing '}
            <span className="tabular-nums font-bold text-ink">
              {formatLocaleNumber(filteredPosts.length, locale)}
            </span>{' '}
            {dict.labels.resultsCount}
          </p>
          <div className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
            <Lock className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
            <span>{dict.labels.originalDateProtected}</span>
          </div>
        </div>

        {filteredPosts.length === 0 ? (
          <EmptyState
            title={dict.labels.noResults}
            description={dict.labels.searchHint}
            icon={<Newspaper className="h-5 w-5" />}
            action={
              hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-2 rounded-xl bg-charcoal-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-charcoal-brand-mid"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span>{dict.labels.clearFilters}</span>
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-10">
            {/* Featured / Pinned Lead Story Card */}
            {leadStory && (
              <ScrollReveal>
                <article className="group overflow-hidden rounded-[2rem] border border-border-subtle bg-surface shadow-organic transition-shadow duration-300 hover:shadow-card-hover">
                  <div className="grid lg:grid-cols-12">
                    <div className="relative min-h-[260px] overflow-hidden bg-canvas-warm lg:col-span-6 lg:min-h-[360px]">
                      {leadImage ? (
                        <img
                          src={leadImage}
                          alt={locale === 'ar' ? leadStory.titleAr : leadStory.titleEn}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          loading="eager"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-canvas-warm p-10">
                          <ReformRingWatermark size={200} opacity={0.22} />
                        </div>
                      )}
                      <div className="absolute inset-x-4 top-4 flex flex-wrap items-center gap-2">
                        {(leadStory.pinnedToHero || leadStory.isFeatured) && (
                          <Badge variant="charcoal" size="md">
                            <Sparkles className="h-3.5 w-3.5 text-brand-emblem" aria-hidden="true" />
                            <span>
                              {leadStory.pinnedToHero
                                ? dict.labels.pinnedToHero
                                : dict.labels.featured}
                            </span>
                          </Badge>
                        )}
                        <Badge variant={getPlatformBadgeVariant(leadStory.platform)} size="md">
                          {tPlatform(leadStory.platform)}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                          <Badge variant="amber">
                            {getCategoryLabel(leadStory, locale, tCategory)}
                          </Badge>
                          <span className="inline-flex items-center gap-1.5 tabular-nums font-medium">
                            <Calendar className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                            <time dateTime={leadStory.publishedAt}>
                              {formatLocaleDate(leadStory.publishedAt, locale)}
                            </time>
                          </span>
                          {leadStory.editCount > 0 && leadStory.updatedAt && (
                            <Badge variant="outline">
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              <span>
                                {dict.labels.updatedOn}:{' '}
                                {formatLocaleDate(leadStory.updatedAt, locale)}
                              </span>
                            </Badge>
                          )}
                        </div>

                        <h2 className="mt-4 text-2xl font-extrabold leading-snug text-ink transition-colors group-hover:text-brand-deep sm:text-3xl">
                          <Link
                            to={localizePath(`/news/${leadStory.slug}`)}
                            className="focus:outline-none"
                          >
                            {locale === 'ar' ? leadStory.titleAr : leadStory.titleEn}
                          </Link>
                        </h2>

                        <p className="mt-3.5 text-sm leading-relaxed text-ink-secondary sm:text-base">
                          {locale === 'ar' ? leadStory.summaryAr : leadStory.summaryEn}
                        </p>
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-5">
                        <Link
                          to={localizePath(`/news/${leadStory.slug}`)}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-charcoal-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand"
                        >
                          <span>{dict.labels.readMore}</span>
                          <ArrowUpRight className="rtl-flip h-4 w-4" aria-hidden="true" />
                        </Link>

                        {leadSourceHref && (
                          <a
                            href={leadSourceHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-4 py-2 text-xs font-semibold text-ink-secondary transition-colors hover:border-brand-border hover:bg-brand-tint hover:text-brand-text"
                          >
                            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{dict.labels.openSource}</span>
                            <ExternalLink className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              </ScrollReveal>
            )}

            {/* Remaining News & Social Grid */}
            {remainingPosts.length > 0 && (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {remainingPosts.map((post, idx) => {
                  const safeImg = sanitizeMediaUrl(post.imageUrl);
                  const safeSource = sanitizeExternalHref(
                    locale === 'ar' ? post.sourceUrlAr || post.sourceUrl : post.sourceUrl,
                  );

                  return (
                    <ScrollReveal key={post.id} delay={Math.min(idx * 0.04, 0.24)}>
                      <InteractiveCard3D glowColor="amber" className="h-full">
                        <article className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-border-subtle bg-surface shadow-card transition-all duration-300 hover:border-brand-border hover:shadow-card-hover">
                          <div className="relative aspect-[16/10] w-full overflow-hidden bg-canvas-warm">
                            {safeImg ? (
                              <img
                                src={safeImg}
                                alt={locale === 'ar' ? post.titleAr : post.titleEn}
                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                                loading="lazy"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-canvas-warm">
                                <ReformRingWatermark size={140} opacity={0.22} />
                              </div>
                            )}
                            <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                              <Badge variant={getPlatformBadgeVariant(post.platform)}>
                                {tPlatform(post.platform)}
                              </Badge>
                              {post.editCount > 0 && (
                                <Badge variant="outline" className="bg-surface/95">
                                  {locale === 'ar' ? 'مُحدَّث' : 'Updated'}
                                </Badge>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-1 flex-col p-5">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                              <Badge variant="amber">
                                {getCategoryLabel(post, locale, tCategory)}
                              </Badge>
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Calendar className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                                <time dateTime={post.publishedAt}>
                                  {formatLocaleDate(post.publishedAt, locale)}
                                </time>
                              </span>
                            </div>

                            <h3 className="mt-3 line-clamp-2 text-lg font-bold leading-snug text-ink transition-colors group-hover:text-brand-deep">
                              <Link to={localizePath(`/news/${post.slug}`)}>
                                {locale === 'ar' ? post.titleAr : post.titleEn}
                              </Link>
                            </h3>

                            <p className="mt-2.5 line-clamp-3 flex-1 text-sm leading-relaxed text-ink-secondary">
                              {locale === 'ar' ? post.summaryAr : post.summaryEn}
                            </p>

                            <div className="mt-5 flex items-center justify-between gap-2 border-t border-border-subtle pt-4">
                              <Link
                                to={localizePath(`/news/${post.slug}`)}
                                className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-bold text-ink transition-colors hover:text-brand-deep"
                              >
                                <span>{dict.labels.readMore}</span>
                                <ArrowUpRight className="rtl-flip h-4 w-4" aria-hidden="true" />
                              </Link>

                              {safeSource && (
                                <a
                                  href={safeSource}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`${dict.labels.openSource} — ${
                                    locale === 'ar' ? post.titleAr : post.titleEn
                                  }`}
                                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-border-subtle px-3 py-1 text-xs font-semibold text-ink-muted transition-colors hover:border-brand-border hover:bg-brand-tint hover:text-brand-text"
                                >
                                  <span>{locale === 'ar' ? 'المصدر' : 'Source'}</span>
                                  <ExternalLink className="rtl-flip h-3 w-3" aria-hidden="true" />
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
            )}
          </div>
        )}
      </section>
    </div>
  );
}
