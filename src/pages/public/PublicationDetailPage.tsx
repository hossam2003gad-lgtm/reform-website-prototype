import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Download,
  ExternalLink,
  FileText,
  History,
  Layers,
  Lock,
  Play,
  Printer,
  Quote,
  Share2,
  Tag,
  User,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { formatLocaleDate, formatLocaleNumber } from '@/i18n/config';
import { usePlatform } from '@/context/PlatformContext';
import { Badge, EmptyState, Modal, useToast } from '@/components/ui';
import { ReformRingWatermark } from '@/components/brand/ReformLogo';
import {
  isTrustedIframeUrl,
  parseVideoUrl,
  sanitizeExternalHref,
  sanitizeMediaUrl,
} from '@/lib/mediaSanitizer';
import { usePageMeta } from '@/lib/usePageMeta';
import type { PublishingItem, VideoItem } from '@/types/cms';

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

export function PublicationDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { locale, dict, localizePath, tCategory, tRole } = useI18n();
  const {
    publishedPosts,
    programs,
    currentUser,
    incrementPostDownload,
    toggleBookmarkPost,
    getVideosForPost,
  } = usePlatform();
  const toast = useToast();

  const [showRevisions, setShowRevisions] = useState(false);
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const [showCaptions, setShowCaptions] = useState(false);

  const publication = useMemo(
    () =>
      publishedPosts.find(
        (p) => p.slug === slug && p.type === 'publication',
      ) ?? null,
    [publishedPosts, slug],
  );

  const attachedVideos = useMemo(
    () => (publication ? getVideosForPost(publication.id) : []),
    [publication, getVideosForPost],
  );

  const linkedPrograms = useMemo(() => {
    if (!publication) return [];
    return programs.filter((prog) => publication.programIds.includes(prog.id));
  }, [publication, programs]);

  const relatedPublications = useMemo(() => {
    if (!publication) return [];
    const pool = publishedPosts.filter(
      (p) => p.type === 'publication' && p.id !== publication.id,
    );
    const sameCat = pool.filter((p) => p.category === publication.category);
    const others = pool.filter((p) => p.category !== publication.category);
    return [...sameCat, ...others].slice(0, 3);
  }, [publication, publishedPosts]);

  const title = publication
    ? locale === 'ar'
      ? publication.titleAr
      : publication.titleEn
    : dict.nav.publications;
  const summary = publication
    ? locale === 'ar'
      ? publication.summaryAr
      : publication.summaryEn
    : '';
  const body = publication
    ? locale === 'ar'
      ? publication.bodyAr
      : publication.bodyEn
    : '';
  const author = publication
    ? locale === 'ar'
      ? publication.authorAr
      : publication.authorEn
    : '';

  usePageMeta({
    title,
    description: summary,
    locale,
    path: slug ? `/publications/${slug}` : '/publications',
    ogType: 'article',
    jsonLd: publication
      ? {
          '@context': 'https://schema.org',
          '@type': 'Report',
          name: title,
          description: summary,
          datePublished: publication.publishedAt,
          dateModified: publication.updatedAt || publication.publishedAt,
          author: { '@type': 'Organization', name: author || 'REFORM Association' },
          numberOfPages: publication.pagesCount,
        }
      : null,
  });

  if (!publication) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          title={
            locale === 'ar'
              ? 'الإصدار المطلوب غير موجود'
              : 'Publication not found'
          }
          description={
            locale === 'ar'
              ? 'لم نتمكن من العثور على هذا الإصدار. يمكنك العودة إلى مكتبة الإصدارات والأبحاث.'
              : 'We could not locate this document. Return to browse the full REFORM Publications Library.'
          }
          icon={<BookOpen className="h-5 w-5" />}
          action={
            <Link
              to={localizePath('/publications')}
              className="inline-flex items-center gap-2 rounded-xl bg-charcoal-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-charcoal-brand-mid"
            >
              <ArrowLeft className="rtl-flip h-4 w-4" aria-hidden="true" />
              <span>{dict.labels.backToList}</span>
            </Link>
          }
        />
      </div>
    );
  }

  const safePdfUrl = sanitizeExternalHref(
    publication.pdfUrl || publication.sourceUrl,
  );
  const safeSourceUrl = sanitizeExternalHref(
    locale === 'ar'
      ? publication.sourceUrlAr || publication.sourceUrl
      : publication.sourceUrl,
  );
  const isBookmarked = Boolean(
    currentUser?.bookmarkedPostIds.includes(publication.id),
  );
  const paragraphs = body
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const apaCitation =
    locale === 'ar'
      ? `${author || 'المؤسسة الفلسطينية للتمكين والتنمية المحلية (REFORM)'} (${publication.year}). ${publication.titleAr}. رام الله، فلسطين: مؤسسة REFORM. ${window.location.href}`
      : `${author || 'REFORM — The Palestinian Association for Empowerment and Local Development'}. (${publication.year}). ${publication.titleEn}. Ramallah, Palestine: REFORM Association. ${window.location.href}`;

  const handleDownloadPdf = () => {
    if (!safePdfUrl) return;
    incrementPostDownload(publication.id);
    window.open(safePdfUrl, '_blank', 'noopener,noreferrer');
    toast.success(
      locale === 'ar' ? 'جارٍ تحميل ملف PDF الرسمي' : 'Opening official PDF',
      title,
    );
  };

  const handleCopyCitation = async () => {
    try {
      await navigator.clipboard.writeText(apaCitation);
      toast.success(
        locale === 'ar' ? 'تم نسخ التوثيق الأكاديمي (APA)' : 'APA Citation Copied',
        apaCitation.slice(0, 110) + '...',
      );
    } catch {
      toast.warning(
        locale === 'ar' ? 'تعذر نسخ التوثيق تلقائياً' : 'Could not copy citation',
      );
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(
        dict.labels.copied,
        locale === 'ar'
          ? 'تم نسخ رابط الإصدار إلى الحافظة.'
          : 'Publication link copied to clipboard.',
      );
    } catch {
      toast.warning(
        locale === 'ar' ? 'تعذر نسخ الرابط' : 'Could not copy link',
      );
    }
  };

  const handleBookmark = () => {
    if (!currentUser) {
      toast.info(
        locale === 'ar'
          ? 'سجّل الدخول لحفظ الإصدارات في مكتبتك'
          : 'Sign in to save publications to your library',
        locale === 'ar'
          ? 'يمكنك استخدام الدخول الفوري للبوابات من صفحة البوابات المؤسسية.'
          : 'Use instant demo access on the Institutional Portals page.',
      );
      return;
    }
    const res = toggleBookmarkPost(publication.id);
    if (res.ok) {
      toast.success(
        res.data
          ? locale === 'ar'
            ? 'تم حفظ الإصدار في مكتبتك'
            : 'Saved to your bookmarked library'
          : locale === 'ar'
            ? 'تمت إزالة الإصدار من المحفوظات'
            : 'Removed from your bookmarked library',
      );
    }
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

  return (
    <div className="min-h-screen bg-canvas pb-16">
      {/* Institutional Reader Header */}
      <header className="relative overflow-hidden border-b border-border-subtle bg-surface">
        <ReformRingWatermark
          size={340}
          opacity={0.06}
          className="pointer-events-none absolute -end-20 -top-12"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <nav
            aria-label={locale === 'ar' ? 'مسار التصفح' : 'Breadcrumb'}
            data-no-print="true"
            className="mb-6 flex flex-wrap items-center gap-1.5 text-xs font-medium text-ink-muted"
          >
            <Link to={localizePath('/')} className="hover:text-brand-deep">
              {dict.nav.home}
            </Link>
            <ChevronRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
            <Link to={localizePath('/publications')} className="hover:text-brand-deep">
              {dict.nav.publications}
            </Link>
            <ChevronRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
            <span className="line-clamp-1 max-w-xs text-ink sm:max-w-md">{title}</span>
          </nav>

          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="amber" size="md">
                  {getPublicationCategoryLabel(publication, locale, tCategory)}
                </Badge>
                <Badge variant="neutral" size="md">
                  <span className="tabular-nums">{publication.year}</span>
                </Badge>
                {publication.pagesCount && (
                  <Badge variant="outline" size="md">
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="tabular-nums">
                      {formatLocaleNumber(publication.pagesCount, locale)}{' '}
                      {locale === 'ar' ? 'صفحة' : 'pages'}
                    </span>
                  </Badge>
                )}
              </div>

              <div className="reform-accent-bar mt-5">
                <h1 className="text-2xl font-extrabold leading-snug text-ink sm:text-3xl lg:text-4xl">
                  {title}
                </h1>
                <p className="mt-3 text-base leading-relaxed text-ink-secondary sm:text-lg">
                  {summary}
                </p>
              </div>

              {/* Author & Locked Date Strip */}
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-secondary">
                <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                  <User className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                  <span>{author}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Calendar className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                  <span className="font-semibold text-ink">
                    {dict.labels.publishedOn}:
                  </span>
                  <time dateTime={publication.publishedAt}>
                    {formatLocaleDate(publication.publishedAt, locale, {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </time>
                  <span
                    className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-brand-text"
                    title={dict.labels.originalDateProtected}
                  >
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    <span>{locale === 'ar' ? 'محفوظ' : 'Locked'}</span>
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Download className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                  <span>
                    {formatLocaleNumber(publication.downloadsCount, locale)}{' '}
                    {locale === 'ar' ? 'تحميل' : 'downloads'}
                  </span>
                </span>
              </div>

              {publication.editCount > 0 && publication.updatedAt && (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setShowRevisions((prev) => !prev)}
                    aria-expanded={showRevisions}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-canvas px-3 py-1 text-xs font-semibold text-ink transition-colors hover:border-brand-border hover:bg-brand-tint"
                  >
                    <Clock className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                    <span className="tabular-nums">
                      {dict.labels.updatedOn}:{' '}
                      {formatLocaleDate(publication.updatedAt, locale)} (
                      {formatLocaleNumber(publication.editCount, locale)})
                    </span>
                    {showRevisions ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>

                  {showRevisions && publication.revisions.length > 0 && (
                    <div className="mt-2.5 rounded-xl border border-border-subtle bg-canvas p-4">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
                        <History className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                        <span>{dict.labels.revisionHistory}</span>
                      </div>
                      <ul className="mt-2 space-y-1.5 text-xs text-ink-secondary">
                        {publication.revisions.map((rev) => (
                          <li
                            key={rev.id}
                            className="flex flex-wrap items-center justify-between gap-2"
                          >
                            <span>
                              <strong className="text-ink">{rev.editedBy}</strong> (
                              {tRole(rev.role)}): {rev.note}
                            </span>
                            <span className="tabular-nums text-ink-muted">
                              {formatLocaleDate(rev.editedAt, locale)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Action Card */}
            <aside
              data-no-print="true"
              className="rounded-2xl border border-border-subtle bg-canvas p-5 shadow-soft lg:col-span-4"
            >
              <p className="text-xs font-bold text-ink-muted">
                {locale === 'ar' ? 'الوصول إلى الوثيقة الرسمية' : 'Official Document Access'}
              </p>

              {safePdfUrl && (
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-brand-deep"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{dict.labels.downloadPdf}</span>
                </button>
              )}

              {safeSourceUrl && (
                <a
                  href={safeSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-brand-border hover:bg-brand-tint"
                >
                  <span>{dict.labels.openSource}</span>
                  <ExternalLink className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}

              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border-subtle pt-4">
                <button
                  type="button"
                  onClick={handleCopyCitation}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs font-semibold text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
                >
                  <Quote className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                  <span>{dict.labels.copyCitation}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs font-semibold text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
                >
                  <Share2 className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                  <span>{dict.labels.copyLink}</span>
                </button>
                <button
                  type="button"
                  onClick={handleBookmark}
                  aria-pressed={isBookmarked}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    isBookmarked
                      ? 'border-brand bg-brand-soft text-brand-text'
                      : 'border-border-subtle bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
                  }`}
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  <span>
                    {isBookmarked
                      ? locale === 'ar'
                        ? 'محفوظ'
                        : 'Saved'
                      : locale === 'ar'
                        ? 'حفظ'
                        : 'Bookmark'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs font-semibold text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
                >
                  <Printer className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                  <span>{dict.labels.print}</span>
                </button>
              </div>
            </aside>
          </div>
        </div>
      </header>

      {/* Main Reader Content */}
      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <article className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-card sm:p-10 lg:col-span-8">
            <h2 className="text-lg font-extrabold text-ink">
              {locale === 'ar' ? 'الملخص التنفيذي ومحتوى الإصدار' : 'Executive Summary & Key Insights'}
            </h2>
            <div className="mt-4 space-y-5 text-base leading-[1.85] text-ink-secondary">
              {paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            {/* Suggested APA Citation Box */}
            <div className="mt-8 rounded-xl border border-border-subtle bg-canvas p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
                  <Quote className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                  <span>
                    {locale === 'ar' ? 'التوثيق المقترح (APA)' : 'Recommended Citation (APA)'}
                  </span>
                </span>
                <button
                  type="button"
                  data-no-print="true"
                  onClick={handleCopyCitation}
                  className="text-xs font-bold text-brand-deep hover:text-ink"
                >
                  {dict.labels.copyCitation}
                </button>
              </div>
              <p className="mt-2 break-words text-xs leading-relaxed text-ink-secondary">
                {apaCitation}
              </p>
            </div>

            {publication.tags.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-5">
                <Tag className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                {publication.tags.map((tag) => (
                  <Badge key={tag} variant="neutral">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </article>

          {/* Right Sidebar: Linked Programmes & Attached Videos */}
          <div className="space-y-6 lg:col-span-4" data-no-print="true">
            {linkedPrograms.length > 0 && (
              <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs">
                <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
                  <Layers className="h-4 w-4 text-brand-deep" aria-hidden="true" />
                  <span>
                    {locale === 'ar' ? 'البرامج المرتبطة' : 'Associated Programmes'}
                  </span>
                </div>
                <ul className="mt-3 space-y-2.5">
                  {linkedPrograms.map((prog) => (
                    <li key={prog.id}>
                      <Link
                        to={localizePath(`/programs/${prog.slug}`)}
                        className="group flex items-start justify-between gap-2 rounded-xl border border-border-subtle bg-canvas p-3 transition-colors hover:border-brand-border hover:bg-brand-tint"
                      >
                        <span className="text-xs font-bold text-ink group-hover:text-brand-text">
                          {locale === 'ar' ? prog.titleAr : prog.titleEn}
                        </span>
                        <ArrowUpRight
                          className="rtl-flip h-3.5 w-3.5 shrink-0 text-ink-muted group-hover:text-brand-deep"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {attachedVideos.length > 0 && (
              <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs">
                <h2 className="text-sm font-extrabold text-ink">
                  {locale === 'ar' ? 'فيديو مرافق للإصدار' : 'Accompanying Video'}
                </h2>
                <div className="mt-3 space-y-3">
                  {attachedVideos.map((vid) => {
                    const parsed = parseVideoUrl(vid.url) ?? parseVideoUrl(vid.embedUrl);
                    const thumb = sanitizeMediaUrl(
                      vid.posterUrl || parsed?.thumbnailUrl,
                    );
                    return (
                      <button
                        key={vid.id}
                        type="button"
                        onClick={() => {
                          setActiveVideo(vid);
                          setShowCaptions(false);
                        }}
                        className="group block w-full overflow-hidden rounded-xl border border-border-subtle bg-canvas text-start transition-colors hover:border-brand-border"
                      >
                        <div className="relative aspect-video bg-charcoal-brand">
                          {thumb && (
                            <img
                              src={thumb}
                              alt={locale === 'ar' ? vid.titleAr : vid.titleEn}
                              className="h-full w-full object-cover opacity-90"
                              loading="lazy"
                            />
                          )}
                          <div className="absolute inset-0 flex items-center justify-center bg-charcoal-brand-deep/35">
                            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand text-white shadow-soft transition-transform group-hover:scale-105">
                              <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                            </span>
                          </div>
                        </div>
                        <div className="p-3">
                          <p className="line-clamp-2 text-xs font-bold text-ink">
                            {locale === 'ar' ? vid.titleAr : vid.titleEn}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Related Publications */}
        {relatedPublications.length > 0 && (
          <section
            aria-labelledby="related-pubs-heading"
            data-no-print="true"
            className="mt-12"
          >
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2 id="related-pubs-heading" className="text-xl font-extrabold text-ink">
                {locale === 'ar' ? 'إصدارات ذات صلة' : 'Related Publications'}
              </h2>
              <Link
                to={localizePath('/publications')}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-deep hover:text-ink"
              >
                <span>{dict.sections.viewAllPubs}</span>
                <ArrowUpRight className="rtl-flip h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-3">
              {relatedPublications.map((rel) => (
                <article
                  key={rel.id}
                  className="flex flex-col rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-brand-border hover:shadow-card"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                    <Badge variant="amber">
                      {getPublicationCategoryLabel(rel, locale, tCategory)}
                    </Badge>
                    <span className="tabular-nums font-semibold">{rel.year}</span>
                  </div>
                  <h3 className="mt-3 line-clamp-2 text-base font-bold text-ink">
                    <Link
                      to={localizePath(`/publications/${rel.slug}`)}
                      className="hover:text-brand-deep"
                    >
                      {locale === 'ar' ? rel.titleAr : rel.titleEn}
                    </Link>
                  </h3>
                  <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-ink-secondary">
                    {locale === 'ar' ? rel.summaryAr : rel.summaryEn}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Video Lightbox Modal */}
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
            ? `${formatLocaleDate(activeVideo.publishedAt, locale)} • ${activeVideo.duration}`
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
                    ? 'افتح الفيديو من المصدر الرسمي.'
                    : 'Open video via official source link.'}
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
                  className="flex w-full items-center justify-between text-xs font-bold text-ink"
                >
                  <span>
                    {locale === 'ar'
                      ? 'النص المرافق وملخص الفيديو'
                      : 'Captions & Transcript Summary'}
                  </span>
                  {showCaptions ? (
                    <ChevronUp className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  )}
                </button>
                {showCaptions && (
                  <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                    {locale === 'ar'
                      ? activeVideo.captionsAr || activeVideo.captionsEn
                      : activeVideo.captionsEn || activeVideo.captionsAr}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
