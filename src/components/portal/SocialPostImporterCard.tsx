import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Facebook,
  Globe,
  Hash,
  Instagram,
  Languages,
  Link2,
  Linkedin,
  Loader2,
  Send,
  Share2,
  Sparkles,
  Wand2,
  X,
  Youtube,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { usePlatform } from '@/context/PlatformContext';
import { sanitizeMediaUrl } from '@/lib/mediaSanitizer';
import {
  detectSocialPlatform,
  extractSocialPostFromUrl,
  normalizeExternalUrl,
  type ExtractedSocialPost,
  type ExtractionMethod,
} from '@/lib/socialPostExtractor';
import type { ContentPlatform } from '@/types/cms';
import { Badge, useToast } from '@/components/ui';

export interface SocialPostImporterCardProps {
  onApplyExtracted: (post: ExtractedSocialPost) => void;
  onQuickPublish?: (post: ExtractedSocialPost) => void;
  compact?: boolean;
  initialUrl?: string;
  canQuickPublish?: boolean;
}

const VERIFIED_EXAMPLE_LINKS: ReadonlyArray<{
  id: string;
  platform: ContentPlatform;
  labelAr: string;
  labelEn: string;
  url: string;
}> = [
  {
    id: 'reform-news',
    platform: 'website',
    labelAr: 'مقال رسمي من reform.ps',
    labelEn: 'Verified reform.ps Article',
    url: 'https://reform.ps/news/national-conference-on-advancing-inclusive-local-governance-opens-for-central-west-bank-municipalities',
  },
  {
    id: 'reform-youtube',
    platform: 'youtube',
    labelAr: 'فيديو يوتيوب رسمي لـ REFORM',
    labelEn: 'REFORM Official YouTube',
    url: 'https://www.youtube.com/watch?v=W-4dY7CdZn0',
  },
  {
    id: 'reform-facebook',
    platform: 'facebook',
    labelAr: 'صفحة REFORM على فيسبوك',
    labelEn: 'REFORM Facebook Page',
    url: 'https://www.facebook.com/REFORM.Association',
  },
];

function PlatformIcon({
  platform,
  className = 'h-3.5 w-3.5',
}: {
  platform: ContentPlatform;
  className?: string;
}) {
  switch (platform) {
    case 'facebook':
      return <Facebook className={className} aria-hidden="true" />;
    case 'instagram':
      return <Instagram className={className} aria-hidden="true" />;
    case 'linkedin':
      return <Linkedin className={className} aria-hidden="true" />;
    case 'youtube':
      return <Youtube className={className} aria-hidden="true" />;
    case 'x':
    case 'tiktok':
      return <Share2 className={className} aria-hidden="true" />;
    default:
      return <Globe className={className} aria-hidden="true" />;
  }
}

function getPlatformMeta(platform: ContentPlatform, isAr: boolean): {
  label: string;
  badgeClass: string;
} {
  switch (platform) {
    case 'facebook':
      return {
        label: isAr ? 'فيسبوك' : 'Facebook',
        badgeClass: 'border-blue-200 bg-blue-50 text-blue-800',
      };
    case 'instagram':
      return {
        label: isAr ? 'إنستغرام' : 'Instagram',
        badgeClass: 'border-pink-200 bg-pink-50 text-pink-800',
      };
    case 'linkedin':
      return {
        label: isAr ? 'لينكدإن' : 'LinkedIn',
        badgeClass: 'border-sky-200 bg-sky-50 text-sky-800',
      };
    case 'youtube':
      return {
        label: isAr ? 'يوتيوب' : 'YouTube',
        badgeClass: 'border-red-200 bg-red-50 text-red-800',
      };
    case 'x':
      return {
        label: isAr ? 'منصة X' : 'X / Twitter',
        badgeClass: 'border-charcoal-brand/20 bg-charcoal-brand-soft text-charcoal-brand',
      };
    case 'tiktok':
      return {
        label: isAr ? 'تيك توك' : 'TikTok',
        badgeClass: 'border-charcoal-brand/20 bg-charcoal-brand-soft text-charcoal-brand',
      };
    default:
      return {
        label: isAr ? 'موقع إلكتروني / reform.ps' : 'Website / reform.ps',
        badgeClass: 'border-olive-brand-border bg-olive-brand-soft text-olive-brand-deep',
      };
  }
}

function formatMethodLabel(method: ExtractionMethod, isAr: boolean): string {
  switch (method) {
    case 'youtube-oembed':
      return isAr ? 'YouTube oEmbed الرسمي' : 'Official YouTube oEmbed';
    case 'oembed':
    case 'browser-oembed':
      return isAr ? 'استخراج oEmbed مباشر' : 'Direct oEmbed';
    case 'html-metadata':
      return isAr ? 'تحليل OpenGraph والمقال' : 'OpenGraph & Article Extractor';
    case 'microlink-fallback':
    case 'browser-microlink':
      return isAr ? 'جسر البيانات الوصفية' : 'Metadata Bridge';
    default:
      return isAr ? 'تحليل ذكي للرابط' : 'Smart Link Parser';
  }
}

export function SocialPostImporterCard({
  onApplyExtracted,
  onQuickPublish,
  compact = false,
  initialUrl = '',
  canQuickPublish = false,
}: SocialPostImporterCardProps) {
  const { locale } = useI18n();
  const isAr = locale === 'ar';
  const { aiSettings } = usePlatform();
  const toast = useToast();

  const [urlInput, setUrlInput] = useState(initialUrl);
  const [autoTranslate, setAutoTranslate] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<ExtractedSocialPost | null>(null);
  const [imageBroken, setImageBroken] = useState(false);

  const normalizedValidUrl = useMemo(() => normalizeExternalUrl(urlInput), [urlInput]);
  const livePlatform = useMemo(
    () => (normalizedValidUrl ? detectSocialPlatform(normalizedValidUrl.toString()) : null),
    [normalizedValidUrl],
  );

  const runExtraction = async (targetUrl?: string) => {
    const raw = (targetUrl ?? urlInput).trim();
    if (!raw) {
      setErrorMessage(
        isAr
          ? 'الصق رابط منشور من فيسبوك أو إنستغرام أو يوتيوب أو reform.ps أولاً.'
          : 'Paste a Facebook, Instagram, LinkedIn, YouTube, X, or reform.ps URL first.',
      );
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    setImageBroken(false);

    try {
      const result = await extractSocialPostFromUrl(raw, {
        autoTranslateBilingual: autoTranslate,
        aiSettings,
        locale,
      });

      if (!result.ok) {
        setExtracted(null);
        const msg = isAr
          ? (result.errorAr ?? 'تعذر تحليل الرابط المدخل.')
          : (result.errorEn ?? 'Could not parse the entered URL.');
        setErrorMessage(msg);
        toast.warning(msg);
        return;
      }

      setExtracted(result);
      if (result.partial) {
        toast.info(
          isAr ? 'تم جلب بيانات الرابط جزئياً' : 'Link metadata partially fetched',
          isAr ? (result.warningAr ?? undefined) : (result.warningEn ?? undefined),
        );
      } else {
        toast.success(
          isAr ? 'تم جلب المنشور بنجاح!' : 'Post fetched successfully!',
          isAr
            ? result.autoTranslated
              ? 'تم استخراج المحتوى وتجهيز النسختين العربية والإنجليزية تلقائياً.'
              : 'راجع المعاينة أدناه ثم اضغط «تعبئة النموذج تلقائياً».'
            : result.autoTranslated
              ? 'Content extracted with automatic bilingual Arabic & English fill.'
              : 'Review the preview below and click Apply to Composer.',
        );
      }
    } catch {
      const fallbackErr = isAr
        ? 'حدث خطأ غير متوقع أثناء جلب المنشور — يمكنك المحاولة مرة أخرى.'
        : 'Unexpected error while fetching the post — please try again.';
      setErrorMessage(fallbackErr);
      toast.error(fallbackErr);
    } finally {
      setLoading(false);
    }
  };

  const handlePickExample = (exampleUrl: string) => {
    setUrlInput(exampleUrl);
    void runExtraction(exampleUrl);
  };

  const handleApply = () => {
    if (!extracted) return;
    onApplyExtracted(extracted);
    toast.success(
      isAr ? 'تمت تعبئة النموذج تلقائياً من الرابط!' : 'Composer auto-filled from link!',
      extracted.publishedAt
        ? isAr
          ? `تم الحفاظ على التاريخ الأصلي للمنشور: ${extracted.publishedAt}`
          : `Original post date preserved: ${extracted.publishedAt}`
        : undefined,
    );
  };

  const handleQuickPublishClick = () => {
    if (!extracted || !onQuickPublish) return;
    onQuickPublish(extracted);
  };

  const safePreviewImage = useMemo(() => {
    if (!extracted?.imageUrl || imageBroken) return null;
    return sanitizeMediaUrl(extracted.imageUrl, { allowRelative: false });
  }, [extracted?.imageUrl, imageBroken]);

  const livePlatformMeta = livePlatform ? getPlatformMeta(livePlatform, isAr) : null;
  const extractedPlatformMeta = extracted ? getPlatformMeta(extracted.platform, isAr) : null;

  return (
    <div
      className={`rounded-[1.75rem] border border-amber-brand/30 bg-gradient-to-br from-brand-tint via-surface to-canvas shadow-soft ${
        compact ? 'space-y-3 p-3.5 sm:p-4' : 'space-y-4 p-4 sm:p-5'
      }`}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            className={`inline-flex shrink-0 items-center justify-center rounded-2xl bg-brand text-white shadow-gold-glow ${
              compact ? 'h-9 w-9' : 'h-10 w-10'
            }`}
          >
            <Wand2 className={compact ? 'h-4 w-4' : 'h-5 w-5'} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className={`font-extrabold text-ink ${compact ? 'text-xs sm:text-sm' : 'text-sm'}`}>
                {isAr ? 'جلب منشور تلقائياً من رابط' : 'Smart Social & Web Post Importer'}
              </h3>
              <Badge variant="amber" size="sm">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>{isAr ? 'ذكي' : 'Auto-Fetch'}</span>
              </Badge>
            </div>
            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-secondary">
              {isAr
                ? 'الصق رابط منشور من فيسبوك، إنستغرام، لينكدإن، يوتيوب، إكس، تيك توك أو موقع reform.ps لجلب العنوان والصورة والملخص والتاريخ تلقائياً.'
                : 'Paste any Facebook, Instagram, LinkedIn, YouTube, X, TikTok, or reform.ps URL to extract headline, cover image, summary & original date.'}
            </p>
          </div>
        </div>

        {/* Live Platform Detection Badge */}
        {livePlatform && livePlatformMeta && (
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${livePlatformMeta.badgeClass}`}
          >
            <PlatformIcon platform={livePlatform} className="h-3.5 w-3.5" />
            <span>{livePlatformMeta.label}</span>
          </span>
        )}
      </div>

      {/* URL Input + Fetch Button */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
        <div className="relative flex-1">
          <Link2
            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-deep"
            aria-hidden="true"
          />
          <input
            type="url"
            dir="ltr"
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void runExtraction();
              }
            }}
            aria-label={isAr ? 'رابط المنشور أو المقال' : 'Social or article post URL'}
            placeholder="https://reform.ps/news/... | https://youtube.com/watch?v=... | https://facebook.com/..."
            className="h-11 w-full rounded-2xl border border-amber-brand/35 bg-surface pe-9 ps-9 text-xs font-medium text-ink shadow-2xs transition-colors placeholder:text-ink-muted/75 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
          {urlInput && !loading && (
            <button
              type="button"
              onClick={() => {
                setUrlInput('');
                setExtracted(null);
                setErrorMessage(null);
              }}
              aria-label={isAr ? 'مسح الرابط' : 'Clear URL'}
              className="absolute end-2.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-canvas hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={loading || !urlInput.trim()}
          onClick={() => void runExtraction()}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-charcoal-brand px-4 text-xs font-extrabold text-white shadow-soft transition-all hover:bg-brand disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>{isAr ? 'جاري الجلب...' : 'Fetching...'}</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-amber-brand-light" aria-hidden="true" />
              <span>{isAr ? 'جلب المنشور' : 'Fetch Post'}</span>
            </>
          )}
        </button>
      </div>

      {/* Quick 1-Click Verified Examples + Bilingual Translation Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-ink-muted">
            {isAr ? 'جرّب فوراً:' : 'Try 1-click:'}
          </span>
          {VERIFIED_EXAMPLE_LINKS.map((example) => (
            <button
              key={example.id}
              type="button"
              disabled={loading}
              onClick={() => handlePickExample(example.url)}
              className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface px-2.5 py-1 text-[11px] font-bold text-ink-secondary transition-colors hover:border-amber-brand/50 hover:bg-brand-soft hover:text-brand-text disabled:opacity-50"
            >
              <PlatformIcon platform={example.platform} className="h-3 w-3 text-brand-deep" />
              <span>{isAr ? example.labelAr : example.labelEn}</span>
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border-subtle bg-surface px-3 py-1 text-[11px] font-bold text-ink">
          <input
            type="checkbox"
            checked={autoTranslate}
            onChange={(e) => setAutoTranslate(e.target.checked)}
            className="h-3.5 w-3.5 rounded accent-brand"
          />
          <Languages className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
          <span>
            {isAr ? 'ترجمة تلقائية للغتين (عربي ↔ إنجليزي)' : 'Auto-fill Both Languages (AR ↔ EN)'}
          </span>
        </label>
      </div>

      {/* Inline Validation Error */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Rich Fetched Preview Card */}
      {extracted && (
        <div className="overflow-hidden rounded-[1.35rem] border border-amber-brand/35 bg-surface shadow-xs">
          {/* Partial Scrape Graceful Notice */}
          {extracted.partial && (extracted.warningAr || extracted.warningEn) && (
            <div className="flex items-start gap-2 border-b border-amber-brand/25 bg-brand-soft/80 px-3.5 py-2.5 text-[11px] leading-relaxed text-brand-text">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" aria-hidden="true" />
              <span>{isAr ? extracted.warningAr : extracted.warningEn}</span>
            </div>
          )}

          <div className={`grid gap-3.5 p-3.5 ${safePreviewImage ? 'sm:grid-cols-12' : 'grid-cols-1'}`}>
            {/* Thumbnail Preview */}
            {safePreviewImage && (
              <div className="sm:col-span-4">
                <div className="relative overflow-hidden rounded-xl border border-border-subtle bg-canvas">
                  <img
                    src={safePreviewImage}
                    alt={extracted.titleAr || extracted.titleEn || extracted.title}
                    onError={() => setImageBroken(true)}
                    className="aspect-video w-full object-cover sm:aspect-[4/3]"
                  />
                  {extracted.videoUrl && (
                    <span className="absolute bottom-1.5 start-1.5 inline-flex items-center gap-1 rounded-full bg-charcoal-brand/85 px-2 py-0.5 text-[10px] font-bold text-white">
                      <Youtube className="h-3 w-3 text-red-400" aria-hidden="true" />
                      <span>{isAr ? 'فيديو' : 'Video'}</span>
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Metadata & Bilingual Preview */}
            <div className={`min-w-0 space-y-2 ${safePreviewImage ? 'sm:col-span-8' : ''}`}>
              {/* Badges Row */}
              <div className="flex flex-wrap items-center gap-1.5">
                {extractedPlatformMeta && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${extractedPlatformMeta.badgeClass}`}
                  >
                    <PlatformIcon platform={extracted.platform} className="h-3 w-3" />
                    <span>{extractedPlatformMeta.label}</span>
                  </span>
                )}
                <Badge variant="neutral" size="sm">
                  {formatMethodLabel(extracted.extractionMethod, isAr)}
                </Badge>
                {extracted.autoTranslated && (
                  <Badge variant="olive" size="sm">
                    <Languages className="h-3 w-3" aria-hidden="true" />
                    <span>{isAr ? 'ثنائي اللغة تلقائياً' : 'Auto AR+EN'}</span>
                  </Badge>
                )}
                {extracted.publishedAt && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-olive-brand-border bg-olive-brand-soft px-2 py-0.5 text-[10px] font-extrabold text-olive-brand-deep">
                    <Calendar className="h-3 w-3" aria-hidden="true" />
                    <bdi dir="ltr">{extracted.publishedAt}</bdi>
                  </span>
                )}
              </div>

              {/* Extracted Arabic & English Titles */}
              <div className="space-y-1">
                {extracted.titleAr && (
                  <p dir="rtl" className="text-xs font-extrabold leading-snug text-ink sm:text-sm">
                    <span className="me-1.5 inline-block rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-bold text-brand-text">
                      AR
                    </span>
                    {extracted.titleAr}
                  </p>
                )}
                {extracted.titleEn && (
                  <p dir="ltr" className="text-xs font-bold leading-snug text-ink-secondary">
                    <span className="me-1.5 inline-block rounded bg-canvas px-1.5 py-0.5 text-[10px] font-bold text-ink-muted">
                      EN
                    </span>
                    {extracted.titleEn}
                  </p>
                )}
              </div>

              {/* Summary Preview */}
              {(extracted.summaryAr || extracted.summaryEn || extracted.summary) && (
                <p className="line-clamp-3 text-[11px] leading-relaxed text-ink-secondary">
                  {(isAr ? extracted.summaryAr : extracted.summaryEn) ||
                    extracted.summaryAr ||
                    extracted.summaryEn ||
                    extracted.summary}
                </p>
              )}

              {/* Author + Canonical Link */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted">
                {extracted.author && (
                  <span className="font-semibold text-ink-secondary">{extracted.author}</span>
                )}
                <a
                  href={extracted.canonicalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex max-w-full items-center gap-1 font-mono text-[10px] text-brand-deep hover:underline"
                >
                  <bdi dir="ltr" className="truncate max-w-[220px] sm:max-w-[300px]">
                    {extracted.canonicalUrl}
                  </bdi>
                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>
              </div>

              {/* Hashtags */}
              {extracted.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                  {extracted.tags.slice(0, 6).map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-0.5 rounded-full bg-canvas px-2 py-0.5 text-[10px] font-semibold text-ink-secondary"
                    >
                      <Hash className="h-2.5 w-2.5 text-brand-deep" aria-hidden="true" />
                      <span>{tag}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-canvas/70 px-3.5 py-2.5">
            <button
              type="button"
              onClick={() => setExtracted(null)}
              className="text-[11px] font-bold text-ink-muted hover:text-ink"
            >
              {isAr ? 'إغلاق المعاينة' : 'Dismiss Preview'}
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleApply}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-brand px-3.5 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-brand-deep"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAr ? 'تعبئة النموذج تلقائياً' : 'Apply to Composer'}</span>
              </button>

              {onQuickPublish && (
                <button
                  type="button"
                  onClick={handleQuickPublishClick}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-olive-brand px-3.5 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-olive-brand-deep"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {canQuickPublish
                      ? isAr
                        ? 'نشر فوري'
                        : 'Quick Publish'
                      : isAr
                        ? 'إرسال فوري للمراجعة'
                        : 'Quick Submit'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
