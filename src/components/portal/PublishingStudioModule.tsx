import { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Lock,
  Pencil,
  Pin,
  Plus,
  Search,
  Send,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { formatLocaleDate } from '@/i18n/config';
import { usePlatform } from '@/context/PlatformContext';
import { matchesSmartSearch } from '@/lib/smartSearch';
import type {
  ContentPlatform,
  ContentType,
  PublishStatus,
  PublishingItem,
  SocialLinkReference,
} from '@/types/cms';
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  KpiStatCard,
  Modal,
  PortalHero,
  useToast,
} from '@/components/ui';
import { publishStatusVariant } from './portalTypes';
import { SocialPostImporterCard } from './SocialPostImporterCard';
import type { CraftedSmartPost } from '@/lib/socialPostExtractor';

const CONTENT_TYPES: Array<{ id: ContentType; ar: string; en: string }> = [
  { id: 'news', ar: 'خبر ميداني', en: 'News Update' },
  { id: 'social', ar: 'تحديث تواصل اجتماعي', en: 'Social Post' },
  { id: 'publication', ar: 'إصدار / ورقة سياسات', en: 'Publication / PDF' },
  { id: 'campaign', ar: 'حملة / فعالية', en: 'Campaign / Event' },
];

const PLATFORMS: ContentPlatform[] = [
  'website',
  'facebook',
  'instagram',
  'linkedin',
  'youtube',
  'x',
  'tiktok',
];

const CATEGORIES = [
  'news',
  'research',
  'policy',
  'report',
  'annual_report',
  'manual',
  'factsheet',
  'campaign',
  'governance',
  'women',
  'youth',
  'cohesion',
];

interface PostFormState {
  type: ContentType;
  category: string;
  platform: ContentPlatform;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  bodyAr: string;
  bodyEn: string;
  authorAr: string;
  authorEn: string;
  tagsRaw: string;
  imageUrl: string;
  sourceUrl: string;
  socialLinks: SocialLinkReference[];
  pdfUrl: string;
  pagesCount: string;
  year: string;
  programIds: string[];
  videoId: string;
  publishedAt: string;
  scheduledFor: string;
  changeNote: string;
}

const EMPTY_FORM: PostFormState = {
  type: 'news',
  category: 'news',
  platform: 'website',
  titleAr: '',
  titleEn: '',
  summaryAr: '',
  summaryEn: '',
  bodyAr: '',
  bodyEn: '',
  authorAr: 'وحدة التطوير والاتصال – REFORM',
  authorEn: 'Communications & Development Unit – REFORM',
  tagsRaw: '',
  imageUrl: '',
  sourceUrl: '',
  socialLinks: [],
  pdfUrl: '',
  pagesCount: '',
  year: '2026',
  programIds: [],
  videoId: '',
  publishedAt: '',
  scheduledFor: '',
  changeNote: '',
};

export function PublishingStudioModule() {
  const { locale, dict, tCategory, tPlatform, tStatus, tRole } = useI18n();
  const isAr = locale === 'ar';
  const toast = useToast();
  const {
    posts,
    programs,
    videos,
    hasCapability,
    createPost,
    createVideo,
    updatePost,
    transitionPostStatus,
    togglePostFeatured,
    pinPostToHero,
    unpinPostFromHero,
    deletePost,
  } = usePlatform();

  const canCreate = hasCapability('publishing.create');
  const canEdit = hasCapability('publishing.edit');
  const canApprove = hasCapability('publishing.approve');
  const canDelete = hasCapability('publishing.delete');
  const canPinHero = hasCapability('cms.hero');
  const canManageVideos = hasCapability('media.manage');

  const [editingPost, setEditingPost] = useState<PublishingItem | null>(null);
  const [langTab, setLangTab] = useState<'ar' | 'en'>('ar');
  const [form, setForm] = useState<PostFormState>(EMPTY_FORM);

  // Filters for end column
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PublishStatus>('all');
  const [platformFilter, setPlatformFilter] = useState<'all' | ContentPlatform | 'publication'>('all');

  // Modals
  const [revisionPost, setRevisionPost] = useState<PublishingItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PublishingItem | null>(null);

  const stats = useMemo(() => {
    const published = posts.filter((p) => p.status === 'published').length;
    const draftOrReview = posts.filter((p) => p.status === 'draft' || p.status === 'review').length;
    const featuredOrPinned = posts.filter((p) => p.isFeatured || p.pinnedToHero).length;
    return { total: posts.length, published, draftOrReview, featuredOrPinned };
  }, [posts]);

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      if (statusFilter !== 'all' && post.status !== statusFilter) return false;
      if (platformFilter === 'publication' && post.type !== 'publication') return false;
      if (
        platformFilter !== 'all' &&
        platformFilter !== 'publication' &&
        post.platform !== platformFilter
      ) {
        return false;
      }
      return matchesSmartSearch(
        searchQuery,
        post.titleAr,
        post.titleEn,
        post.summaryAr,
        post.summaryEn,
        post.authorAr,
        post.authorEn,
        post.tags.join(' '),
      );
    });
  }, [posts, searchQuery, statusFilter, platformFilter]);

  const arComplete = Boolean(form.titleAr.trim() && form.summaryAr.trim() && form.bodyAr.trim());
  const enComplete = Boolean(form.titleEn.trim() && form.summaryEn.trim() && form.bodyEn.trim());

  const loadForEdit = (post: PublishingItem) => {
    setEditingPost(post);
    setForm({
      type: post.type,
      category: post.category,
      platform: post.platform,
      titleAr: post.titleAr,
      titleEn: post.titleEn,
      summaryAr: post.summaryAr,
      summaryEn: post.summaryEn,
      bodyAr: post.bodyAr,
      bodyEn: post.bodyEn,
      authorAr: post.authorAr,
      authorEn: post.authorEn,
      tagsRaw: post.tags.join(', '),
      imageUrl: post.imageUrl ?? '',
      sourceUrl: post.sourceUrl ?? '',
      socialLinks: post.socialLinks ?? [],
      pdfUrl: post.pdfUrl ?? '',
      pagesCount: post.pagesCount ? String(post.pagesCount) : '',
      year: String(post.year),
      programIds: post.programIds ?? [],
      videoId: post.videoId ?? '',
      publishedAt: post.publishedAt ?? '',
      scheduledFor: post.scheduledFor ?? '',
      changeNote: '',
    });
  };

  const resetComposer = () => {
    setEditingPost(null);
    setForm(EMPTY_FORM);
  };

  const resolveOrCreateVideoFromExtracted = (
    extracted: CraftedSmartPost,
  ): string | undefined => {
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

  const handleApplyExtracted = (extracted: CraftedSmartPost) => {
    const linkedVideoId = resolveOrCreateVideoFromExtracted(extracted);
    const nextType: ContentType = extracted.suggestedType;
    const nextCategory = CATEGORIES.includes(extracted.suggestedCategory)
      ? extracted.suggestedCategory
      : 'news';
    const nextSourceUrl = extracted.canonicalUrl || extracted.url;
    const nextYear = extracted.publishedAt
      ? extracted.publishedAt.slice(0, 4)
      : form.year || '2026';

    setForm((prev) => {
      const existingSocial = prev.socialLinks.filter(
        (s) => s.url.trim() && s.url.trim() !== nextSourceUrl,
      );
      const nextSocialLinks: SocialLinkReference[] =
        extracted.platform !== 'website'
          ? [{ platform: extracted.platform, url: nextSourceUrl }, ...existingSocial]
          : existingSocial;

      return {
        ...prev,
        type: nextType,
        category: nextCategory,
        platform: extracted.platform,
        titleAr: extracted.titleAr || extracted.titleEn,
        titleEn: extracted.titleEn || extracted.titleAr,
        summaryAr: extracted.summaryAr || extracted.summaryEn,
        summaryEn: extracted.summaryEn || extracted.summaryAr,
        bodyAr: extracted.bodyAr || extracted.summaryAr || extracted.bodyEn,
        bodyEn: extracted.bodyEn || extracted.summaryEn || extracted.bodyAr,
        authorAr: extracted.suggestedAuthorAr || extracted.author || prev.authorAr,
        authorEn: extracted.suggestedAuthorEn || extracted.author || prev.authorEn,
        imageUrl: extracted.imageUrl || prev.imageUrl,
        sourceUrl: nextSourceUrl,
        socialLinks: nextSocialLinks,
        tagsRaw: extracted.tags.join(', '),
        programIds:
          extracted.suggestedProgramIds.length > 0
            ? extracted.suggestedProgramIds
            : prev.programIds,
        year: nextYear,
        videoId: linkedVideoId || prev.videoId,
        publishedAt: editingPost ? prev.publishedAt : (extracted.publishedAt ?? prev.publishedAt),
      };
    });

    if (extracted.titleAr && !extracted.titleEn) {
      setLangTab('ar');
    } else if (extracted.titleEn && !extracted.titleAr) {
      setLangTab('en');
    }
  };

  const handleQuickPublishExtracted = (extracted: CraftedSmartPost) => {
    const titleAr = extracted.titleAr.trim() || extracted.titleEn.trim() || extracted.title.trim();
    const titleEn = extracted.titleEn.trim() || extracted.titleAr.trim() || extracted.title.trim();
    if (!titleAr) {
      toast.warning(
        isAr
          ? 'تعذر استخراج عنوان تلقائي — اضغط «تعبئة النموذج» واكتب العنوان يدوياً.'
          : 'No headline extracted — click Apply to Composer to add a title manually.',
      );
      return;
    }

    const linkedVideoId = resolveOrCreateVideoFromExtracted(extracted);
    const nextSourceUrl = extracted.canonicalUrl || extracted.url;
    const summaryAr = extracted.summaryAr.trim() || extracted.summaryEn.trim() || titleAr;
    const summaryEn = extracted.summaryEn.trim() || extracted.summaryAr.trim() || titleEn;
    const bodyAr = extracted.bodyAr.trim() || summaryAr;
    const bodyEn = extracted.bodyEn.trim() || summaryEn;
    const nextType: ContentType = extracted.suggestedType;
    const nextCategory = CATEGORIES.includes(extracted.suggestedCategory)
      ? extracted.suggestedCategory
      : 'news';
    const targetStatus: PublishStatus = canApprove ? 'published' : 'review';
    const parsedYear = extracted.publishedAt
      ? Number.parseInt(extracted.publishedAt.slice(0, 4), 10) || 2026
      : 2026;

    const res = createPost({
      type: nextType,
      status: targetStatus,
      category: nextCategory,
      platform: extracted.platform,
      titleAr,
      titleEn,
      summaryAr,
      summaryEn,
      bodyAr,
      bodyEn,
      authorAr: extracted.suggestedAuthorAr || extracted.author || form.authorAr,
      authorEn: extracted.suggestedAuthorEn || extracted.author || form.authorEn,
      tags: extracted.tags,
      imageUrl: extracted.imageUrl ?? undefined,
      sourceUrl: nextSourceUrl,
      socialLinks:
        extracted.platform !== 'website'
          ? [{ platform: extracted.platform, url: nextSourceUrl }]
          : [],
      programIds: extracted.suggestedProgramIds,
      year: parsedYear,
      videoId: linkedVideoId,
      publishedAt: extracted.publishedAt ?? undefined,
    });

    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'تعذر النشر') : (res.errorEn ?? 'Publish failed'));
      return;
    }

    toast.success(
      targetStatus === 'published'
        ? isAr
          ? 'تم توليد ونشر المنشور الذكي مباشرة على الموقع العام!'
          : 'Smart post crafted & published live to the public website!'
        : isAr
          ? 'تم توليد المنشور الذكي وإرساله للمراجعة التحريرية!'
          : 'Smart post crafted & submitted for editorial review!',
      isAr ? titleAr : titleEn,
    );
  };

  const toggleProgramSelection = (programId: string) => {
    setForm((prev) => ({
      ...prev,
      programIds: prev.programIds.includes(programId)
        ? prev.programIds.filter((id) => id !== programId)
        : [...prev.programIds, programId],
    }));
  };

  const addSocialRow = () => {
    setForm((prev) => ({
      ...prev,
      socialLinks: [...prev.socialLinks, { platform: 'facebook', url: '' }],
    }));
  };

  const handleSubmit = (targetStatus: PublishStatus) => {
    if (!form.titleAr.trim() || !form.titleEn.trim()) {
      toast.warning(
        isAr
          ? 'يرجى إدخال العنوان بالعربية والإنجليزية قبل الحفظ'
          : 'Please enter both Arabic and English titles',
      );
      return;
    }
    if (targetStatus === 'scheduled' && !form.scheduledFor) {
      toast.warning(
        isAr
          ? 'يرجى تحديد تاريخ الجدولة قبل جدولة المنشور'
          : 'Please pick a schedule date first',
      );
      return;
    }

    const tags = form.tagsRaw
      .split(/[,،]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    const cleanedSocial = form.socialLinks.filter((s) => s.url.trim().length > 0);
    const parsedYear = Number.parseInt(form.year, 10) || 2026;
    const parsedPages = form.pagesCount ? Number.parseInt(form.pagesCount, 10) : undefined;

    if (editingPost) {
      const res = updatePost(
        editingPost.id,
        {
          type: form.type,
          status: targetStatus === 'published' && !canApprove ? editingPost.status : targetStatus,
          category: form.category,
          platform: form.platform,
          titleAr: form.titleAr.trim(),
          titleEn: form.titleEn.trim(),
          summaryAr: form.summaryAr.trim(),
          summaryEn: form.summaryEn.trim(),
          bodyAr: form.bodyAr.trim(),
          bodyEn: form.bodyEn.trim(),
          authorAr: form.authorAr.trim(),
          authorEn: form.authorEn.trim(),
          tags,
          imageUrl: form.imageUrl.trim() || undefined,
          sourceUrl: form.sourceUrl.trim() || undefined,
          socialLinks: cleanedSocial,
          pdfUrl: form.type === 'publication' ? form.pdfUrl.trim() || undefined : undefined,
          pagesCount: form.type === 'publication' ? parsedPages : undefined,
          year: parsedYear,
          programIds: form.programIds,
          videoId: form.videoId || undefined,
          scheduledFor: targetStatus === 'scheduled' ? form.scheduledFor : undefined,
        },
        form.changeNote.trim() ||
          (isAr ? 'تحديث محتوى مع الحفاظ على تاريخ النشر الأصلي' : 'Updated content (publishedAt locked)'),
      );
      if (!res.ok) {
        toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
        return;
      }
      toast.success(
        isAr
          ? 'تم حفظ التعديلات مع الحفاظ التام على تاريخ النشر الأصلي'
          : 'Saved changes — original publishedAt date preserved',
      );
      resetComposer();
    } else {
      const res = createPost({
        type: form.type,
        status: targetStatus,
        category: form.category,
        platform: form.platform,
        titleAr: form.titleAr.trim(),
        titleEn: form.titleEn.trim(),
        summaryAr: form.summaryAr.trim(),
        summaryEn: form.summaryEn.trim(),
        bodyAr: form.bodyAr.trim(),
        bodyEn: form.bodyEn.trim(),
        authorAr: form.authorAr.trim(),
        authorEn: form.authorEn.trim(),
        tags,
        imageUrl: form.imageUrl.trim() || undefined,
        sourceUrl: form.sourceUrl.trim() || undefined,
        socialLinks: cleanedSocial,
        pdfUrl: form.type === 'publication' ? form.pdfUrl.trim() || undefined : undefined,
        pagesCount: form.type === 'publication' ? parsedPages : undefined,
        year: parsedYear,
        programIds: form.programIds,
        videoId: form.videoId || undefined,
        publishedAt: form.publishedAt.trim() || undefined,
        scheduledFor: targetStatus === 'scheduled' ? form.scheduledFor : undefined,
      });
      if (!res.ok) {
        toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
        return;
      }
      toast.success(
        targetStatus === 'published'
          ? isAr
            ? 'تم نشر المحتوى مباشرة على الموقع العام'
            : 'Published live to the public website'
          : isAr
            ? 'تم حفظ المنشور في استوديو النشر'
            : 'Item saved in Publishing Studio',
      );
      resetComposer();
    }
  };

  return (
    <div className="space-y-6">
      <PortalHero
        eyebrow={isAr ? 'استوديو التحرير الثنائي اللغة' : 'Bilingual Editorial Studio'}
        statusBadge={
          <Badge variant="amber" dot>
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>{dict.labels.originalDateProtected}</span>
          </Badge>
        }
        title={isAr ? 'استوديو الأخبار والمنشورات والإصدارات' : 'News, Social & Publications Studio'}
        subtitle={
          isAr
            ? 'إنشاء وتحرير واعتماد المحتوى باللغتين العربية والإنجليزية مع ربطه بالبرامج والفيديوهات والحفاظ الصارم على تاريخ النشر الأصلي.'
            : 'Compose, review, schedule, and publish bilingual news, verified social posts, and PDF publications with strict publishedAt immutability.'
        }
      />

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <KpiStatCard
          label={isAr ? 'إجمالي السجلات' : 'Total Items'}
          value={stats.total}
          icon={<FileText className="h-4 w-4" />}
          accent="charcoal"
          locale={locale}
          active={statusFilter === 'all'}
          onClick={() => setStatusFilter('all')}
        />
        <KpiStatCard
          label={isAr ? 'منشور على الموقع' : 'Published Live'}
          value={stats.published}
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent="olive"
          locale={locale}
          active={statusFilter === 'published'}
          onClick={() => setStatusFilter('published')}
        />
        <KpiStatCard
          label={isAr ? 'مسودة / قيد المراجعة' : 'Draft & Review'}
          value={stats.draftOrReview}
          icon={<Clock className="h-4 w-4" />}
          accent="amber"
          locale={locale}
          active={statusFilter === 'review'}
          onClick={() => setStatusFilter('review')}
        />
        <KpiStatCard
          label={isAr ? 'مميز / مثبت بالرئيسية' : 'Featured / Pinned'}
          value={stats.featuredOrPinned}
          icon={<Star className="h-4 w-4" />}
          accent="amber"
          locale={locale}
        />
      </div>

      {/* 12-Column Studio Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Start Column (5 cols): Bilingual Composer */}
        <section className="space-y-4 rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft lg:col-span-5">
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
            <h2 className="text-sm font-extrabold text-ink">
              {editingPost
                ? isAr
                  ? 'تعديل منشور قائم'
                  : 'Editing Existing Item'
                : isAr
                  ? 'إنشاء محتوى جديد'
                  : 'Compose New Content'}
            </h2>
            {editingPost && (
              <button
                type="button"
                onClick={resetComposer}
                className="inline-flex items-center gap-1 rounded-lg border border-border-strong px-2.5 py-1 text-xs font-bold text-ink hover:bg-surface-subtle"
              >
                <X className="h-3.5 w-3.5" />
                <span>{dict.labels.cancel}</span>
              </button>
            )}
          </div>

          {/* Smart Auto-Crafting Editorial Post Importer */}
          {canCreate && (
            <SocialPostImporterCard
              programs={programs}
              autoFillOnExtract
              onApplyExtracted={handleApplyExtracted}
              onQuickPublish={handleQuickPublishExtracted}
              canQuickPublish={canApprove}
            />
          )}

          {/* Immutable publishedAt Lock Banner when editing */}
          {editingPost && (
            <div className="rounded-xl border border-brand-border bg-brand-soft/80 p-3 text-xs">
              <div className="flex items-center gap-2 font-extrabold text-brand-text">
                <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {isAr
                    ? `قفل تاريخ النشر الأصلي مفعل: ${editingPost.publishedAt}`
                    : `Immutable Original Published Date Locked: ${editingPost.publishedAt}`}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-secondary">
                {isAr
                  ? 'تعديل هذا المنشور لن يغيّر تاريخ نشره الأصلي مطلقاً، بل سيُحدّث حقل «آخر تحديث» ويُسجل مراجعة جديدة.'
                  : 'Editing preserves publishedAt strictly, updates updatedAt, increments editCount, and logs a revision.'}
              </p>
              <div className="mt-2">
                <label htmlFor="pub-change-note" className="mb-1 block text-[11px] font-bold text-ink">
                  {isAr ? 'ملاحظة التعديل (تُحفظ في سجل المراجعات)' : 'Change Note (Revision Log)'}
                </label>
                <input
                  id="pub-change-note"
                  value={form.changeNote}
                  onChange={(e) => setForm((p) => ({ ...p, changeNote: e.target.value }))}
                  placeholder={isAr ? 'مثال: تحديث الأرقام وإضافة رابط التقرير' : 'e.g. Updated figures and attached video'}
                  className="w-full rounded-lg border border-brand-border bg-surface px-2.5 py-1.5 text-xs text-ink"
                />
              </div>
            </div>
          )}

          {/* Content Type + Category + Platform */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="pub-type" className="mb-1 block text-[11px] font-bold text-ink">
                {isAr ? 'نوع المحتوى' : 'Content Type'}
              </label>
              <select
                id="pub-type"
                value={form.type}
                onChange={(e) => setForm((p) => ({ ...p, type: e.target.value as ContentType }))}
                className="w-full rounded-xl border border-border-strong bg-surface px-2.5 py-2 text-xs font-semibold"
              >
                {CONTENT_TYPES.map((ct) => (
                  <option key={ct.id} value={ct.id}>
                    {isAr ? ct.ar : ct.en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pub-cat" className="mb-1 block text-[11px] font-bold text-ink">
                {dict.labels.category}
              </label>
              <select
                id="pub-cat"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-xl border border-border-strong bg-surface px-2.5 py-2 text-xs font-semibold"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {tCategory(c)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pub-platform" className="mb-1 block text-[11px] font-bold text-ink">
                {isAr ? 'المنصة' : 'Platform'}
              </label>
              <select
                id="pub-platform"
                value={form.platform}
                onChange={(e) =>
                  setForm((p) => ({ ...p, platform: e.target.value as ContentPlatform }))
                }
                className="w-full rounded-xl border border-border-strong bg-surface px-2.5 py-2 text-xs font-semibold"
              >
                {PLATFORMS.map((pl) => (
                  <option key={pl} value={pl}>
                    {tPlatform(pl)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Bilingual AR / EN Completeness Tabs */}
          <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-surface-subtle p-1">
            <button
              type="button"
              onClick={() => setLangTab('ar')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
                langTab === 'ar'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <span>العربية (RTL)</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  arComplete
                    ? 'bg-olive-brand-soft text-olive-brand-deep'
                    : 'bg-brand-soft text-brand-text'
                }`}
              >
                {arComplete ? 'AR ✓' : 'AR'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setLangTab('en')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
                langTab === 'en'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <span>English (LTR)</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  enComplete
                    ? 'bg-olive-brand-soft text-olive-brand-deep'
                    : 'bg-brand-soft text-brand-text'
                }`}
              >
                {enComplete ? 'EN ✓' : 'EN'}
              </span>
            </button>
          </div>

          {/* Bilingual Title, Summary, FULL Body, Author */}
          {langTab === 'ar' ? (
            <div className="space-y-3" dir="rtl">
              <div>
                <label htmlFor="pub-title-ar" className="mb-1 block text-xs font-bold text-ink">
                  العنوان بالعربية *
                </label>
                <input
                  id="pub-title-ar"
                  value={form.titleAr}
                  onChange={(e) => setForm((p) => ({ ...p, titleAr: e.target.value }))}
                  placeholder="أدخل عنوان الخبر أو الورقة السياساتية..."
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="pub-summary-ar" className="mb-1 block text-xs font-bold text-ink">
                  الملخص المختصر (عربي) *
                </label>
                <textarea
                  id="pub-summary-ar"
                  rows={2}
                  value={form.summaryAr}
                  onChange={(e) => setForm((p) => ({ ...p, summaryAr: e.target.value }))}
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="pub-body-ar" className="mb-1 block text-xs font-bold text-ink">
                  النص الكامل للمقال أو الإصدار (عربي) *
                </label>
                <textarea
                  id="pub-body-ar"
                  rows={5}
                  value={form.bodyAr}
                  onChange={(e) => setForm((p) => ({ ...p, bodyAr: e.target.value }))}
                  placeholder="اكتب الفقرات الكاملة هنا..."
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="pub-author-ar" className="mb-1 block text-xs font-bold text-ink">
                  الكاتب / الوحدة المعدّة (عربي)
                </label>
                <input
                  id="pub-author-ar"
                  value={form.authorAr}
                  onChange={(e) => setForm((p) => ({ ...p, authorAr: e.target.value }))}
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3" dir="ltr">
              <div>
                <label htmlFor="pub-title-en" className="mb-1 block text-xs font-bold text-ink">
                  English Title *
                </label>
                <input
                  id="pub-title-en"
                  value={form.titleEn}
                  onChange={(e) => setForm((p) => ({ ...p, titleEn: e.target.value }))}
                  placeholder="Enter news headline or publication title..."
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="pub-summary-en" className="mb-1 block text-xs font-bold text-ink">
                  Executive Summary (EN) *
                </label>
                <textarea
                  id="pub-summary-en"
                  rows={2}
                  value={form.summaryEn}
                  onChange={(e) => setForm((p) => ({ ...p, summaryEn: e.target.value }))}
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="pub-body-en" className="mb-1 block text-xs font-bold text-ink">
                  Full Article / Publication Body (EN) *
                </label>
                <textarea
                  id="pub-body-en"
                  rows={5}
                  value={form.bodyEn}
                  onChange={(e) => setForm((p) => ({ ...p, bodyEn: e.target.value }))}
                  placeholder="Write full paragraphs here..."
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="pub-author-en" className="mb-1 block text-xs font-bold text-ink">
                  Author / Unit (EN)
                </label>
                <input
                  id="pub-author-en"
                  value={form.authorEn}
                  onChange={(e) => setForm((p) => ({ ...p, authorEn: e.target.value }))}
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
                />
              </div>
            </div>
          )}

          {/* Metadata: Tags, Source URL, Image URL */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pub-tags" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الوسوم (مفصولة بفاصلة)' : 'Tags (comma-separated)'}
              </label>
              <input
                id="pub-tags"
                value={form.tagsRaw}
                onChange={(e) => setForm((p) => ({ ...p, tagsRaw: e.target.value }))}
                placeholder="governance, youth, 2026"
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="pub-source" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'رابط المصدر الموثق' : 'Verified Source URL'}
              </label>
              <input
                id="pub-source"
                dir="ltr"
                value={form.sourceUrl}
                onChange={(e) => setForm((p) => ({ ...p, sourceUrl: e.target.value }))}
                placeholder="https://reform.ps/..."
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pub-image" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'رابط صورة الغلاف (اختياري)' : 'Cover Image URL (Optional)'}
              </label>
              <input
                id="pub-image"
                dir="ltr"
                value={form.imageUrl}
                onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                placeholder="https://reform.ps/uploads/..."
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs"
              />
            </div>
            {!editingPost && (
              <div>
                <label htmlFor="pub-original-date" className="mb-1 block text-xs font-bold text-ink">
                  {isAr ? 'تاريخ النشر الأصلي (يُحفظ ويُقفل)' : 'Original Published Date (Locked on Save)'}
                </label>
                <input
                  id="pub-original-date"
                  type="date"
                  value={form.publishedAt}
                  onChange={(e) => setForm((p) => ({ ...p, publishedAt: e.target.value }))}
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-1.5 text-xs"
                />
              </div>
            )}
          </div>

          {/* Publication PDF fields */}
          {form.type === 'publication' && (
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-border-subtle bg-canvas/70 p-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="pub-pdf" className="mb-1 block text-xs font-bold text-ink">
                  {isAr ? 'رابط ملف PDF المباشر' : 'Direct PDF URL'}
                </label>
                <input
                  id="pub-pdf"
                  dir="ltr"
                  value={form.pdfUrl}
                  onChange={(e) => setForm((p) => ({ ...p, pdfUrl: e.target.value }))}
                  placeholder="https://reform.ps/uploads/..."
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="pub-pages" className="mb-1 block text-xs font-bold text-ink">
                  {isAr ? 'عدد الصفحات' : 'Pages'}
                </label>
                <input
                  id="pub-pages"
                  type="number"
                  min={1}
                  value={form.pagesCount}
                  onChange={(e) => setForm((p) => ({ ...p, pagesCount: e.target.value }))}
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs"
                />
              </div>
            </div>
          )}

          {/* Cross-site links: Video picker + Social links + Programs */}
          <div className="space-y-3 rounded-xl border border-border-subtle bg-canvas/60 p-3">
            <div>
              <label htmlFor="pub-video" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'ربط بفيديو من المكتبة' : 'Attach Video from Library'}
              </label>
              <select
                id="pub-video"
                value={form.videoId}
                onChange={(e) => setForm((p) => ({ ...p, videoId: e.target.value }))}
                className="w-full rounded-xl border border-border-strong bg-surface px-2.5 py-2 text-xs"
              >
                <option value="">{isAr ? '— بدون فيديو مرفق —' : '— No attached video —'}</option>
                {videos.map((v) => (
                  <option key={v.id} value={v.id}>
                    {isAr ? v.titleAr : v.titleEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-bold text-ink">
                  {isAr ? 'روابط منصات التواصل' : 'Social Media Cross-Links'}
                </span>
                <button
                  type="button"
                  onClick={addSocialRow}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-deep hover:underline"
                >
                  <Plus className="h-3 w-3" />
                  <span>{isAr ? 'إضافة رابط' : 'Add Link'}</span>
                </button>
              </div>
              {form.socialLinks.map((row, idx) => (
                <div key={idx} className="mb-1.5 flex items-center gap-1.5">
                  <select
                    aria-label="Social platform"
                    value={row.platform}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        socialLinks: p.socialLinks.map((item, i) =>
                          i === idx ? { ...item, platform: e.target.value as ContentPlatform } : item,
                        ),
                      }))
                    }
                    className="rounded-lg border border-border-strong bg-surface px-2 py-1.5 text-xs"
                  >
                    {PLATFORMS.map((pl) => (
                      <option key={pl} value={pl}>
                        {tPlatform(pl)}
                      </option>
                    ))}
                  </select>
                  <input
                    dir="ltr"
                    value={row.url}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        socialLinks: p.socialLinks.map((item, i) =>
                          i === idx ? { ...item, url: e.target.value } : item,
                        ),
                      }))
                    }
                    placeholder="https://..."
                    className="min-w-0 flex-1 rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        socialLinks: p.socialLinks.filter((_, i) => i !== idx),
                      }))
                    }
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-200 text-red-700"
                    aria-label={dict.labels.delete}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-bold text-ink">
                {isAr ? 'ربط ببرامج ريفورم' : 'Link to REFORM Programmes'} ({form.programIds.length})
              </span>
              <div className="portal-scroll max-h-28 space-y-1 overflow-y-auto rounded-lg border border-border-subtle bg-surface p-2">
                {programs.map((prog) => (
                  <label
                    key={prog.id}
                    className="flex items-center gap-2 text-xs text-ink-secondary"
                  >
                    <input
                      type="checkbox"
                      checked={form.programIds.includes(prog.id)}
                      onChange={() => toggleProgramSelection(prog.id)}
                      className="h-3.5 w-3.5 accent-brand"
                    />
                    <span className="truncate">{isAr ? prog.titleAr : prog.titleEn}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="pub-sched" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'تاريخ الجدولة (اختياري)' : 'Schedule Date (Optional)'}
              </label>
              <input
                id="pub-sched"
                type="date"
                value={form.scheduledFor}
                onChange={(e) => setForm((p) => ({ ...p, scheduledFor: e.target.value }))}
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          {/* Live Card Preview */}
          <div className="rounded-2xl border border-dashed border-brand-border bg-brand-tint/50 p-3.5">
            <p className="mb-2 text-[11px] font-extrabold text-brand-text">
              {isAr ? 'معاينة فورية للبطاقة العامة' : 'Live Public Card Preview'}
            </p>
            <div className="rounded-xl border border-border-subtle bg-surface p-3 shadow-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="amber">{tCategory(form.category)}</Badge>
                <Badge variant="neutral">{tPlatform(form.platform)}</Badge>
              </div>
              <h3 className="mt-2 text-sm font-extrabold text-ink">
                {(langTab === 'ar' ? form.titleAr : form.titleEn) ||
                  (isAr ? 'عنوان المنشور يظهر هنا...' : 'Post headline preview...')}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-ink-secondary">
                {(langTab === 'ar' ? form.summaryAr : form.summaryEn) ||
                  (isAr ? 'ملخص المنشور يظهر هنا...' : 'Summary excerpt preview...')}
              </p>
            </div>
          </div>

          {/* Workflow Action Buttons */}
          {(canCreate || (editingPost && canEdit)) && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleSubmit('draft')}
                className="min-h-[38px] rounded-xl border border-border-strong bg-surface px-3.5 text-xs font-bold text-ink hover:bg-surface-subtle"
              >
                {isAr ? 'حفظ كمسودة' : 'Save Draft'}
              </button>
              <button
                type="button"
                onClick={() => handleSubmit('review')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 text-xs font-bold text-blue-800 hover:bg-blue-100"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{isAr ? 'إرسال للمراجعة' : 'Submit Review'}</span>
              </button>
              {canApprove && (
                <>
                  <button
                    type="button"
                    onClick={() => handleSubmit('scheduled')}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-brand-border bg-brand-soft px-3.5 text-xs font-bold text-brand-text hover:bg-brand-border/50"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{isAr ? 'جدولة' : 'Schedule'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSubmit('published')}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-bold text-white hover:bg-brand-deep"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{isAr ? 'نشر الآن' : 'Publish Now'}</span>
                  </button>
                </>
              )}
            </div>
          )}
        </section>

        {/* End Column (7 cols): Filterable Cards List */}
        <section className="space-y-4 lg:col-span-7">
          {/* Search & Status + Platform Chips */}
          <div className="space-y-3 rounded-2xl border border-border-subtle bg-surface p-4 shadow-soft">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isAr ? 'ابحث في العناوين والوسوم والكتّاب...' : 'Search titles, tags, authors...'}
                  aria-label={dict.nav.search}
                  className="w-full rounded-xl border border-border-strong bg-canvas/50 py-2 pe-3 ps-9 text-sm text-ink"
                />
              </div>
              <select
                aria-label={dict.labels.status}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | PublishStatus)}
                className="rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs font-bold text-ink"
              >
                <option value="all">{dict.labels.all}</option>
                <option value="published">{tStatus('published')}</option>
                <option value="review">{tStatus('review')}</option>
                <option value="draft">{tStatus('draft')}</option>
                <option value="scheduled">{tStatus('scheduled')}</option>
                <option value="archived">{tStatus('archived')}</option>
              </select>
            </div>

            <div className="table-scroll flex items-center gap-1.5 overflow-x-auto pb-1">
              {(
                ['all', 'publication', 'website', 'facebook', 'instagram', 'linkedin', 'youtube', 'x'] as const
              ).map((chip) => {
                const active = platformFilter === chip;
                const label =
                  chip === 'all'
                    ? dict.labels.all
                    : chip === 'publication'
                      ? isAr
                        ? 'الإصدارات (PDF)'
                        : 'Publications'
                      : tPlatform(chip);
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setPlatformFilter(chip)}
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                      active
                        ? 'border-charcoal-brand bg-charcoal-brand text-white'
                        : 'border-border-subtle bg-surface-subtle text-ink-secondary hover:border-border-strong'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredPosts.length === 0 ? (
            <EmptyState
              title={dict.labels.noResults}
              description={
                isAr
                  ? 'جرّب تغيير حالة النشر أو مسح كلمات البحث.'
                  : 'Try adjusting status filters or clearing your search query.'
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {filteredPosts.map((post) => (
                <article
                  key={post.id}
                  className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface p-4 shadow-soft transition-shadow hover:shadow-card-hover"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={publishStatusVariant(post.status)} dot>
                        {tStatus(post.status)}
                      </Badge>
                      <Badge variant="neutral">{tPlatform(post.platform)}</Badge>
                      {post.isFeatured && <Badge variant="amber">{dict.labels.featured}</Badge>}
                      {post.pinnedToHero && <Badge variant="info">{dict.labels.pinnedToHero}</Badge>}
                    </div>

                    <h3 className="mt-2.5 line-clamp-2 text-sm font-extrabold text-ink">
                      {isAr ? post.titleAr : post.titleEn}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                      {isAr ? post.summaryAr : post.summaryEn}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-ink-muted">
                      <span className="inline-flex items-center gap-1 font-semibold text-brand-text">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        <span className="tabular-nums">{post.publishedAt}</span>
                      </span>
                      {post.editCount > 0 && (
                        <span className="tabular-nums">
                          • {isAr ? `${post.editCount} تعديل` : `${post.editCount} edits`}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-border-subtle pt-3">
                    {canApprove && post.status !== 'published' && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = transitionPostStatus(post.id, 'published');
                          if (res.ok) {
                            toast.success(
                              isAr ? 'تم اعتماد ونشر المحتوى' : 'Approved and published live',
                            );
                          }
                        }}
                        className="inline-flex h-7 items-center gap-1 rounded-lg bg-olive-brand px-2.5 text-[11px] font-bold text-white hover:bg-olive-brand-deep"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>{isAr ? 'اعتماد' : 'Approve'}</span>
                      </button>
                    )}

                    {canPinHero && post.status === 'published' && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = post.pinnedToHero
                            ? unpinPostFromHero(post.id)
                            : pinPostToHero(post.id);
                          if (res.ok) {
                            toast.info(
                              post.pinnedToHero
                                ? isAr
                                  ? 'أزيل من شرائح الرئيسية'
                                  : 'Unpinned from home hero'
                                : isAr
                                  ? 'ثُبّت في شرائح الرئيسية'
                                  : 'Pinned to home hero carousel',
                            );
                          }
                        }}
                        className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-bold ${
                          post.pinnedToHero
                            ? 'border-blue-200 bg-blue-50 text-blue-800'
                            : 'border-border-subtle text-ink-secondary hover:bg-surface-subtle'
                        }`}
                        title={isAr ? 'تثبيت في الواجهة الرئيسية' : 'Pin to Home Hero'}
                      >
                        <Pin className="h-3 w-3" />
                        <span>{post.pinnedToHero ? (isAr ? 'مثبت' : 'Pinned') : isAr ? 'تثبيت' : 'Pin'}</span>
                      </button>
                    )}

                    {canApprove && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = togglePostFeatured(post.id);
                          if (res.ok) {
                            toast.info(
                              post.isFeatured
                                ? isAr
                                  ? 'أزيل التمييز'
                                  : 'Removed featured flag'
                                : isAr
                                  ? 'تم تمييز المنشور'
                                  : 'Marked as featured',
                            );
                          }
                        }}
                        aria-label={dict.labels.featured}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border ${
                          post.isFeatured
                            ? 'border-brand-border bg-brand-soft text-brand-deep'
                            : 'border-border-subtle text-ink-muted hover:text-ink'
                        }`}
                      >
                        <Star className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setRevisionPost(post)}
                      aria-label={dict.labels.revisionHistory}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle text-ink-secondary hover:bg-surface-subtle"
                    >
                      <History className="h-3.5 w-3.5" />
                    </button>

                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => loadForEdit(post)}
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-border-subtle px-2 text-[11px] font-bold text-ink hover:bg-surface-subtle"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>{dict.labels.edit}</span>
                      </button>
                    )}

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(post)}
                        aria-label={dict.labels.delete}
                        className="ms-auto inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Post Revision History Modal */}
      <Modal
        open={Boolean(revisionPost)}
        onClose={() => setRevisionPost(null)}
        title={dict.labels.revisionHistory}
        subtitle={revisionPost ? (isAr ? revisionPost.titleAr : revisionPost.titleEn) : undefined}
        size="md"
      >
        {revisionPost && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-border bg-brand-soft px-3.5 py-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-brand-text">
                <Lock className="h-3.5 w-3.5" />
                {dict.labels.publishedOn}: <bdi dir="ltr">{revisionPost.publishedAt}</bdi>
              </span>
              {revisionPost.updatedAt && (
                <span className="text-ink-secondary">
                  {dict.labels.updatedOn}:{' '}
                  <bdi dir="ltr">{formatLocaleDate(revisionPost.updatedAt, locale)}</bdi>
                </span>
              )}
            </div>

            {revisionPost.revisions.length === 0 ? (
              <p className="py-6 text-center text-xs text-ink-muted">
                {isAr
                  ? 'لم يتم تسجيل تعديلات لاحقة بعد النشر الأصلي.'
                  : 'No subsequent edits recorded since original publication.'}
              </p>
            ) : (
              <div className="space-y-2">
                {revisionPost.revisions.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-border-subtle bg-canvas/60 px-3.5 py-2.5 text-xs"
                  >
                    <p className="font-bold text-ink">{rev.note}</p>
                    <p className="mt-1 text-[11px] text-ink-muted">
                      {rev.editedBy} ({tRole(rev.role)}) •{' '}
                      <span className="tabular-nums">{rev.editedAt}</span>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Post Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = deletePost(deleteTarget.id);
          setDeleteTarget(null);
          if (res.ok) {
            toast.success(isAr ? 'تم حذف المنشور بنجاح' : 'Post deleted');
          } else {
            toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
          }
        }}
        variant="danger"
        title={isAr ? 'تأكيد حذف المنشور' : 'Delete Content Item?'}
        description={
          deleteTarget
            ? isAr
              ? `سيتم حذف «${deleteTarget.titleAr}» من الموقع العام وسجل الاستوديو.`
              : `Permanently delete "${deleteTarget.titleEn}" from the public website and studio.`
            : ''
        }
        confirmLabel={dict.labels.delete}
        cancelLabel={dict.labels.cancel}
      />
    </div>
  );
}
