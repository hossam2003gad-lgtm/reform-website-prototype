import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Facebook,
  FolderKanban,
  Globe,
  Hash,
  Instagram,
  Link2,
  Linkedin,
  Loader2,
  RefreshCw,
  Send,
  Share2,
  Sparkles,
  Tag,
  Wand2,
  X,
  Youtube,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { usePlatform } from '@/context/PlatformContext';
import { sanitizeMediaUrl } from '@/lib/mediaSanitizer';
import {
  craftSmartEditorialPost,
  detectSocialPlatform,
  extractSocialPostFromUrl,
  normalizeExternalUrl,
  type CraftedSmartPost,
  type EditorialTone,
} from '@/lib/socialPostExtractor';
import type { ContentPlatform, ContentType, ProgramItem } from '@/types/cms';
import { Badge, useToast } from '@/components/ui';

export interface SocialPostImporterCardProps {
  onApplyExtracted: (post: CraftedSmartPost) => void;
  onQuickPublish?: (post: CraftedSmartPost) => void;
  programs?: ProgramItem[];
  autoFillOnExtract?: boolean;
  compact?: boolean;
  initialUrl?: string;
  canQuickPublish?: boolean;
}

type CraftStage = 'idle' | 'extracting' | 'crafting' | 'done';

const EDITORIAL_TONES: ReadonlyArray<{
  id: EditorialTone;
  labelAr: string;
  labelEn: string;
}> = [
  { id: 'institutional', labelAr: 'مؤسسي رسمي', labelEn: 'Institutional' },
  { id: 'newsroom', labelAr: 'إخباري صحفي', labelEn: 'Newsroom' },
  { id: 'social', labelAr: 'سوشال ميديا', labelEn: 'Social Media' },
];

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

function formatContentTypeLabel(type: ContentType, isAr: boolean): string {
  switch (type) {
    case 'social':
      return isAr ? 'منشور سوشال ميديا' : 'Social Post';
    case 'campaign':
      return isAr ? 'حملة / فعالية' : 'Campaign / Event';
    case 'publication':
      return isAr ? 'إصدار / ورقة سياسات' : 'Publication';
    default:
      return isAr ? 'خبر ميداني' : 'Field News';
  }
}

export function SocialPostImporterCard({
  onApplyExtracted,
  onQuickPublish,
  programs: programsProp,
  autoFillOnExtract = true,
  compact = false,
  initialUrl = '',
  canQuickPublish = false,
}: SocialPostImporterCardProps) {
  const { locale, tCategory } = useI18n();
  const isAr = locale === 'ar';
  const { aiSettings, programs: contextPrograms } = usePlatform();
  const toast = useToast();

  const effectivePrograms = programsProp ?? contextPrograms;

  const [urlInput, setUrlInput] = useState(initialUrl);
  const [tone, setTone] = useState<EditorialTone>('institutional');
  const [stage, setStage] = useState<CraftStage>('idle');
  const [rewritingTone, setRewritingTone] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [crafted, setCrafted] = useState<CraftedSmartPost | null>(null);
  const [imageBroken, setImageBroken] = useState(false);
  const [autoFilledNotice, setAutoFilledNotice] = useState(false);

  const activeRequestIdRef = useRef(0);
  const loading = stage === 'extracting' || stage === 'crafting' || rewritingTone;

  const normalizedValidUrl = useMemo(() => normalizeExternalUrl(urlInput), [urlInput]);
  const livePlatform = useMemo(
    () => (normalizedValidUrl ? detectSocialPlatform(normalizedValidUrl.toString()) : null),
    [normalizedValidUrl],
  );

  const runSmartExtraction = async (targetUrl?: string, targetTone?: EditorialTone) => {
    const raw = (targetUrl ?? urlInput).trim();
    const chosenTone = targetTone ?? tone;

    if (!raw) {
      setErrorMessage(
        isAr
          ? 'الصق رابط منشور من فيسبوك أو إنستغرام أو يوتيوب أو reform.ps ليصوغ المحرر الذكي منشوراً متكاملاً.'
          : 'Paste a Facebook, Instagram, LinkedIn, YouTube, X, or reform.ps URL to auto-craft a smart post.',
      );
      return;
    }

    const requestId = ++activeRequestIdRef.current;
    setStage('extracting');
    setErrorMessage(null);
    setImageBroken(false);
    setAutoFilledNotice(false);

    try {
      const result = await extractSocialPostFromUrl(raw, {
        autoTranslateBilingual: true,
        aiSettings,
        locale,
        tone: chosenTone,
        programs: effectivePrograms,
        onProgress: (progressStage) => {
          if (activeRequestIdRef.current !== requestId) return;
          if (progressStage === 'extracting') setStage('extracting');
          else if (progressStage === 'crafting') setStage('crafting');
        },
      });

      if (activeRequestIdRef.current !== requestId) return;

      if (!result.ok) {
        setCrafted(null);
        setStage('idle');
        const msg = isAr
          ? (result.errorAr ?? 'تعذر تحليل الرابط المدخل.')
          : (result.errorEn ?? 'Could not parse the entered URL.');
        setErrorMessage(msg);
        toast.warning(msg);
        return;
      }

      setCrafted(result);
      setStage('done');

      if (autoFillOnExtract) {
        onApplyExtracted(result);
        setAutoFilledNotice(true);
        toast.success(
          isAr
            ? 'تم توليد المنشور الذكي وتعبئة جميع الحقول تلقائياً!'
            : 'Smart post crafted and all fields auto-filled!',
          isAr
            ? result.publishedAt
              ? `تم الحفاظ على التاريخ الأصلي (${result.publishedAt}) وربط التصنيف والبرامج.`
              : 'العنوان، الملخص، النص الكامل (عربي + إنجليزي)، التصنيف، الوسوم والبرامج جاهزة الآن.'
            : result.publishedAt
              ? `Original date preserved (${result.publishedAt}) with category & programs matched.`
              : 'Bilingual title, summary, 3-paragraph body, category, tags & programs are ready.',
        );
      } else {
        toast.success(
          isAr ? 'تمت صياغة المنشور الذكي بنجاح!' : 'Smart editorial post crafted!',
          isAr ? 'راجع المعاينة ثم اضغط تعبئة النموذج أو نشر الآن.' : 'Review below and apply or publish now.',
        );
      }
    } catch {
      if (activeRequestIdRef.current !== requestId) return;
      setStage('idle');
      const fallbackErr = isAr
        ? 'حدث خطأ غير متوقع أثناء صياغة المنشور — يمكنك المحاولة مرة أخرى.'
        : 'Unexpected error while crafting the post — please try again.';
      setErrorMessage(fallbackErr);
      toast.error(fallbackErr);
    }
  };

  const handleRewriteInTone = async (nextTone: EditorialTone) => {
    setTone(nextTone);
    if (!crafted) return;

    const requestId = ++activeRequestIdRef.current;
    setRewritingTone(true);
    setStage('crafting');
    setErrorMessage(null);

    try {
      const recrafted = await craftSmartEditorialPost(crafted.rawSource ?? crafted, {
        tone: nextTone,
        programs: effectivePrograms,
        aiSettings,
        locale,
      });

      if (activeRequestIdRef.current !== requestId) return;

      setCrafted(recrafted);
      setStage('done');

      if (autoFillOnExtract) {
        onApplyExtracted(recrafted);
        setAutoFilledNotice(true);
      }

      const toneMeta = EDITORIAL_TONES.find((t) => t.id === nextTone);
      toast.success(
        isAr
          ? `تمت إعادة صياغة المنشور بأسلوب «${toneMeta?.labelAr ?? ''}» وتحديث الحقول!`
          : `Rewritten in "${toneMeta?.labelEn ?? ''}" tone & updated all fields!`,
      );
    } catch {
      if (activeRequestIdRef.current !== requestId) return;
      setStage('done');
    } finally {
      if (activeRequestIdRef.current === requestId) {
        setRewritingTone(false);
      }
    }
  };

  const handleCycleToneRewrite = () => {
    const idx = EDITORIAL_TONES.findIndex((t) => t.id === tone);
    const next = EDITORIAL_TONES[(idx + 1) % EDITORIAL_TONES.length];
    void handleRewriteInTone(next.id);
  };

  const handlePasteUrl = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').trim();
    if (!pasted) return;
    const parsed = normalizeExternalUrl(pasted);
    if (!parsed) return;
    e.preventDefault();
    setUrlInput(pasted);
    setErrorMessage(null);
    void runSmartExtraction(pasted, tone);
  };

  const handlePickExample = (exampleUrl: string) => {
    setUrlInput(exampleUrl);
    void runSmartExtraction(exampleUrl, tone);
  };

  const handleApply = () => {
    if (!crafted) return;
    onApplyExtracted(crafted);
    setAutoFilledNotice(true);
    toast.success(
      isAr ? 'تم توليد المنشور الذكي وتعبئة جميع الحقول تلقائياً!' : 'All composer fields populated from smart post!',
      crafted.publishedAt
        ? isAr
          ? `تم الحفاظ على التاريخ الأصلي للمنشور: ${crafted.publishedAt}`
          : `Original post date preserved: ${crafted.publishedAt}`
        : undefined,
    );
  };

  const handleQuickPublishClick = () => {
    if (!crafted || !onQuickPublish) return;
    onQuickPublish(crafted);
  };

  const safePreviewImage = useMemo(() => {
    if (!crafted?.imageUrl || imageBroken) return null;
    return sanitizeMediaUrl(crafted.imageUrl, { allowRelative: false });
  }, [crafted?.imageUrl, imageBroken]);

  const matchedPrograms = useMemo(() => {
    if (!crafted?.suggestedProgramIds?.length) return [];
    return crafted.suggestedProgramIds
      .map((pid) => effectivePrograms.find((p) => p.id === pid))
      .filter((p): p is ProgramItem => Boolean(p));
  }, [crafted?.suggestedProgramIds, effectivePrograms]);

  const livePlatformMeta = livePlatform ? getPlatformMeta(livePlatform, isAr) : null;
  const extractedPlatformMeta = crafted ? getPlatformMeta(crafted.platform, isAr) : null;

  const step1Done = stage === 'crafting' || stage === 'done';
  const step2Done = stage === 'done';
  const step3Done = stage === 'done' && autoFilledNotice;

  return (
    <div
      className={`rounded-[1.75rem] border border-amber-brand/35 bg-gradient-to-br from-brand-tint via-surface to-canvas shadow-soft ${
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
                {isAr ? 'المحرر الذكي للمنشورات من الرابط' : 'Smart AI Editorial Post Crafter'}
              </h3>
              <Badge variant="amber" size="sm">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>{isAr ? 'تعبئة ذكية تلقائية' : 'Auto-Craft & Fill'}</span>
              </Badge>
            </div>
            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-secondary">
              {isAr
                ? 'الصق أي رابط (فيسبوك، يوتيوب، إنستغرام، لينكدإن، أو reform.ps) ليقوم النظام فوراً بقراءته وصياغة منشور تحريري متكامل بالعربية والإنجليزية وتعبئة جميع الحقول تلقائياً.'
                : 'Just paste any URL (Facebook, YouTube, Instagram, LinkedIn, or reform.ps) — it instantly reads the source, crafts an original bilingual post, and fills every field automatically.'}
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

      {/* Editorial Tone Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border-subtle bg-surface/85 px-3 py-2">
        <span className="text-[11px] font-extrabold text-ink-secondary">
          {isAr ? 'أسلوب صياغة المنشور:' : 'Editorial Tone:'}
        </span>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={isAr ? 'أسلوب الصياغة' : 'Editorial tone'}>
          {EDITORIAL_TONES.map((opt) => {
            const active = tone === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={loading}
                onClick={() => void handleRewriteInTone(opt.id)}
                className={`rounded-full border px-3 py-1 text-[11px] font-extrabold transition-all disabled:opacity-50 ${
                  active
                    ? 'border-charcoal-brand bg-charcoal-brand text-white shadow-2xs'
                    : 'border-border-subtle bg-canvas text-ink-secondary hover:border-amber-brand/50 hover:text-ink'
                }`}
              >
                {isAr ? opt.labelAr : opt.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* URL Input (Auto-triggers on Paste!) + Smart Craft Button */}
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
            onPaste={handlePasteUrl}
            onChange={(e) => {
              setUrlInput(e.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void runSmartExtraction();
              }
            }}
            aria-label={isAr ? 'رابط المنشور أو المقال (يعمل تلقائياً عند اللصق)' : 'Post URL (auto-crafts on paste)'}
            placeholder={
              isAr
                ? 'الصق الرابط هنا (Ctrl+V) لتوليد المنشور وتعبئة الحقول فوراً...'
                : 'Paste any URL here (Ctrl+V) to auto-craft & fill instantly...'
            }
            className="h-11 w-full rounded-2xl border border-amber-brand/40 bg-surface pe-9 ps-9 text-xs font-medium text-ink shadow-2xs transition-colors placeholder:text-ink-muted/75 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
          {urlInput && !loading && (
            <button
              type="button"
              onClick={() => {
                setUrlInput('');
                setCrafted(null);
                setStage('idle');
                setAutoFilledNotice(false);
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
          onClick={() => void runSmartExtraction()}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-charcoal-brand px-4 text-xs font-extrabold text-white shadow-soft transition-all hover:bg-brand disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>
                {stage === 'extracting'
                  ? isAr
                    ? 'قراءة الرابط...'
                    : 'Reading link...'
                  : isAr
                    ? 'صياغة المنشور...'
                    : 'Crafting post...'}
              </span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-amber-brand-light" aria-hidden="true" />
              <span>{isAr ? 'صياغة وتعبئة ذكية' : 'Smart Craft & Fill'}</span>
            </>
          )}
        </button>
      </div>

      {/* Sleek 3-Step Live Status Pill */}
      {stage !== 'idle' && (
        <div
          aria-live="polite"
          className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-amber-brand/30 bg-surface px-3 py-2 text-[11px] font-bold"
        >
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${
              step1Done
                ? 'bg-olive-brand-soft text-olive-brand-deep'
                : 'bg-brand-soft text-brand-text'
            }`}
          >
            {stage === 'extracting' ? (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            )}
            <span>{isAr ? '1. قراءة الرابط والمحتوى' : '1. Reading Link'}</span>
          </span>

          <span className="text-ink-muted" aria-hidden="true">
            {isAr ? '←' : '→'}
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${
              step2Done
                ? 'bg-olive-brand-soft text-olive-brand-deep'
                : stage === 'crafting'
                  ? 'bg-brand-soft text-brand-text'
                  : 'bg-canvas text-ink-muted'
            }`}
          >
            {stage === 'crafting' ? (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            ) : step2Done ? (
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            ) : null}
            <span>{isAr ? '2. صياغة منشور ذكي بالعربية والإنجليزية' : '2. Crafting AR & EN Post'}</span>
          </span>

          <span className="text-ink-muted" aria-hidden="true">
            {isAr ? '←' : '→'}
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${
              step3Done
                ? 'bg-olive-brand text-white'
                : 'bg-canvas text-ink-muted'
            }`}
          >
            {step3Done && <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
            <span>{isAr ? '3. تعبئة كل الحقول تلقائياً ✓' : '3. All Fields Auto-Filled ✓'}</span>
          </span>
        </div>
      )}

      {/* Quick 1-Click Verified Examples */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-bold text-ink-muted">
          {isAr ? 'جرّب فوراً بنقرة:' : 'Try 1-click:'}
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

      {/* Rich Crafted Post Preview Card */}
      {crafted && (
        <div className="overflow-hidden rounded-[1.35rem] border border-amber-brand/35 bg-surface shadow-xs">
          {/* Partial Scrape Graceful Notice */}
          {crafted.partial && (crafted.warningAr || crafted.warningEn) && (
            <div className="flex items-start gap-2 border-b border-amber-brand/25 bg-brand-soft/80 px-3.5 py-2 text-[11px] leading-relaxed text-brand-text">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-deep" aria-hidden="true" />
              <span>{isAr ? crafted.warningAr : crafted.warningEn}</span>
            </div>
          )}

          <div className={`grid gap-3.5 p-3.5 ${safePreviewImage ? 'sm:grid-cols-12' : 'grid-cols-1'}`}>
            {/* Thumbnail Preview */}
            {safePreviewImage && (
              <div className="sm:col-span-4">
                <div className="relative overflow-hidden rounded-xl border border-border-subtle bg-canvas">
                  <img
                    src={safePreviewImage}
                    alt={crafted.titleAr || crafted.titleEn || crafted.title}
                    onError={() => setImageBroken(true)}
                    className="aspect-video w-full object-cover sm:aspect-[4/3]"
                  />
                  {crafted.videoUrl && (
                    <span className="absolute bottom-1.5 start-1.5 inline-flex items-center gap-1 rounded-full bg-charcoal-brand/85 px-2 py-0.5 text-[10px] font-bold text-white">
                      <Youtube className="h-3 w-3 text-red-400" aria-hidden="true" />
                      <span>{isAr ? 'فيديو مربوط' : 'Linked Video'}</span>
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Crafted Editorial Metadata & Bilingual Preview */}
            <div className={`min-w-0 space-y-2 ${safePreviewImage ? 'sm:col-span-8' : ''}`}>
              {/* Engine, Platform, Type, Category & Original Date Badges */}
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant={crafted.craftedBy === 'ai-editorial' ? 'olive' : 'amber'} size="sm">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {crafted.craftedBy === 'ai-editorial'
                      ? isAr
                        ? 'صياغة ذكية بالذكاء الاصطناعي'
                        : 'AI Editorial Crafted'
                      : isAr
                        ? 'محرر ريفورم الذكي'
                        : 'REFORM Smart Editor'}
                  </span>
                </Badge>

                {extractedPlatformMeta && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${extractedPlatformMeta.badgeClass}`}
                  >
                    <PlatformIcon platform={crafted.platform} className="h-3 w-3" />
                    <span>{extractedPlatformMeta.label}</span>
                  </span>
                )}

                <span className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-canvas px-2 py-0.5 text-[10px] font-bold text-ink-secondary">
                  <Tag className="h-2.5 w-2.5 text-brand-deep" aria-hidden="true" />
                  <span>{formatContentTypeLabel(crafted.suggestedType, isAr)}</span>
                  <span>•</span>
                  <span>{tCategory(crafted.suggestedCategory)}</span>
                </span>

                {crafted.publishedAt && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-olive-brand-border bg-olive-brand-soft px-2 py-0.5 text-[10px] font-extrabold text-olive-brand-deep">
                    <Calendar className="h-3 w-3" aria-hidden="true" />
                    <bdi dir="ltr">{crafted.publishedAt}</bdi>
                  </span>
                )}
              </div>

              {/* Crafted Bilingual Titles */}
              <div className="space-y-1">
                {crafted.titleAr && (
                  <p dir="rtl" className="text-xs font-extrabold leading-snug text-ink sm:text-sm">
                    <span className="me-1.5 inline-block rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-bold text-brand-text">
                      AR
                    </span>
                    {crafted.titleAr}
                  </p>
                )}
                {crafted.titleEn && (
                  <p dir="ltr" className="text-xs font-bold leading-snug text-ink-secondary">
                    <span className="me-1.5 inline-block rounded bg-canvas px-1.5 py-0.5 text-[10px] font-bold text-ink-muted">
                      EN
                    </span>
                    {crafted.titleEn}
                  </p>
                )}
              </div>

              {/* Crafted Executive Summary */}
              {(crafted.summaryAr || crafted.summaryEn) && (
                <p className="line-clamp-3 text-[11px] leading-relaxed text-ink-secondary">
                  {isAr ? crafted.summaryAr : crafted.summaryEn}
                </p>
              )}

              {/* Auto-Matched REFORM Programmes */}
              {matchedPrograms.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-ink-muted">
                    <FolderKanban className="h-3 w-3 text-olive-brand" aria-hidden="true" />
                    <span>{isAr ? 'البرامج المرتبطة تلقائياً:' : 'Matched Programmes:'}</span>
                  </span>
                  {matchedPrograms.map((prog) => (
                    <span
                      key={prog.id}
                      className="inline-flex max-w-[230px] items-center truncate rounded-full border border-olive-brand-border bg-olive-brand-soft/75 px-2 py-0.5 text-[10px] font-bold text-olive-brand-deep"
                    >
                      {isAr ? prog.titleAr : prog.titleEn}
                    </span>
                  ))}
                </div>
              )}

              {/* Editorial Highlights (when non-compact or concise list) */}
              {!compact &&
                (isAr ? crafted.editorialHighlightsAr : crafted.editorialHighlightsEn).length > 0 && (
                  <ul className="space-y-0.5 rounded-xl bg-canvas/80 px-2.5 py-2 text-[11px] text-ink-secondary">
                    {(isAr ? crafted.editorialHighlightsAr : crafted.editorialHighlightsEn)
                      .slice(0, 3)
                      .map((point, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                          <span>{point}</span>
                        </li>
                      ))}
                  </ul>
                )}

              {/* Author + Canonical Link */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted">
                <span className="font-semibold text-ink-secondary">
                  {isAr ? crafted.suggestedAuthorAr : crafted.suggestedAuthorEn}
                </span>
                <a
                  href={crafted.canonicalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex max-w-full items-center gap-1 font-mono text-[10px] text-brand-deep hover:underline"
                >
                  <bdi dir="ltr" className="max-w-[220px] truncate sm:max-w-[300px]">
                    {crafted.canonicalUrl}
                  </bdi>
                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>
              </div>

              {/* Smart Hashtags */}
              {crafted.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                  {crafted.tags.slice(0, 6).map((tag) => (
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
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setCrafted(null);
                  setStage('idle');
                  setAutoFilledNotice(false);
                }}
                className="text-[11px] font-bold text-ink-muted hover:text-ink"
              >
                {isAr ? 'إغلاق المعاينة' : 'Dismiss'}
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={handleCycleToneRewrite}
                className="inline-flex items-center gap-1 text-[11px] font-extrabold text-brand-deep hover:underline disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${rewritingTone ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{isAr ? 'إعادة صياغة بأسلوب آخر' : 'Rewrite Tone'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleApply}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-brand-border bg-brand-soft px-3 text-xs font-extrabold text-brand-text transition-colors hover:bg-brand hover:text-white"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {autoFilledNotice
                    ? isAr
                      ? 'إعادة تعبئة الحقول'
                      : 'Re-Apply Fields'
                    : isAr
                      ? 'تعبئة كل الحقول تلقائياً'
                      : 'Fill All Fields'}
                </span>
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
                        ? 'نشر المنشور الآن'
                        : 'Publish Now'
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
