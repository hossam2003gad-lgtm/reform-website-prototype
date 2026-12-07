import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpen,
  Calendar,
  Download,
  FileText,
  Lock,
  Search,
  User,
  X,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { formatLocaleDate, formatLocaleNumber } from '@/i18n/config';
import { usePlatform } from '@/context/PlatformContext';
import { Badge, EmptyState, useToast } from '@/components/ui';
import { InteractiveCard3D } from '@/components/motion/InteractiveCard3D';
import { ScrollReveal } from '@/components/motion/ScrollReveal';
import { ReformRingWatermark } from '@/components/brand/ReformLogo';
import { matchesSmartSearch } from '@/lib/smartSearch';
import { sanitizeExternalHref } from '@/lib/mediaSanitizer';
import { usePageMeta } from '@/lib/usePageMeta';
import { recordInteraction } from '@/lib/visitorAnalytics';
import type { PublishingItem } from '@/types/cms';

const PUB_CATEGORY_FALLBACK: Record<string, { ar: string; en: string }> = {
  guide: { ar: 'الأدلة التدريبية والإرشادية', en: 'Manuals & Facilitation Guides' },
  'annual-financial': {
    ar: 'التقارير السنوية والمالية المدققة',
    en: 'Annual & Audited Financial Reports',
  },
  'policy-paper': { ar: 'أوراق السياسات', en: 'Policy Papers' },
  'monitoring-report': { ar: 'تقارير الرصد والمتابعة', en: 'Monitoring Reports' },
};

function getPublicationCategoryLabel(
  post: PublishingItem,
  locale: 'ar' | 'en',
  tCategory: (key: string) => string,
): string {
  const custom = locale === 'ar' ? post.categoryLabelAr : post.categoryLabelEn;
  if (custom && custom.trim()) return custom;
  const fallback = PUB_CATEGORY_FALLBACK[post.category];
  if (fallback) return fallback[locale];
  return tCategory(post.category);
}

export function PublicationsPage() {
  const { locale, dict, localizePath, tCategory } = useI18n();
  const { publishedPosts, programs, pages, incrementPostDownload } = usePlatform();
  const toast = useToast();

  const pageDoc = pages.publications;

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedProgram, setSelectedProgram] = useState<string>('all');
  const [query, setQuery] = useState('');

  usePageMeta({
    title:
      locale === 'ar'
        ? pageDoc?.seoTitleAr || dict.nav.publications
        : pageDoc?.seoTitleEn || dict.nav.publications,
    description:
      locale === 'ar' ? pageDoc?.seoDescriptionAr : pageDoc?.seoDescriptionEn,
    locale,
    path: '/publications',
  });

  const publications = useMemo(
    () => publishedPosts.filter((p) => p.type === 'publication'),
    [publishedPosts],
  );

  const categoryOptions = useMemo(() => {
    const map = new Map<string, { id: string; label: string; count: number }>();
    for (const pub of publications) {
      const existing = map.get(pub.category);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(pub.category, {
          id: pub.category,
          label: getPublicationCategoryLabel(pub, locale, tCategory),
          count: 1,
        });
      }
    }
    return Array.from(map.values());
  }, [publications, locale, tCategory]);

  const yearOptions = useMemo(() => {
    const years = Array.from(new Set(publications.map((p) => p.year))).sort(
      (a, b) => b - a,
    );
    return years;
  }, [publications]);

  const programOptions = useMemo(() => {
    const usedIds = new Set<string>();
    for (const pub of publications) {
      for (const pid of pub.programIds) usedIds.add(pid);
    }
    return programs.filter((prog) => usedIds.has(prog.id));
  }, [publications, programs]);

  const filteredPublications = useMemo(() => {
    return publications.filter((pub) => {
      if (selectedCategory !== 'all' && pub.category !== selectedCategory) {
        return false;
      }
      if (selectedYear !== 'all' && String(pub.year) !== selectedYear) {
        return false;
      }
      if (
        selectedProgram !== 'all' &&
        !pub.programIds.includes(selectedProgram)
      ) {
        return false;
      }
      if (!query.trim()) return true;
      return matchesSmartSearch(
        query,
        pub.titleAr,
        pub.titleEn,
        pub.summaryAr,
        pub.summaryEn,
        pub.bodyAr,
        pub.bodyEn,
        pub.authorAr,
        pub.authorEn,
        pub.category,
        pub.categoryLabelAr,
        pub.categoryLabelEn,
        String(pub.year),
        ...(pub.tags ?? []),
      );
    });
  }, [publications, selectedCategory, selectedYear, selectedProgram, query]);

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    selectedYear !== 'all' ||
    selectedProgram !== 'all' ||
    query.trim().length > 0;

  const clearFilters = () => {
    setSelectedCategory('all');
    setSelectedYear('all');
    setSelectedProgram('all');
    setQuery('');
  };

  const handleDownloadPdf = (pub: PublishingItem) => {
    const safeHref = sanitizeExternalHref(pub.pdfUrl || pub.sourceUrl);
    if (!safeHref) return;
    incrementPostDownload(pub.id);
    recordInteraction('pdf_download', locale === 'ar' ? pub.titleAr : pub.titleEn);
    window.open(safeHref, '_blank', 'noopener,noreferrer');
    toast.success(
      locale === 'ar' ? 'جارٍ فتح ملف PDF الرسمي' : 'Opening official PDF document',
      locale === 'ar' ? pub.titleAr : pub.titleEn,
    );
  };

  const eyebrow =
    locale === 'ar'
      ? pageDoc?.eyebrowAr || 'مكتبة المعرفة والسياسات العامة'
      : pageDoc?.eyebrowEn || 'Policy Research & Knowledge Library';
  const heading =
    locale === 'ar'
      ? pageDoc?.titleAr || dict.nav.publications
      : pageDoc?.titleEn || dict.nav.publications;
  const subtitle =
    locale === 'ar'
      ? pageDoc?.subtitleAr || dict.sections.pubsSub
      : pageDoc?.subtitleEn || dict.sections.pubsSub;

  return (
    <div className="min-h-screen bg-canvas">
      {/* Header */}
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
                <span className="tabular-nums">
                  {formatLocaleNumber(publications.length, locale)}
                </span>{' '}
                {locale === 'ar' ? 'إصداراً موثقاً (PDF)' : 'verified PDFs'}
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

          {/* Search & Dropdown Filters */}
          <div className="mt-8 rounded-[1.75rem] border border-border-subtle bg-canvas/80 p-4 shadow-xs sm:p-5">
            <div className="grid gap-3 md:grid-cols-12">
              {/* Smart Search */}
              <div className="relative md:col-span-5">
                <label htmlFor="publications-search" className="sr-only">
                  {dict.labels.searchPlaceholder}
                </label>
                <Search
                  className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  id="publications-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    locale === 'ar'
                      ? 'ابحث في أوراق السياسات، تقارير ميتر، الأدلة، أو المؤلف...'
                      : 'Search policy papers, Meter reports, guides, or authors...'
                  }
                  className="h-11 w-full rounded-full border border-border-subtle bg-surface pe-10 ps-10 text-base text-ink placeholder:text-ink-muted transition-colors focus:border-brand focus:outline-none sm:text-sm"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label={dict.labels.clearFilters}
                    className="absolute end-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle hover:text-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Year Filter */}
              <div className="md:col-span-3">
                <label htmlFor="publications-year-filter" className="sr-only">
                  {dict.labels.year}
                </label>
                <select
                  id="publications-year-filter"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm font-medium text-ink transition-colors focus:border-brand focus:outline-none"
                >
                  <option value="all">
                    {locale === 'ar' ? 'جميع السنوات' : 'All Years'}
                  </option>
                  {yearOptions.map((yr) => (
                    <option key={yr} value={String(yr)}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>

              {/* Program Filter */}
              <div className="md:col-span-4">
                <label htmlFor="publications-program-filter" className="sr-only">
                  {dict.nav.programs}
                </label>
                <select
                  id="publications-program-filter"
                  value={selectedProgram}
                  onChange={(e) => setSelectedProgram(e.target.value)}
                  className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm font-medium text-ink transition-colors focus:border-brand focus:outline-none"
                >
                  <option value="all">
                    {locale === 'ar' ? 'جميع البرامج والمشاريع' : 'All Programmes & Projects'}
                  </option>
                  {programOptions.map((prog) => (
                    <option key={prog.id} value={prog.id}>
                      {locale === 'ar' ? prog.titleAr : prog.titleEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Category Chips */}
            <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3.5">
              <span className="text-xs font-semibold text-ink-muted">
                {dict.labels.category}:
              </span>
              <button
                type="button"
                aria-pressed={selectedCategory === 'all'}
                onClick={() => setSelectedCategory('all')}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selectedCategory === 'all'
                    ? 'border-brand bg-brand-soft text-brand-text'
                    : 'border-border-subtle bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
                }`}
              >
                <span>{dict.labels.all}</span>
                <span
                  className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    selectedCategory === 'all'
                      ? 'bg-brand text-white'
                      : 'bg-surface-subtle text-ink-muted'
                  }`}
                >
                  {formatLocaleNumber(publications.length, locale)}
                </span>
              </button>

              {categoryOptions.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-brand bg-brand-soft text-brand-text'
                        : 'border-border-subtle bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? 'bg-brand text-white'
                          : 'bg-surface-subtle text-ink-muted'
                      }`}
                    >
                      {formatLocaleNumber(cat.count, locale)}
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

      {/* Publications Grid */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium text-ink-muted">
            {locale === 'ar' ? 'عرض ' : 'Showing '}
            <span className="tabular-nums font-bold text-ink">
              {formatLocaleNumber(filteredPublications.length, locale)}
            </span>{' '}
            {dict.labels.resultsCount}
          </p>
          <div className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
            <Lock className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
            <span>{dict.labels.originalDateProtected}</span>
          </div>
        </div>

        {filteredPublications.length === 0 ? (
          <EmptyState
            title={dict.labels.noResults}
            description={
              locale === 'ar'
                ? 'جرّب تعديل معايير التصنيف أو السنة أو البرنامج أو امسح التصفية لعرض جميع الإصدارات.'
                : 'Try adjusting the category, year, or programme filters, or clear filters to browse all publications.'
            }
            icon={<BookOpen className="h-5 w-5" />}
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
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredPublications.map((pub, idx) => {
              const safePdf = sanitizeExternalHref(pub.pdfUrl || pub.sourceUrl);
              return (
                <ScrollReveal key={pub.id} delay={Math.min(idx * 0.035, 0.22)}>
                  <InteractiveCard3D glowColor="olive" className="h-full">
                    <article className="group flex h-full flex-col rounded-[1.75rem] border border-border-subtle bg-surface p-6 shadow-card transition-all duration-300 hover:border-brand-border hover:shadow-card-hover">
                      {/* Top Meta Strip */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge variant="amber">
                          {getPublicationCategoryLabel(pub, locale, tCategory)}
                        </Badge>
                        <div className="flex items-center gap-2 text-xs font-semibold text-ink-muted tabular-nums">
                          <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-ink">
                            {pub.year}
                          </span>
                          {pub.pagesCount && (
                            <span className="inline-flex items-center gap-1">
                              <FileText className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                              <span>
                                {formatLocaleNumber(pub.pagesCount, locale)}{' '}
                                {locale === 'ar' ? 'صفحة' : 'pp.'}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Title & Summary */}
                      <h2 className="mt-4 text-lg font-extrabold leading-snug text-ink transition-colors group-hover:text-brand-deep">
                        <Link to={localizePath(`/publications/${pub.slug}`)}>
                          {locale === 'ar' ? pub.titleAr : pub.titleEn}
                        </Link>
                      </h2>

                      <p className="mt-2.5 line-clamp-3 flex-1 text-sm leading-relaxed text-ink-secondary">
                        {locale === 'ar' ? pub.summaryAr : pub.summaryEn}
                      </p>

                      {/* Author & Locked Published Date */}
                      <div className="mt-4 space-y-1.5 border-t border-border-subtle pt-4 text-xs text-ink-muted">
                        <div className="flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5 shrink-0 text-brand-deep" aria-hidden="true" />
                          <span className="line-clamp-1 font-medium text-ink-secondary">
                            {locale === 'ar' ? pub.authorAr : pub.authorEn}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                            <Calendar className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                            <time dateTime={pub.publishedAt}>
                              {formatLocaleDate(pub.publishedAt, locale)}
                            </time>
                          </span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Download className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                            <span>{formatLocaleNumber(pub.downloadsCount, locale)}</span>
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="mt-5 flex flex-wrap items-center gap-2.5">
                        {safePdf && (
                          <button
                            type="button"
                            onClick={() => handleDownloadPdf(pub)}
                            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-charcoal-brand px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{dict.labels.downloadPdf}</span>
                          </button>
                        )}
                        <Link
                          to={localizePath(`/publications/${pub.slug}`)}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-brand-border hover:bg-brand-soft hover:text-brand-text"
                        >
                          <span>
                            {locale === 'ar' ? 'التفاصيل' : 'Read Details'}
                          </span>
                          <ArrowUpRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  </InteractiveCard3D>
                </ScrollReveal>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
