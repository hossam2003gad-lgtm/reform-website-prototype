import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Calendar,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  ExternalLink,
  History,
  Lock,
  Play,
  Printer,
  Share2,
  Tag,
  User,
  Video,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { formatLocaleDate, formatLocaleNumber } from '@/i18n/config';
import { usePlatform } from '@/context/PlatformContext';
import { Badge, EmptyState, Modal, useToast } from '@/components/ui';
import { ScrollReveal } from '@/components/motion/ScrollReveal';
import { ReformRingWatermark } from '@/components/brand/ReformLogo';
import {
  isTrustedIframeUrl,
  parseVideoUrl,
  sanitizeExternalHref,
  sanitizeMediaUrl,
} from '@/lib/mediaSanitizer';
import { usePageMeta } from '@/lib/usePageMeta';
import type { PublishingItem, VideoItem } from '@/types/cms';

function getCategoryLabel(
  post: PublishingItem,
  locale: 'ar' | 'en',
  tCategory: (key: string) => string,
): string {
  const custom = locale === 'ar' ? post.categoryLabelAr : post.categoryLabelEn;
  if (custom && custom.trim()) return custom;
  return tCategory(post.category);
}

export function NewsDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { locale, dict, localizePath, tCategory, tPlatform, tRole } = useI18n();
  const {
    publishedPosts,
    currentUser,
    toggleBookmarkPost,
    getVideosForPost,
  } = usePlatform();
  const toast = useToast();

  const [showRevisions, setShowRevisions] = useState(false);
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const [showCaptions, setShowCaptions] = useState(false);

  const post = useMemo(
    () => publishedPosts.find((p) => p.slug === slug) ?? null,
    [publishedPosts, slug],
  );

  const attachedVideos = useMemo(
    () => (post ? getVideosForPost(post.id) : []),
    [post, getVideosForPost],
  );

  const relatedPosts = useMemo(() => {
    if (!post) return [];
    const pool = publishedPosts.filter(
      (p) =>
        p.id !== post.id &&
        (p.type === 'news' || p.type === 'social' || p.type === 'campaign'),
    );
    const sameCategory = pool.filter((p) => p.category === post.category);
    const others = pool.filter((p) => p.category !== post.category);
    return [...sameCategory, ...others].slice(0, 3);
  }, [post, publishedPosts]);

  const title = post ? (locale === 'ar' ? post.titleAr : post.titleEn) : dict.nav.news;
  const summary = post ? (locale === 'ar' ? post.summaryAr : post.summaryEn) : '';
  const body = post ? (locale === 'ar' ? post.bodyAr : post.bodyEn) : '';
  const author = post ? (locale === 'ar' ? post.authorAr : post.authorEn) : '';
  const safeHeroImage = post ? sanitizeMediaUrl(post.imageUrl) : null;
  const safeSourceUrl = post
    ? sanitizeExternalHref(
        locale === 'ar' ? post.sourceUrlAr || post.sourceUrl : post.sourceUrl,
      )
    : null;

  usePageMeta({
    title,
    description: summary,
    locale,
    path: slug ? `/news/${slug}` : '/news',
    ogType: 'article',
    ogImage: safeHeroImage ?? undefined,
    jsonLd: post
      ? {
          '@context': 'https://schema.org',
          '@type': 'NewsArticle',
          headline: title,
          description: summary,
          datePublished: post.publishedAt,
          dateModified: post.updatedAt || post.publishedAt,
          author: { '@type': 'Organization', name: author || 'REFORM Association' },
          image: safeHeroImage ? [safeHeroImage] : undefined,
        }
      : null,
  });

  if (!post) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          title={
            locale === 'ar'
              ? 'الخبر المطلوب غير متوفر حالياً'
              : 'The requested article could not be found'
          }
          description={
            locale === 'ar'
              ? 'ربما تم نقله أو أرشفته. يمكنك العودة لاستعراض جميع الأخبار والتحديثات الميدانية.'
              : 'It may have been archived or moved. Return to browse all verified REFORM news and updates.'
          }
          action={
            <Link
              to={localizePath('/news')}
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

  const isBookmarked = Boolean(currentUser?.bookmarkedPostIds.includes(post.id));
  const paragraphs = body
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const handleBookmark = () => {
    if (!currentUser) {
      toast.info(
        locale === 'ar'
          ? 'يرجى الدخول إلى إحدى البوابات لحفظ المفضلة'
          : 'Sign in to any portal to bookmark articles',
        locale === 'ar'
          ? 'يمكنك تفعيل وضع المعاينة التفاعلي من صفحة البوابات.'
          : 'You can enter any role instantly from the Institutional Portals page.',
      );
      return;
    }
    const res = toggleBookmarkPost(post.id);
    if (res.ok) {
      toast.success(
        res.data
          ? locale === 'ar'
            ? 'تمت إضافة الخبر إلى المحفوظات'
            : 'Article added to your bookmarks'
          : locale === 'ar'
            ? 'تمت إزالة الخبر من المحفوظات'
            : 'Article removed from your bookmarks',
      );
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(
        dict.labels.copied,
        locale === 'ar'
          ? 'تم نسخ رابط المقال إلى الحافظة.'
          : 'Article link copied to your clipboard.',
      );
    } catch {
      toast.warning(
        locale === 'ar' ? 'تعذر النسخ التلقائي' : 'Could not copy automatically',
      );
    }
  };

  const handlePrint = () => {
    window.print();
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
      {/* Editorial Article Header */}
      <header className="relative overflow-hidden border-b border-border-subtle bg-surface">
        <ReformRingWatermark
          size={320}
          opacity={0.06}
          className="pointer-events-none absolute -end-16 -top-12"
        />
        <div className="relative mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          {/* Breadcrumbs */}
          <nav
            aria-label={locale === 'ar' ? 'مسار التصفح' : 'Breadcrumb'}
            data-no-print="true"
            className="mb-6 flex flex-wrap items-center gap-1.5 text-xs font-medium text-ink-muted"
          >
            <Link
              to={localizePath('/')}
              className="transition-colors hover:text-brand-deep"
            >
              {dict.nav.home}
            </Link>
            <ChevronRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
            <Link
              to={localizePath('/news')}
              className="transition-colors hover:text-brand-deep"
            >
              {dict.nav.news}
            </Link>
            <ChevronRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
            <span className="line-clamp-1 max-w-xs text-ink sm:max-w-md">{title}</span>
          </nav>

          {/* Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="amber" size="md">
              {getCategoryLabel(post, locale, tCategory)}
            </Badge>
            <Badge variant="charcoal" size="md">
              {tPlatform(post.platform)}
            </Badge>
            {post.isFeatured && (
              <Badge variant="olive" size="md">
                {dict.labels.featured}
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

          {/* Author & Locked Original Publication Date Metadata */}
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2.5 rounded-2xl border border-border-subtle bg-canvas/80 px-4 py-3.5 text-xs text-ink-secondary">
            {author && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <User className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                <span>{author}</span>
              </span>
            )}

            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Calendar className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
              <span className="font-semibold text-ink">{dict.labels.publishedOn}:</span>
              <time dateTime={post.publishedAt}>
                {formatLocaleDate(post.publishedAt, locale, {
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
                <span>{locale === 'ar' ? 'تاريخ أصلي محفوظ' : 'Date Locked'}</span>
              </span>
            </span>

            {post.editCount > 0 && post.updatedAt && (
              <button
                type="button"
                onClick={() => setShowRevisions((prev) => !prev)}
                aria-expanded={showRevisions}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink transition-colors hover:border-brand-border hover:bg-brand-tint"
              >
                <Clock className="h-3 w-3 text-brand-deep" aria-hidden="true" />
                <span className="tabular-nums">
                  {dict.labels.updatedOn}: {formatLocaleDate(post.updatedAt, locale)} (
                  {formatLocaleNumber(post.editCount, locale)}{' '}
                  {locale === 'ar' ? 'تعديل' : post.editCount === 1 ? 'edit' : 'edits'})
                </span>
                {showRevisions ? (
                  <ChevronUp className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
                )}
              </button>
            )}
          </div>

          {/* Expandable Revision Disclosure */}
          {showRevisions && post.revisions.length > 0 && (
            <div className="mt-3 rounded-xl border border-border-subtle bg-surface p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-ink">
                <History className="h-4 w-4 text-brand-deep" aria-hidden="true" />
                <span>{dict.labels.revisionHistory}</span>
              </div>
              <ul className="mt-2.5 space-y-2 text-xs text-ink-secondary">
                {post.revisions.map((rev) => (
                  <li
                    key={rev.id}
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle/70 pb-2 last:border-b-0 last:pb-0"
                  >
                    <span>
                      <strong className="text-ink">{rev.editedBy}</strong> ({tRole(rev.role)}) —{' '}
                      {rev.note}
                    </span>
                    <span className="tabular-nums text-ink-muted">
                      {formatLocaleDate(rev.editedAt, locale)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Utility Toolbar */}
          <div
            data-no-print="true"
            className="mt-6 flex flex-wrap items-center gap-2.5"
          >
            {safeSourceUrl && (
              <a
                href={safeSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-charcoal-brand px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-charcoal-brand-mid sm:text-sm"
              >
                <span>{dict.labels.openSource}</span>
                <ExternalLink className="rtl-flip h-4 w-4" aria-hidden="true" />
              </a>
            )}

            <button
              type="button"
              onClick={handleBookmark}
              aria-pressed={isBookmarked}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                isBookmarked
                  ? 'border-brand bg-brand-soft text-brand-text'
                  : 'border-border-subtle bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
              }`}
            >
              <Bookmark
                className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span>
                {isBookmarked
                  ? locale === 'ar'
                    ? 'محفوظ في المفضلة'
                    : 'Bookmarked'
                  : locale === 'ar'
                    ? 'حفظ'
                    : 'Bookmark'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-xs font-semibold text-ink-secondary transition-colors hover:border-border-strong hover:text-ink sm:text-sm"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>{dict.labels.copyLink}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-xs font-semibold text-ink-secondary transition-colors hover:border-border-strong hover:text-ink sm:text-sm"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>{dict.labels.print}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Article Main Body */}
      <article className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 lg:px-8">
        {safeHeroImage && (
          <figure className="mb-8 overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-soft">
            <img
              src={safeHeroImage}
              alt={title}
              className="max-h-[480px] w-full object-cover"
            />
          </figure>
        )}

        <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-card sm:p-10">
          <div className="space-y-5 text-base leading-[1.85] text-ink-secondary sm:text-[1.0625rem]">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          {/* Social Links Attached to Post */}
          {post.socialLinks.length > 0 && (
            <div className="mt-8 border-t border-border-subtle pt-6" data-no-print="true">
              <h2 className="text-xs font-bold uppercase tracking-wide text-ink-muted">
                {locale === 'ar'
                  ? 'روابط التغطية على منصات ريفورم الرسمية'
                  : 'Verified Official Channel Links'}
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {post.socialLinks.map((link, idx) => {
                  const safeLink = sanitizeExternalHref(link.url);
                  if (!safeLink) return null;
                  const label =
                    (locale === 'ar' ? link.labelAr : link.labelEn) ||
                    tPlatform(link.platform);
                  return (
                    <a
                      key={`${link.platform}-${idx}`}
                      href={safeLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand-border hover:bg-brand-soft hover:text-brand-text"
                    >
                      <span>{label}</span>
                      <ExternalLink className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tags */}
          {post.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-5">
              <Tag className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              {post.tags.map((tag) => (
                <Badge key={tag} variant="neutral">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* Cross-Site Attached Videos Section */}
        {attachedVideos.length > 0 && (
          <ScrollReveal className="mt-10" >
            <section
              aria-labelledby="attached-videos-heading"
              className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-card sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="reform-accent-bar">
                  <h2
                    id="attached-videos-heading"
                    className="text-xl font-extrabold text-ink"
                  >
                    {locale === 'ar'
                      ? 'الفيديوهات المرفقة بالتغطية'
                      : 'Attached Official Videos'}
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    {locale === 'ar'
                      ? 'مواد مرئية موثقة من قناة مؤسسة REFORM الرسمية مرتبطة بهذا الخبر.'
                      : 'Verified video footage from REFORM’s official channel linked to this update.'}
                  </p>
                </div>
                <Badge variant="amber" size="md">
                  <Video className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="tabular-nums">
                    {formatLocaleNumber(attachedVideos.length, locale)}
                  </span>
                </Badge>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                {attachedVideos.map((video) => {
                  const parsed = parseVideoUrl(video.url) ?? parseVideoUrl(video.embedUrl);
                  const thumb = sanitizeMediaUrl(
                    video.posterUrl || parsed?.thumbnailUrl,
                  );
                  return (
                    <div
                      key={video.id}
                      className="group overflow-hidden rounded-2xl border border-border-subtle bg-canvas transition-all hover:border-brand-border hover:shadow-card"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveVideo(video);
                          setShowCaptions(false);
                        }}
                        className="relative block aspect-video w-full overflow-hidden bg-charcoal-brand text-start focus:outline-none"
                      >
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={locale === 'ar' ? video.titleAr : video.titleEn}
                            className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-[1.03]"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-charcoal-brand-mid" />
                        )}
                        <div className="absolute inset-0 flex items-center justify-center bg-charcoal-brand-deep/30 transition-colors group-hover:bg-charcoal-brand-deep/45">
                          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/30 bg-brand text-white shadow-floating transition-transform group-hover:scale-105">
                            <Play className="h-6 w-6 fill-current" aria-hidden="true" />
                          </span>
                        </div>
                        <span className="absolute bottom-3 end-3 rounded-lg bg-charcoal-brand-deep/85 px-2.5 py-1 text-xs font-bold text-white tabular-nums">
                          <bdi dir="ltr">{video.duration}</bdi>
                        </span>
                      </button>

                      <div className="p-4">
                        <h3 className="text-base font-bold text-ink">
                          {locale === 'ar' ? video.titleAr : video.titleEn}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                          {locale === 'ar' ? video.descriptionAr : video.descriptionEn}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </ScrollReveal>
        )}

        {/* Related News Cards */}
        {relatedPosts.length > 0 && (
          <section
            aria-labelledby="related-news-heading"
            data-no-print="true"
            className="mt-12"
          >
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2 id="related-news-heading" className="text-xl font-extrabold text-ink">
                {locale === 'ar' ? 'أخبار وتغطيات ذات صلة' : 'Related News & Updates'}
              </h2>
              <Link
                to={localizePath('/news')}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-deep transition-colors hover:text-ink"
              >
                <span>{dict.sections.viewAllNews}</span>
                <ArrowUpRight className="rtl-flip h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              {relatedPosts.map((rel) => (
                <article
                  key={rel.id}
                  className="flex flex-col rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-brand-border hover:shadow-card"
                >
                  <div className="flex items-center gap-2 text-xs text-ink-muted">
                    <Badge variant="amber">
                      {getCategoryLabel(rel, locale, tCategory)}
                    </Badge>
                    <time dateTime={rel.publishedAt} className="tabular-nums">
                      {formatLocaleDate(rel.publishedAt, locale)}
                    </time>
                  </div>
                  <h3 className="mt-3 line-clamp-2 text-base font-bold text-ink">
                    <Link
                      to={localizePath(`/news/${rel.slug}`)}
                      className="transition-colors hover:text-brand-deep"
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
      </article>

      {/* Accessible Lightbox Modal for Attached Video */}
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
                    ? 'تعذر تضمين الفيديو مباشرة. يمكنك فتحه من الرابط الأصلي أدناه.'
                    : 'Direct embed unavailable. You can watch this video via the verified link below.'}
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
                      ? 'النص المرافق وملخص الحلقة'
                      : 'Captions & Episode Transcript Summary'}
                  </span>
                  {showCaptions ? (
                    <ChevronUp className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  )}
                </button>
                {showCaptions && (
                  <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
                    {locale === 'ar'
                      ? activeVideo.captionsAr || activeVideo.captionsEn
                      : activeVideo.captionsEn || activeVideo.captionsAr}
                  </p>
                )}
              </div>
            )}

            {sanitizeExternalHref(activeVideo.url) && (
              <div className="flex justify-end">
                <a
                  href={sanitizeExternalHref(activeVideo.url) ?? '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-brand-border hover:bg-brand-tint"
                >
                  <span>{dict.labels.openSource}</span>
                  <ExternalLink className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
