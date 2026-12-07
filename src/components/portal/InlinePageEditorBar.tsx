import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Eye,
  LayoutDashboard,
  Megaphone,
  Minimize2,
  Maximize2,
  Pencil,
  PlusCircle,
  Send,
  Sparkles,
} from 'lucide-react';
import { Badge, Modal, useToast } from '@/components/ui';
import { usePlatform } from '@/context/PlatformContext';
import { useI18n } from '@/i18n/I18nContext';
import type {
  AnnouncementTickerConfig,
  ContentPlatform,
  ContentType,
  SocialLinkReference,
} from '@/types/cms';
import { SocialPostImporterCard } from '@/components/portal/SocialPostImporterCard';
import type { CraftedSmartPost } from '@/lib/socialPostExtractor';

export interface InlineEditButtonProps {
  labelAr: string;
  labelEn: string;
  onClick: () => void;
  className?: string;
}

/**
 * Friendly golden pill pencil button rendered inline next to editable sections
 * ONLY when Direct Visual Edit Mode (`inlineEditMode`) is active for authorized staff.
 */
export function InlineEditButton({
  labelAr,
  labelEn,
  onClick,
  className = '',
}: InlineEditButtonProps) {
  const { locale } = useI18n();
  const { currentUser, inlineEditMode, hasAnyCapability } = usePlatform();

  if (!currentUser || !inlineEditMode || !hasAnyCapability(['cms.pages', 'publishing.edit'])) {
    return null;
  }

  const label = locale === 'ar' ? labelAr : labelEn;

  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClick();
      }}
      data-no-print="true"
      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft/95 px-3 py-1 text-xs font-bold text-brand-text shadow-soft backdrop-blur-xs transition-all hover:-translate-y-0.5 hover:bg-brand hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${className}`}
      title={label}
    >
      <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

/**
 * Floating frosted pill toolbar for non-technical staff browsing the public website.
 * Allows 1-click Direct Visual Edit Mode toggle, quick announcement banner editing,
 * zero-jargon Quick Publish News post modal, and direct return to the Portal Dashboard.
 */
export function InlinePageEditorBar() {
  const { locale, dict, localizePath } = useI18n();
  const {
    currentUser,
    siteSettings,
    programs,
    videos,
    inlineEditMode,
    setInlineEditMode,
    hasCapability,
    hasAnyCapability,
    updateSiteSettings,
    createPost,
    createVideo,
  } = usePlatform();
  const toast = useToast();

  const [collapsed, setCollapsed] = useState(false);
  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [quickPostOpen, setQuickPostOpen] = useState(false);

  // Announcement banner draft state
  const [tickerEnabled, setTickerEnabled] = useState(siteSettings.ticker.enabled);
  const [tickerTone, setTickerTone] = useState<AnnouncementTickerConfig['tone']>(
    siteSettings.ticker.tone,
  );
  const [tickerMessageAr, setTickerMessageAr] = useState(siteSettings.ticker.messageAr);
  const [tickerMessageEn, setTickerMessageEn] = useState(siteSettings.ticker.messageEn);
  const [tickerCtaLabelAr, setTickerCtaLabelAr] = useState(siteSettings.ticker.ctaLabelAr ?? '');
  const [tickerCtaLabelEn, setTickerCtaLabelEn] = useState(siteSettings.ticker.ctaLabelEn ?? '');
  const [tickerCtaPath, setTickerCtaPath] = useState(siteSettings.ticker.ctaPath ?? '');

  // Quick publish news draft state
  const [postType, setPostType] = useState<ContentType>('news');
  const [postCategory, setPostCategory] = useState('news');
  const [postPlatform, setPostPlatform] = useState<ContentPlatform>('website');
  const [postTitleAr, setPostTitleAr] = useState('');
  const [postTitleEn, setPostTitleEn] = useState('');
  const [postSummaryAr, setPostSummaryAr] = useState('');
  const [postSummaryEn, setPostSummaryEn] = useState('');
  const [postBodyAr, setPostBodyAr] = useState('');
  const [postBodyEn, setPostBodyEn] = useState('');
  const [postAuthorAr, setPostAuthorAr] = useState('');
  const [postAuthorEn, setPostAuthorEn] = useState('');
  const [postImageUrl, setPostImageUrl] = useState('');
  const [postSourceUrl, setPostSourceUrl] = useState('');
  const [postSocialLinks, setPostSocialLinks] = useState<SocialLinkReference[]>([]);
  const [postTags, setPostTags] = useState<string[]>([]);
  const [postProgramIds, setPostProgramIds] = useState<string[]>([]);
  const [postVideoId, setPostVideoId] = useState('');
  const [postPublishedAt, setPostPublishedAt] = useState('');

  useEffect(() => {
    if (!bannerModalOpen) return;
    setTickerEnabled(siteSettings.ticker.enabled);
    setTickerTone(siteSettings.ticker.tone);
    setTickerMessageAr(siteSettings.ticker.messageAr);
    setTickerMessageEn(siteSettings.ticker.messageEn);
    setTickerCtaLabelAr(siteSettings.ticker.ctaLabelAr ?? '');
    setTickerCtaLabelEn(siteSettings.ticker.ctaLabelEn ?? '');
    setTickerCtaPath(siteSettings.ticker.ctaPath ?? '');
  }, [bannerModalOpen, siteSettings.ticker]);

  const canUseBar =
    Boolean(currentUser) && hasAnyCapability(['cms.pages', 'publishing.edit']);

  if (!canUseBar) {
    return null;
  }

  const canEditBanner = hasCapability('settings.manage');
  const canQuickPublish = hasCapability('publishing.create');
  const canDirectPublish = hasCapability('publishing.approve');
  const canManageVideos = hasCapability('media.manage');
  const isAr = locale === 'ar';

  const handleToggleEditMode = () => {
    const next = !inlineEditMode;
    setInlineEditMode(next);
    toast.info(
      next
        ? isAr
          ? 'تم تفعيل وضع التعديل المباشر — انقر على أي زر تعديل ذهبي لتحديث المحتوى فوراً.'
          : 'Direct Visual Edit Mode enabled — click any golden Edit pill to update sections live.'
        : isAr
          ? 'تم إيقاف وضع التعديل المباشر والعودة لوضع المعاينة.'
          : 'Direct Visual Edit Mode paused — viewing public preview.',
    );
  };

  const handleSaveBanner = (event: React.FormEvent) => {
    event.preventDefault();
    const res = updateSiteSettings({
      ticker: {
        enabled: tickerEnabled,
        tone: tickerTone,
        messageAr: tickerMessageAr.trim(),
        messageEn: tickerMessageEn.trim(),
        ctaLabelAr: tickerCtaLabelAr.trim() || undefined,
        ctaLabelEn: tickerCtaLabelEn.trim() || undefined,
        ctaPath: tickerCtaPath.trim() || undefined,
      },
    });
    if (res.ok) {
      setBannerModalOpen(false);
      toast.success(
        isAr ? 'تم تحديث شريط الإعلانات بنجاح.' : 'Announcement banner updated successfully.',
      );
    } else {
      toast.error(
        isAr
          ? (res.errorAr ?? 'تعذر تحديث شريط الإعلانات.')
          : (res.errorEn ?? 'Could not update the announcement banner.'),
      );
    }
  };

  const resetQuickPostDraft = () => {
    setPostType('news');
    setPostCategory('news');
    setPostPlatform('website');
    setPostTitleAr('');
    setPostTitleEn('');
    setPostSummaryAr('');
    setPostSummaryEn('');
    setPostBodyAr('');
    setPostBodyEn('');
    setPostAuthorAr('');
    setPostAuthorEn('');
    setPostImageUrl('');
    setPostSourceUrl('');
    setPostSocialLinks([]);
    setPostTags([]);
    setPostProgramIds([]);
    setPostVideoId('');
    setPostPublishedAt('');
  };

  const resolveOrCreateVideoFromCrafted = (extracted: CraftedSmartPost): string | undefined => {
    if (!extracted.videoUrl) return undefined;
    const existing = videos.find(
      (v) =>
        v.url === extracted.videoUrl ||
        (extracted.embedUrl && v.embedUrl === extracted.embedUrl),
    );
    if (existing) return existing.id;
    if (!canManageVideos) return undefined;

    const vidRes = createVideo({
      titleAr: extracted.titleAr || extracted.titleEn || extracted.title || 'فيديو REFORM',
      titleEn: extracted.titleEn || extracted.titleAr || extracted.title || 'REFORM Video',
      descriptionAr:
        extracted.summaryAr ||
        extracted.summaryEn ||
        extracted.titleAr ||
        'فيديو مستورد من الرابط',
      descriptionEn:
        extracted.summaryEn ||
        extracted.summaryAr ||
        extracted.titleEn ||
        'Imported video from link',
      category: 'documentary',
      url: extracted.videoUrl,
      sourceType: extracted.platform === 'youtube' ? 'youtube' : 'vimeo',
      posterUrl: extracted.imageUrl ?? undefined,
      placements: { mediaCenter: true },
    });
    return vidRes.ok ? vidRes.data?.id : undefined;
  };

  const handleApplyExtractedQuickPost = (extracted: CraftedSmartPost) => {
    const linkedVideoId = resolveOrCreateVideoFromCrafted(extracted);
    const nextSourceUrl = extracted.canonicalUrl || extracted.url;
    setPostType(extracted.suggestedType);
    setPostCategory(extracted.suggestedCategory || 'news');
    setPostPlatform(extracted.platform);
    setPostTitleAr(extracted.titleAr || extracted.titleEn);
    setPostTitleEn(extracted.titleEn || extracted.titleAr);
    setPostSummaryAr(extracted.summaryAr || extracted.summaryEn);
    setPostSummaryEn(extracted.summaryEn || extracted.summaryAr);
    setPostBodyAr(extracted.bodyAr || extracted.summaryAr || extracted.bodyEn);
    setPostBodyEn(extracted.bodyEn || extracted.summaryEn || extracted.bodyAr);
    setPostAuthorAr(extracted.suggestedAuthorAr || extracted.author || '');
    setPostAuthorEn(extracted.suggestedAuthorEn || extracted.author || '');
    if (extracted.imageUrl) setPostImageUrl(extracted.imageUrl);
    setPostSourceUrl(nextSourceUrl);
    setPostSocialLinks(
      extracted.platform !== 'website'
        ? [{ platform: extracted.platform, url: nextSourceUrl }]
        : [],
    );
    setPostTags(extracted.tags);
    setPostProgramIds(extracted.suggestedProgramIds);
    if (linkedVideoId) setPostVideoId(linkedVideoId);
    if (extracted.publishedAt) setPostPublishedAt(extracted.publishedAt);
  };

  const handleQuickPublishExtracted = (extracted: CraftedSmartPost) => {
    const cleanTitleAr = extracted.titleAr.trim() || extracted.titleEn.trim() || extracted.title.trim();
    const cleanTitleEn = extracted.titleEn.trim() || extracted.titleAr.trim() || extracted.title.trim();
    if (!cleanTitleAr) {
      toast.warning(
        isAr
          ? 'اضغط «تعبئة النموذج» واكتب عنوان الخبر أولاً.'
          : 'Click Apply to Composer and enter a headline first.',
      );
      return;
    }

    const linkedVideoId = resolveOrCreateVideoFromCrafted(extracted);
    const nextSourceUrl = extracted.canonicalUrl || extracted.url;
    const cleanSummaryAr = extracted.summaryAr.trim() || extracted.summaryEn.trim() || cleanTitleAr;
    const cleanSummaryEn = extracted.summaryEn.trim() || extracted.summaryAr.trim() || cleanTitleEn;
    const cleanBodyAr = extracted.bodyAr.trim() || cleanSummaryAr;
    const cleanBodyEn = extracted.bodyEn.trim() || cleanSummaryEn;

    const res = createPost({
      type: extracted.suggestedType,
      status: canDirectPublish ? 'published' : 'review',
      category: extracted.suggestedCategory || 'news',
      platform: extracted.platform,
      titleAr: cleanTitleAr,
      titleEn: cleanTitleEn,
      summaryAr: cleanSummaryAr,
      summaryEn: cleanSummaryEn,
      bodyAr: cleanBodyAr,
      bodyEn: cleanBodyEn,
      authorAr: extracted.suggestedAuthorAr || extracted.author || undefined,
      authorEn: extracted.suggestedAuthorEn || extracted.author || undefined,
      imageUrl: extracted.imageUrl ?? undefined,
      sourceUrl: nextSourceUrl,
      socialLinks:
        extracted.platform !== 'website'
          ? [{ platform: extracted.platform, url: nextSourceUrl }]
          : [],
      tags: extracted.tags,
      programIds: extracted.suggestedProgramIds,
      videoId: linkedVideoId,
      publishedAt: extracted.publishedAt ?? undefined,
      year: extracted.publishedAt
        ? Number.parseInt(extracted.publishedAt.slice(0, 4), 10) || 2026
        : 2026,
      isFeatured: false,
    });

    if (res.ok && res.data) {
      setQuickPostOpen(false);
      resetQuickPostDraft();
      toast.success(
        res.data.status === 'published'
          ? isAr
            ? 'تم توليد ونشر المنشور الذكي فوراً على الموقع!'
            : 'Smart post crafted & published live!'
          : isAr
            ? 'تم توليد المنشور الذكي وإرساله للمراجعة التحريرية.'
            : 'Smart post crafted & submitted for editorial review.',
      );
    } else {
      toast.error(
        isAr
          ? (res.errorAr ?? 'تعذر نشر المنشور حالياً.')
          : (res.errorEn ?? 'Could not publish the post right now.'),
      );
    }
  };

  const handleQuickPublish = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanTitleAr = postTitleAr.trim() || postTitleEn.trim();
    const cleanTitleEn = postTitleEn.trim() || postTitleAr.trim();
    const cleanSummaryAr = postSummaryAr.trim() || postSummaryEn.trim();
    const cleanSummaryEn = postSummaryEn.trim() || postSummaryAr.trim();
    const cleanBodyAr = postBodyAr.trim() || cleanSummaryAr;
    const cleanBodyEn = postBodyEn.trim() || cleanSummaryEn;

    if (!cleanTitleAr || !cleanSummaryAr) {
      toast.error(
        isAr
          ? 'يرجى كتابة عنوان الخبر والملخص المختصر على الأقل.'
          : 'Please enter at least a headline and short summary.',
      );
      return;
    }

    const res = createPost({
      type: postType,
      status: canDirectPublish ? 'published' : 'review',
      category: postCategory || 'news',
      platform: postPlatform,
      titleAr: cleanTitleAr,
      titleEn: cleanTitleEn,
      summaryAr: cleanSummaryAr,
      summaryEn: cleanSummaryEn,
      bodyAr: cleanBodyAr,
      bodyEn: cleanBodyEn,
      authorAr: postAuthorAr.trim() || undefined,
      authorEn: postAuthorEn.trim() || undefined,
      imageUrl: postImageUrl.trim() || undefined,
      sourceUrl: postSourceUrl.trim() || undefined,
      socialLinks: postSocialLinks,
      tags: postTags,
      programIds: postProgramIds,
      videoId: postVideoId || undefined,
      publishedAt: postPublishedAt.trim() || undefined,
      year: postPublishedAt
        ? Number.parseInt(postPublishedAt.slice(0, 4), 10) || 2026
        : 2026,
      isFeatured: false,
    });

    if (res.ok && res.data) {
      setQuickPostOpen(false);
      resetQuickPostDraft();
      toast.success(
        res.data.status === 'published'
          ? isAr
            ? 'تم نشر الخبر فوراً على الموقع!'
            : 'News post published live!'
          : isAr
            ? 'تم إرسال الخبر للمراجعة والاعتماد التحريري.'
            : 'News post submitted for editorial review.',
      );
    } else {
      toast.error(
        isAr
          ? (res.errorAr ?? 'تعذر نشر الخبر حالياً.')
          : (res.errorEn ?? 'Could not publish the post right now.'),
      );
    }
  };

  return (
    <>
      <div
        data-no-print="true"
        role="region"
        aria-label={isAr ? 'شريط التعديل المباشر للموظفين' : 'Staff Direct Visual Editor Bar'}
        className="pointer-events-none fixed inset-x-0 top-[76px] z-40 flex justify-center px-3 sm:top-[82px]"
      >
        {collapsed ? (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="pointer-events-auto inline-flex min-h-[40px] items-center gap-2 rounded-full border border-brand-border/90 bg-charcoal-brand/95 px-4 py-1.5 text-xs font-bold text-white shadow-floating backdrop-blur-xl transition-all hover:bg-charcoal-brand-mid"
          >
            <Sparkles className="h-3.5 w-3.5 text-brand-emblem" aria-hidden="true" />
            <span>{isAr ? 'أدوات التحرير السريع' : 'Quick Edit Bar'}</span>
            {inlineEditMode && (
              <span className="h-2 w-2 rounded-full bg-brand-emblem" aria-hidden="true" />
            )}
            <Maximize2 className="h-3.5 w-3.5 text-white/75" aria-hidden="true" />
          </button>
        ) : (
          <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border border-border-subtle/90 bg-surface/95 px-2.5 py-1.5 shadow-floating ring-1 ring-brand-border/40 backdrop-blur-xl sm:gap-2 sm:px-3">
            {/* Toggle Direct Visual Edit Mode */}
            <button
              type="button"
              aria-pressed={inlineEditMode}
              onClick={handleToggleEditMode}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                inlineEditMode
                  ? 'bg-brand text-white shadow-gold-glow'
                  : 'bg-brand-soft text-brand-text hover:bg-brand hover:text-white'
              }`}
            >
              {inlineEditMode ? (
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="whitespace-nowrap">
                {inlineEditMode
                  ? isAr
                    ? 'وضع التعديل المباشر: مفعّل'
                    : 'Visual Edit Mode: ON'
                  : isAr
                    ? 'وضع التعديل المباشر'
                    : 'Direct Visual Edit Mode'}
              </span>
            </button>

            {/* Quick Edit Announcement Banner */}
            {canEditBanner && (
              <button
                type="button"
                onClick={() => setBannerModalOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand-border hover:bg-brand-tint hover:text-brand-text"
              >
                <Megaphone className="h-3.5 w-3.5 shrink-0 text-brand-deep" aria-hidden="true" />
                <span className="hidden whitespace-nowrap sm:inline">
                  {isAr ? 'تعديل شريط الإعلانات' : 'Edit Announcement Banner'}
                </span>
                <span className="whitespace-nowrap sm:hidden">
                  {isAr ? 'الإعلان' : 'Banner'}
                </span>
              </button>
            )}

            {/* Quick Publish News Post */}
            {canQuickPublish && (
              <button
                type="button"
                onClick={() => setQuickPostOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand-border hover:bg-brand-tint hover:text-brand-text"
              >
                <PlusCircle className="h-3.5 w-3.5 shrink-0 text-olive-brand" aria-hidden="true" />
                <span className="hidden whitespace-nowrap sm:inline">
                  {isAr ? 'نشر خبر سريع' : 'Quick Publish Post'}
                </span>
                <span className="whitespace-nowrap sm:hidden">
                  {isAr ? 'خبر سريع' : 'Quick Post'}
                </span>
              </button>
            )}

            {/* Return to Portal Dashboard */}
            <Link
              to={localizePath('/portal')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-charcoal-brand px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-charcoal-brand-mid"
            >
              <LayoutDashboard className="h-3.5 w-3.5 shrink-0 text-brand-emblem" aria-hidden="true" />
              <span className="hidden whitespace-nowrap md:inline">
                {isAr ? 'لوحة الإدارة' : 'Portal Dashboard'}
              </span>
              <span className="whitespace-nowrap md:hidden">
                {isAr ? 'اللوحة' : 'Portal'}
              </span>
            </Link>

            {/* Minimize Pill */}
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label={isAr ? 'تصغير شريط التعديل' : 'Minimize editor bar'}
              title={isAr ? 'تصغير الشريط للمعاينة' : 'Minimize bar for clean preview'}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
            >
              {inlineEditMode ? (
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        )}
      </div>

      {/* Modal 1: Quick Edit Announcement Banner */}
      <Modal
        open={bannerModalOpen}
        onClose={() => setBannerModalOpen(false)}
        size="lg"
        title={isAr ? 'تعديل شريط الإعلانات العلوي' : 'Edit Top Announcement Banner'}
        subtitle={
          isAr
            ? 'تحكّم فوري بالنص والرابط الظاهر للزوار في أعلى الموقع دون الحاجة لأي خبرة تقنية.'
            : 'Instantly update the announcement bar shown at the top of the public website.'
        }
        closeLabel={dict.labels.close}
      >
        <form onSubmit={handleSaveBanner} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-canvas/70 p-4">
            <div>
              <p className="text-sm font-bold text-ink">
                {isAr ? 'إظهار شريط الإعلانات للزوار' : 'Show announcement bar to visitors'}
              </p>
              <p className="text-xs text-ink-muted">
                {isAr
                  ? 'يمكنك إخفاؤه أو إظهاره بضغطة واحدة في أي وقت.'
                  : 'Toggle visibility on or off with a single click.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={tickerEnabled}
              onClick={() => setTickerEnabled((prev) => !prev)}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                tickerEnabled ? 'bg-brand' : 'bg-border-strong'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                  tickerEnabled
                    ? 'translate-x-6 rtl:-translate-x-6'
                    : 'translate-x-1 rtl:-translate-x-1'
                }`}
              />
            </button>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-bold text-ink">
              {isAr ? 'لون ونمط الشريط' : 'Banner Style'}
            </span>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'gold', ar: 'ذهبي مؤسسي', en: 'Institutional Gold' },
                  { id: 'brand', ar: 'هادئ ودافئ', en: 'Warm Neutral' },
                  { id: 'urgent', ar: 'تنبيه عاجل', en: 'Urgent Notice' },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setTickerTone(option.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    tickerTone === option.id
                      ? 'border-charcoal-brand bg-charcoal-brand text-white'
                      : 'border-border-subtle bg-surface text-ink-secondary hover:border-brand-border'
                  }`}
                >
                  {isAr ? option.ar : option.en}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="inline-ticker-ar" className="mb-1.5 block text-xs font-bold text-ink">
                {isAr ? 'نص الإعلان (بالعربية)' : 'Announcement Text (Arabic)'}
              </label>
              <textarea
                id="inline-ticker-ar"
                rows={3}
                dir="rtl"
                value={tickerMessageAr}
                onChange={(e) => setTickerMessageAr(e.target.value)}
                className="w-full rounded-2xl border border-border-strong bg-canvas p-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inline-ticker-en" className="mb-1.5 block text-xs font-bold text-ink">
                {isAr ? 'نص الإعلان (بالإنجليزية)' : 'Announcement Text (English)'}
              </label>
              <textarea
                id="inline-ticker-en"
                rows={3}
                dir="ltr"
                value={tickerMessageEn}
                onChange={(e) => setTickerMessageEn(e.target.value)}
                className="w-full rounded-2xl border border-border-strong bg-canvas p-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="inline-ticker-cta-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'نص الرابط (عربي)' : 'Link Label (AR)'}
              </label>
              <input
                id="inline-ticker-cta-ar"
                type="text"
                dir="rtl"
                value={tickerCtaLabelAr}
                onChange={(e) => setTickerCtaLabelAr(e.target.value)}
                placeholder={isAr ? 'اقرأ المزيد' : 'Read more'}
                className="h-10 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inline-ticker-cta-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'نص الرابط (إنجليزي)' : 'Link Label (EN)'}
              </label>
              <input
                id="inline-ticker-cta-en"
                type="text"
                dir="ltr"
                value={tickerCtaLabelEn}
                onChange={(e) => setTickerCtaLabelEn(e.target.value)}
                placeholder="Learn more"
                className="h-10 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inline-ticker-path" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الصفحة المرتبطة' : 'Target Page'}
              </label>
              <select
                id="inline-ticker-path"
                value={tickerCtaPath}
                onChange={(e) => setTickerCtaPath(e.target.value)}
                className="h-10 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              >
                <option value="">{isAr ? 'بدون رابط' : 'No link'}</option>
                <option value="/opportunities">{isAr ? 'الفرص والعطاءات' : 'Opportunities'}</option>
                <option value="/news">{isAr ? 'الأخبار والتحديثات' : 'News & Updates'}</option>
                <option value="/publications">{isAr ? 'الإصدارات والتقارير' : 'Publications'}</option>
                <option value="/programs">{isAr ? 'البرامج والمشاريع' : 'Programmes'}</option>
                <option value="/contact">{isAr ? 'اتصل بنا' : 'Contact Us'}</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border-subtle pt-4">
            <button
              type="button"
              onClick={() => setBannerModalOpen(false)}
              className="rounded-full border border-border-strong bg-surface px-4 py-2 text-xs font-bold text-ink hover:bg-canvas"
            >
              {dict.labels.cancel}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-charcoal-brand px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-brand"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? 'حفظ وتطبيق فوراً' : 'Save & Apply Live'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Zero-Jargon Quick Publish Post */}
      <Modal
        open={quickPostOpen}
        onClose={() => setQuickPostOpen(false)}
        size="lg"
        title={isAr ? 'نشر خبر سريع على الموقع' : 'Quick Publish News Post'}
        subtitle={
          isAr
            ? 'أدخل عنوان الخبر وملخصه ونصه ليظهر مباشرة في صفحة الأخبار والصفحة الرئيسية بدون أي خطوات معقدة.'
            : 'Write your headline, short summary, and story — zero technical steps needed.'
        }
        closeLabel={dict.labels.close}
      >
        <form onSubmit={handleQuickPublish} className="space-y-4">
          <div className="flex items-center gap-2 rounded-2xl border border-brand-border/70 bg-brand-tint/60 px-4 py-2.5 text-xs text-ink-secondary">
            <Badge variant={canDirectPublish ? 'olive' : 'amber'} size="sm">
              {canDirectPublish
                ? isAr
                  ? 'نشر مباشر'
                  : 'Direct Publish'
                : isAr
                  ? 'للمراجعة التحريرية'
                  : 'Editorial Review'}
            </Badge>
            <span>
              {canDirectPublish
                ? isAr
                  ? 'سيظهر الخبر فوراً للزوار مع تثبيت تاريخ النشر الرسمي.'
                  : 'Will go live immediately with a protected official publication date.'
                : isAr
                  ? 'سيُرسل الخبر تلقائياً لفريق التحرير لاعتماده ونشره.'
                  : 'Will be routed automatically to the editorial desk for approval.'}
            </span>
          </div>

          <SocialPostImporterCard
            compact
            programs={programs}
            autoFillOnExtract
            onApplyExtracted={handleApplyExtractedQuickPost}
            onQuickPublish={handleQuickPublishExtracted}
            canQuickPublish={canDirectPublish}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="quick-post-title-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'عنوان الخبر (بالعربية) *' : 'Headline (Arabic) *'}
              </label>
              <input
                id="quick-post-title-ar"
                type="text"
                dir="rtl"
                required
                value={postTitleAr}
                onChange={(e) => setPostTitleAr(e.target.value)}
                placeholder={isAr ? 'مثال: ريفورم تطلق مبادرة مجتمعية جديدة...' : 'Arabic headline...'}
                className="h-11 w-full rounded-xl border border-border-strong bg-canvas px-3.5 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="quick-post-title-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'عنوان الخبر (بالإنجليزية)' : 'Headline (English)'}
              </label>
              <input
                id="quick-post-title-en"
                type="text"
                dir="ltr"
                value={postTitleEn}
                onChange={(e) => setPostTitleEn(e.target.value)}
                placeholder="e.g. REFORM launches community initiative..."
                className="h-11 w-full rounded-xl border border-border-strong bg-canvas px-3.5 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="quick-post-summary-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'ملخص قصير (بالعربية) *' : 'Short Summary (Arabic) *'}
              </label>
              <textarea
                id="quick-post-summary-ar"
                rows={2}
                dir="rtl"
                required
                value={postSummaryAr}
                onChange={(e) => setPostSummaryAr(e.target.value)}
                placeholder={isAr ? 'سطر أو سطران يوضحان فكرة الخبر...' : 'One or two sentences...'}
                className="w-full rounded-2xl border border-border-strong bg-canvas p-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="quick-post-summary-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'ملخص قصير (بالإنجليزية)' : 'Short Summary (English)'}
              </label>
              <textarea
                id="quick-post-summary-en"
                rows={2}
                dir="ltr"
                value={postSummaryEn}
                onChange={(e) => setPostSummaryEn(e.target.value)}
                placeholder="Brief 1–2 sentence overview..."
                className="w-full rounded-2xl border border-border-strong bg-canvas p-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="quick-post-body-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'تفاصيل الخبر (بالعربية)' : 'Full Story (Arabic)'}
              </label>
              <textarea
                id="quick-post-body-ar"
                rows={4}
                dir="rtl"
                value={postBodyAr}
                onChange={(e) => setPostBodyAr(e.target.value)}
                placeholder={isAr ? 'اكتب تفاصيل الفعالية أو البيان هنا...' : 'Full Arabic story...'}
                className="w-full rounded-2xl border border-border-strong bg-canvas p-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="quick-post-body-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'تفاصيل الخبر (بالإنجليزية)' : 'Full Story (English)'}
              </label>
              <textarea
                id="quick-post-body-en"
                rows={4}
                dir="ltr"
                value={postBodyEn}
                onChange={(e) => setPostBodyEn(e.target.value)}
                placeholder="Write the full English story details here..."
                className="w-full rounded-2xl border border-border-strong bg-canvas p-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="quick-post-img" className="mb-1 block text-xs font-bold text-ink">
              {isAr ? 'رابط صورة مرفقة (اختياري)' : 'Cover Image URL (Optional)'}
            </label>
            <input
              id="quick-post-img"
              type="url"
              dir="ltr"
              value={postImageUrl}
              onChange={(e) => setPostImageUrl(e.target.value)}
              placeholder="https://reform.ps/uploads/..."
              className="h-10 w-full rounded-xl border border-border-strong bg-canvas px-3.5 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border-subtle pt-4">
            <button
              type="button"
              onClick={() => setQuickPostOpen(false)}
              className="rounded-full border border-border-strong bg-surface px-4 py-2 text-xs font-bold text-ink hover:bg-canvas"
            >
              {dict.labels.cancel}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-charcoal-brand px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-brand"
            >
              <Send className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {canDirectPublish
                  ? isAr
                    ? 'نشر الخبر الآن'
                    : 'Publish Now'
                  : isAr
                    ? 'إرسال للاعتماد'
                    : 'Submit for Review'}
              </span>
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
