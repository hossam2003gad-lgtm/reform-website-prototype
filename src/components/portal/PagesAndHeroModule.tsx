import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  History,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { formatLocaleDate } from '@/i18n/config';
import { usePlatform } from '@/context/PlatformContext';
import type { CustomBlockType, HeroSlideItem } from '@/types/cms';
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  Modal,
  PortalHero,
  Tabs,
  useToast,
} from '@/components/ui';

const BUILTIN_PAGE_SECTIONS: Record<
  string,
  Array<{ id: string; labelAr: string; labelEn: string }>
> = {
  home: [
    { id: 'hero', labelAr: 'شرائح الواجهة الرئيسية', labelEn: 'Hero Carousel' },
    { id: 'metrics', labelAr: 'عدادات الأثر الموثقة', labelEn: 'Animated Impact Counters' },
    { id: 'programs', labelAr: 'البرامج والمشاريع', labelEn: 'Programmes Showcase' },
    { id: 'news', labelAr: 'الأخبار والتحديثات', labelEn: 'Latest News & Social' },
    { id: 'publications', labelAr: 'مكتبة الإصدارات', labelEn: 'Featured Publications' },
    { id: 'videos', labelAr: 'معرض الفيديو الرسمي', labelEn: 'Official Video Showcase' },
    { id: 'partners', labelAr: 'الشركاء والمانحون', labelEn: 'Donors & Partners Strip' },
    { id: 'opportunities', labelAr: 'الفرص والبوابات', labelEn: 'Opportunities & Portals' },
  ],
  about: [
    { id: 'identity', labelAr: 'الهوية والرؤية والرسالة', labelEn: 'Identity, Vision & Mission' },
    { id: 'principles', labelAr: 'المبادئ والأهداف الاستراتيجية', labelEn: 'Guiding Principles & Objectives' },
    { id: 'initiatives', labelAr: 'المبادرات والمنصات', labelEn: 'Affiliated Initiatives' },
    { id: 'governance', labelAr: 'مجلس الإدارة والفريق التنفيذي', labelEn: 'Board & Executive Team' },
  ],
  programs: [
    { id: 'pillars', labelAr: 'المرشحات والمحاور', labelEn: 'Thematic Pillar Filters' },
    { id: 'overarching', labelAr: 'البرامج المحورية', labelEn: 'Overarching Programmes' },
    { id: 'projects', labelAr: 'المشاريع الميدانية', labelEn: 'Field Projects Grid' },
  ],
  publications: [
    { id: 'filters', labelAr: 'شريط البحث والتصفية', labelEn: 'Search & Category Filters' },
    { id: 'library', labelAr: 'قائمة الإصدارات', labelEn: 'Publications Library' },
  ],
  news: [
    { id: 'featured', labelAr: 'الخبر الرئيسي المميز', labelEn: 'Lead Featured Story' },
    { id: 'feed', labelAr: 'تغذية الأخبار والمنصات', labelEn: 'News & Social Feed' },
  ],
  media: [
    { id: 'videos', labelAr: 'معرض الفيديو', labelEn: 'Video Gallery' },
    { id: 'channels', labelAr: 'القنوات الرسمية والصحافة', labelEn: 'Official Channels & Press Kit' },
  ],
  partners: [
    { id: 'stats', labelAr: 'ملخص الشراكات', labelEn: 'Partnership Breakdown' },
    { id: 'directory', labelAr: 'دليل الشركاء والمانحين', labelEn: 'Partners Directory' },
  ],
  opportunities: [
    { id: 'tabs', labelAr: 'تبويبات العطاءات والوظائف والتطوع', labelEn: 'Opportunities Tabs' },
  ],
  contact: [
    { id: 'offices', labelAr: 'بطاقات مكاتب رام الله وغزة', labelEn: 'Ramallah & Gaza Office Cards' },
    { id: 'form', labelAr: 'نموذج التواصل المباشر', labelEn: 'Direct Inquiry Form' },
  ],
};

const BLOCK_TYPE_LABELS: Record<CustomBlockType, { ar: string; en: string }> = {
  rich_text: { ar: 'نص تحريري منسق', en: 'Rich Text Band' },
  stats_band: { ar: 'شريط أرقام ومؤشرات', en: 'Stats Highlight Band' },
  cta_banner: { ar: 'شريط دعوة لإجراء (CTA)', en: 'Call-to-Action Banner' },
  gallery: { ar: 'معرض صور', en: 'Image / Gallery Band' },
  faq: { ar: 'أسئلة شائعة (FAQ)', en: 'FAQ Accordion Block' },
  video_embed: { ar: 'تضمين فيديو', en: 'Video Embed Block' },
};

export function PagesAndHeroModule() {
  const { locale, dict, tRole } = useI18n();
  const isAr = locale === 'ar';
  const toast = useToast();
  const {
    heroSlides,
    pages,
    publishedPosts,
    programs,
    revisions,
    auditLog,
    hasCapability,
    addHeroSlide,
    updateHeroSlide,
    deleteHeroSlide,
    reorderHeroSlide,
    pinPostToHero,
    resetHeroSlides,
    updatePageCms,
    togglePageSectionVisibility,
    addCustomBlock,
    deleteCustomBlock,
    reorderCustomBlock,
    resetPageCms,
    rollbackToRevision,
  } = usePlatform();

  const pageList = useMemo(() => Object.values(pages), [pages]);
  const [selectedKey, setSelectedKey] = useState<string>('hero_slides');
  const [pageSubTab, setPageSubTab] = useState<'header' | 'visibility' | 'blocks'>('header');

  // Hero Slide Modal state
  const [slideModalOpen, setSlideModalOpen] = useState(false);
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const [slideForm, setSlideForm] = useState({
    badgeAr: '',
    badgeEn: '',
    titleAr: '',
    titleEn: '',
    subtitleAr: '',
    subtitleEn: '',
    imageUrl: '',
    primaryAr: 'استعرض برامجنا',
    primaryEn: 'Explore Programmes',
    primaryPath: '/programs',
    secondaryAr: '',
    secondaryEn: '',
    secondaryPath: '',
    active: true,
  });

  // Page header draft form
  const activePage = selectedKey !== 'hero_slides' ? pages[selectedKey] : null;
  const [pageDraft, setPageDraft] = useState({
    eyebrowAr: '',
    eyebrowEn: '',
    titleAr: '',
    titleEn: '',
    subtitleAr: '',
    subtitleEn: '',
    seoTitleAr: '',
    seoTitleEn: '',
    seoDescriptionAr: '',
    seoDescriptionEn: '',
  });

  useEffect(() => {
    if (!activePage) return;
    setPageDraft({
      eyebrowAr: activePage.eyebrowAr,
      eyebrowEn: activePage.eyebrowEn,
      titleAr: activePage.titleAr,
      titleEn: activePage.titleEn,
      subtitleAr: activePage.subtitleAr,
      subtitleEn: activePage.subtitleEn,
      seoTitleAr: activePage.seoTitleAr,
      seoTitleEn: activePage.seoTitleEn,
      seoDescriptionAr: activePage.seoDescriptionAr,
      seoDescriptionEn: activePage.seoDescriptionEn,
    });
  }, [activePage]);

  // Custom block composer
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [blockForm, setBlockForm] = useState({
    type: 'rich_text' as CustomBlockType,
    titleAr: '',
    titleEn: '',
    bodyAr: '',
    bodyEn: '',
    ctaLabelAr: '',
    ctaLabelEn: '',
    ctaPath: '',
    mediaUrl: '',
    visible: true,
  });

  // Import Hero Slide Modal
  const [importModalOpen, setImportModalOpen] = useState(false);

  // Revision History & Rollback Modal
  const [historyOpen, setHistoryOpen] = useState(false);
  const [rollbackId, setRollbackId] = useState<string | null>(null);

  // Confirm dialogs
  const [deleteSlideId, setDeleteSlideId] = useState<string | null>(null);
  const [resetHeroConfirm, setResetHeroConfirm] = useState(false);
  const [resetPageConfirm, setResetPageConfirm] = useState(false);
  const [deleteBlockId, setDeleteBlockId] = useState<string | null>(null);

  const sortedSlides = useMemo(
    () => [...heroSlides].sort((a, b) => a.order - b.order),
    [heroSlides],
  );

  const openNewSlideModal = () => {
    setEditingSlideId(null);
    setSlideForm({
      badgeAr: 'تحديث مؤسسي • 2026',
      badgeEn: 'Institutional Highlight • 2026',
      titleAr: '',
      titleEn: '',
      subtitleAr: '',
      subtitleEn: '',
      imageUrl: '',
      primaryAr: 'اقرأ المزيد',
      primaryEn: 'Learn More',
      primaryPath: '/programs',
      secondaryAr: 'مكتبة الإصدارات',
      secondaryEn: 'Publications',
      secondaryPath: '/publications',
      active: true,
    });
    setSlideModalOpen(true);
  };

  const openEditSlideModal = (slide: HeroSlideItem) => {
    setEditingSlideId(slide.id);
    setSlideForm({
      badgeAr: slide.badgeAr,
      badgeEn: slide.badgeEn,
      titleAr: slide.titleAr,
      titleEn: slide.titleEn,
      subtitleAr: slide.subtitleAr,
      subtitleEn: slide.subtitleEn,
      imageUrl: slide.imageUrl,
      primaryAr: slide.primaryCta.labelAr,
      primaryEn: slide.primaryCta.labelEn,
      primaryPath: slide.primaryCta.path,
      secondaryAr: slide.secondaryCta?.labelAr ?? '',
      secondaryEn: slide.secondaryCta?.labelEn ?? '',
      secondaryPath: slide.secondaryCta?.path ?? '',
      active: slide.active,
    });
    setSlideModalOpen(true);
  };

  const handleSaveSlide = () => {
    if (!slideForm.titleAr.trim() || !slideForm.titleEn.trim()) {
      toast.warning(
        isAr ? 'يرجى إدخال عنوان الشريحة باللغتين' : 'Enter slide title in Arabic and English',
      );
      return;
    }

    const payload: Omit<HeroSlideItem, 'id' | 'order'> = {
      badgeAr: slideForm.badgeAr.trim(),
      badgeEn: slideForm.badgeEn.trim(),
      titleAr: slideForm.titleAr.trim(),
      titleEn: slideForm.titleEn.trim(),
      subtitleAr: slideForm.subtitleAr.trim(),
      subtitleEn: slideForm.subtitleEn.trim(),
      imageUrl: slideForm.imageUrl.trim(),
      primaryCta: {
        labelAr: slideForm.primaryAr.trim() || 'استكشف',
        labelEn: slideForm.primaryEn.trim() || 'Explore',
        path: slideForm.primaryPath.trim() || '/programs',
      },
      secondaryCta:
        slideForm.secondaryPath.trim() && (slideForm.secondaryAr.trim() || slideForm.secondaryEn.trim())
          ? {
              labelAr: slideForm.secondaryAr.trim(),
              labelEn: slideForm.secondaryEn.trim(),
              path: slideForm.secondaryPath.trim(),
            }
          : undefined,
      active: slideForm.active,
    };

    const res = editingSlideId
      ? updateHeroSlide(editingSlideId, payload)
      : addHeroSlide(payload);

    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
      return;
    }
    toast.success(
      editingSlideId
        ? isAr
          ? 'تم تحديث الشريحة الرئيسية'
          : 'Hero slide updated'
        : isAr
          ? 'تمت إضافة الشريحة للواجهة الرئيسية'
          : 'Hero slide added live',
    );
    setSlideModalOpen(false);
  };

  const handleImportProgramSlide = (programId: string) => {
    const prog = programs.find((p) => p.id === programId);
    if (!prog) return;
    const res = addHeroSlide({
      badgeAr: 'برنامج استراتيجي • ريفورم',
      badgeEn: 'Strategic Programme • REFORM',
      titleAr: prog.titleAr,
      titleEn: prog.titleEn,
      subtitleAr: prog.summaryAr,
      subtitleEn: prog.summaryEn,
      imageUrl: prog.coverImage ?? '',
      primaryCta: {
        labelAr: 'تفاصيل البرنامج',
        labelEn: 'Explore Programme',
        path: `/programs/${prog.slug}`,
      },
      secondaryCta: {
        labelAr: 'جميع البرامج',
        labelEn: 'All Programmes',
        path: '/programs',
      },
      active: true,
    });
    if (res.ok) {
      toast.success(
        isAr ? 'تم استيراد البرنامج كشريحة رئيسية' : 'Imported programme into hero carousel',
      );
      setImportModalOpen(false);
    }
  };

  const handleSavePageHeader = () => {
    if (!activePage) return;
    const res = updatePageCms(activePage.pageId, pageDraft, 'Updated page header & SEO metadata');
    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
      return;
    }
    toast.success(
      isAr ? 'تم حفظ ترويسة الصفحة ووسوم SEO' : 'Page header and SEO metadata saved',
    );
  };

  const handleAddBlock = () => {
    if (!activePage || !blockForm.titleAr.trim() || !blockForm.titleEn.trim()) {
      toast.warning(
        isAr ? 'أدخل عنوان البلوك باللغتين العربية والإنجليزية' : 'Enter block title in AR & EN',
      );
      return;
    }
    const res = addCustomBlock(activePage.pageId, {
      type: blockForm.type,
      titleAr: blockForm.titleAr.trim(),
      titleEn: blockForm.titleEn.trim(),
      bodyAr: blockForm.bodyAr.trim(),
      bodyEn: blockForm.bodyEn.trim(),
      ctaLabelAr: blockForm.ctaLabelAr.trim() || undefined,
      ctaLabelEn: blockForm.ctaLabelEn.trim() || undefined,
      ctaPath: blockForm.ctaPath.trim() || undefined,
      mediaUrl: blockForm.mediaUrl.trim() || undefined,
      visible: blockForm.visible,
    });
    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
      return;
    }
    toast.success(isAr ? 'تمت إضافة البلوك المخصص للصفحة' : 'Custom block appended to page');
    setBlockModalOpen(false);
    setBlockForm({
      type: 'rich_text',
      titleAr: '',
      titleEn: '',
      bodyAr: '',
      bodyEn: '',
      ctaLabelAr: '',
      ctaLabelEn: '',
      ctaPath: '',
      mediaUrl: '',
      visible: true,
    });
  };

  return (
    <div className="space-y-6">
      <PortalHero
        eyebrow={isAr ? 'إدارة الصفحات والواجهة' : 'Pages & Hero Studio'}
        title={isAr ? 'محرر الصفحات وشرائح الرئيسية' : 'Pages, Sections & Home Hero Slides'}
        subtitle={
          isAr
            ? 'تحكّم بشرائح الصفحة الرئيسية، العناوين ووسوم SEO لـ 9 صفحات، إظهار وإخفاء الأقسام، وسجل المراجعات مع الاسترجاع الفوري.'
            : 'Manage rotating home hero slides, customize headers and SEO for all 9 public pages, toggle built-in sections, and roll back revisions.'
        }
        actions={
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-border-strong bg-surface px-4 text-sm font-bold text-ink hover:bg-surface-subtle"
          >
            <History className="h-4 w-4 text-brand-deep" aria-hidden="true" />
            <span>
              {isAr ? 'سجل المراجعات والاسترجاع' : 'Revision History'} ({revisions.length})
            </span>
          </button>
        }
      />

      {/* Mobile selector */}
      <div className="lg:hidden">
        <label htmlFor="mobile-page-select" className="mb-1.5 block text-xs font-bold text-ink">
          {isAr ? 'اختر الصفحة أو شرائح الرئيسية' : 'Select Editor Target'}
        </label>
        <select
          id="mobile-page-select"
          value={selectedKey}
          onChange={(e) => setSelectedKey(e.target.value)}
          className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2.5 text-sm font-semibold text-ink"
        >
          {hasCapability('cms.hero') && (
            <option value="hero_slides">
              {isAr ? 'شرائح الواجهة الرئيسية' : 'Home Hero Slides'} ({sortedSlides.length})
            </option>
          )}
          {hasCapability('cms.pages') &&
            pageList.map((p) => (
              <option key={p.pageId} value={p.pageId}>
                {isAr ? p.titleAr : p.titleEn} ({p.route})
              </option>
            ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[290px_minmax(0,1fr)]">
        {/* Start column: Sticky selector list */}
        <aside className="hidden lg:block">
          <div className="sticky top-6 space-y-2 rounded-2xl border border-border-subtle bg-surface p-3 shadow-soft">
            {hasCapability('cms.hero') && (
              <button
                type="button"
                onClick={() => setSelectedKey('hero_slides')}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-start text-sm font-bold transition-colors ${
                  selectedKey === 'hero_slides'
                    ? 'bg-brand-soft text-brand-text ring-1 ring-brand-border'
                    : 'text-ink hover:bg-surface-subtle'
                }`}
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <Sparkles className="h-4 w-4 shrink-0 text-brand-deep" />
                  <span className="truncate">
                    {isAr ? 'شرائح الواجهة الرئيسية' : 'Home Hero Slides'}
                  </span>
                </span>
                <Badge variant="amber" size="sm">
                  {sortedSlides.length}
                </Badge>
              </button>
            )}

            {hasCapability('cms.pages') && (
              <>
                <div className="px-2 pt-2 text-[11px] font-extrabold uppercase text-ink-muted">
                  {isAr ? 'صفحات الموقع (9)' : 'Public Pages (9)'}
                </div>
                <div className="space-y-1">
                  {pageList.map((page) => {
                    const active = selectedKey === page.pageId;
                    return (
                      <button
                        key={page.pageId}
                        type="button"
                        onClick={() => setSelectedKey(page.pageId)}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-start transition-colors ${
                          active
                            ? 'bg-charcoal-brand text-white'
                            : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold">
                            {isAr ? page.titleAr : page.titleEn}
                          </p>
                          <p
                            className={`truncate text-[11px] ${
                              active ? 'text-white/70' : 'text-ink-muted'
                            }`}
                          >
                            <bdi dir="ltr">{page.route}</bdi>
                          </p>
                        </div>
                        {page.customBlocks.length > 0 && (
                          <span className="tabular-nums rounded-full bg-amber-brand-emblem/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-brand-deep">
                            +{page.customBlocks.length}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </aside>

        {/* Main Editor Column */}
        <div className="min-w-0 space-y-5">
          {selectedKey === 'hero_slides' ? (
            <section className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-ink">
                    {isAr ? 'إدارة شرائح الواجهة الرئيسية' : 'Home Hero Carousel Manager'}
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {isAr
                      ? 'تظهر الشرائح النشطة فقط في الواجهة الرئيسية للموقع العام.'
                      : 'Active slides appear live in the public homepage hero carousel.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setImportModalOpen(true)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-brand-border bg-brand-soft px-3.5 text-xs font-bold text-brand-text hover:bg-brand-border/50"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>{isAr ? 'استيراد من منشور/برنامج' : 'Import Post / Program'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={openNewSlideModal}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-brand px-3.5 text-xs font-bold text-white hover:bg-brand-deep"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{isAr ? 'شريحة مخصصة' : 'Custom Slide'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetHeroConfirm(true)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border-strong px-3 text-xs font-bold text-ink hover:bg-surface-subtle"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{dict.labels.reset}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {sortedSlides.map((slide, idx) => (
                  <div
                    key={slide.id}
                    className={`rounded-2xl border p-4 transition-opacity ${
                      slide.active
                        ? 'border-border-subtle bg-canvas/50'
                        : 'border-dashed border-border-strong bg-surface-subtle/50 opacity-65'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={slide.active ? 'olive' : 'neutral'} dot>
                            {slide.active
                              ? isAr
                                ? 'نشطة'
                                : 'Active'
                              : isAr
                                ? 'مخفية'
                                : 'Inactive'}
                          </Badge>
                          <Badge variant="amber">
                            {isAr ? slide.badgeAr : slide.badgeEn}
                          </Badge>
                          {slide.pinnedFromPostId && (
                            <Badge variant="info">
                              {isAr ? 'مثبتة من منشور' : 'Pinned Post'}
                            </Badge>
                          )}
                        </div>
                        <h3 className="mt-2 text-sm font-extrabold text-ink">
                          {isAr ? slide.titleAr : slide.titleEn}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs text-ink-secondary">
                          {isAr ? slide.subtitleAr : slide.subtitleEn}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-ink-muted">
                          <span>
                            CTA 1: <strong>{isAr ? slide.primaryCta.labelAr : slide.primaryCta.labelEn}</strong>{' '}
                            (<bdi dir="ltr">{slide.primaryCta.path}</bdi>)
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => reorderHeroSlide(slide.id, 'up')}
                          aria-label={isAr ? 'أعلى' : 'Move up'}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === sortedSlides.length - 1}
                          onClick={() => reorderHeroSlide(slide.id, 'down')}
                          aria-label={isAr ? 'أسفل' : 'Move down'}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const res = updateHeroSlide(slide.id, { active: !slide.active });
                            if (res.ok) {
                              toast.info(
                                slide.active
                                  ? isAr
                                    ? 'تم إيقاف عرض الشريحة'
                                    : 'Slide deactivated'
                                  : isAr
                                    ? 'تم تفعيل الشريحة'
                                    : 'Slide activated',
                              );
                            }
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-border-subtle bg-surface px-2.5 text-xs font-semibold text-ink-secondary hover:bg-surface-subtle"
                        >
                          {slide.active ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditSlideModal(slide)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-border-subtle bg-surface px-2.5 text-xs font-semibold text-ink hover:bg-surface-subtle"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>{dict.labels.edit}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteSlideId(slide.id)}
                          aria-label={dict.labels.delete}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-surface text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : activePage ? (
            <section className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-ink">
                    {isAr ? activePage.titleAr : activePage.titleEn}
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    <bdi dir="ltr">{activePage.route}</bdi>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setResetPageConfirm(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border-strong px-3 text-xs font-bold text-ink hover:bg-surface-subtle"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{isAr ? 'استعادة افتراضي الصفحة' : 'Reset Page'}</span>
                </button>
              </div>

              <Tabs
                value={pageSubTab}
                onChange={setPageSubTab}
                items={[
                  { id: 'header', label: isAr ? 'الترويسة وSEO' : 'Header & SEO' },
                  {
                    id: 'visibility',
                    label: isAr ? 'إظهار الأقسام' : 'Sections Visibility',
                    badge: activePage.hiddenSectionIds.length > 0 ? `${activePage.hiddenSectionIds.length} ${isAr ? 'مخفي' : 'hidden'}` : undefined,
                  },
                  {
                    id: 'blocks',
                    label: isAr ? 'البلوكات المخصصة' : 'Custom Blocks',
                    badge: activePage.customBlocks.length,
                  },
                ]}
                className="mb-5"
              />

              {pageSubTab === 'header' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="pg-eye-ar" className="mb-1 block text-xs font-bold text-ink">
                        {isAr ? 'الشارة العلوية (عربي)' : 'Eyebrow (AR)'}
                      </label>
                      <input
                        id="pg-eye-ar"
                        dir="rtl"
                        value={pageDraft.eyebrowAr}
                        onChange={(e) => setPageDraft((p) => ({ ...p, eyebrowAr: e.target.value }))}
                        className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="pg-eye-en" className="mb-1 block text-xs font-bold text-ink">
                        {isAr ? 'الشارة العلوية (إنجليزي)' : 'Eyebrow (EN)'}
                      </label>
                      <input
                        id="pg-eye-en"
                        dir="ltr"
                        value={pageDraft.eyebrowEn}
                        onChange={(e) => setPageDraft((p) => ({ ...p, eyebrowEn: e.target.value }))}
                        className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="pg-title-ar" className="mb-1 block text-xs font-bold text-ink">
                        {isAr ? 'عنوان الصفحة (عربي)' : 'Page Title (AR)'}
                      </label>
                      <input
                        id="pg-title-ar"
                        dir="rtl"
                        value={pageDraft.titleAr}
                        onChange={(e) => setPageDraft((p) => ({ ...p, titleAr: e.target.value }))}
                        className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="pg-title-en" className="mb-1 block text-xs font-bold text-ink">
                        {isAr ? 'عنوان الصفحة (إنجليزي)' : 'Page Title (EN)'}
                      </label>
                      <input
                        id="pg-title-en"
                        dir="ltr"
                        value={pageDraft.titleEn}
                        onChange={(e) => setPageDraft((p) => ({ ...p, titleEn: e.target.value }))}
                        className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="pg-sub-ar" className="mb-1 block text-xs font-bold text-ink">
                        {isAr ? 'الوصف التعريفي (عربي)' : 'Subtitle (AR)'}
                      </label>
                      <textarea
                        id="pg-sub-ar"
                        dir="rtl"
                        rows={3}
                        value={pageDraft.subtitleAr}
                        onChange={(e) => setPageDraft((p) => ({ ...p, subtitleAr: e.target.value }))}
                        className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="pg-sub-en" className="mb-1 block text-xs font-bold text-ink">
                        {isAr ? 'الوصف التعريفي (إنجليزي)' : 'Subtitle (EN)'}
                      </label>
                      <textarea
                        id="pg-sub-en"
                        dir="ltr"
                        rows={3}
                        value={pageDraft.subtitleEn}
                        onChange={(e) => setPageDraft((p) => ({ ...p, subtitleEn: e.target.value }))}
                        className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border-subtle bg-canvas/70 p-4">
                    <h3 className="mb-3 text-xs font-extrabold text-ink">
                      {isAr ? 'وسوم محركات البحث (SEO Metadata)' : 'Search Engine Optimization (SEO)'}
                    </h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="seo-t-ar" className="mb-1 block text-xs font-semibold text-ink">
                          SEO Title (AR)
                        </label>
                        <input
                          id="seo-t-ar"
                          dir="rtl"
                          value={pageDraft.seoTitleAr}
                          onChange={(e) => setPageDraft((p) => ({ ...p, seoTitleAr: e.target.value }))}
                          className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="seo-t-en" className="mb-1 block text-xs font-semibold text-ink">
                          SEO Title (EN)
                        </label>
                        <input
                          id="seo-t-en"
                          dir="ltr"
                          value={pageDraft.seoTitleEn}
                          onChange={(e) => setPageDraft((p) => ({ ...p, seoTitleEn: e.target.value }))}
                          className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="seo-d-ar" className="mb-1 block text-xs font-semibold text-ink">
                          SEO Description (AR)
                        </label>
                        <textarea
                          id="seo-d-ar"
                          dir="rtl"
                          rows={2}
                          value={pageDraft.seoDescriptionAr}
                          onChange={(e) =>
                            setPageDraft((p) => ({ ...p, seoDescriptionAr: e.target.value }))
                          }
                          className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="seo-d-en" className="mb-1 block text-xs font-semibold text-ink">
                          SEO Description (EN)
                        </label>
                        <textarea
                          id="seo-d-en"
                          dir="ltr"
                          rows={2}
                          value={pageDraft.seoDescriptionEn}
                          onChange={(e) =>
                            setPageDraft((p) => ({ ...p, seoDescriptionEn: e.target.value }))
                          }
                          className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleSavePageHeader}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-deep"
                    >
                      <Save className="h-4 w-4" aria-hidden="true" />
                      <span>{dict.labels.savePublish}</span>
                    </button>
                  </div>
                </div>
              )}

              {pageSubTab === 'visibility' && (
                <div className="space-y-2.5">
                  {(BUILTIN_PAGE_SECTIONS[activePage.pageId] ?? []).map((sec) => {
                    const isHidden = activePage.hiddenSectionIds.includes(sec.id);
                    return (
                      <div
                        key={sec.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-canvas/50 px-4 py-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-ink">
                            {isAr ? sec.labelAr : sec.labelEn}
                          </p>
                          <p className="text-xs text-ink-muted">
                            <bdi dir="ltr">#{sec.id}</bdi>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const res = togglePageSectionVisibility(activePage.pageId, sec.id);
                            if (res.ok) {
                              toast.info(
                                isHidden
                                  ? isAr
                                    ? 'تم إظهار القسم على الموقع العام'
                                    : 'Section made visible'
                                  : isAr
                                    ? 'تم إخفاء القسم مؤقتاً'
                                    : 'Section hidden from public page',
                              );
                            }
                          }}
                          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold ${
                            isHidden
                              ? 'border-border-strong bg-surface text-ink-muted'
                              : 'border-olive-brand-border bg-olive-brand-soft text-olive-brand-deep'
                          }`}
                        >
                          {isHidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          <span>{isHidden ? (isAr ? 'مخفي' : 'Hidden') : isAr ? 'ظاهر' : 'Visible'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {pageSubTab === 'blocks' && (
                <div className="space-y-4">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setBlockModalOpen(true)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-bold text-white hover:bg-brand-deep"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{isAr ? 'إضافة بلوك محتوى مخصص' : 'Add Custom Content Block'}</span>
                    </button>
                  </div>

                  {activePage.customBlocks.length === 0 ? (
                    <EmptyState
                      title={isAr ? 'لا توجد بلوكات مخصصة بعد' : 'No Custom Blocks Yet'}
                      description={
                        isAr
                          ? 'أضف بلوك نص منسق، شريط أرقام، دعوة لإجراء (CTA)، أسئلة شائعة، أو تضمين فيديو.'
                          : 'Append custom rich text, stats bands, CTA banners, FAQ blocks, or video embeds to this page.'
                      }
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {[...activePage.customBlocks]
                        .sort((a, b) => a.order - b.order)
                        .map((blk, idx, arr) => (
                          <div
                            key={blk.id}
                            className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border-subtle bg-canvas/50 p-4"
                          >
                            <div className="min-w-0 flex-1">
                              <Badge variant="amber">
                                {isAr ? BLOCK_TYPE_LABELS[blk.type].ar : BLOCK_TYPE_LABELS[blk.type].en}
                              </Badge>
                              <h4 className="mt-1.5 text-sm font-bold text-ink">
                                {isAr ? blk.titleAr : blk.titleEn}
                              </h4>
                              <p className="mt-1 line-clamp-2 text-xs text-ink-secondary">
                                {isAr ? blk.bodyAr : blk.bodyEn}
                              </p>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => reorderCustomBlock(activePage.pageId, blk.id, 'up')}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface disabled:opacity-35"
                                aria-label="Up"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === arr.length - 1}
                                onClick={() => reorderCustomBlock(activePage.pageId, blk.id, 'down')}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface disabled:opacity-35"
                                aria-label="Down"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteBlockId(blk.id)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-surface text-red-700 hover:bg-red-50"
                                aria-label={dict.labels.delete}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          ) : null}
        </div>
      </div>

      {/* Add / Edit Hero Slide Modal */}
      <Modal
        open={slideModalOpen}
        onClose={() => setSlideModalOpen(false)}
        title={
          editingSlideId
            ? isAr
              ? 'تعديل الشريحة الرئيسية'
              : 'Edit Hero Slide'
            : isAr
              ? 'إضافة شريحة رئيسية جديدة'
              : 'Create Hero Slide'
        }
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSlideModalOpen(false)}
              className="min-h-[40px] rounded-xl border border-border-strong bg-surface px-4 text-sm font-semibold text-ink"
            >
              {dict.labels.cancel}
            </button>
            <button
              type="button"
              onClick={handleSaveSlide}
              className="min-h-[40px] rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-deep"
            >
              {dict.labels.save}
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sl-badge-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الشارة (عربي)' : 'Badge (AR)'}
              </label>
              <input
                id="sl-badge-ar"
                dir="rtl"
                value={slideForm.badgeAr}
                onChange={(e) => setSlideForm((p) => ({ ...p, badgeAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sl-badge-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الشارة (إنجليزي)' : 'Badge (EN)'}
              </label>
              <input
                id="sl-badge-en"
                dir="ltr"
                value={slideForm.badgeEn}
                onChange={(e) => setSlideForm((p) => ({ ...p, badgeEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sl-title-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'العنوان (عربي) *' : 'Title (AR) *'}
              </label>
              <input
                id="sl-title-ar"
                dir="rtl"
                value={slideForm.titleAr}
                onChange={(e) => setSlideForm((p) => ({ ...p, titleAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sl-title-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'العنوان (إنجليزي) *' : 'Title (EN) *'}
              </label>
              <input
                id="sl-title-en"
                dir="ltr"
                value={slideForm.titleEn}
                onChange={(e) => setSlideForm((p) => ({ ...p, titleEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sl-sub-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'النص الفرعي (عربي)' : 'Subtitle (AR)'}
              </label>
              <textarea
                id="sl-sub-ar"
                dir="rtl"
                rows={2}
                value={slideForm.subtitleAr}
                onChange={(e) => setSlideForm((p) => ({ ...p, subtitleAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sl-sub-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'النص الفرعي (إنجليزي)' : 'Subtitle (EN)'}
              </label>
              <textarea
                id="sl-sub-en"
                dir="ltr"
                rows={2}
                value={slideForm.subtitleEn}
                onChange={(e) => setSlideForm((p) => ({ ...p, subtitleEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sl-img" className="mb-1 block text-xs font-bold text-ink">
              {isAr ? 'رابط الصورة (HTTPS اختياري)' : 'Image URL (optional HTTPS)'}
            </label>
            <input
              id="sl-img"
              dir="ltr"
              value={slideForm.imageUrl}
              onChange={(e) => setSlideForm((p) => ({ ...p, imageUrl: e.target.value }))}
              placeholder="https://reform.ps/uploads/..."
              className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="sl-cta1-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'زر الإجراء 1 (عربي)' : 'Primary CTA (AR)'}
              </label>
              <input
                id="sl-cta1-ar"
                dir="rtl"
                value={slideForm.primaryAr}
                onChange={(e) => setSlideForm((p) => ({ ...p, primaryAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sl-cta1-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'زر الإجراء 1 (إنجليزي)' : 'Primary CTA (EN)'}
              </label>
              <input
                id="sl-cta1-en"
                dir="ltr"
                value={slideForm.primaryEn}
                onChange={(e) => setSlideForm((p) => ({ ...p, primaryEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sl-cta1-path" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'رابط الزر 1' : 'Primary Path'}
              </label>
              <input
                id="sl-cta1-path"
                dir="ltr"
                value={slideForm.primaryPath}
                onChange={(e) => setSlideForm((p) => ({ ...p, primaryPath: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold text-ink">
            <input
              type="checkbox"
              checked={slideForm.active}
              onChange={(e) => setSlideForm((p) => ({ ...p, active: e.target.checked }))}
              className="h-4 w-4 accent-brand"
            />
            <span>{isAr ? 'تفعيل الشريحة في الواجهة الرئيسية' : 'Active on public homepage'}</span>
          </label>
        </div>
      </Modal>

      {/* Import from Post or Program Modal */}
      <Modal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        title={isAr ? 'استيراد سريع إلى شرائح الرئيسية' : '1-Click Import to Home Hero'}
        size="lg"
      >
        <div className="space-y-5">
          <div>
            <h3 className="mb-2 text-xs font-extrabold uppercase text-ink-muted">
              {isAr ? 'من أحدث المنشورات المنشورة' : 'From Published News & Publications'}
            </h3>
            <div className="space-y-2">
              {publishedPosts.slice(0, 6).map((post) => (
                <div
                  key={post.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-canvas/60 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-ink">
                      {isAr ? post.titleAr : post.titleEn}
                    </p>
                    <p className="text-[11px] text-ink-muted">{post.publishedAt}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const res = pinPostToHero(post.id);
                      if (res.ok) {
                        toast.success(
                          isAr ? 'تم تثبيت المنشور في الواجهة الرئيسية' : 'Post pinned to home hero',
                        );
                        setImportModalOpen(false);
                      }
                    }}
                    className="shrink-0 rounded-lg bg-brand px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-deep"
                  >
                    {isAr ? 'تثبيت' : 'Pin Slide'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-extrabold uppercase text-ink-muted">
              {isAr ? 'من البرامج والمشاريع' : 'From Programmes & Field Projects'}
            </h3>
            <div className="space-y-2">
              {programs.slice(0, 5).map((prog) => (
                <div
                  key={prog.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-canvas/60 px-3.5 py-2.5"
                >
                  <p className="truncate text-xs font-bold text-ink">
                    {isAr ? prog.titleAr : prog.titleEn}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleImportProgramSlide(prog.id)}
                    className="shrink-0 rounded-lg border border-brand-border bg-brand-soft px-3 py-1.5 text-xs font-bold text-brand-text hover:bg-brand-border/50"
                  >
                    {isAr ? 'استيراد' : 'Import'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* Add Custom Content Block Modal */}
      <Modal
        open={blockModalOpen}
        onClose={() => setBlockModalOpen(false)}
        title={isAr ? 'إضافة بلوك محتوى مخصص' : 'Add Custom Content Block'}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setBlockModalOpen(false)}
              className="min-h-[40px] rounded-xl border border-border-strong px-4 text-sm font-semibold"
            >
              {dict.labels.cancel}
            </button>
            <button
              type="button"
              onClick={handleAddBlock}
              className="min-h-[40px] rounded-xl bg-brand px-4 text-sm font-bold text-white"
            >
              {dict.labels.create}
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div>
            <label htmlFor="blk-type" className="mb-1 block text-xs font-bold text-ink">
              {isAr ? 'نوع البلوك' : 'Block Type'}
            </label>
            <select
              id="blk-type"
              value={blockForm.type}
              onChange={(e) =>
                setBlockForm((p) => ({ ...p, type: e.target.value as CustomBlockType }))
              }
              className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm"
            >
              {(Object.keys(BLOCK_TYPE_LABELS) as CustomBlockType[]).map((t) => (
                <option key={t} value={t}>
                  {isAr ? BLOCK_TYPE_LABELS[t].ar : BLOCK_TYPE_LABELS[t].en}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="blk-t-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'العنوان (عربي) *' : 'Title (AR) *'}
              </label>
              <input
                id="blk-t-ar"
                dir="rtl"
                value={blockForm.titleAr}
                onChange={(e) => setBlockForm((p) => ({ ...p, titleAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="blk-t-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'العنوان (إنجليزي) *' : 'Title (EN) *'}
              </label>
              <input
                id="blk-t-en"
                dir="ltr"
                value={blockForm.titleEn}
                onChange={(e) => setBlockForm((p) => ({ ...p, titleEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="blk-b-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'المحتوى (عربي)' : 'Body (AR)'}
              </label>
              <textarea
                id="blk-b-ar"
                dir="rtl"
                rows={3}
                value={blockForm.bodyAr}
                onChange={(e) => setBlockForm((p) => ({ ...p, bodyAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="blk-b-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'المحتوى (إنجليزي)' : 'Body (EN)'}
              </label>
              <textarea
                id="blk-b-en"
                dir="ltr"
                rows={3}
                value={blockForm.bodyEn}
                onChange={(e) => setBlockForm((p) => ({ ...p, bodyEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
          </div>
          {blockForm.type === 'video_embed' && (
            <div>
              <label htmlFor="blk-media" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'رابط الفيديو (YouTube/Vimeo/MP4)' : 'Video URL (YouTube/Vimeo/MP4)'}
              </label>
              <input
                id="blk-media"
                dir="ltr"
                value={blockForm.mediaUrl}
                onChange={(e) => setBlockForm((p) => ({ ...p, mediaUrl: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
          )}
        </div>
      </Modal>

      {/* Revision History & 1-Click Rollback Modal */}
      <Modal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title={isAr ? 'سجل المراجعات والاسترجاع الفوري' : 'Revision Snapshots & Audit History'}
        subtitle={
          isAr
            ? 'يمكنك استعادة أي لقطة سابقة لنظام إدارة المحتوى بنقرة واحدة مع توثيق العملية.'
            : 'Roll back to any captured CMS snapshot in one click with full audit logging.'
        }
        size="xl"
      >
        <div className="space-y-6">
          <div>
            <h3 className="mb-2.5 text-xs font-extrabold uppercase text-ink-muted">
              {isAr ? 'اللقطات المحفوظة (Snapshots)' : 'Captured Snapshots'} ({revisions.length})
            </h3>
            {revisions.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border-strong p-4 text-center text-xs text-ink-muted">
                {isAr
                  ? 'ستظهر هنا لقطات الاسترجاع تلقائياً عند تعديل الصفحات أو القوائم أو الشرائح.'
                  : 'Snapshots appear here automatically whenever pages, menus, or hero slides are saved.'}
              </p>
            ) : (
              <div className="space-y-2">
                {revisions.map((rev) => (
                  <div
                    key={rev.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-canvas/60 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="amber">{rev.scope}</Badge>
                        <span className="text-xs font-bold text-ink">{rev.note}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-ink-muted">
                        {rev.actorName} ({tRole(rev.actorRole)}) •{' '}
                        <span className="tabular-nums">{formatLocaleDate(rev.createdAt, locale)}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRollbackId(rev.id)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-brand-border bg-brand-soft px-3 text-xs font-bold text-brand-text hover:bg-brand-border/50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{isAr ? 'استرجاع' : 'Rollback'}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="mb-2.5 text-xs font-extrabold uppercase text-ink-muted">
              {isAr ? 'أحدث عمليات التدقيق' : 'Recent Audit Events'}
            </h3>
            <div className="space-y-2">
              {auditLog.slice(0, 8).map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-xs"
                >
                  <p className="font-bold text-ink">{isAr ? ev.summaryAr : ev.summaryEn}</p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    {ev.actorName} • {formatLocaleDate(ev.timestamp, locale)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* Confirmations */}
      <ConfirmDialog
        open={Boolean(deleteSlideId)}
        onClose={() => setDeleteSlideId(null)}
        onConfirm={() => {
          if (!deleteSlideId) return;
          const res = deleteHeroSlide(deleteSlideId);
          setDeleteSlideId(null);
          if (res.ok) toast.success(isAr ? 'تم حذف الشريحة' : 'Hero slide deleted');
        }}
        variant="danger"
        title={isAr ? 'حذف الشريحة الرئيسية؟' : 'Delete Hero Slide?'}
        confirmLabel={dict.labels.delete}
        cancelLabel={dict.labels.cancel}
      />

      <ConfirmDialog
        open={resetHeroConfirm}
        onClose={() => setResetHeroConfirm(false)}
        onConfirm={() => {
          const res = resetHeroSlides();
          setResetHeroConfirm(false);
          if (res.ok) toast.success(isAr ? 'تمت استعادة الشرائح الافتراضية' : 'Hero slides reset');
        }}
        variant="danger"
        title={isAr ? 'استعادة الشرائح الافتراضية؟' : 'Reset Hero Slides?'}
        confirmLabel={dict.labels.reset}
        cancelLabel={dict.labels.cancel}
      />

      <ConfirmDialog
        open={resetPageConfirm}
        onClose={() => setResetPageConfirm(false)}
        onConfirm={() => {
          if (!activePage) return;
          const res = resetPageCms(activePage.pageId);
          setResetPageConfirm(false);
          if (res.ok) toast.success(isAr ? 'تمت استعادة إعدادات الصفحة' : 'Page reset to defaults');
        }}
        variant="danger"
        title={isAr ? 'استعادة افتراضي هذه الصفحة؟' : 'Reset This Page to Defaults?'}
        confirmLabel={dict.labels.reset}
        cancelLabel={dict.labels.cancel}
      />

      <ConfirmDialog
        open={Boolean(deleteBlockId)}
        onClose={() => setDeleteBlockId(null)}
        onConfirm={() => {
          if (!activePage || !deleteBlockId) return;
          const res = deleteCustomBlock(activePage.pageId, deleteBlockId);
          setDeleteBlockId(null);
          if (res.ok) toast.success(isAr ? 'تم حذف البلوك' : 'Custom block deleted');
        }}
        variant="danger"
        title={isAr ? 'حذف البلوك المخصص؟' : 'Delete Custom Block?'}
        confirmLabel={dict.labels.delete}
        cancelLabel={dict.labels.cancel}
      />

      <ConfirmDialog
        open={Boolean(rollbackId)}
        onClose={() => setRollbackId(null)}
        onConfirm={() => {
          if (!rollbackId) return;
          const res = rollbackToRevision(rollbackId);
          setRollbackId(null);
          setHistoryOpen(false);
          if (res.ok) {
            toast.success(isAr ? 'تم الاسترجاع بنجاح' : 'Rolled back to selected snapshot');
          } else {
            toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Rollback failed'));
          }
        }}
        variant="primary"
        title={isAr ? 'تأكيد الاسترجاع إلى هذه النسخة؟' : 'Confirm Rollback to Snapshot?'}
        description={
          isAr
            ? 'سيتم حفظ الحالة الحالية تلقائياً قبل الاسترجاع لضمان عدم فقدان أي بيانات.'
            : 'Your current state will be snapshotted first so you can undo this rollback anytime.'
        }
        confirmLabel={isAr ? 'استرجاع الآن' : 'Rollback Now'}
        cancelLabel={dict.labels.cancel}
      />
    </div>
  );
}
