import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Film,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Lightbulb,
  Link2,
  Megaphone,
  MousePointerClick,
  Newspaper,
  Send,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { usePlatform } from '@/context/PlatformContext';
import { sanitizeMediaUrl } from '@/lib/mediaSanitizer';
import type {
  ContentPlatform,
  ContentType,
  SocialLinkReference,
  StoryAccentTheme,
} from '@/types/cms';
import { Badge, Modal, PortalHero, useToast } from '@/components/ui';
import type { PortalSectionId } from '@/components/portal/portalTypes';
import { SocialPostImporterCard } from '@/components/portal/SocialPostImporterCard';
import type { CraftedSmartPost } from '@/lib/socialPostExtractor';

export interface SimpleStaffHubModuleProps {
  onNavigateSection: (section: PortalSectionId) => void;
}

const STORY_PATH_OPTIONS = [
  { path: '/', ar: 'الصفحة الرئيسية', en: 'Home Page' },
  { path: '/programs', ar: 'البرامج والمشاريع', en: 'Programs & Projects' },
  { path: '/media', ar: 'الأخبار والمركز الإعلامي', en: 'News & Media Center' },
  { path: '/publications', ar: 'الإصدارات والأوراق السياساتية', en: 'Publications & Policy Papers' },
  { path: '/opportunities', ar: 'الفرص والوظائف والعطاءات', en: 'Opportunities & Tenders' },
  { path: '/about', ar: 'عن مؤسسة REFORM', en: 'About REFORM' },
  { path: '/contact', ar: 'تواصل معنا', en: 'Contact Us' },
];

const ACCENT_THEMES: Array<{
  id: StoryAccentTheme;
  labelAr: string;
  labelEn: string;
  swatch: string;
}> = [
  { id: 'amber', labelAr: 'ذهبي ريفورم', labelEn: 'REFORM Amber', swatch: 'bg-amber-brand-emblem' },
  { id: 'olive', labelAr: 'زيتوني فلسطيني', labelEn: 'Olive Green', swatch: 'bg-olive-brand' },
  { id: 'charcoal', labelAr: 'فحمي مؤسسي', labelEn: 'Charcoal', swatch: 'bg-charcoal-brand' },
  { id: 'terracotta', labelAr: 'تيراكوتا دافئ', labelEn: 'Warm Terracotta', swatch: 'bg-orange-700' },
];

export function SimpleStaffHubModule({ onNavigateSection }: SimpleStaffHubModuleProps) {
  const { locale, localizePath, tCategory } = useI18n();
  const isAr = locale === 'ar';
  const navigate = useNavigate();
  const toast = useToast();
  const {
    currentUser,
    siteSettings,
    aiSettings,
    posts,
    programs,
    videos,
    stories,
    submissions,
    knowledgeDocs,
    hasCapability,
    hasAnyCapability,
    setInlineEditMode,
    setSimpleStaffMode,
    updateSiteSettings,
    updateAiSettings,
    createPost,
    createVideo,
    createStory,
  } = usePlatform();

  // 3-Step Publish News Wizard State
  const [newsModalOpen, setNewsModalOpen] = useState(false);
  const [newsStep, setNewsStep] = useState<1 | 2 | 3>(1);
  const [lastCraftedPost, setLastCraftedPost] = useState<CraftedSmartPost | null>(null);
  const [newsForm, setNewsForm] = useState({
    type: 'news' as ContentType,
    category: 'news',
    platform: 'website' as ContentPlatform,
    titleAr: '',
    titleEn: '',
    summaryAr: '',
    summaryEn: '',
    bodyAr: '',
    bodyEn: '',
    imageUrl: '',
    sourceUrl: '',
    socialLinks: [] as SocialLinkReference[],
    tags: [] as string[],
    programIds: [] as string[],
    videoId: '',
    publishedAt: '',
    authorAr: '',
    authorEn: '',
    publishNow: true,
    isFeatured: false,
  });

  // 1-Screen Quick Field Story Modal State
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [storyForm, setStoryForm] = useState({
    titleAr: '',
    titleEn: '',
    captionAr: '',
    captionEn: '',
    categoryAr: 'تحديث ميداني',
    categoryEn: 'Field Update',
    accentTheme: 'amber' as StoryAccentTheme,
    imageUrl: '',
    linkedPath: '/programs',
    durationSec: 6,
  });

  const canInlineEdit = hasAnyCapability(['cms.pages', 'publishing.edit']);
  const canCreatePost = hasCapability('publishing.create');
  const canApprovePost = hasCapability('publishing.approve');
  const canManageStories = hasCapability('stories.manage');
  const canManageNav = hasCapability('cms.navigation');
  const canManageVideos = hasCapability('media.manage');
  const canViewInbox = hasCapability('inbox.view');
  const canViewAnalytics = hasCapability('analytics.view');
  const canManageAi = hasCapability('ai.manage');
  const canManageSettings = hasCapability('settings.manage');

  const newInboxCount = submissions.filter((s) => s.status === 'new').length;
  const activeStoriesCount = stories.filter((s) => s.active).length;
  const enabledDocsCount = knowledgeDocs.filter((d) => d.enabled).length;

  const handleLaunchClickToEdit = () => {
    if (!canInlineEdit) {
      toast.warning(
        isAr
          ? 'حسابك الحالي لا يملك صلاحية التعديل المباشر للموقع.'
          : 'Your current role does not have permission for live click-to-edit.',
      );
      return;
    }
    setInlineEditMode(true);
    toast.success(
      isAr ? 'تم تفعيل وضع التعديل المباشر بالنقر!' : 'Click-to-Edit Live Mode Enabled!',
      isAr
        ? 'انقر على أي عنوان أو شريحة أو رقم أثر في الصفحة الرئيسية لتعديله وحفظه فوراً.'
        : 'Click any heading, hero slide, or impact counter on the live homepage to edit and save instantly.',
    );
    navigate(localizePath('/'));
  };

  const openNewsWizard = () => {
    if (!canCreatePost) {
      toast.warning(
        isAr ? 'لا تملك صلاحية إنشاء الأخبار في دورك الحالي.' : 'Your role cannot create news posts.',
      );
      return;
    }
    setNewsStep(1);
    setLastCraftedPost(null);
    setNewsForm({
      type: 'news',
      category: 'news',
      platform: 'website',
      titleAr: '',
      titleEn: '',
      summaryAr: '',
      summaryEn: '',
      bodyAr: '',
      bodyEn: '',
      imageUrl: '',
      sourceUrl: '',
      socialLinks: [],
      tags: [],
      programIds: [],
      videoId: '',
      publishedAt: '',
      authorAr: '',
      authorEn: '',
      publishNow: canApprovePost,
      isFeatured: false,
    });
    setNewsModalOpen(true);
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

  const handleApplyExtractedToWizard = (extracted: CraftedSmartPost) => {
    const linkedVideoId = resolveOrCreateVideoFromCrafted(extracted);
    const nextSourceUrl = extracted.canonicalUrl || extracted.url;
    setLastCraftedPost(extracted);
    setNewsForm((prev) => ({
      ...prev,
      type: extracted.suggestedType,
      category: extracted.suggestedCategory || 'news',
      platform: extracted.platform,
      titleAr: extracted.titleAr || extracted.titleEn,
      titleEn: extracted.titleEn || extracted.titleAr,
      summaryAr: extracted.summaryAr || extracted.summaryEn,
      summaryEn: extracted.summaryEn || extracted.summaryAr,
      bodyAr: extracted.bodyAr || extracted.summaryAr || extracted.bodyEn,
      bodyEn: extracted.bodyEn || extracted.summaryEn || extracted.bodyAr,
      imageUrl: extracted.imageUrl || prev.imageUrl,
      sourceUrl: nextSourceUrl,
      socialLinks:
        extracted.platform !== 'website'
          ? [{ platform: extracted.platform, url: nextSourceUrl }]
          : [],
      tags: extracted.tags,
      programIds: extracted.suggestedProgramIds,
      videoId: linkedVideoId || prev.videoId,
      publishedAt: extracted.publishedAt || prev.publishedAt,
      authorAr: extracted.suggestedAuthorAr || extracted.author || prev.authorAr,
      authorEn: extracted.suggestedAuthorEn || extracted.author || prev.authorEn,
    }));
  };

  const handleQuickPublishExtractedFromWizard = (extracted: CraftedSmartPost) => {
    const titleAr = extracted.titleAr.trim() || extracted.titleEn.trim() || extracted.title.trim();
    const titleEn = extracted.titleEn.trim() || extracted.titleAr.trim() || extracted.title.trim();
    if (!titleAr) {
      toast.warning(
        isAr
          ? 'اضغط «تعبئة النموذج» واكتب عنواناً قصيراً قبل النشر.'
          : 'Click Apply to Composer and enter a short headline before publishing.',
      );
      return;
    }

    const linkedVideoId = resolveOrCreateVideoFromCrafted(extracted);
    const nextSourceUrl = extracted.canonicalUrl || extracted.url;
    const summaryAr = extracted.summaryAr.trim() || extracted.summaryEn.trim() || titleAr;
    const summaryEn = extracted.summaryEn.trim() || extracted.summaryAr.trim() || titleEn;
    const bodyAr = extracted.bodyAr.trim() || summaryAr;
    const bodyEn = extracted.bodyEn.trim() || summaryEn;
    const cleanImage = extracted.imageUrl
      ? sanitizeMediaUrl(extracted.imageUrl, { allowRelative: false })
      : null;

    const res = createPost({
      type: extracted.suggestedType,
      status: canApprovePost ? 'published' : 'review',
      category: extracted.suggestedCategory || 'news',
      platform: extracted.platform,
      titleAr,
      titleEn,
      summaryAr,
      summaryEn,
      bodyAr,
      bodyEn,
      authorAr:
        extracted.suggestedAuthorAr || extracted.author || currentUser?.nameAr || 'فريق التحرير — REFORM',
      authorEn:
        extracted.suggestedAuthorEn || extracted.author || currentUser?.nameEn || 'REFORM Editorial Team',
      imageUrl: cleanImage ?? undefined,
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

    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'تعذر النشر') : (res.errorEn ?? 'Publish failed'));
      return;
    }

    setNewsModalOpen(false);
    setLastCraftedPost(null);
    toast.success(
      canApprovePost
        ? isAr
          ? 'تم توليد ونشر المنشور الذكي على الموقع فوراً!'
          : 'Smart post crafted & published live!'
        : isAr
          ? 'تم توليد المنشور الذكي وإرساله للمراجعة التحريرية!'
          : 'Smart post crafted & submitted for review!',
      isAr ? titleAr : titleEn,
    );
  };

  const handlePublishQuickNews = () => {
    const titleAr = newsForm.titleAr.trim() || newsForm.titleEn.trim();
    const titleEn = newsForm.titleEn.trim() || newsForm.titleAr.trim();
    if (!titleAr) {
      toast.warning(isAr ? 'الرجاء كتابة عنوان الخبر أولاً.' : 'Please enter a headline first.');
      setNewsStep(1);
      return;
    }
    const summaryAr = newsForm.summaryAr.trim() || titleAr;
    const summaryEn = newsForm.summaryEn.trim() || titleEn;
    const bodyAr = newsForm.bodyAr.trim() || summaryAr;
    const bodyEn = newsForm.bodyEn.trim() || summaryEn;
    const cleanImage = newsForm.imageUrl.trim()
      ? sanitizeMediaUrl(newsForm.imageUrl.trim(), { allowRelative: true })
      : undefined;

    if (newsForm.imageUrl.trim() && !cleanImage) {
      toast.error(
        isAr
          ? 'رابط الصورة غير صالح — استخدم رابط https:// صحيح.'
          : 'Invalid image URL — please use a valid https:// link.',
      );
      setNewsStep(2);
      return;
    }

    const res = createPost({
      type: newsForm.type,
      status: newsForm.publishNow && canApprovePost ? 'published' : 'review',
      category: newsForm.category || (newsForm.type === 'campaign' ? 'campaign' : 'news'),
      platform: newsForm.platform,
      titleAr,
      titleEn,
      summaryAr,
      summaryEn,
      bodyAr,
      bodyEn,
      authorAr: newsForm.authorAr || currentUser?.nameAr || 'فريق التحرير — REFORM',
      authorEn: newsForm.authorEn || currentUser?.nameEn || 'REFORM Editorial Team',
      imageUrl: cleanImage ?? undefined,
      sourceUrl: newsForm.sourceUrl.trim() || undefined,
      socialLinks: newsForm.socialLinks,
      tags: newsForm.tags,
      programIds: newsForm.programIds,
      videoId: newsForm.videoId || undefined,
      publishedAt: newsForm.publishedAt.trim() || undefined,
      year: newsForm.publishedAt
        ? Number.parseInt(newsForm.publishedAt.slice(0, 4), 10) || 2026
        : 2026,
      isFeatured: newsForm.isFeatured,
    });

    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'تعذر النشر') : (res.errorEn ?? 'Publish failed'));
      return;
    }

    setNewsModalOpen(false);
    toast.success(
      newsForm.publishNow && canApprovePost
        ? isAr
          ? 'تم نشر الخبر على الموقع فوراً!'
          : 'News published live to the website!'
        : isAr
          ? 'تم إرسال الخبر للمراجعة والاعتماد!'
          : 'News submitted for editorial review!',
      isAr ? titleAr : titleEn,
    );
  };

  const openQuickStoryModal = () => {
    if (!canManageStories) {
      toast.warning(
        isAr ? 'لا تملك صلاحية إضافة القصص الميدانية.' : 'Your role cannot add field stories.',
      );
      return;
    }
    setStoryForm({
      titleAr: '',
      titleEn: '',
      captionAr: '',
      captionEn: '',
      categoryAr: 'تحديث ميداني',
      categoryEn: 'Field Update',
      accentTheme: 'amber',
      imageUrl: '',
      linkedPath: '/programs',
      durationSec: 6,
    });
    setStoryModalOpen(true);
  };

  const handleSaveQuickStory = () => {
    const titleAr = storyForm.titleAr.trim() || storyForm.titleEn.trim();
    const titleEn = storyForm.titleEn.trim() || storyForm.titleAr.trim();
    if (!titleAr) {
      toast.warning(isAr ? 'اكتب عنوان القصة أولاً.' : 'Please enter a story title first.');
      return;
    }
    const cleanImage = storyForm.imageUrl.trim()
      ? sanitizeMediaUrl(storyForm.imageUrl.trim(), { allowRelative: true })
      : undefined;
    if (storyForm.imageUrl.trim() && !cleanImage) {
      toast.error(isAr ? 'رابط الصورة غير صالح.' : 'Invalid image URL.');
      return;
    }

    const res = createStory({
      titleAr,
      titleEn,
      captionAr: storyForm.captionAr.trim() || titleAr,
      captionEn: storyForm.captionEn.trim() || titleEn,
      categoryAr: storyForm.categoryAr.trim() || 'تحديث ميداني',
      categoryEn: storyForm.categoryEn.trim() || 'Field Update',
      accentTheme: storyForm.accentTheme,
      imageUrl: cleanImage ?? undefined,
      authorNameAr: currentUser?.nameAr || 'فريق REFORM الميداني',
      authorNameEn: currentUser?.nameEn || 'REFORM Field Team',
      authorRoleAr: currentUser?.departmentAr || 'فريق البرامج والإعلام',
      authorRoleEn: currentUser?.departmentEn || 'Programs & Media Team',
      publishedAt: new Date().toISOString(),
      durationSec: Math.min(15, Math.max(3, Number(storyForm.durationSec) || 6)),
      linkedPath: storyForm.linkedPath || '/',
      active: true,
    });

    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'تعذر حفظ القصة') : (res.errorEn ?? 'Could not save story'));
      return;
    }

    setStoryModalOpen(false);
    toast.success(
      isAr ? 'تم نشر القصة الميدانية بنجاح!' : 'Field Story Published!',
      isAr
        ? 'ستظهر فوراً في شريط القصص الدائري على الموقع العام.'
        : 'Now live in the circular Stories carousel on the public website.',
    );
  };

  const handleToggleTicker = () => {
    if (!canManageSettings) {
      toast.warning(isAr ? 'تحتاج صلاحية الإعدادات لتغيير الشريط.' : 'Requires site settings permission.');
      return;
    }
    const nextEnabled = !siteSettings.ticker.enabled;
    const res = updateSiteSettings({
      ticker: { ...siteSettings.ticker, enabled: nextEnabled },
    });
    if (res.ok) {
      toast.success(
        nextEnabled
          ? isAr
            ? 'تم إظهار شريط الإعلانات العاجلة على الموقع'
            : 'Announcements Ticker Enabled'
          : isAr
            ? 'تم إخفاء شريط الإعلانات مؤقتاً'
            : 'Announcements Ticker Hidden',
      );
    }
  };

  const handleToggleChatbot = () => {
    if (!canManageAi) {
      toast.warning(isAr ? 'تحتاج صلاحية إدارة المساعد الذكي.' : 'Requires AI Assistant permission.');
      return;
    }
    const nextEnabled = !aiSettings.enabled;
    const res = updateAiSettings({ enabled: nextEnabled });
    if (res.ok) {
      toast.success(
        nextEnabled
          ? isAr
            ? 'تم تفعيل المساعد الذكي (Chatbot) للزوار'
            : 'AI Chatbot Visible to Visitors'
          : isAr
            ? 'تم إيقاف ظهور المساعد الذكي مؤقتاً'
            : 'AI Chatbot Hidden Temporarily',
      );
    }
  };

  const actionCards: Array<{
    id: string;
    stepNum: string;
    titleAr: string;
    titleEn: string;
    descAr: string;
    descEn: string;
    ctaAr: string;
    ctaEn: string;
    badge?: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
    iconBg: string;
    enabled: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'click-to-edit',
      stepNum: '01',
      titleAr: 'تعديل الموقع مباشرة بالنقر',
      titleEn: 'Click-to-Edit Live Website',
      descAr:
        'افتح الموقع العام وانقر مباشرة على أي عنوان أو شريحة أو رقم أثر لتغييره وحفظه فوراً بدون أي كود.',
      descEn:
        'Open the live website and click directly on any heading, hero slide, or impact counter to edit & save visually.',
      ctaAr: 'ابدأ التعديل المرئي الآن',
      ctaEn: 'Launch Visual Editor',
      badge: isAr ? 'الأسهل والأسرع' : 'Easiest',
      icon: MousePointerClick,
      accent: 'border-brand-border bg-gradient-to-br from-brand-soft/80 via-surface to-surface hover:border-brand',
      iconBg: 'bg-brand text-white shadow-gold-glow',
      enabled: canInlineEdit,
      onClick: handleLaunchClickToEdit,
    },
    {
      id: 'import-social-link',
      stepNum: '02',
      titleAr: 'جلب منشور من فيسبوك / يوتيوب / الموقع برابط واحد',
      titleEn: 'Import Facebook / YouTube / Web Post in 1 Link',
      descAr:
        'الصق رابط أي منشور أو فيديو يوتيوب أو مقال من reform.ps ليجلب النظام العنوان والصورة والترجمة تلقائياً ثم انشر بنقرة.',
      descEn:
        'Paste any Facebook, Instagram, YouTube, LinkedIn, or reform.ps URL to auto-fetch title, cover image & bilingual text.',
      ctaAr: 'جلب ونشر من رابط الآن',
      ctaEn: 'Fetch & Publish from Link',
      badge: isAr ? 'جلب تلقائي ذكي' : 'Smart Auto-Fetch',
      icon: Link2,
      accent: 'border-amber-brand/35 bg-gradient-to-br from-brand-tint via-surface to-surface hover:border-brand',
      iconBg: 'bg-brand text-white shadow-gold-glow',
      enabled: canCreatePost,
      onClick: openNewsWizard,
    },
    {
      id: 'quick-news',
      stepNum: '03',
      titleAr: 'انشر خبراً أو منشوراً في 3 خطوات',
      titleEn: 'Publish News in 3 Simple Steps',
      descAr:
        'معالج إرشادي بسيط: اكتب العنوان والملخص، أضف النص والصورة، ثم عاين وانشر فوراً على الموقع.',
      descEn:
        'Guided 3-step wizard: enter headline & summary, attach body text & cover photo, preview and publish.',
      ctaAr: 'افتح معالج النشر السريع',
      ctaEn: 'Start 3-Step Wizard',
      badge: `${posts.length} ${isAr ? 'منشور' : 'posts'}`,
      icon: Newspaper,
      accent: 'border-border-subtle bg-surface hover:border-brand-border',
      iconBg: 'bg-charcoal-brand text-amber-brand-light',
      enabled: canCreatePost,
      onClick: openNewsWizard,
    },
    {
      id: 'quick-story',
      stepNum: '04',
      titleAr: 'أضف قصة ميدانية سريعة',
      titleEn: 'Add Quick Field Story',
      descAr:
        'شارك تحديثاً مصوّراً من الميدان أو الفعاليات ليظهر في حلقات القصص التفاعلية بالصفحة الرئيسية.',
      descEn:
        'Post a quick visual update from the field straight to the circular interactive Stories bar on the homepage.',
      ctaAr: 'إضافة قصة في شاشة واحدة',
      ctaEn: 'Add 1-Screen Story',
      badge: `${activeStoriesCount} ${isAr ? 'نشطة' : 'live'}`,
      icon: Sparkles,
      accent: 'border-border-subtle bg-surface hover:border-olive-brand-border',
      iconBg: 'bg-olive-brand text-white',
      enabled: canManageStories,
      onClick: openQuickStoryModal,
    },
    {
      id: 'edit-menus',
      stepNum: '05',
      titleAr: 'عدّل القوائم المنسدلة',
      titleEn: 'Edit Dropdown Menus',
      descAr:
        'أضف أو أخفِ أو رتّب روابط الشريط العلوي وقائمة «استكشف» وأعمدة التذييل بضغطة زر.',
      descEn:
        'Add, hide, rename, or reorder header dropdowns, Explore mega-menu items, and footer links.',
      ctaAr: 'افتح محرر القوائم',
      ctaEn: 'Open Menu Editor',
      icon: Compass,
      accent: 'border-border-subtle bg-surface hover:border-brand-border',
      iconBg: 'bg-brand-soft text-brand-deep',
      enabled: canManageNav,
      onClick: () => onNavigateSection('navigation'),
    },
    {
      id: 'add-video',
      stepNum: '06',
      titleAr: 'أضف فيديو يوتيوب أو ملف وسائط',
      titleEn: 'Add YouTube Video or Media',
      descAr:
        'الصق رابط يوتيوب أو فيميو وحدد الصفحات والبرامج التي سيظهر عليها الفيديو تلقائياً.',
      descEn:
        'Paste any YouTube or Vimeo link and pick which homepage, media, or program pages display it.',
      ctaAr: 'إدارة مكتبة الفيديو',
      ctaEn: 'Open Video Library',
      icon: Film,
      accent: 'border-border-subtle bg-surface hover:border-brand-border',
      iconBg: 'bg-charcoal-brand-soft text-charcoal-brand',
      enabled: canManageVideos,
      onClick: () => onNavigateSection('videos'),
    },
    {
      id: 'review-inbox',
      stepNum: '07',
      titleAr: 'تصفّح رسائل وطلبات الزوار',
      titleEn: 'Review Visitor Messages & Inbox',
      descAr:
        'راجع رسائل التواصل، طلبات التطوع، التقديم للوظائف، العطاءات، ومقترحات الشراكة.',
      descEn:
        'Review contact messages, volunteer applications, job entries, tenders, and partner proposals.',
      ctaAr: 'افتح صندوق الطلبات',
      ctaEn: 'Open Inbox',
      badge: newInboxCount > 0 ? `${newInboxCount} ${isAr ? 'جديد' : 'new'}` : undefined,
      icon: Inbox,
      accent: 'border-border-subtle bg-surface hover:border-brand-border',
      iconBg: 'bg-amber-brand-soft text-brand-deep',
      enabled: canViewInbox,
      onClick: () => onNavigateSection('inbox'),
    },
    {
      id: 'visitor-analytics',
      stepNum: '08',
      titleAr: 'مراقبة الزوار والكوكيز',
      titleEn: 'Monitor Visitors & Cookies',
      descAr:
        'تعرّف على أكثر الصفحات زيارة، مدة بقاء الزوار، عمق التمرير، والأجهزة المستخدمة بدقة.',
      descEn:
        'See top visited pages, dwell time, scroll depth, mobile vs desktop split, and cookie consent.',
      ctaAr: 'عرض لوحة التحليلات',
      ctaEn: 'Open Analytics',
      icon: Activity,
      accent: 'border-border-subtle bg-surface hover:border-olive-brand-border',
      iconBg: 'bg-olive-brand-soft text-olive-brand-deep',
      enabled: canViewAnalytics,
      onClick: () => onNavigateSection('analytics'),
    },
    {
      id: 'ai-files',
      stepNum: '09',
      titleAr: 'إدارة ملفات الشات بوت الذكي',
      titleEn: 'Manage AI Assistant Files',
      descAr:
        'ارفع ملفات المؤسسة والتقارير التي يجيب المساعد الذكي منها على أسئلة الزوار والشركاء.',
      descEn:
        'Upload institutional briefs and guides that power the AI assistant answers for visitors.',
      ctaAr: 'إدارة ملفات المساعد',
      ctaEn: 'Open AI Knowledge',
      badge: `${enabledDocsCount} ${isAr ? 'ملف' : 'files'}`,
      icon: Bot,
      accent: 'border-border-subtle bg-surface hover:border-brand-border',
      iconBg: 'bg-charcoal-brand text-white',
      enabled: canManageAi,
      onClick: () => onNavigateSection('ai-knowledge'),
    },
  ];

  const DirectionalArrow = isAr ? ArrowLeft : ArrowRight;

  return (
    <div className="space-y-6">
      <PortalHero
        variant="charcoal"
        eyebrow={
          <span className="inline-flex items-center gap-1.5">
            <Wand2 className="h-3.5 w-3.5 text-amber-brand-light" />
            {isAr ? 'الوضع المبسط للموظفين — صفر برمجة' : 'Non-Technical Staff Mode — Zero Coding'}
          </span>
        }
        title={
          isAr
            ? 'المركز المبسط للموظفين — تحكم كامل بدون أي برمجة'
            : 'Simple Staff Control Center — Full Control, Zero Code'
        }
        subtitle={
          isAr
            ? 'اختر المهمة اليومية التي تريد إنجازها من البطاقات الكبيرة أدناه؛ كل خطوة موضحة بلغة بسيطة وتُحفظ مباشرة على الموقع.'
            : 'Pick any everyday task from the friendly visual cards below. Every step is guided in plain language and updates the live website immediately.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canInlineEdit && (
              <button
                type="button"
                onClick={handleLaunchClickToEdit}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl bg-amber-brand-emblem px-4 text-sm font-extrabold text-charcoal-brand-deep shadow-gold-glow transition-transform hover:-translate-y-0.5"
              >
                <MousePointerClick className="h-4 w-4" />
                <span>{isAr ? 'عدّل الموقع بالنقر مباشرة' : 'Click-to-Edit Live Site'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSimpleStaffMode(false);
                onNavigateSection('overview');
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 text-xs font-bold text-white transition-colors hover:bg-white/15"
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>{isAr ? 'عرض لوحة التحكم المتقدمة' : 'Switch to Advanced Overview'}</span>
            </button>
          </div>
        }
      />

      {/* Quick Inline Live Switches + Friendly Micro-Guide */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Live Switch 1: Announcements Ticker */}
        <div className="flex items-center justify-between gap-4 rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-soft">
          <div className="flex min-w-0 items-start gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-deep">
              <Megaphone className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-ink">
                {isAr ? 'شريط الإعلانات العلوي' : 'Top Announcements Ticker'}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {siteSettings.ticker.enabled
                  ? isAr
                    ? 'ظاهر حالياً لجميع زوار الموقع'
                    : 'Currently visible to website visitors'
                  : isAr
                    ? 'مخفي حالياً عن الزوار'
                    : 'Currently hidden from visitors'}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={siteSettings.ticker.enabled}
            aria-label={isAr ? 'تبديل شريط الإعلانات' : 'Toggle announcements ticker'}
            disabled={!canManageSettings}
            onClick={handleToggleTicker}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:opacity-40 ${
              siteSettings.ticker.enabled ? 'bg-olive-brand' : 'bg-border-strong'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                siteSettings.ticker.enabled
                  ? 'translate-x-6 rtl:-translate-x-6'
                  : 'translate-x-1 rtl:-translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Live Switch 2: AI Chatbot Visibility */}
        <div className="flex items-center justify-between gap-4 rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-soft">
          <div className="flex min-w-0 items-start gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-charcoal-brand text-amber-brand-light">
              <Bot className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-ink">
                {isAr ? 'المساعد الذكي (الشات بوت)' : 'AI Website Chatbot'}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {aiSettings.enabled
                  ? isAr
                    ? `نشط — متصل بـ ${enabledDocsCount} ملفات معرفة`
                    : `Active — grounded in ${enabledDocsCount} org files`
                  : isAr
                    ? 'متوقف مؤقتاً عن الزوار'
                    : 'Paused for public visitors'}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={aiSettings.enabled}
            aria-label={isAr ? 'تبديل المساعد الذكي' : 'Toggle AI chatbot visibility'}
            disabled={!canManageAi}
            onClick={handleToggleChatbot}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:opacity-40 ${
              aiSettings.enabled ? 'bg-olive-brand' : 'bg-border-strong'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                aiSettings.enabled
                  ? 'translate-x-6 rtl:-translate-x-6'
                  : 'translate-x-1 rtl:-translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Friendly Micro-Guide */}
        <div className="flex items-start gap-3 rounded-[1.75rem] border border-olive-brand-border bg-olive-brand-soft/60 p-5">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-olive-brand text-white">
            <Lightbulb className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-olive-brand-deep">
              {isAr ? 'دليل سريع في 10 ثوانٍ' : '10-Second Staff Tip'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              {isAr
                ? 'كل تعديل تقوم به يُحفظ تلقائياً ويمكن التراجع عنه من الإعدادات. لا يمكن كسر تصميم الموقع مهما عدّلت النصوص!'
                : 'Every change auto-saves and can be rolled back from Settings. You can safely edit text & media without ever breaking site layout!'}
            </p>
          </div>
        </div>
      </div>

      {/* 8 Big Friendly Action Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {actionCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                if (!card.enabled) {
                  toast.warning(
                    isAr
                      ? 'هذه الميزة غير مفعّلة لدورك الحالي — تواصل مع مدير النظام.'
                      : 'This tool is outside your current role permissions.',
                  );
                  return;
                }
                card.onClick();
              }}
              className={`group flex flex-col justify-between rounded-[1.75rem] border p-5 text-start shadow-soft transition-all duration-200 ${
                card.enabled
                  ? `${card.accent} hover:-translate-y-1 hover:shadow-organic`
                  : 'cursor-not-allowed border-border-subtle bg-surface-subtle/60 opacity-60'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${card.iconBg}`}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <div className="flex flex-col items-end gap-1">
                    <span className="tabular-nums text-[11px] font-extrabold text-ink-muted">
                      {card.stepNum}
                    </span>
                    {card.badge && (
                      <Badge variant="amber" size="sm">
                        {card.badge}
                      </Badge>
                    )}
                  </div>
                </div>

                <h3 className="mt-4 text-base font-extrabold leading-snug text-ink">
                  {isAr ? card.titleAr : card.titleEn}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  {isAr ? card.descAr : card.descEn}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border-subtle/80 pt-3.5 text-xs font-extrabold text-brand-deep">
                <span>{isAr ? card.ctaAr : card.ctaEn}</span>
                <DirectionalArrow className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* 3-Step Publish News Guided Modal Wizard */}
      <Modal
        open={newsModalOpen}
        onClose={() => setNewsModalOpen(false)}
        size="lg"
        title={isAr ? 'نشر خبر أو منشور في 3 خطوات سهلة' : 'Publish News in 3 Easy Steps'}
        subtitle={
          isAr
            ? 'لا حاجة لأي إعدادات تقنية — فقط اكتب المحتوى وعاينه قبل النشر.'
            : 'No technical jargon — just enter your story, review, and publish.'
        }
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => (newsStep > 1 ? setNewsStep((s) => (s - 1) as 1 | 2 | 3) : setNewsModalOpen(false))}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border border-border-strong px-4 text-sm font-bold text-ink hover:bg-surface-subtle"
            >
              {newsStep > 1 ? (
                <>
                  {isAr ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                  <span>{isAr ? 'الخطوة السابقة' : 'Previous'}</span>
                </>
              ) : (
                <span>{isAr ? 'إلغاء' : 'Cancel'}</span>
              )}
            </button>

            {newsStep < 3 ? (
              <button
                type="button"
                onClick={() => {
                  if (newsStep === 1 && !newsForm.titleAr.trim() && !newsForm.titleEn.trim()) {
                    toast.warning(isAr ? 'اكتب العنوان أولاً للمتابعة.' : 'Please enter a headline to continue.');
                    return;
                  }
                  setNewsStep((s) => (s + 1) as 1 | 2 | 3);
                }}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl bg-brand px-5 text-sm font-extrabold text-white hover:bg-brand-deep"
              >
                <span>{isAr ? 'الخطوة التالية' : 'Next Step'}</span>
                {isAr ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePublishQuickNews}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl bg-olive-brand px-6 text-sm font-extrabold text-white hover:bg-olive-brand-deep"
              >
                <Send className="h-4 w-4" />
                <span>
                  {newsForm.publishNow && canApprovePost
                    ? isAr
                      ? 'انشر الآن على الموقع'
                      : 'Publish Live Now'
                    : isAr
                      ? 'أرسل للمراجعة'
                      : 'Submit for Review'}
                </span>
              </button>
            )}
          </div>
        }
      >
        <div className="space-y-5">
          {/* Stepper Pill Bar */}
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-canvas p-1.5">
            {[
              { step: 1 as const, ar: '1. العنوان والملخص', en: '1. Headline & Summary' },
              { step: 2 as const, ar: '2. النص والصورة', en: '2. Body & Image' },
              { step: 3 as const, ar: '3. معاينة ونشر', en: '3. Preview & Publish' },
            ].map((item) => {
              const active = newsStep === item.step;
              const done = newsStep > item.step;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => setNewsStep(item.step)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition-colors ${
                    active
                      ? 'bg-charcoal-brand text-white shadow-xs'
                      : done
                        ? 'bg-olive-brand-soft text-olive-brand-deep'
                        : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {done && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                  <span className="truncate">{isAr ? item.ar : item.en}</span>
                </button>
              );
            })}
          </div>

          {newsStep === 1 && (
            <div className="space-y-4">
              <SocialPostImporterCard
                compact
                programs={programs}
                autoFillOnExtract
                onApplyExtracted={handleApplyExtractedToWizard}
                onQuickPublish={handleQuickPublishExtractedFromWizard}
                canQuickPublish={canApprovePost}
              />

              {lastCraftedPost && (
                <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-olive-brand-border bg-olive-brand-soft/80 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2 text-xs font-extrabold text-olive-brand-deep">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {isAr
                        ? 'تمت تعبئة جميع الحقول تلقائياً (العنوان، الملخص، النص الكامل باللغتين، التصنيف، الوسوم والبرامج)!'
                        : 'All fields auto-filled (bilingual headline, summary, 3-paragraph story, category, tags & programs)!'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewsStep(3)}
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl bg-olive-brand px-3.5 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-olive-brand-deep"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isAr ? 'معاينة ونشر فوري' : 'Review & Publish Now'}</span>
                  </button>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-ink">
                  {isAr ? 'نوع المنشور' : 'Post Type'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'news', ar: 'خبر مؤسسي', en: 'News Update' },
                      { id: 'campaign', ar: 'حملة ميدانية', en: 'Field Campaign' },
                      { id: 'social', ar: 'منشور مجتمعي', en: 'Social Highlight' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setNewsForm((p) => ({ ...p, type: opt.id }))}
                      className={`rounded-2xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                        newsForm.type === opt.id
                          ? 'border-brand bg-brand-soft text-brand-text'
                          : 'border-border-subtle bg-surface text-ink-secondary hover:bg-surface-subtle'
                      }`}
                    >
                      {isAr ? opt.ar : opt.en}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="quick-news-title-ar" className="mb-1 block text-xs font-extrabold text-ink">
                    {isAr ? 'عنوان الخبر (بالعربية) *' : 'Headline (Arabic) *'}
                  </label>
                  <input
                    id="quick-news-title-ar"
                    dir="rtl"
                    value={newsForm.titleAr}
                    onChange={(e) => setNewsForm((p) => ({ ...p, titleAr: e.target.value }))}
                    placeholder="مثال: إطلاق ورشة تدريبية جديدة للشباب في رام الله..."
                    className="w-full rounded-2xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="quick-news-title-en" className="mb-1 block text-xs font-extrabold text-ink">
                    {isAr ? 'عنوان الخبر (بالإنجليزية — اختياري)' : 'Headline (English — optional)'}
                  </label>
                  <input
                    id="quick-news-title-en"
                    dir="ltr"
                    value={newsForm.titleEn}
                    onChange={(e) => setNewsForm((p) => ({ ...p, titleEn: e.target.value }))}
                    placeholder="e.g. REFORM launches new youth leadership workshop..."
                    className="w-full rounded-2xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="quick-news-sum-ar" className="mb-1 block text-xs font-extrabold text-ink">
                    {isAr ? 'ملخص قصير (سطران بالعربية)' : 'Short Summary (Arabic)'}
                  </label>
                  <textarea
                    id="quick-news-sum-ar"
                    dir="rtl"
                    rows={3}
                    value={newsForm.summaryAr}
                    onChange={(e) => setNewsForm((p) => ({ ...p, summaryAr: e.target.value }))}
                    placeholder="ملخص يظهر على بطاقة الخبر في الصفحة الرئيسية..."
                    className="w-full rounded-2xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="quick-news-sum-en" className="mb-1 block text-xs font-extrabold text-ink">
                    {isAr ? 'ملخص قصير (بالإنجليزية — اختياري)' : 'Short Summary (English)'}
                  </label>
                  <textarea
                    id="quick-news-sum-en"
                    dir="ltr"
                    rows={3}
                    value={newsForm.summaryEn}
                    onChange={(e) => setNewsForm((p) => ({ ...p, summaryEn: e.target.value }))}
                    placeholder="Brief teaser displayed on news cards..."
                    className="w-full rounded-2xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {newsStep === 2 && (
            <div className="space-y-4">
              <div>
                <label htmlFor="quick-news-body-ar" className="mb-1 block text-xs font-extrabold text-ink">
                  {isAr ? 'التفاصيل الكاملة للخبر (عربي)' : 'Full Story Body (Arabic)'}
                </label>
                <textarea
                  id="quick-news-body-ar"
                  dir="rtl"
                  rows={5}
                  value={newsForm.bodyAr}
                  onChange={(e) => setNewsForm((p) => ({ ...p, bodyAr: e.target.value }))}
                  placeholder="اكتب نص الخبر أو تفاصيل النشاط هنا بحرية..."
                  className="w-full rounded-2xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="quick-news-body-en" className="mb-1 block text-xs font-extrabold text-ink">
                  {isAr ? 'التفاصيل بالإنجليزية (اختياري)' : 'Full Story Body (English — optional)'}
                </label>
                <textarea
                  id="quick-news-body-en"
                  dir="ltr"
                  rows={4}
                  value={newsForm.bodyEn}
                  onChange={(e) => setNewsForm((p) => ({ ...p, bodyEn: e.target.value }))}
                  placeholder="Optional English article body..."
                  className="w-full rounded-2xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="quick-news-img" className="mb-1 flex items-center gap-1.5 text-xs font-extrabold text-ink">
                  <ImageIcon className="h-3.5 w-3.5 text-brand-deep" />
                  <span>{isAr ? 'رابط صورة الغلاف (اختياري)' : 'Cover Image URL (Optional)'}</span>
                </label>
                <input
                  id="quick-news-img"
                  dir="ltr"
                  value={newsForm.imageUrl}
                  onChange={(e) => setNewsForm((p) => ({ ...p, imageUrl: e.target.value }))}
                  placeholder="https://reform.ps/uploads/..."
                  className="w-full rounded-2xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          )}

          {newsStep === 3 && (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-[1.5rem] border border-border-subtle bg-canvas/70">
                {newsForm.imageUrl.trim() && sanitizeMediaUrl(newsForm.imageUrl.trim(), { allowRelative: true }) && (
                  <img
                    src={sanitizeMediaUrl(newsForm.imageUrl.trim(), { allowRelative: true }) ?? undefined}
                    alt={newsForm.titleAr || newsForm.titleEn}
                    className="h-44 w-full object-cover"
                  />
                )}
                <div className="p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="amber">{tCategory(newsForm.category)}</Badge>
                    <Badge variant="neutral">{newsForm.type}</Badge>
                    <Badge variant="olive" dot>
                      {newsForm.publishNow && canApprovePost
                        ? isAr
                          ? 'سيُنشَر فوراً'
                          : 'Will Publish Immediately'
                        : isAr
                          ? 'سيُرسل للمراجعة'
                          : 'Will Submit for Review'}
                    </Badge>
                    {newsForm.publishedAt && (
                      <Badge variant="neutral">{newsForm.publishedAt}</Badge>
                    )}
                  </div>
                  <h4 className="mt-2.5 text-base font-extrabold text-ink">
                    {(isAr ? newsForm.titleAr : newsForm.titleEn) || newsForm.titleAr || newsForm.titleEn}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                    {(isAr ? newsForm.summaryAr : newsForm.summaryEn) ||
                      newsForm.summaryAr ||
                      newsForm.summaryEn ||
                      (isAr ? 'سيتم استخدام العنوان كملخص تلقائياً.' : 'Headline will be used as summary.')}
                  </p>
                  {newsForm.programIds.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {newsForm.programIds.map((pid) => {
                        const prog = programs.find((p) => p.id === pid);
                        if (!prog) return null;
                        return (
                          <span
                            key={pid}
                            className="rounded-full border border-olive-brand-border bg-olive-brand-soft px-2.5 py-0.5 text-[10px] font-bold text-olive-brand-deep"
                          >
                            {isAr ? prog.titleAr : prog.titleEn}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                {canApprovePost && (
                  <label className="flex cursor-pointer items-center gap-2 rounded-2xl border border-border-subtle bg-surface px-4 py-2.5 text-xs font-bold text-ink">
                    <input
                      type="checkbox"
                      checked={newsForm.publishNow}
                      onChange={(e) => setNewsForm((p) => ({ ...p, publishNow: e.target.checked }))}
                      className="h-4 w-4 accent-olive-brand"
                    />
                    <span>{isAr ? 'نشر مباشر وفوري على الموقع العام' : 'Publish immediately to public website'}</span>
                  </label>
                )}
                <label className="flex cursor-pointer items-center gap-2 rounded-2xl border border-border-subtle bg-surface px-4 py-2.5 text-xs font-bold text-ink">
                  <input
                    type="checkbox"
                    checked={newsForm.isFeatured}
                    onChange={(e) => setNewsForm((p) => ({ ...p, isFeatured: e.target.checked }))}
                    className="h-4 w-4 accent-brand"
                  />
                  <span>{isAr ? 'تمييز كخبر بارز' : 'Highlight as featured story'}</span>
                </label>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* 1-Screen Quick Field Story Modal */}
      <Modal
        open={storyModalOpen}
        onClose={() => setStoryModalOpen(false)}
        size="lg"
        title={isAr ? 'أضف قصة ميدانية سريعة' : 'Add Quick Field Story'}
        subtitle={
          isAr
            ? 'تظهر القصة فوراً في شريط القصص الدائري التفاعلي بالصفحة الرئيسية.'
            : 'Appears immediately in the interactive circular Stories carousel on the homepage.'
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setStoryModalOpen(false)}
              className="min-h-[42px] rounded-2xl border border-border-strong px-4 text-sm font-bold"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={handleSaveQuickStory}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl bg-brand px-5 text-sm font-extrabold text-white hover:bg-brand-deep"
            >
              <Eye className="h-4 w-4" />
              <span>{isAr ? 'نشر القصة الآن' : 'Publish Story Now'}</span>
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="qs-title-ar" className="mb-1 block text-xs font-extrabold text-ink">
                {isAr ? 'عنوان القصة (عربي) *' : 'Story Title (Arabic) *'}
              </label>
              <input
                id="qs-title-ar"
                dir="rtl"
                value={storyForm.titleAr}
                onChange={(e) => setStoryForm((p) => ({ ...p, titleAr: e.target.value }))}
                placeholder="مثال: جلسة مساءلة مجتمعية في برقين"
                className="w-full rounded-2xl border border-border-strong bg-surface px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="qs-title-en" className="mb-1 block text-xs font-extrabold text-ink">
                {isAr ? 'عنوان القصة (إنجليزي)' : 'Story Title (English)'}
              </label>
              <input
                id="qs-title-en"
                dir="ltr"
                value={storyForm.titleEn}
                onChange={(e) => setStoryForm((p) => ({ ...p, titleEn: e.target.value }))}
                placeholder="e.g. Community Accountability Session in Bruqin"
                className="w-full rounded-2xl border border-border-strong bg-surface px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="qs-cap-ar" className="mb-1 block text-xs font-extrabold text-ink">
                {isAr ? 'النص الظاهر على القصة (عربي)' : 'Story Caption (Arabic)'}
              </label>
              <textarea
                id="qs-cap-ar"
                dir="rtl"
                rows={3}
                value={storyForm.captionAr}
                onChange={(e) => setStoryForm((p) => ({ ...p, captionAr: e.target.value }))}
                placeholder="سطر أو سطران يصفان اللقطة الميدانية..."
                className="w-full rounded-2xl border border-border-strong bg-surface px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="qs-cap-en" className="mb-1 block text-xs font-extrabold text-ink">
                {isAr ? 'النص بالإنجليزية (اختياري)' : 'Story Caption (English)'}
              </label>
              <textarea
                id="qs-cap-en"
                dir="ltr"
                rows={3}
                value={storyForm.captionEn}
                onChange={(e) => setStoryForm((p) => ({ ...p, captionEn: e.target.value }))}
                placeholder="1-2 crisp sentences describing the field moment..."
                className="w-full rounded-2xl border border-border-strong bg-surface px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-extrabold text-ink">
                {isAr ? 'لون القصة' : 'Accent Theme'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ACCENT_THEMES.map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setStoryForm((p) => ({ ...p, accentTheme: theme.id }))}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold ${
                      storyForm.accentTheme === theme.id
                        ? 'border-brand bg-brand-soft text-brand-text'
                        : 'border-border-subtle bg-surface text-ink-secondary'
                    }`}
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${theme.swatch}`} />
                    <span>{isAr ? theme.labelAr : theme.labelEn}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="qs-path" className="mb-1 block text-xs font-extrabold text-ink">
                {isAr ? 'الصفحة المرتبطة عند النقر' : 'Linked Destination Page'}
              </label>
              <select
                id="qs-path"
                value={storyForm.linkedPath}
                onChange={(e) => setStoryForm((p) => ({ ...p, linkedPath: e.target.value }))}
                className="w-full rounded-2xl border border-border-strong bg-surface px-3 py-2 text-xs font-bold"
              >
                {STORY_PATH_OPTIONS.map((opt) => (
                  <option key={opt.path} value={opt.path}>
                    {isAr ? opt.ar : opt.en}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="qs-img" className="mb-1 block text-xs font-extrabold text-ink">
                {isAr ? 'رابط صورة (اختياري)' : 'Cover Photo URL (Optional)'}
              </label>
              <input
                id="qs-img"
                dir="ltr"
                value={storyForm.imageUrl}
                onChange={(e) => setStoryForm((p) => ({ ...p, imageUrl: e.target.value }))}
                placeholder="https://reform.ps/uploads/..."
                className="w-full rounded-2xl border border-border-strong bg-surface px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
