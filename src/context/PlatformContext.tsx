import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CMS_BROADCAST_CHANNEL,
  CMS_SCHEMA_VERSION,
  CMS_STORAGE_KEY,
  DEFAULT_AI_SETTINGS,
  DEFAULT_HERO_SLIDES,
  DEFAULT_NAVIGATION,
  DEFAULT_PAGES_CMS,
  DEFAULT_REFORM_CMS_STATE,
  DEFAULT_SITE_SETTINGS,
  INITIAL_IMPACT_METRICS,
  INITIAL_KNOWLEDGE_DOCS,
  INITIAL_OPPORTUNITIES,
  INITIAL_PARTNERS,
  INITIAL_POSTS,
  INITIAL_PROGRAMS,
  INITIAL_STAFF_PROFILES,
  INITIAL_STORIES,
  INITIAL_VIDEOS,
} from '@/data/seedData';
import { parseVideoUrl, sanitizeMediaUrl } from '@/lib/mediaSanitizer';
import { normalizeSearchText, scoreSmartSearch } from '@/lib/smartSearch';
import {
  ROLE_DEFAULT_CAPABILITIES,
  type ActionResult,
  type AiChatbotSettings,
  type Capability,
  type CmsAuditEvent,
  type CmsLocale,
  type CmsRevisionSnapshot,
  type CmsSnapshotPayload,
  type ContentRevision,
  type CustomContentBlock,
  type HeroSlideItem,
  type ImpactMetric,
  type KnowledgeDocument,
  type ManagedPortalUser,
  type NavMenuItem,
  type NavigationConfig,
  type OpportunityItem,
  type PageCmsDocument,
  type PartnerItem,
  type PortalNotification,
  type PortalRole,
  type ProgramItem,
  type PublishStatus,
  type PublishingItem,
  type ReformCmsState,
  type ResetScope,
  type SearchResultItem,
  type SiteSettingsConfig,
  type StaffProfile,
  type StaffTaskItem,
  type StoryItem,
  type SubmissionItem,
  type SubmissionQueue,
  type SubmissionStatus,
  type VideoItem,
  type VideoSourceType,
} from '@/types/cms';

export { normalizeSearchText };

const MAX_REVISIONS = 25;
const MAX_AUDIT_EVENTS = 100;
const SIMPLE_STAFF_MODE_KEY = 'reform_simple_staff_mode_v1';

interface BroadcastPayload {
  type: 'CMS_UPDATED';
  updatedAt: string;
  senderId: string;
}

function nowIso(): string {
  return new Date().toISOString();
}

function todayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function nowStamp(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function slugify(input: string): string {
  const clean = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u0600-\u06FF\s-]+/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
  return clean || `item-${Date.now()}`;
}

function generateTrackingCode(existing: SubmissionItem[]): string {
  const used = new Set(existing.map((s) => s.trackingCode.toUpperCase()));
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const code = `REF-2026-${num}`;
    if (!used.has(code)) return code;
  }
  return `REF-2026-${String(Date.now()).slice(-4)}`;
}

function stripAiSecret(ai: AiChatbotSettings): AiChatbotSettings {
  const { customApiKey: _redacted, ...safeAi } = ai;
  return safeAi;
}

function extractSnapshot(state: ReformCmsState): CmsSnapshotPayload {
  return {
    siteSettings: state.siteSettings,
    navigation: state.navigation,
    heroSlides: state.heroSlides,
    pages: state.pages,
    posts: state.posts,
    videos: state.videos,
    programs: state.programs,
    metrics: state.metrics,
    partners: state.partners,
    opportunities: state.opportunities,
    stories: state.stories,
    staffProfiles: state.staffProfiles,
    knowledgeDocs: state.knowledgeDocs,
    aiSettings: stripAiSecret(state.aiSettings),
  };
}

function hydrateState(raw: unknown): ReformCmsState {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_REFORM_CMS_STATE;
  }
  const parsed = raw as Partial<ReformCmsState>;
  const isLegacySchema = typeof parsed.schemaVersion !== 'number' || parsed.schemaVersion < CMS_SCHEMA_VERSION;

  const mergedPages: Record<string, PageCmsDocument> = {
    ...DEFAULT_PAGES_CMS,
    ...(parsed.pages && typeof parsed.pages === 'object' ? parsed.pages : {}),
  };

  const mergedSiteSettings: SiteSettingsConfig = {
    ...DEFAULT_SITE_SETTINGS,
    ...(parsed.siteSettings && typeof parsed.siteSettings === 'object'
      ? parsed.siteSettings
      : {}),
    ticker: {
      ...DEFAULT_SITE_SETTINGS.ticker,
      ...(parsed.siteSettings?.ticker ?? {}),
    },
    accessibility: {
      ...DEFAULT_SITE_SETTINGS.accessibility,
      ...(parsed.siteSettings?.accessibility ?? {}),
    },
  };

  const mergedNavigation: NavigationConfig = {
    headerItems:
      Array.isArray(parsed.navigation?.headerItems) && parsed.navigation.headerItems.length > 0
        ? parsed.navigation.headerItems
        : DEFAULT_NAVIGATION.headerItems,
    moreGroups:
      Array.isArray(parsed.navigation?.moreGroups) && parsed.navigation.moreGroups.length > 0
        ? parsed.navigation.moreGroups
        : DEFAULT_NAVIGATION.moreGroups,
    footerColumns:
      Array.isArray(parsed.navigation?.footerColumns) && parsed.navigation.footerColumns.length > 0
        ? parsed.navigation.footerColumns
        : DEFAULT_NAVIGATION.footerColumns,
  };

  const users: ManagedPortalUser[] =
    Array.isArray(parsed.users) && parsed.users.length > 0
      ? parsed.users.map((u) => {
          const baseCaps =
            Array.isArray(u.capabilities) && u.capabilities.length > 0
              ? [...u.capabilities]
              : [...(ROLE_DEFAULT_CAPABILITIES[u.role] ?? [])];
          if (isLegacySchema) {
            const extras: Capability[] =
              u.role === 'super_admin'
                ? ['analytics.view', 'stories.manage', 'ai.manage']
                : u.role === 'comms_editor'
                  ? ['analytics.view', 'stories.manage']
                  : u.role === 'programs_meal'
                    ? ['stories.manage']
                    : [];
            for (const c of extras) {
              if (!baseCaps.includes(c)) baseCaps.push(c);
            }
          }
          return {
            ...u,
            capabilities: baseCaps,
            bookmarkedPostIds: Array.isArray(u.bookmarkedPostIds) ? u.bookmarkedPostIds : [],
          };
        })
      : DEFAULT_REFORM_CMS_STATE.users;

  const currentUserId =
    parsed.currentUserId && users.some((u) => u.id === parsed.currentUserId)
      ? parsed.currentUserId
      : null;

  const hydratedPosts: PublishingItem[] = (() => {
    if (!Array.isArray(parsed.posts) || parsed.posts.length === 0) return INITIAL_POSTS;
    if (!isLegacySchema) return parsed.posts;
    const existingIds = new Set(parsed.posts.map((p) => p.id));
    const newlyAddedSeedPosts = INITIAL_POSTS.filter((p) => !existingIds.has(p.id));
    return [...parsed.posts, ...newlyAddedSeedPosts];
  })();

  const mergedAiSettings: AiChatbotSettings = {
    ...DEFAULT_AI_SETTINGS,
    ...(parsed.aiSettings && typeof parsed.aiSettings === 'object' ? parsed.aiSettings : {}),
  };

  return {
    schemaVersion: CMS_SCHEMA_VERSION,
    updatedAt: parsed.updatedAt || DEFAULT_REFORM_CMS_STATE.updatedAt,
    updatedBy: parsed.updatedBy || DEFAULT_REFORM_CMS_STATE.updatedBy,
    siteSettings: mergedSiteSettings,
    navigation: mergedNavigation,
    heroSlides:
      Array.isArray(parsed.heroSlides) && parsed.heroSlides.length > 0
        ? parsed.heroSlides
        : DEFAULT_HERO_SLIDES,
    pages: mergedPages,
    posts: hydratedPosts,
    videos: Array.isArray(parsed.videos) && parsed.videos.length > 0 ? parsed.videos : INITIAL_VIDEOS,
    programs:
      Array.isArray(parsed.programs) && parsed.programs.length > 0
        ? parsed.programs
        : INITIAL_PROGRAMS,
    metrics:
      Array.isArray(parsed.metrics) && parsed.metrics.length > 0
        ? parsed.metrics
        : INITIAL_IMPACT_METRICS,
    partners:
      Array.isArray(parsed.partners) && parsed.partners.length > 0
        ? parsed.partners
        : INITIAL_PARTNERS,
    opportunities:
      Array.isArray(parsed.opportunities) && parsed.opportunities.length > 0
        ? parsed.opportunities
        : INITIAL_OPPORTUNITIES,
    boardMembers:
      Array.isArray(parsed.boardMembers) && parsed.boardMembers.length > 0
        ? parsed.boardMembers
        : DEFAULT_REFORM_CMS_STATE.boardMembers,
    teamMembers:
      Array.isArray(parsed.teamMembers) && parsed.teamMembers.length > 0
        ? parsed.teamMembers
        : DEFAULT_REFORM_CMS_STATE.teamMembers,
    stories:
      Array.isArray(parsed.stories) && parsed.stories.length > 0
        ? parsed.stories
        : INITIAL_STORIES,
    staffProfiles:
      Array.isArray(parsed.staffProfiles) && parsed.staffProfiles.length > 0
        ? parsed.staffProfiles
        : INITIAL_STAFF_PROFILES,
    knowledgeDocs:
      Array.isArray(parsed.knowledgeDocs) && parsed.knowledgeDocs.length > 0
        ? parsed.knowledgeDocs
        : INITIAL_KNOWLEDGE_DOCS,
    aiSettings: mergedAiSettings,
    submissions: Array.isArray(parsed.submissions)
      ? parsed.submissions
      : DEFAULT_REFORM_CMS_STATE.submissions,
    users,
    notifications: Array.isArray(parsed.notifications)
      ? parsed.notifications
      : DEFAULT_REFORM_CMS_STATE.notifications,
    revisions: Array.isArray(parsed.revisions) ? parsed.revisions.slice(0, MAX_REVISIONS) : [],
    auditLog:
      Array.isArray(parsed.auditLog) && parsed.auditLog.length > 0
        ? parsed.auditLog.slice(0, MAX_AUDIT_EVENTS)
        : DEFAULT_REFORM_CMS_STATE.auditLog,
    currentUserId,
    newsletterSubscribers: Array.isArray(parsed.newsletterSubscribers)
      ? parsed.newsletterSubscribers
      : [],
  };
}

function loadInitialState(): ReformCmsState {
  if (typeof window === 'undefined') return DEFAULT_REFORM_CMS_STATE;
  try {
    const raw = window.localStorage.getItem(CMS_STORAGE_KEY);
    if (!raw) return DEFAULT_REFORM_CMS_STATE;
    return hydrateState(JSON.parse(raw));
  } catch {
    return DEFAULT_REFORM_CMS_STATE;
  }
}

function reorderList<T extends { id: string; order: number }>(
  list: T[],
  id: string,
  direction: 'up' | 'down',
): T[] {
  const sorted = [...list].sort((a, b) => a.order - b.order);
  const index = sorted.findIndex((item) => item.id === id);
  if (index === -1) return list;
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= sorted.length) return list;
  const swapped = [...sorted];
  const current = swapped[index];
  swapped[index] = swapped[targetIndex];
  swapped[targetIndex] = current;
  return swapped.map((item, idx) => ({ ...item, order: idx + 1 }));
}

export interface CreatePostInput {
  slug?: string;
  type: PublishingItem['type'];
  status?: PublishStatus;
  category: string;
  categoryLabelAr?: string;
  categoryLabelEn?: string;
  platform: PublishingItem['platform'];
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  bodyAr: string;
  bodyEn: string;
  authorAr?: string;
  authorEn?: string;
  tags?: string[];
  imageUrl?: string;
  sourceUrl?: string;
  sourceUrlAr?: string;
  socialLinks?: PublishingItem['socialLinks'];
  pdfUrl?: string;
  pagesCount?: number;
  year?: number;
  programIds?: string[];
  videoId?: string;
  isFeatured?: boolean;
  pinnedToHero?: boolean;
  publishedAt?: string;
  scheduledFor?: string;
}

export type UpdatePostInput = Partial<
  Omit<PublishingItem, 'id' | 'publishedAt' | 'editCount' | 'revisions' | 'downloadsCount'>
>;

export interface CreateVideoInput {
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  category: VideoItem['category'];
  url: string;
  sourceType?: VideoSourceType;
  posterUrl?: string;
  duration?: string;
  captionsAr?: string;
  captionsEn?: string;
  placements?: VideoItem['placements'];
}

export interface SubmitPublicFormInput {
  queue: SubmissionQueue;
  name: string;
  email: string;
  phone?: string;
  organization?: string;
  subject: string;
  message: string;
  opportunityId?: string;
}

export interface PlatformContextValue {
  // Complete State Slices
  state: ReformCmsState;
  siteSettings: SiteSettingsConfig;
  navigation: NavigationConfig;
  heroSlides: HeroSlideItem[];
  pages: Record<string, PageCmsDocument>;
  posts: PublishingItem[];
  publishedPosts: PublishingItem[];
  videos: VideoItem[];
  programs: ProgramItem[];
  metrics: ImpactMetric[];
  partners: PartnerItem[];
  opportunities: OpportunityItem[];
  boardMembers: ReformCmsState['boardMembers'];
  teamMembers: ReformCmsState['teamMembers'];
  stories: StoryItem[];
  activeStories: StoryItem[];
  staffProfiles: StaffProfile[];
  knowledgeDocs: KnowledgeDocument[];
  aiSettings: AiChatbotSettings;
  /** RBAC-scoped submissions: full inbox for inbox.view roles, own submissions for partner/youth, empty for anonymous */
  submissions: SubmissionItem[];
  users: ManagedPortalUser[];
  notifications: PortalNotification[];
  unreadNotificationsCount: number;
  revisions: CmsRevisionSnapshot[];
  auditLog: CmsAuditEvent[];
  currentUser: ManagedPortalUser | null;
  storageWarning: string | null;

  // Live Inline Edit & Non-Technical Staff Modes
  inlineEditMode: boolean;
  setInlineEditMode: (v: boolean) => void;
  simpleStaffMode: boolean;
  setSimpleStaffMode: (v: boolean) => void;

  // RBAC Helpers
  hasCapability: (cap: Capability) => boolean;
  hasAnyCapability: (caps: Capability[]) => boolean;

  // Session & Sandbox Auth (zero plaintext passwords)
  loginWithDemoRole: (role: PortalRole) => ActionResult<ManagedPortalUser>;
  switchPortalRole: (role: PortalRole) => ActionResult<ManagedPortalUser>;
  loginWithEmail: (email: string) => ActionResult<ManagedPortalUser>;
  registerCommunityAccount: (input: {
    nameAr?: string;
    nameEn: string;
    email: string;
    organization?: string;
    role: 'partner' | 'youth';
  }) => ActionResult<ManagedPortalUser>;
  logout: () => void;
  toggleBookmarkPost: (postId: string) => ActionResult<boolean>;

  // Navigation CRUD (cms.navigation)
  updateNavigation: (nextNavigation: NavigationConfig, note?: string) => ActionResult;
  addHeaderNavItem: (
    item: Omit<NavMenuItem, 'id' | 'order'>,
    parentId?: string,
  ) => ActionResult<NavMenuItem>;
  updateHeaderNavItem: (
    id: string,
    patch: Partial<NavMenuItem>,
    parentId?: string,
  ) => ActionResult;
  deleteHeaderNavItem: (id: string, parentId?: string) => ActionResult;
  reorderHeaderNavItem: (
    id: string,
    direction: 'up' | 'down',
    parentId?: string,
  ) => ActionResult;
  toggleHeaderNavVisibility: (id: string, parentId?: string) => ActionResult;
  resetNavigation: () => ActionResult;

  // Hero Slides CRUD (cms.hero)
  addHeroSlide: (slide: Omit<HeroSlideItem, 'id' | 'order'>) => ActionResult<HeroSlideItem>;
  updateHeroSlide: (id: string, patch: Partial<HeroSlideItem>) => ActionResult;
  deleteHeroSlide: (id: string) => ActionResult;
  reorderHeroSlide: (id: string, direction: 'up' | 'down') => ActionResult;
  pinPostToHero: (postId: string) => ActionResult<HeroSlideItem>;
  unpinPostFromHero: (postId: string) => ActionResult;
  resetHeroSlides: () => ActionResult;

  // Page CMS Overrides & Custom Blocks (cms.pages)
  updatePageCms: (
    pageId: string,
    patch: Partial<Omit<PageCmsDocument, 'pageId'>>,
    note?: string,
  ) => ActionResult;
  togglePageSectionVisibility: (pageId: string, sectionId: string) => ActionResult;
  addCustomBlock: (
    pageId: string,
    block: Omit<CustomContentBlock, 'id' | 'order'>,
  ) => ActionResult<CustomContentBlock>;
  updateCustomBlock: (
    pageId: string,
    blockId: string,
    patch: Partial<Omit<CustomContentBlock, 'id'>>,
  ) => ActionResult;
  deleteCustomBlock: (pageId: string, blockId: string) => ActionResult;
  reorderCustomBlock: (
    pageId: string,
    blockId: string,
    direction: 'up' | 'down',
  ) => ActionResult;
  resetPageCms: (pageId: string) => ActionResult;

  // Publishing Studio CRUD (Strict publishedAt lock!)
  createPost: (input: CreatePostInput) => ActionResult<PublishingItem>;
  updatePost: (
    id: string,
    updates: UpdatePostInput,
    changeNote?: string,
  ) => ActionResult<PublishingItem>;
  transitionPostStatus: (
    id: string,
    status: PublishStatus,
    scheduledFor?: string,
    note?: string,
  ) => ActionResult<PublishingItem>;
  togglePostFeatured: (id: string) => ActionResult<PublishingItem>;
  deletePost: (id: string) => ActionResult;
  incrementPostDownload: (id: string) => void;

  // Cross-Site Videos CRUD (media.manage)
  createVideo: (input: CreateVideoInput) => ActionResult<VideoItem>;
  updateVideo: (id: string, patch: Partial<CreateVideoInput>) => ActionResult<VideoItem>;
  deleteVideo: (id: string) => ActionResult;
  getVideosForHome: () => VideoItem[];
  getVideosForProgram: (programId: string) => VideoItem[];
  getVideosForPost: (postId: string) => VideoItem[];

  // Programs CRUD (programs.manage)
  createProgram: (input: Omit<ProgramItem, 'id'>) => ActionResult<ProgramItem>;
  updateProgram: (id: string, patch: Partial<Omit<ProgramItem, 'id'>>) => ActionResult<ProgramItem>;
  deleteProgram: (id: string) => ActionResult;

  // Impact Metrics (metrics.manage)
  updateMetric: (id: string, patch: Partial<Omit<ImpactMetric, 'id'>>) => ActionResult<ImpactMetric>;
  updateMetricValue: (id: string, value: number) => ActionResult<ImpactMetric>;

  // Partners CRUD (programs.manage)
  createPartner: (input: Omit<PartnerItem, 'id'>) => ActionResult<PartnerItem>;
  updatePartner: (id: string, patch: Partial<Omit<PartnerItem, 'id'>>) => ActionResult<PartnerItem>;
  deletePartner: (id: string) => ActionResult;

  // Opportunities CRUD (opportunities.manage)
  createOpportunity: (input: Omit<OpportunityItem, 'id'>) => ActionResult<OpportunityItem>;
  updateOpportunity: (
    id: string,
    patch: Partial<Omit<OpportunityItem, 'id'>>,
  ) => ActionResult<OpportunityItem>;
  deleteOpportunity: (id: string) => ActionResult;

  // 5-Queue Submissions Inbox & Public Submission
  submitPublicForm: (input: SubmitPublicFormInput) => ActionResult<SubmissionItem>;
  lookupSubmissionByTrackingCode: (trackingCode: string) => SubmissionItem | null;
  triageSubmission: (
    id: string,
    patch: { status: SubmissionStatus; reviewerNote?: string; rejectionReason?: string },
  ) => ActionResult<SubmissionItem>;
  deleteSubmission: (id: string) => ActionResult;
  subscribeNewsletter: (email: string) => ActionResult;

  // Users & Capabilities (users.manage)
  createUser: (
    input: Omit<ManagedPortalUser, 'id' | 'createdAt' | 'bookmarkedPostIds'>,
  ) => ActionResult<ManagedPortalUser>;
  updateUser: (
    id: string,
    patch: Partial<Omit<ManagedPortalUser, 'id' | 'createdAt'>>,
  ) => ActionResult<ManagedPortalUser>;
  deleteUser: (id: string) => ActionResult;

  // Site Settings (settings.manage)
  updateSiteSettings: (patch: Partial<SiteSettingsConfig>) => ActionResult;

  // Interactive Field & Staff Stories CRUD (stories.manage)
  createStory: (input: Omit<StoryItem, 'id' | 'order'>) => ActionResult<StoryItem>;
  updateStory: (id: string, patch: Partial<Omit<StoryItem, 'id'>>) => ActionResult<StoryItem>;
  deleteStory: (id: string) => ActionResult;
  reorderStory: (id: string, direction: 'up' | 'down') => ActionResult;
  toggleStoryActive: (id: string) => ActionResult<StoryItem>;

  // Staff Directory & HR Tasks CRUD (users.manage / programs.manage)
  createStaffProfile: (input: Omit<StaffProfile, 'id'>) => ActionResult<StaffProfile>;
  updateStaffProfile: (
    id: string,
    patch: Partial<Omit<StaffProfile, 'id'>>,
  ) => ActionResult<StaffProfile>;
  deleteStaffProfile: (id: string) => ActionResult;
  addStaffTask: (staffId: string, task: Omit<StaffTaskItem, 'id'>) => ActionResult<StaffTaskItem>;
  toggleStaffTaskStatus: (
    staffId: string,
    taskId: string,
    nextStatus?: StaffTaskItem['status'],
  ) => ActionResult<StaffTaskItem>;

  // AI Knowledge Base Documents & Assistant Settings (ai.manage)
  createKnowledgeDoc: (
    input: Omit<KnowledgeDocument, 'id' | 'updatedAt' | 'sizeKb'> & { sizeKb?: number },
  ) => ActionResult<KnowledgeDocument>;
  updateKnowledgeDoc: (
    id: string,
    patch: Partial<Omit<KnowledgeDocument, 'id'>>,
  ) => ActionResult<KnowledgeDocument>;
  deleteKnowledgeDoc: (id: string) => ActionResult;
  toggleKnowledgeDoc: (id: string) => ActionResult<KnowledgeDocument>;
  updateAiSettings: (patch: Partial<AiChatbotSettings>) => ActionResult<AiChatbotSettings>;

  // Quick Inline Page/Hero/Metric Edit Helpers (for Live Edit Mode)
  quickUpdateHeroSlide: (
    id: string,
    patch: Partial<
      Pick<
        HeroSlideItem,
        'badgeAr' | 'badgeEn' | 'titleAr' | 'titleEn' | 'subtitleAr' | 'subtitleEn' | 'imageUrl'
      >
    >,
  ) => ActionResult;
  quickUpdateMetric: (
    id: string,
    patch: Partial<
      Pick<ImpactMetric, 'value' | 'suffix' | 'labelAr' | 'labelEn' | 'sourceNoteAr' | 'sourceNoteEn'>
    >,
  ) => ActionResult<ImpactMetric>;
  quickUpdatePageHeader: (
    pageId: string,
    patch: Partial<
      Pick<PageCmsDocument, 'eyebrowAr' | 'eyebrowEn' | 'titleAr' | 'titleEn' | 'subtitleAr' | 'subtitleEn'>
    >,
  ) => ActionResult;

  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Revisions, Backup Export/Import & Safe Reset
  createRevisionSnapshot: (scope: string, note: string) => ActionResult<CmsRevisionSnapshot>;
  rollbackToRevision: (revisionId: string) => ActionResult;
  exportCmsJson: () => ActionResult<string>;
  importCmsJson: (
    rawJson: string,
  ) => ActionResult<{ postsCount: number; programsCount: number; videosCount: number }>;
  resetToDefaults: (scope?: ResetScope) => ActionResult;

  // Unified Arabic-Normalized Site Search
  searchSite: (query: string, locale: CmsLocale) => SearchResultItem[];
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

const STATIC_SEARCH_PAGES: Array<{
  id: string;
  path: string;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  keywords: string;
}> = [
  {
    id: 'page-home',
    path: '/',
    titleAr: 'الصفحة الرئيسية – مؤسسة REFORM',
    titleEn: 'Home — REFORM Association',
    subtitleAr: 'نحو مجتمع فلسطيني شامل وتعددي — البرامج، الأثر، الأخبار، الإصدارات',
    subtitleEn: 'Towards an inclusive, pluralistic society — impact, programmes, news, publications',
    keywords: 'home الرئيسية ريفورم reform palestine ramallah',
  },
  {
    id: 'page-about',
    path: '/about',
    titleAr: 'عن ريفورم – الرؤية والرسالة ومجلس الإدارة',
    titleEn: 'About REFORM — Vision, Mission & Board',
    subtitleAr: 'تأسست عام 2012، نظرية التغيير، مجلس الإدارة والفريق التنفيذي',
    subtitleEn: 'Founded in 2012, Theory of Change, Board of Directors & Executive Team',
    keywords: 'about vision mission board team governance من نحن رؤية رسالة مجلس الادارة فريق حوكمة عدي ابو كرش',
  },
  {
    id: 'page-programs',
    path: '/programs',
    titleAr: 'البرامج والمشاريع الميدانية',
    titleEn: 'Strategic Programmes & Field Projects',
    subtitleAr: 'برنامج التنوع والتناغم، برنامج الحكم والسياسة العامة، و14 مشروعاً فاعلاً',
    subtitleEn: 'Diversity & Cohesion, Governance & Public Policy, and 14 field projects',
    keywords: 'programs projects youth women cohesion governance البرامج المشاريع الشباب النساء التماسك الحكم المحلي',
  },
  {
    id: 'page-publications',
    path: '/publications',
    titleAr: 'مكتبة الإصدارات وأوراق السياسات (PDF)',
    titleEn: 'Publications & Policy Library (PDF)',
    subtitleAr: '17 ورقة سياسات وتقرير رصد ودليلاً تدريبياً والتقارير السنوية والمالية',
    subtitleEn: '17 verified policy papers, monitoring reports, guides, and audited annual reports',
    keywords: 'publications pdf policy research meter report annual financial الاصدارات اوراق سياسات ابحاث تقرير سنوي مالي',
  },
  {
    id: 'page-news',
    path: '/news',
    titleAr: 'الأخبار والبيانات ومنصات التواصل',
    titleEn: 'News, Campaigns & Verified Social Hub',
    subtitleAr: 'تغطيات 2026 الميدانية، برنامج قضايا في المواطنة، والقنوات الرسمية التسعة',
    subtitleEn: '2026 field updates, Citizenship Issues essays, and 9 official social channels',
    keywords: 'news social facebook instagram linkedin youtube x اخبار بيانات حملات راية قضايا في المواطنة',
  },
  {
    id: 'page-media',
    path: '/media',
    titleAr: 'مركز الفيديو والوسائط',
    titleEn: 'Video & Media Center',
    subtitleAr: 'حلقات يوتيوب الرسمية وتغطيات المؤتمرات والأفلام الميدانية',
    subtitleEn: 'Official YouTube dialogues, conference recordings, and resilience films',
    keywords: 'media video youtube documentary الوسائط فيديو يوتيوب افلام حلقات',
  },
  {
    id: 'page-partners',
    path: '/partners',
    titleAr: 'الشركاء والمانحون',
    titleEn: 'Partners & Donors Directory',
    subtitleAr: '36 شريكاً أممياً ودولياً ووزارات فلسطينية ومؤسسات مجتمع مدني',
    subtitleEn: '36 verified UN agencies, international donors, ministries, and local partners',
    keywords: 'partners donors undp kfw giz sida mdlf الشركاء المانحون الامم المتحدة البلديات',
  },
  {
    id: 'page-opportunities',
    path: '/opportunities',
    titleAr: 'العطاءات والوظائف والتطوع',
    titleEn: 'Tenders, Vacancies & Volunteering',
    subtitleAr: 'طلبات عروض الأسعار والوظائف الشاغرة وبرامج الزمالة الشبابية والتطوع',
    subtitleEn: 'Open procurement tenders/RFQs, job vacancies, and youth volunteer fellowships',
    keywords: 'tenders rfq procurement vacancies jobs volunteer fellowship عطاءات مشتريات وظائف تطوع زمالة',
  },
  {
    id: 'page-contact',
    path: '/contact',
    titleAr: 'تواصل معنا والمكاتب',
    titleEn: 'Contact Us & Offices',
    subtitleAr: 'مقر رام الله (الماصيون) ومكتب غزة وقنوات التواصل والشكاوى',
    subtitleEn: 'Ramallah HQ (Al-Masyoun), Gaza office, phone, WhatsApp, and inquiry form',
    keywords: 'contact email phone whatsapp ramallah gaza تواصل اتصل بنا رام الله غزة الماصيون',
  },
  {
    id: 'page-portal',
    path: '/portal',
    titleAr: 'بوابات ريفورم المؤسسية (5 بوابات)',
    titleEn: 'REFORM Institutional Portals Gateway',
    subtitleAr: 'بوابة الإدارة، التحرير والإعلام، البرامج وMEAL، الشركاء، والشباب والمتطوعين',
    subtitleEn: 'Super Admin, Comms Editor, Programs & MEAL, Partners, and Youth portals',
    keywords: 'portal login admin cms dashboard بوابة دخول لوحة التحكم نظام المحتوى',
  },
];

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ReformCmsState>(() => loadInitialState());
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [inlineEditModeState, setInlineEditModeState] = useState<boolean>(false);
  const [simpleStaffModeState, setSimpleStaffModeState] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(SIMPLE_STAFF_MODE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const senderIdRef = useRef<string>(makeId('tab'));
  const channelRef = useRef<BroadcastChannel | null>(null);
  const skipNextBroadcastRef = useRef<boolean>(false);

  // Persist to localStorage & broadcast live cross-tab updates
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(state));
      setStorageWarning(null);
      if (!skipNextBroadcastRef.current && channelRef.current) {
        const msg: BroadcastPayload = {
          type: 'CMS_UPDATED',
          updatedAt: state.updatedAt,
          senderId: senderIdRef.current,
        };
        channelRef.current.postMessage(msg);
      }
      skipNextBroadcastRef.current = false;
    } catch {
      setStorageWarning(
        'Browser storage quota reached. Export a JSON backup from Settings to safeguard your CMS changes.',
      );
    }
  }, [state]);

  // Listen to BroadcastChannel + window storage events for instant multi-tab sync
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const reloadFromStorage = () => {
      try {
        const raw = window.localStorage.getItem(CMS_STORAGE_KEY);
        if (!raw) return;
        const hydrated = hydrateState(JSON.parse(raw));
        skipNextBroadcastRef.current = true;
        setState(hydrated);
      } catch {
        // ignore malformed external writes
      }
    };

    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(CMS_BROADCAST_CHANNEL);
      channelRef.current = channel;
      channel.onmessage = (event: MessageEvent<BroadcastPayload>) => {
        if (
          event.data?.type === 'CMS_UPDATED' &&
          event.data.senderId !== senderIdRef.current
        ) {
          reloadFromStorage();
        }
      };
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key === CMS_STORAGE_KEY && event.newValue) {
        reloadFromStorage();
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      if (channelRef.current) {
        channelRef.current.close();
        channelRef.current = null;
      }
    };
  }, []);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === state.currentUserId) ?? null,
    [state.users, state.currentUserId],
  );

  const hasCapability = useCallback(
    (cap: Capability): boolean => {
      if (!currentUser || currentUser.status !== 'active') return false;
      if (currentUser.role === 'super_admin') return true;
      return currentUser.capabilities.includes(cap);
    },
    [currentUser],
  );

  const hasAnyCapability = useCallback(
    (caps: Capability[]): boolean => caps.some((c) => hasCapability(c)),
    [hasCapability],
  );

  const canInlineEdit = useMemo(
    () => hasAnyCapability(['cms.pages', 'publishing.edit']),
    [hasAnyCapability],
  );

  useEffect(() => {
    if (!canInlineEdit && inlineEditModeState) {
      setInlineEditModeState(false);
    }
  }, [canInlineEdit, inlineEditModeState]);

  const setInlineEditMode = useCallback(
    (v: boolean) => {
      if (!canInlineEdit) {
        setInlineEditModeState(false);
        return;
      }
      setInlineEditModeState(Boolean(v));
    },
    [canInlineEdit],
  );

  const setSimpleStaffMode = useCallback((v: boolean) => {
    const next = Boolean(v);
    setSimpleStaffModeState(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(SIMPLE_STAFF_MODE_KEY, next ? 'true' : 'false');
      } catch {
        // ignore storage restrictions
      }
    }
  }, []);

  const activeStories = useMemo(
    () =>
      [...state.stories]
        .filter((s) => s.active)
        .sort((a, b) => a.order - b.order),
    [state.stories],
  );

  const forbidden = useCallback(
    <T = undefined>(cap: Capability): ActionResult<T> => ({
      ok: false,
      error: `FORBIDDEN:${cap}`,
      errorAr: 'ليس لديك الصلاحية اللازمة لتنفيذ هذا الإجراء في دورك الحالي.',
      errorEn: 'Your current portal role does not have permission to perform this action.',
    }),
    [],
  );

  const actorInfo = useCallback(
    () => ({
      name: currentUser ? currentUser.nameEn : 'Public Visitor',
      role: currentUser ? currentUser.role : ('youth' as PortalRole),
    }),
    [currentUser],
  );

  const commitState = useCallback(
    (
      updater: (prev: ReformCmsState) => ReformCmsState,
      audit?: Omit<CmsAuditEvent, 'id' | 'timestamp' | 'actorName' | 'actorRole'>,
      snapshotMeta?: { scope: string; note: string },
    ) => {
      const actor = actorInfo();
      const stamp = nowIso();
      setState((prev) => {
        const next = updater(prev);
        const auditLog: CmsAuditEvent[] = audit
          ? [
              {
                id: makeId('audit'),
                timestamp: stamp,
                actorName: actor.name,
                actorRole: actor.role,
                ...audit,
              },
              ...next.auditLog,
            ].slice(0, MAX_AUDIT_EVENTS)
          : next.auditLog;

        const revisions: CmsRevisionSnapshot[] = snapshotMeta
          ? [
              {
                id: makeId('rev'),
                createdAt: stamp,
                actorName: actor.name,
                actorRole: actor.role,
                scope: snapshotMeta.scope,
                note: snapshotMeta.note,
                snapshot: extractSnapshot(prev),
              },
              ...next.revisions,
            ].slice(0, MAX_REVISIONS)
          : next.revisions;

        return {
          ...next,
          updatedAt: stamp,
          updatedBy: actor,
          auditLog,
          revisions,
        };
      });
    },
    [actorInfo],
  );

  const publishedPosts = useMemo(
    () =>
      state.posts
        .filter((p) => p.status === 'published')
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
    [state.posts],
  );

  // Strict RBAC scoping for submissions inbox
  const scopedSubmissions = useMemo(() => {
    if (!currentUser || currentUser.status !== 'active') return [];
    if (hasCapability('inbox.view')) return state.submissions;
    const emailLower = currentUser.email.toLowerCase();
    return state.submissions.filter(
      (s) =>
        s.submittedByUserId === currentUser.id ||
        s.email.toLowerCase() === emailLower,
    );
  }, [currentUser, hasCapability, state.submissions]);

  const visibleNotifications = useMemo(() => {
    if (!currentUser) return [];
    return state.notifications.filter(
      (n) => !n.targetRoles || n.targetRoles.includes(currentUser.role),
    );
  }, [currentUser, state.notifications]);

  const unreadNotificationsCount = useMemo(
    () => visibleNotifications.filter((n) => !n.read).length,
    [visibleNotifications],
  );

  // === Auth / Demo Sandbox Switcher ===
  const loginWithDemoRole = useCallback(
    (role: PortalRole): ActionResult<ManagedPortalUser> => {
      const target =
        state.users.find((u) => u.role === role && u.status === 'active') ??
        DEFAULT_REFORM_CMS_STATE.users.find((u) => u.role === role);
      if (!target) {
        return {
          ok: false,
          error: 'ROLE_NOT_FOUND',
          errorAr: 'لم يتم العثور على حساب تجريبي فعال لهذا الدور.',
          errorEn: 'No active sandbox account found for this portal role.',
        };
      }
      setState((prev) => {
        const exists = prev.users.some((u) => u.id === target.id);
        const users = exists
          ? prev.users.map((u) =>
              u.id === target.id ? { ...u, lastActiveAt: todayDate() } : u,
            )
          : [target, ...prev.users];
        return { ...prev, users, currentUserId: target.id };
      });
      return { ok: true, data: target };
    },
    [state.users],
  );

  const switchPortalRole = useCallback(
    (role: PortalRole): ActionResult<ManagedPortalUser> => loginWithDemoRole(role),
    [loginWithDemoRole],
  );

  const loginWithEmail = useCallback(
    (email: string): ActionResult<ManagedPortalUser> => {
      const normalized = email.trim().toLowerCase();
      const target = state.users.find((u) => u.email.toLowerCase() === normalized);
      if (!target) {
        return {
          ok: false,
          error: 'USER_NOT_FOUND',
          errorAr: 'البريد الإلكتروني غير مسجل في دليل البوابات. اختر أحد الأدوار التجريبية أدناه.',
          errorEn: 'Email not found in portal directory. Select one of the sandbox portals below.',
        };
      }
      if (target.status !== 'active') {
        return {
          ok: false,
          error: 'USER_SUSPENDED',
          errorAr: 'هذا الحساب معلق حالياً. يرجى مراجعة مسؤول النظام.',
          errorEn: 'This account is currently suspended. Contact the system administrator.',
        };
      }
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === target.id ? { ...u, lastActiveAt: todayDate() } : u,
        ),
        currentUserId: target.id,
      }));
      return { ok: true, data: target };
    },
    [state.users],
  );

  const registerCommunityAccount = useCallback(
    (input: {
      nameAr?: string;
      nameEn: string;
      email: string;
      organization?: string;
      role: 'partner' | 'youth';
    }): ActionResult<ManagedPortalUser> => {
      const cleanEmail = input.email.trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return {
          ok: false,
          error: 'INVALID_EMAIL',
          errorAr: 'يرجى إدخال بريد إلكتروني صحيح.',
          errorEn: 'Please provide a valid email address.',
        };
      }
      if (state.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        return {
          ok: false,
          error: 'EMAIL_EXISTS',
          errorAr: 'هذا البريد الإلكتروني مسجل مسبقاً. يمكنك تسجيل الدخول مباشرة.',
          errorEn: 'This email is already registered. You can sign in directly.',
        };
      }
      // Strictly prevent self-registration escalation to staff/admin roles
      const safeRole: PortalRole = input.role === 'partner' ? 'partner' : 'youth';
      const displayNameEn = input.nameEn.trim() || 'REFORM Community Member';
      const displayNameAr = input.nameAr?.trim() || displayNameEn;
      const initials = displayNameEn
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('') || 'RM';

      const newUser: ManagedPortalUser = {
        id: makeId('usr'),
        nameAr: displayNameAr,
        nameEn: displayNameEn,
        email: cleanEmail,
        role: safeRole,
        capabilities: [...ROLE_DEFAULT_CAPABILITIES[safeRole]],
        departmentAr: safeRole === 'partner' ? 'بوابة الشركاء والمانحين' : 'بوابة الشباب والمتطوعين',
        departmentEn: safeRole === 'partner' ? 'Partners & Donors Network' : 'Youth & Volunteers Network',
        organizationAr: input.organization?.trim() || 'عضو مجتمعي – فلسطين',
        organizationEn: input.organization?.trim() || 'Community Member — Palestine',
        status: 'active',
        avatarInitials: initials,
        bookmarkedPostIds: [],
        createdAt: todayDate(),
        lastActiveAt: todayDate(),
      };

      setState((prev) => ({
        ...prev,
        users: [newUser, ...prev.users],
        currentUserId: newUser.id,
      }));
      return { ok: true, data: newUser };
    },
    [state.users],
  );

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, currentUserId: null }));
  }, []);

  const toggleBookmarkPost = useCallback(
    (postId: string): ActionResult<boolean> => {
      if (!currentUser) {
        return {
          ok: false,
          error: 'UNAUTHENTICATED',
          errorAr: 'يرجى تسجيل الدخول لحفظ الإصدارات في مكتبتك.',
          errorEn: 'Please sign in to bookmark publications.',
        };
      }
      const isBookmarked = currentUser.bookmarkedPostIds.includes(postId);
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                bookmarkedPostIds: isBookmarked
                  ? u.bookmarkedPostIds.filter((id) => id !== postId)
                  : [postId, ...u.bookmarkedPostIds],
              }
            : u,
        ),
      }));
      return { ok: true, data: !isBookmarked };
    },
    [currentUser],
  );

  // === Navigation CRUD ===
  const updateNavigation = useCallback(
    (nextNavigation: NavigationConfig, note = 'Updated navigation architecture'): ActionResult => {
      if (!hasCapability('cms.navigation')) return forbidden('cms.navigation');
      commitState(
        (prev) => ({ ...prev, navigation: nextNavigation }),
        {
          action: 'update',
          entityType: 'navigation',
          summaryAr: 'تحديث هيكل القوائم العلوية وقائمة الاستكشاف والتذييل.',
          summaryEn: note,
          diffChips: [
            `header: ${nextNavigation.headerItems.length}`,
            `footerCols: ${nextNavigation.footerColumns.length}`,
          ],
        },
        { scope: 'navigation', note },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  const addHeaderNavItem = useCallback(
    (
      item: Omit<NavMenuItem, 'id' | 'order'>,
      parentId?: string,
    ): ActionResult<NavMenuItem> => {
      if (!hasCapability('cms.navigation')) return forbidden('cms.navigation');
      const created: NavMenuItem = {
        ...item,
        id: makeId('nav'),
        order: 99,
      };
      commitState(
        (prev) => {
          if (!parentId) {
            const nextHeader = [
              ...prev.navigation.headerItems,
              { ...created, order: prev.navigation.headerItems.length + 1 },
            ];
            return { ...prev, navigation: { ...prev.navigation, headerItems: nextHeader } };
          }
          const nextHeader = prev.navigation.headerItems.map((h) => {
            if (h.id !== parentId) return h;
            const children = h.children ?? [];
            return {
              ...h,
              children: [...children, { ...created, order: children.length + 1 }],
            };
          });
          return { ...prev, navigation: { ...prev.navigation, headerItems: nextHeader } };
        },
        {
          action: 'create',
          entityType: 'navigation',
          entityId: created.id,
          summaryAr: `إضافة عنصر قائمة جديد: ${created.labelAr}`,
          summaryEn: `Added navigation menu item: ${created.labelEn}`,
        },
      );
      return { ok: true, data: created };
    },
    [commitState, forbidden, hasCapability],
  );

  const updateHeaderNavItem = useCallback(
    (id: string, patch: Partial<NavMenuItem>, parentId?: string): ActionResult => {
      if (!hasCapability('cms.navigation')) return forbidden('cms.navigation');
      commitState(
        (prev) => {
          const nextHeader = prev.navigation.headerItems.map((h) => {
            if (!parentId && h.id === id) {
              return { ...h, ...patch, id: h.id, locked: h.locked };
            }
            if (parentId && h.id === parentId && h.children) {
              return {
                ...h,
                children: h.children.map((c) => (c.id === id ? { ...c, ...patch, id: c.id } : c)),
              };
            }
            return h;
          });
          return { ...prev, navigation: { ...prev.navigation, headerItems: nextHeader } };
        },
        {
          action: 'update',
          entityType: 'navigation',
          entityId: id,
          summaryAr: 'تعديل عنصر في قائمة التنقل العلوية.',
          summaryEn: `Updated header navigation item (${id}).`,
        },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  const deleteHeaderNavItem = useCallback(
    (id: string, parentId?: string): ActionResult => {
      if (!hasCapability('cms.navigation')) return forbidden('cms.navigation');
      if (!parentId) {
        const target = state.navigation.headerItems.find((h) => h.id === id);
        if (target?.locked) {
          return {
            ok: false,
            error: 'NAV_LOCKED',
            errorAr: 'لا يمكن حذف رابط الصفحة الرئيسية الأساسي.',
            errorEn: 'The primary Home navigation item cannot be deleted.',
          };
        }
      }
      commitState(
        (prev) => {
          const nextHeader = !parentId
            ? prev.navigation.headerItems
                .filter((h) => h.id !== id)
                .map((h, idx) => ({ ...h, order: idx + 1 }))
            : prev.navigation.headerItems.map((h) =>
                h.id === parentId && h.children
                  ? {
                      ...h,
                      children: h.children
                        .filter((c) => c.id !== id)
                        .map((c, idx) => ({ ...c, order: idx + 1 })),
                    }
                  : h,
              );
          return { ...prev, navigation: { ...prev.navigation, headerItems: nextHeader } };
        },
        {
          action: 'delete',
          entityType: 'navigation',
          entityId: id,
          summaryAr: 'حذف عنصر من قائمة التنقل.',
          summaryEn: `Deleted navigation item (${id}).`,
        },
        { scope: 'navigation', note: `Deleted nav item ${id}` },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability, state.navigation.headerItems],
  );

  const reorderHeaderNavItem = useCallback(
    (id: string, direction: 'up' | 'down', parentId?: string): ActionResult => {
      if (!hasCapability('cms.navigation')) return forbidden('cms.navigation');
      commitState((prev) => {
        const nextHeader = !parentId
          ? reorderList(prev.navigation.headerItems, id, direction)
          : prev.navigation.headerItems.map((h) =>
              h.id === parentId && h.children
                ? { ...h, children: reorderList(h.children, id, direction) }
                : h,
            );
        return { ...prev, navigation: { ...prev.navigation, headerItems: nextHeader } };
      });
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  const toggleHeaderNavVisibility = useCallback(
    (id: string, parentId?: string): ActionResult => {
      if (!hasCapability('cms.navigation')) return forbidden('cms.navigation');
      commitState((prev) => {
        const nextHeader = prev.navigation.headerItems.map((h) => {
          if (!parentId && h.id === id) {
            return { ...h, visible: !h.visible };
          }
          if (parentId && h.id === parentId && h.children) {
            return {
              ...h,
              children: h.children.map((c) => (c.id === id ? { ...c, visible: !c.visible } : c)),
            };
          }
          return h;
        });
        return { ...prev, navigation: { ...prev.navigation, headerItems: nextHeader } };
      });
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  const resetNavigation = useCallback((): ActionResult => {
    if (!hasCapability('cms.navigation')) return forbidden('cms.navigation');
    commitState(
      (prev) => ({ ...prev, navigation: DEFAULT_NAVIGATION }),
      {
        action: 'reset',
        entityType: 'navigation',
        summaryAr: 'استعادة القوائم العلوية والتذييل إلى الإعدادات الافتراضية.',
        summaryEn: 'Reset navigation menus and footer columns to verified defaults.',
      },
      { scope: 'navigation', note: 'Reset navigation to defaults' },
    );
    return { ok: true };
  }, [commitState, forbidden, hasCapability]);

  // === Hero Slides CRUD ===
  const addHeroSlide = useCallback(
    (slide: Omit<HeroSlideItem, 'id' | 'order'>): ActionResult<HeroSlideItem> => {
      if (!hasCapability('cms.hero')) return forbidden('cms.hero');
      const created: HeroSlideItem = {
        ...slide,
        imageUrl: sanitizeMediaUrl(slide.imageUrl, { allowDataImage: true }) ?? DEFAULT_HERO_SLIDES[0].imageUrl,
        id: makeId('slide'),
        order: state.heroSlides.length + 1,
      };
      commitState(
        (prev) => ({
          ...prev,
          heroSlides: [...prev.heroSlides, { ...created, order: prev.heroSlides.length + 1 }],
        }),
        {
          action: 'create',
          entityType: 'hero_slide',
          entityId: created.id,
          summaryAr: `إضافة شريحة واجهة رئيسية جديدة: ${created.titleAr}`,
          summaryEn: `Added home hero slide: ${created.titleEn}`,
        },
        { scope: 'heroSlides', note: `Added slide ${created.titleEn}` },
      );
      return { ok: true, data: created };
    },
    [commitState, forbidden, hasCapability, state.heroSlides.length],
  );

  const updateHeroSlide = useCallback(
    (id: string, patch: Partial<HeroSlideItem>): ActionResult => {
      if (!hasCapability('cms.hero')) return forbidden('cms.hero');
      const safeImage =
        patch.imageUrl !== undefined
          ? sanitizeMediaUrl(patch.imageUrl, { allowDataImage: true }) ?? undefined
          : undefined;
      commitState(
        (prev) => ({
          ...prev,
          heroSlides: prev.heroSlides.map((s) =>
            s.id === id
              ? {
                  ...s,
                  ...patch,
                  id: s.id,
                  imageUrl: safeImage ?? s.imageUrl,
                }
              : s,
          ),
        }),
        {
          action: 'update',
          entityType: 'hero_slide',
          entityId: id,
          summaryAr: 'تحديث شريحة في الواجهة الرئيسية.',
          summaryEn: `Updated home hero slide (${id}).`,
        },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  const deleteHeroSlide = useCallback(
    (id: string): ActionResult => {
      if (!hasCapability('cms.hero')) return forbidden('cms.hero');
      commitState(
        (prev) => {
          const removed = prev.heroSlides.find((s) => s.id === id);
          const nextSlides = prev.heroSlides
            .filter((s) => s.id !== id)
            .map((s, idx) => ({ ...s, order: idx + 1 }));
          const nextPosts = removed?.pinnedFromPostId
            ? prev.posts.map((p) =>
                p.id === removed.pinnedFromPostId ? { ...p, pinnedToHero: false } : p,
              )
            : prev.posts;
          return { ...prev, heroSlides: nextSlides, posts: nextPosts };
        },
        {
          action: 'delete',
          entityType: 'hero_slide',
          entityId: id,
          summaryAr: 'حذف شريحة من الواجهة الرئيسية.',
          summaryEn: `Deleted home hero slide (${id}).`,
        },
        { scope: 'heroSlides', note: `Deleted slide ${id}` },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  const reorderHeroSlide = useCallback(
    (id: string, direction: 'up' | 'down'): ActionResult => {
      if (!hasCapability('cms.hero')) return forbidden('cms.hero');
      commitState((prev) => ({
        ...prev,
        heroSlides: reorderList(prev.heroSlides, id, direction),
      }));
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  const pinPostToHero = useCallback(
    (postId: string): ActionResult<HeroSlideItem> => {
      if (!hasCapability('cms.hero')) return forbidden('cms.hero');
      const post = state.posts.find((p) => p.id === postId);
      if (!post) {
        return {
          ok: false,
          error: 'POST_NOT_FOUND',
          errorAr: 'لم يتم العثور على المنشور المحدد.',
          errorEn: 'Post not found.',
        };
      }
      const existingSlide = state.heroSlides.find((s) => s.pinnedFromPostId === postId);
      if (existingSlide) {
        return { ok: true, data: existingSlide };
      }
      const routeBase = post.type === 'publication' ? '/publications' : '/news';
      const newSlide: HeroSlideItem = {
        id: `pin-hero-${post.id}`,
        badgeAr: post.categoryLabelAr || 'محتوى مثبت • ريفورم',
        badgeEn: post.categoryLabelEn || 'Pinned Highlight • REFORM',
        titleAr: post.titleAr,
        titleEn: post.titleEn,
        subtitleAr: post.summaryAr,
        subtitleEn: post.summaryEn,
        imageUrl: post.imageUrl || DEFAULT_HERO_SLIDES[0].imageUrl,
        primaryCta: {
          labelAr: post.type === 'publication' ? 'عرض الإصدار' : 'اقرأ التفاصيل',
          labelEn: post.type === 'publication' ? 'View Publication' : 'Read Full Story',
          path: `${routeBase}/${post.slug}`,
        },
        secondaryCta: {
          labelAr: 'استعرض البرامج',
          labelEn: 'Explore Programmes',
          path: '/programs',
        },
        active: true,
        order: 1,
        pinnedFromPostId: post.id,
      };
      commitState(
        (prev) => ({
          ...prev,
          heroSlides: [
            newSlide,
            ...prev.heroSlides.map((s, idx) => ({ ...s, order: idx + 2 })),
          ],
          posts: prev.posts.map((p) => (p.id === postId ? { ...p, pinnedToHero: true } : p)),
        }),
        {
          action: 'pin',
          entityType: 'hero_slide',
          entityId: newSlide.id,
          summaryAr: `تثبيت المنشور على الواجهة الرئيسية: ${post.titleAr}`,
          summaryEn: `Pinned post to Home Hero carousel: ${post.titleEn}`,
        },
      );
      return { ok: true, data: newSlide };
    },
    [commitState, forbidden, hasCapability, state.heroSlides, state.posts],
  );

  const unpinPostFromHero = useCallback(
    (postId: string): ActionResult => {
      if (!hasCapability('cms.hero')) return forbidden('cms.hero');
      commitState(
        (prev) => ({
          ...prev,
          heroSlides: prev.heroSlides
            .filter((s) => s.pinnedFromPostId !== postId)
            .map((s, idx) => ({ ...s, order: idx + 1 })),
          posts: prev.posts.map((p) => (p.id === postId ? { ...p, pinnedToHero: false } : p)),
        }),
        {
          action: 'unpin',
          entityType: 'hero_slide',
          entityId: postId,
          summaryAr: 'إزالة تثبيت المنشور من شرائح الواجهة الرئيسية.',
          summaryEn: `Unpinned post (${postId}) from Home Hero carousel.`,
        },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  const resetHeroSlides = useCallback((): ActionResult => {
    if (!hasCapability('cms.hero')) return forbidden('cms.hero');
    const pinnedIds = new Set(
      DEFAULT_HERO_SLIDES.map((s) => s.pinnedFromPostId).filter(Boolean),
    );
    commitState(
      (prev) => ({
        ...prev,
        heroSlides: DEFAULT_HERO_SLIDES,
        posts: prev.posts.map((p) => ({ ...p, pinnedToHero: pinnedIds.has(p.id) })),
      }),
      {
        action: 'reset',
        entityType: 'hero_slide',
        summaryAr: 'استعادة شرائح الواجهة الرئيسية الافتراضية.',
        summaryEn: 'Reset Home Hero slides to verified defaults.',
      },
      { scope: 'heroSlides', note: 'Reset hero slides to defaults' },
    );
    return { ok: true };
  }, [commitState, forbidden, hasCapability]);

  // === Page CMS Overrides & Custom Blocks ===
  const updatePageCms = useCallback(
    (
      pageId: string,
      patch: Partial<Omit<PageCmsDocument, 'pageId'>>,
      note = 'Updated page CMS content',
    ): ActionResult => {
      if (!hasCapability('cms.pages')) return forbidden('cms.pages');
      commitState(
        (prev) => {
          const existing = prev.pages[pageId] ?? DEFAULT_PAGES_CMS[pageId];
          if (!existing) return prev;
          return {
            ...prev,
            pages: {
              ...prev.pages,
              [pageId]: {
                ...existing,
                ...patch,
                pageId,
                updatedAt: todayDate(),
              },
            },
          };
        },
        {
          action: 'update',
          entityType: 'page',
          entityId: pageId,
          summaryAr: `تحديث إعدادات ومحتوى صفحة (${pageId}).`,
          summaryEn: `${note} (${pageId}).`,
        },
        { scope: `page:${pageId}`, note },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  const togglePageSectionVisibility = useCallback(
    (pageId: string, sectionId: string): ActionResult => {
      if (!hasCapability('cms.pages')) return forbidden('cms.pages');
      commitState((prev) => {
        const doc = prev.pages[pageId];
        if (!doc) return prev;
        const hidden = doc.hiddenSectionIds.includes(sectionId)
          ? doc.hiddenSectionIds.filter((s) => s !== sectionId)
          : [...doc.hiddenSectionIds, sectionId];
        return {
          ...prev,
          pages: {
            ...prev.pages,
            [pageId]: { ...doc, hiddenSectionIds: hidden, updatedAt: todayDate() },
          },
        };
      });
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  const addCustomBlock = useCallback(
    (
      pageId: string,
      block: Omit<CustomContentBlock, 'id' | 'order'>,
    ): ActionResult<CustomContentBlock> => {
      if (!hasCapability('cms.pages')) return forbidden('cms.pages');
      const created: CustomContentBlock = {
        ...block,
        mediaUrl: block.mediaUrl
          ? sanitizeMediaUrl(block.mediaUrl, { allowDataImage: true }) ?? undefined
          : undefined,
        id: makeId('blk'),
        order: (state.pages[pageId]?.customBlocks.length ?? 0) + 1,
      };
      commitState(
        (prev) => {
          const doc = prev.pages[pageId];
          if (!doc) return prev;
          return {
            ...prev,
            pages: {
              ...prev.pages,
              [pageId]: {
                ...doc,
                customBlocks: [...doc.customBlocks, { ...created, order: doc.customBlocks.length + 1 }],
                updatedAt: todayDate(),
              },
            },
          };
        },
        {
          action: 'create',
          entityType: 'custom_block',
          entityId: created.id,
          summaryAr: `إضافة بلوك محتوى مخصص في صفحة (${pageId}).`,
          summaryEn: `Added custom content block to page (${pageId}).`,
        },
      );
      return { ok: true, data: created };
    },
    [commitState, forbidden, hasCapability, state.pages],
  );

  const updateCustomBlock = useCallback(
    (
      pageId: string,
      blockId: string,
      patch: Partial<Omit<CustomContentBlock, 'id'>>,
    ): ActionResult => {
      if (!hasCapability('cms.pages')) return forbidden('cms.pages');
      commitState((prev) => {
        const doc = prev.pages[pageId];
        if (!doc) return prev;
        return {
          ...prev,
          pages: {
            ...prev.pages,
            [pageId]: {
              ...doc,
              customBlocks: doc.customBlocks.map((b) =>
                b.id === blockId ? { ...b, ...patch, id: b.id } : b,
              ),
              updatedAt: todayDate(),
            },
          },
        };
      });
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  const deleteCustomBlock = useCallback(
    (pageId: string, blockId: string): ActionResult => {
      if (!hasCapability('cms.pages')) return forbidden('cms.pages');
      commitState((prev) => {
        const doc = prev.pages[pageId];
        if (!doc) return prev;
        return {
          ...prev,
          pages: {
            ...prev.pages,
            [pageId]: {
              ...doc,
              customBlocks: doc.customBlocks
                .filter((b) => b.id !== blockId)
                .map((b, idx) => ({ ...b, order: idx + 1 })),
              updatedAt: todayDate(),
            },
          },
        };
      });
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  const reorderCustomBlock = useCallback(
    (pageId: string, blockId: string, direction: 'up' | 'down'): ActionResult => {
      if (!hasCapability('cms.pages')) return forbidden('cms.pages');
      commitState((prev) => {
        const doc = prev.pages[pageId];
        if (!doc) return prev;
        return {
          ...prev,
          pages: {
            ...prev.pages,
            [pageId]: {
              ...doc,
              customBlocks: reorderList(doc.customBlocks, blockId, direction),
              updatedAt: todayDate(),
            },
          },
        };
      });
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  const resetPageCms = useCallback(
    (pageId: string): ActionResult => {
      if (!hasCapability('cms.pages')) return forbidden('cms.pages');
      const fallbackDoc = DEFAULT_PAGES_CMS[pageId];
      if (!fallbackDoc) return { ok: false, error: 'PAGE_NOT_FOUND' };
      commitState(
        (prev) => ({
          ...prev,
          pages: { ...prev.pages, [pageId]: fallbackDoc },
        }),
        {
          action: 'reset',
          entityType: 'page',
          entityId: pageId,
          summaryAr: `استعادة محتوى صفحة (${pageId}) إلى الافتراضي.`,
          summaryEn: `Reset page CMS document (${pageId}) to defaults.`,
        },
        { scope: `page:${pageId}`, note: `Reset page ${pageId}` },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  // === Publishing Studio CRUD (with STRICT immutable publishedAt lock) ===
  const createPost = useCallback(
    (input: CreatePostInput): ActionResult<PublishingItem> => {
      if (!hasCapability('publishing.create')) return forbidden('publishing.create');

      const requestedStatus: PublishStatus = input.status ?? 'draft';
      const finalStatus: PublishStatus =
        (requestedStatus === 'published' || requestedStatus === 'scheduled') &&
        !hasCapability('publishing.approve')
          ? 'review'
          : requestedStatus;

      const today = todayDate();
      const created: PublishingItem = {
        id: makeId(input.type === 'publication' ? 'pub' : 'post'),
        slug: input.slug?.trim() ? slugify(input.slug) : slugify(input.titleEn || input.titleAr),
        type: input.type,
        status: finalStatus,
        category: input.category || 'governance',
        categoryLabelAr: input.categoryLabelAr,
        categoryLabelEn: input.categoryLabelEn,
        platform: input.platform || 'website',
        titleAr: input.titleAr.trim(),
        titleEn: input.titleEn.trim(),
        summaryAr: input.summaryAr.trim(),
        summaryEn: input.summaryEn.trim(),
        bodyAr: input.bodyAr.trim(),
        bodyEn: input.bodyEn.trim(),
        authorAr: input.authorAr?.trim() || currentUser?.nameAr || 'وحدة الاتصال والتطوير – ريفورم',
        authorEn: input.authorEn?.trim() || currentUser?.nameEn || 'REFORM Communications Unit',
        tags: input.tags ?? [],
        imageUrl: input.imageUrl
          ? sanitizeMediaUrl(input.imageUrl, { allowDataImage: true }) ?? undefined
          : undefined,
        sourceUrl: input.sourceUrl ? sanitizeMediaUrl(input.sourceUrl) ?? undefined : undefined,
        sourceUrlAr: input.sourceUrlAr
          ? sanitizeMediaUrl(input.sourceUrlAr) ?? undefined
          : undefined,
        socialLinks: input.socialLinks ?? [],
        pdfUrl: input.pdfUrl ? sanitizeMediaUrl(input.pdfUrl) ?? undefined : undefined,
        pagesCount: input.pagesCount,
        year: input.year ?? Number(today.slice(0, 4)),
        programIds: input.programIds ?? [],
        videoId: input.videoId,
        isFeatured: Boolean(input.isFeatured),
        pinnedToHero: false,
        publishedAt: input.publishedAt || today,
        scheduledFor: finalStatus === 'scheduled' ? input.scheduledFor : undefined,
        editCount: 0,
        revisions: [],
        downloadsCount: 0,
      };

      commitState(
        (prev) => ({ ...prev, posts: [created, ...prev.posts] }),
        {
          action: 'create',
          entityType: 'post',
          entityId: created.id,
          summaryAr: `إنشاء ${created.type === 'publication' ? 'إصدار' : 'منشور'} جديد (${finalStatus}): ${created.titleAr}`,
          summaryEn: `Created ${created.type} (${finalStatus}): ${created.titleEn}`,
          diffChips: [`status: ${finalStatus}`, `publishedAt: ${created.publishedAt}`],
        },
        finalStatus === 'published'
          ? { scope: 'posts', note: `Published ${created.titleEn}` }
          : undefined,
      );
      return { ok: true, data: created };
    },
    [commitState, currentUser, forbidden, hasCapability],
  );

  const updatePost = useCallback(
    (
      id: string,
      updates: UpdatePostInput,
      changeNote = 'Editorial content update',
    ): ActionResult<PublishingItem> => {
      if (!hasCapability('publishing.edit')) return forbidden('publishing.edit');
      const existing = state.posts.find((p) => p.id === id);
      if (!existing) {
        return {
          ok: false,
          error: 'POST_NOT_FOUND',
          errorAr: 'لم يتم العثور على المنشور.',
          errorEn: 'Publishing item not found.',
        };
      }

      const nextStatus: PublishStatus =
        updates.status &&
        (updates.status === 'published' ||
          updates.status === 'scheduled' ||
          updates.status === 'archived') &&
        !hasCapability('publishing.approve')
          ? existing.status === 'published'
            ? 'published'
            : 'review'
          : (updates.status ?? existing.status);

      const actor = actorInfo();
      const revision: ContentRevision = {
        id: makeId('crev'),
        editedAt: nowStamp(),
        editedBy: actor.name,
        role: actor.role,
        note: changeNote.trim() || 'Content update',
      };

      const safeImage =
        updates.imageUrl !== undefined
          ? updates.imageUrl
            ? sanitizeMediaUrl(updates.imageUrl, { allowDataImage: true }) ?? existing.imageUrl
            : undefined
          : existing.imageUrl;

      const safePdf =
        updates.pdfUrl !== undefined
          ? updates.pdfUrl
            ? sanitizeMediaUrl(updates.pdfUrl) ?? existing.pdfUrl
            : undefined
          : existing.pdfUrl;

      // STRICT RFQ REQUIREMENT: NEVER mutate publishedAt when editing an existing post!
      const updatedItem: PublishingItem = {
        ...existing,
        ...updates,
        id: existing.id,
        status: nextStatus,
        imageUrl: safeImage,
        pdfUrl: safePdf,
        publishedAt: existing.publishedAt, // IMMUTABLY LOCKED
        updatedAt: todayDate(),
        editCount: existing.editCount + 1,
        revisions: [revision, ...existing.revisions].slice(0, 20),
      };

      commitState(
        (prev) => ({
          ...prev,
          posts: prev.posts.map((p) => (p.id === id ? updatedItem : p)),
        }),
        {
          action: 'update',
          entityType: 'post',
          entityId: id,
          summaryAr: `تعديل «${updatedItem.titleAr}» مع الإبقاء على تاريخ النشر الأصلي (${existing.publishedAt}).`,
          summaryEn: `Edited "${updatedItem.titleEn}" — original publishedAt (${existing.publishedAt}) strictly preserved.`,
          diffChips: [
            `publishedAt: LOCKED ${existing.publishedAt}`,
            `editCount: ${updatedItem.editCount}`,
          ],
        },
      );
      return { ok: true, data: updatedItem };
    },
    [actorInfo, commitState, forbidden, hasCapability, state.posts],
  );

  const transitionPostStatus = useCallback(
    (
      id: string,
      status: PublishStatus,
      scheduledFor?: string,
      note?: string,
    ): ActionResult<PublishingItem> => {
      const requiresApprove =
        status === 'published' || status === 'scheduled' || status === 'archived';
      const cap: Capability = requiresApprove ? 'publishing.approve' : 'publishing.edit';
      if (!hasCapability(cap)) return forbidden(cap);

      const existing = state.posts.find((p) => p.id === id);
      if (!existing) return { ok: false, error: 'POST_NOT_FOUND' };

      const actor = actorInfo();
      const revision: ContentRevision = {
        id: makeId('crev'),
        editedAt: nowStamp(),
        editedBy: actor.name,
        role: actor.role,
        note: note || `Status changed: ${existing.status} → ${status}`,
      };

      const updated: PublishingItem = {
        ...existing,
        status,
        scheduledFor: status === 'scheduled' ? scheduledFor || todayDate() : undefined,
        publishedAt: existing.publishedAt || todayDate(), // Preserved!
        updatedAt: todayDate(),
        editCount: existing.editCount + 1,
        revisions: [revision, ...existing.revisions].slice(0, 20),
      };

      commitState(
        (prev) => ({
          ...prev,
          posts: prev.posts.map((p) => (p.id === id ? updated : p)),
        }),
        {
          action: 'status_change',
          entityType: 'post',
          entityId: id,
          summaryAr: `تغيير حالة «${existing.titleAr}» إلى (${status}).`,
          summaryEn: `Transitioned "${existing.titleEn}" to ${status}.`,
          diffChips: [`${existing.status} → ${status}`],
        },
        status === 'published'
          ? { scope: 'posts', note: `Approved & published ${existing.titleEn}` }
          : undefined,
      );
      return { ok: true, data: updated };
    },
    [actorInfo, commitState, forbidden, hasCapability, state.posts],
  );

  const togglePostFeatured = useCallback(
    (id: string): ActionResult<PublishingItem> => {
      if (!hasAnyCapability(['publishing.approve', 'publishing.edit'])) {
        return forbidden('publishing.edit');
      }
      const existing = state.posts.find((p) => p.id === id);
      if (!existing) return { ok: false, error: 'POST_NOT_FOUND' };
      const updated = { ...existing, isFeatured: !existing.isFeatured };
      commitState((prev) => ({
        ...prev,
        posts: prev.posts.map((p) => (p.id === id ? updated : p)),
      }));
      return { ok: true, data: updated };
    },
    [commitState, forbidden, hasAnyCapability, state.posts],
  );

  const deletePost = useCallback(
    (id: string): ActionResult => {
      if (!hasCapability('publishing.delete')) return forbidden('publishing.delete');
      const existing = state.posts.find((p) => p.id === id);
      commitState(
        (prev) => ({
          ...prev,
          posts: prev.posts.filter((p) => p.id !== id),
          heroSlides: prev.heroSlides.filter((s) => s.pinnedFromPostId !== id),
        }),
        {
          action: 'delete',
          entityType: 'post',
          entityId: id,
          summaryAr: `حذف المنشور: ${existing?.titleAr ?? id}`,
          summaryEn: `Deleted post: ${existing?.titleEn ?? id}`,
        },
        { scope: 'posts', note: `Deleted ${existing?.titleEn ?? id}` },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability, state.posts],
  );

  const incrementPostDownload = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === id ? { ...p, downloadsCount: (p.downloadsCount ?? 0) + 1 } : p,
      ),
    }));
  }, []);

  // === Cross-Site Videos CRUD ===
  const createVideo = useCallback(
    (input: CreateVideoInput): ActionResult<VideoItem> => {
      if (!hasCapability('media.manage')) return forbidden('media.manage');
      const parsed = parseVideoUrl(input.url);
      if (!parsed) {
        return {
          ok: false,
          error: 'INVALID_VIDEO_URL',
          errorAr: 'رابط الفيديو غير صالح أو غير مدعوم. استخدم رابط YouTube أو Vimeo أو ملف MP4 آمن عبر HTTPS.',
          errorEn: 'Invalid or untrusted video URL. Provide a valid HTTPS YouTube, Vimeo, or MP4 link.',
        };
      }
      const created: VideoItem = {
        id: makeId('vid'),
        titleAr: input.titleAr.trim(),
        titleEn: input.titleEn.trim(),
        descriptionAr: input.descriptionAr.trim(),
        descriptionEn: input.descriptionEn.trim(),
        category: input.category,
        sourceType: parsed.kind,
        url: parsed.originalUrl,
        embedUrl: parsed.embedUrl,
        posterUrl:
          (input.posterUrl ? sanitizeMediaUrl(input.posterUrl, { allowDataImage: true }) : null) ??
          parsed.thumbnailUrl,
        duration: input.duration?.trim() || '04:00',
        captionsAr: input.captionsAr?.trim(),
        captionsEn: input.captionsEn?.trim(),
        publishedAt: todayDate(),
        placements: {
          home: Boolean(input.placements?.home),
          mediaCenter: input.placements?.mediaCenter ?? true,
          programIds: input.placements?.programIds ?? [],
          postIds: input.placements?.postIds ?? [],
        },
      };
      commitState(
        (prev) => ({ ...prev, videos: [created, ...prev.videos] }),
        {
          action: 'create',
          entityType: 'video',
          entityId: created.id,
          summaryAr: `إضافة فيديو جديد (${parsed.providerLabel}): ${created.titleAr}`,
          summaryEn: `Added sanitized ${parsed.providerLabel} video: ${created.titleEn}`,
        },
      );
      return { ok: true, data: created };
    },
    [commitState, forbidden, hasCapability],
  );

  const updateVideo = useCallback(
    (id: string, patch: Partial<CreateVideoInput>): ActionResult<VideoItem> => {
      if (!hasCapability('media.manage')) return forbidden('media.manage');
      const existing = state.videos.find((v) => v.id === id);
      if (!existing) return { ok: false, error: 'VIDEO_NOT_FOUND' };

      let nextUrl = existing.url;
      let nextEmbed = existing.embedUrl;
      let nextSource = existing.sourceType;
      let autoPoster = existing.posterUrl;

      if (patch.url && patch.url.trim() !== existing.url) {
        const parsed = parseVideoUrl(patch.url);
        if (!parsed) {
          return {
            ok: false,
            error: 'INVALID_VIDEO_URL',
            errorAr: 'رابط الفيديو المحدث غير صالح أو غير آمن.',
            errorEn: 'Updated video URL is invalid or untrusted.',
          };
        }
        nextUrl = parsed.originalUrl;
        nextEmbed = parsed.embedUrl;
        nextSource = parsed.kind;
        if (parsed.thumbnailUrl) autoPoster = parsed.thumbnailUrl;
      }

      const updated: VideoItem = {
        ...existing,
        titleAr: patch.titleAr !== undefined ? patch.titleAr.trim() : existing.titleAr,
        titleEn: patch.titleEn !== undefined ? patch.titleEn.trim() : existing.titleEn,
        descriptionAr:
          patch.descriptionAr !== undefined ? patch.descriptionAr.trim() : existing.descriptionAr,
        descriptionEn:
          patch.descriptionEn !== undefined ? patch.descriptionEn.trim() : existing.descriptionEn,
        category: patch.category ?? existing.category,
        url: nextUrl,
        embedUrl: nextEmbed,
        sourceType: nextSource,
        posterUrl:
          patch.posterUrl !== undefined
            ? sanitizeMediaUrl(patch.posterUrl, { allowDataImage: true }) ?? autoPoster
            : autoPoster,
        duration: patch.duration ?? existing.duration,
        captionsAr: patch.captionsAr ?? existing.captionsAr,
        captionsEn: patch.captionsEn ?? existing.captionsEn,
        placements: patch.placements
          ? { ...existing.placements, ...patch.placements }
          : existing.placements,
      };

      commitState(
        (prev) => ({
          ...prev,
          videos: prev.videos.map((v) => (v.id === id ? updated : v)),
        }),
        {
          action: 'update',
          entityType: 'video',
          entityId: id,
          summaryAr: `تحديث بيانات ومواضع الفيديو: ${updated.titleAr}`,
          summaryEn: `Updated video & cross-site placements: ${updated.titleEn}`,
        },
      );
      return { ok: true, data: updated };
    },
    [commitState, forbidden, hasCapability, state.videos],
  );

  const deleteVideo = useCallback(
    (id: string): ActionResult => {
      if (!hasCapability('media.manage')) return forbidden('media.manage');
      const existing = state.videos.find((v) => v.id === id);
      commitState(
        (prev) => ({ ...prev, videos: prev.videos.filter((v) => v.id !== id) }),
        {
          action: 'delete',
          entityType: 'video',
          entityId: id,
          summaryAr: `حذف الفيديو: ${existing?.titleAr ?? id}`,
          summaryEn: `Deleted video: ${existing?.titleEn ?? id}`,
        },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability, state.videos],
  );

  const getVideosForHome = useCallback(
    () => state.videos.filter((v) => v.placements.home),
    [state.videos],
  );

  const getVideosForProgram = useCallback(
    (programId: string) =>
      state.videos.filter((v) => v.placements.programIds?.includes(programId)),
    [state.videos],
  );

  const getVideosForPost = useCallback(
    (postId: string) =>
      state.videos.filter((v) => v.placements.postIds?.includes(postId)),
    [state.videos],
  );

  // === Programs CRUD ===
  const createProgram = useCallback(
    (input: Omit<ProgramItem, 'id'>): ActionResult<ProgramItem> => {
      if (!hasCapability('programs.manage')) return forbidden('programs.manage');
      const created: ProgramItem = {
        ...input,
        id: makeId('prog'),
        slug: input.slug?.trim() ? slugify(input.slug) : slugify(input.titleEn || input.titleAr),
        coverImage: input.coverImage
          ? sanitizeMediaUrl(input.coverImage, { allowDataImage: true }) ?? undefined
          : undefined,
      };
      commitState(
        (prev) => ({ ...prev, programs: [created, ...prev.programs] }),
        {
          action: 'create',
          entityType: 'program',
          entityId: created.id,
          summaryAr: `إضافة برنامج/مشروع جديد: ${created.titleAr}`,
          summaryEn: `Added programme/project: ${created.titleEn}`,
        },
      );
      return { ok: true, data: created };
    },
    [commitState, forbidden, hasCapability],
  );

  const updateProgram = useCallback(
    (id: string, patch: Partial<Omit<ProgramItem, 'id'>>): ActionResult<ProgramItem> => {
      if (!hasCapability('programs.manage')) return forbidden('programs.manage');
      const existing = state.programs.find((p) => p.id === id);
      if (!existing) return { ok: false, error: 'PROGRAM_NOT_FOUND' };
      const updated: ProgramItem = {
        ...existing,
        ...patch,
        id: existing.id,
        coverImage:
          patch.coverImage !== undefined
            ? sanitizeMediaUrl(patch.coverImage, { allowDataImage: true }) ?? existing.coverImage
            : existing.coverImage,
      };
      commitState(
        (prev) => ({
          ...prev,
          programs: prev.programs.map((p) => (p.id === id ? updated : p)),
        }),
        {
          action: 'update',
          entityType: 'program',
          entityId: id,
          summaryAr: `تحديث بيانات البرنامج: ${updated.titleAr}`,
          summaryEn: `Updated programme: ${updated.titleEn}`,
        },
      );
      return { ok: true, data: updated };
    },
    [commitState, forbidden, hasCapability, state.programs],
  );

  const deleteProgram = useCallback(
    (id: string): ActionResult => {
      if (!hasCapability('programs.manage')) return forbidden('programs.manage');
      commitState(
        (prev) => ({ ...prev, programs: prev.programs.filter((p) => p.id !== id) }),
        {
          action: 'delete',
          entityType: 'program',
          entityId: id,
          summaryAr: `حذف برنامج/مشروع (${id}).`,
          summaryEn: `Deleted programme (${id}).`,
        },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  // === Impact Metrics ===
  const updateMetric = useCallback(
    (id: string, patch: Partial<Omit<ImpactMetric, 'id'>>): ActionResult<ImpactMetric> => {
      if (!hasCapability('metrics.manage')) return forbidden('metrics.manage');
      const existing = state.metrics.find((m) => m.id === id);
      if (!existing) return { ok: false, error: 'METRIC_NOT_FOUND' };
      const updated: ImpactMetric = {
        ...existing,
        ...patch,
        id: existing.id,
        value: patch.value !== undefined ? Math.max(0, Math.round(patch.value)) : existing.value,
      };
      commitState(
        (prev) => ({
          ...prev,
          metrics: prev.metrics.map((m) => (m.id === id ? updated : m)),
        }),
        {
          action: 'update',
          entityType: 'metric',
          entityId: id,
          summaryAr: `تحديث مؤشر الأثر «${updated.labelAr}» إلى ${updated.value}.`,
          summaryEn: `Updated impact metric "${updated.labelEn}" to ${updated.value}.`,
          diffChips: [`${existing.value} → ${updated.value}`],
        },
      );
      return { ok: true, data: updated };
    },
    [commitState, forbidden, hasCapability, state.metrics],
  );

  const updateMetricValue = useCallback(
    (id: string, value: number): ActionResult<ImpactMetric> => updateMetric(id, { value }),
    [updateMetric],
  );

  // === Partners CRUD ===
  const createPartner = useCallback(
    (input: Omit<PartnerItem, 'id'>): ActionResult<PartnerItem> => {
      if (!hasCapability('programs.manage')) return forbidden('programs.manage');
      const created: PartnerItem = {
        ...input,
        id: makeId('partner'),
        logoUrl: input.logoUrl
          ? sanitizeMediaUrl(input.logoUrl, { allowDataImage: true }) ?? undefined
          : undefined,
        websiteUrl: input.websiteUrl ? sanitizeMediaUrl(input.websiteUrl) ?? undefined : undefined,
      };
      commitState(
        (prev) => ({ ...prev, partners: [created, ...prev.partners] }),
        {
          action: 'create',
          entityType: 'partner',
          entityId: created.id,
          summaryAr: `إضافة شريك/مانح: ${created.nameAr}`,
          summaryEn: `Added partner/donor: ${created.nameEn}`,
        },
      );
      return { ok: true, data: created };
    },
    [commitState, forbidden, hasCapability],
  );

  const updatePartner = useCallback(
    (id: string, patch: Partial<Omit<PartnerItem, 'id'>>): ActionResult<PartnerItem> => {
      if (!hasCapability('programs.manage')) return forbidden('programs.manage');
      const existing = state.partners.find((p) => p.id === id);
      if (!existing) return { ok: false, error: 'PARTNER_NOT_FOUND' };
      const updated: PartnerItem = { ...existing, ...patch, id: existing.id };
      commitState((prev) => ({
        ...prev,
        partners: prev.partners.map((p) => (p.id === id ? updated : p)),
      }));
      return { ok: true, data: updated };
    },
    [commitState, forbidden, hasCapability, state.partners],
  );

  const deletePartner = useCallback(
    (id: string): ActionResult => {
      if (!hasCapability('programs.manage')) return forbidden('programs.manage');
      commitState((prev) => ({
        ...prev,
        partners: prev.partners.filter((p) => p.id !== id),
      }));
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  // === Opportunities CRUD ===
  const createOpportunity = useCallback(
    (input: Omit<OpportunityItem, 'id'>): ActionResult<OpportunityItem> => {
      if (!hasCapability('opportunities.manage')) return forbidden('opportunities.manage');
      const created: OpportunityItem = {
        ...input,
        id: makeId('opp'),
        slug: input.slug?.trim() ? slugify(input.slug) : slugify(input.titleEn || input.titleAr),
        documentUrl: input.documentUrl
          ? sanitizeMediaUrl(input.documentUrl) ?? undefined
          : undefined,
      };
      commitState(
        (prev) => ({ ...prev, opportunities: [created, ...prev.opportunities] }),
        {
          action: 'create',
          entityType: 'opportunity',
          entityId: created.id,
          summaryAr: `نشر فرصة (${created.type}): ${created.titleAr}`,
          summaryEn: `Published ${created.type} opportunity: ${created.titleEn}`,
        },
      );
      return { ok: true, data: created };
    },
    [commitState, forbidden, hasCapability],
  );

  const updateOpportunity = useCallback(
    (id: string, patch: Partial<Omit<OpportunityItem, 'id'>>): ActionResult<OpportunityItem> => {
      if (!hasCapability('opportunities.manage')) return forbidden('opportunities.manage');
      const existing = state.opportunities.find((o) => o.id === id);
      if (!existing) return { ok: false, error: 'OPPORTUNITY_NOT_FOUND' };
      const updated: OpportunityItem = { ...existing, ...patch, id: existing.id };
      commitState(
        (prev) => ({
          ...prev,
          opportunities: prev.opportunities.map((o) => (o.id === id ? updated : o)),
        }),
        {
          action: 'update',
          entityType: 'opportunity',
          entityId: id,
          summaryAr: `تحديث الفرصة: ${updated.titleAr}`,
          summaryEn: `Updated opportunity: ${updated.titleEn}`,
        },
      );
      return { ok: true, data: updated };
    },
    [commitState, forbidden, hasCapability, state.opportunities],
  );

  const deleteOpportunity = useCallback(
    (id: string): ActionResult => {
      if (!hasCapability('opportunities.manage')) return forbidden('opportunities.manage');
      commitState(
        (prev) => ({
          ...prev,
          opportunities: prev.opportunities.filter((o) => o.id !== id),
        }),
        {
          action: 'delete',
          entityType: 'opportunity',
          entityId: id,
          summaryAr: `حذف إعلان الفرصة (${id}).`,
          summaryEn: `Deleted opportunity (${id}).`,
        },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  // === 5-Queue Submissions Inbox & Public Submission ===
  const submitPublicForm = useCallback(
    (input: SubmitPublicFormInput): ActionResult<SubmissionItem> => {
      if (!input.name.trim() || !input.email.trim() || !input.message.trim()) {
        return {
          ok: false,
          error: 'VALIDATION_ERROR',
          errorAr: 'يرجى تعبئة الاسم والبريد الإلكتروني وتفاصيل الرسالة.',
          errorEn: 'Please fill in your name, email address, and message details.',
        };
      }
      const trackingCode = generateTrackingCode(state.submissions);
      const created: SubmissionItem = {
        id: makeId('sub'),
        queue: input.queue,
        trackingCode,
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone?.trim(),
        organization: input.organization?.trim(),
        subject: input.subject.trim() || `${input.queue.toUpperCase()} Submission`,
        message: input.message.trim(),
        opportunityId: input.opportunityId,
        status: 'new',
        submittedByUserId: currentUser?.id,
        createdAt: nowStamp(),
      };

      const notif: PortalNotification = {
        id: makeId('notif'),
        category: 'inbox',
        titleAr: `طلب جديد في الصندوق (${trackingCode})`,
        titleEn: `New ${input.queue} submission (${trackingCode})`,
        bodyAr: `${created.name}: ${created.subject}`,
        bodyEn: `${created.name}: ${created.subject}`,
        route: '/portal/inbox',
        createdAt: created.createdAt,
        read: false,
        targetRoles: ['super_admin', 'comms_editor', 'programs_meal'],
      };

      setState((prev) => ({
        ...prev,
        updatedAt: nowIso(),
        submissions: [created, ...prev.submissions],
        notifications: [notif, ...prev.notifications].slice(0, 30),
      }));

      return { ok: true, data: created };
    },
    [currentUser?.id, state.submissions],
  );

  const lookupSubmissionByTrackingCode = useCallback(
    (trackingCode: string): SubmissionItem | null => {
      const clean = trackingCode.trim().toUpperCase();
      if (!clean) return null;
      return (
        state.submissions.find((s) => s.trackingCode.toUpperCase() === clean) ?? null
      );
    },
    [state.submissions],
  );

  const triageSubmission = useCallback(
    (
      id: string,
      patch: { status: SubmissionStatus; reviewerNote?: string; rejectionReason?: string },
    ): ActionResult<SubmissionItem> => {
      if (!hasCapability('inbox.triage')) return forbidden('inbox.triage');
      if (patch.status === 'rejected' && !patch.rejectionReason?.trim()) {
        return {
          ok: false,
          error: 'REJECTION_REASON_REQUIRED',
          errorAr: 'يرجى كتابة سبب الرفض قبل تأكيد الإجراء.',
          errorEn: 'A rejection reason is required before rejecting a submission.',
        };
      }
      const existing = state.submissions.find((s) => s.id === id);
      if (!existing) return { ok: false, error: 'SUBMISSION_NOT_FOUND' };

      const updated: SubmissionItem = {
        ...existing,
        status: patch.status,
        reviewerNote: patch.reviewerNote ?? existing.reviewerNote,
        rejectionReason:
          patch.status === 'rejected' ? patch.rejectionReason?.trim() : undefined,
        updatedAt: nowStamp(),
      };

      commitState(
        (prev) => ({
          ...prev,
          submissions: prev.submissions.map((s) => (s.id === id ? updated : s)),
        }),
        {
          action: 'triage',
          entityType: 'submission',
          entityId: id,
          summaryAr: `تحديث حالة الطلب ${existing.trackingCode} إلى (${patch.status}).`,
          summaryEn: `Triaged submission ${existing.trackingCode} → ${patch.status}.`,
          diffChips: [existing.trackingCode, `${existing.status} → ${patch.status}`],
        },
      );
      return { ok: true, data: updated };
    },
    [commitState, forbidden, hasCapability, state.submissions],
  );

  const deleteSubmission = useCallback(
    (id: string): ActionResult => {
      if (!hasCapability('inbox.triage')) return forbidden('inbox.triage');
      commitState(
        (prev) => ({
          ...prev,
          submissions: prev.submissions.filter((s) => s.id !== id),
        }),
        {
          action: 'delete',
          entityType: 'submission',
          entityId: id,
          summaryAr: `حذف طلب من صندوق المراسلات (${id}).`,
          summaryEn: `Deleted inbox submission (${id}).`,
        },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  const subscribeNewsletter = useCallback(
    (email: string): ActionResult => {
      const clean = email.trim().toLowerCase();
      if (!clean || !clean.includes('@')) {
        return {
          ok: false,
          error: 'INVALID_EMAIL',
          errorAr: 'يرجى إدخال بريد إلكتروني صحيح للاشتراك في النشرة البريدية.',
          errorEn: 'Please enter a valid email address to subscribe.',
        };
      }
      if (state.newsletterSubscribers.includes(clean)) {
        return {
          ok: true,
          errorAr: 'هذا البريد مشترك بالفعل في النشرة البريدية لمؤسسة ريفورم.',
          errorEn: 'This email is already subscribed to REFORM updates.',
        };
      }
      setState((prev) => ({
        ...prev,
        newsletterSubscribers: [clean, ...prev.newsletterSubscribers],
      }));
      return { ok: true };
    },
    [state.newsletterSubscribers],
  );

  // === Users & Capabilities CRUD ===
  const createUser = useCallback(
    (
      input: Omit<ManagedPortalUser, 'id' | 'createdAt' | 'bookmarkedPostIds'>,
    ): ActionResult<ManagedPortalUser> => {
      if (!hasCapability('users.manage')) return forbidden('users.manage');
      const cleanEmail = input.email.trim().toLowerCase();
      if (state.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        return {
          ok: false,
          error: 'EMAIL_EXISTS',
          errorAr: 'البريد الإلكتروني مستخدم بالفعل لحساب آخر.',
          errorEn: 'An account with this email already exists.',
        };
      }
      const created: ManagedPortalUser = {
        ...input,
        id: makeId('usr'),
        email: cleanEmail,
        capabilities:
          input.capabilities.length > 0
            ? input.capabilities
            : [...ROLE_DEFAULT_CAPABILITIES[input.role]],
        bookmarkedPostIds: [],
        createdAt: todayDate(),
      };
      commitState(
        (prev) => ({ ...prev, users: [created, ...prev.users] }),
        {
          action: 'create',
          entityType: 'user',
          entityId: created.id,
          summaryAr: `إنشاء حساب مستخدم جديد (${created.role}): ${created.nameAr}`,
          summaryEn: `Created portal user (${created.role}): ${created.nameEn}`,
          diffChips: [`role: ${created.role}`, `caps: ${created.capabilities.length}`],
        },
      );
      return { ok: true, data: created };
    },
    [commitState, forbidden, hasCapability, state.users],
  );

  const updateUser = useCallback(
    (
      id: string,
      patch: Partial<Omit<ManagedPortalUser, 'id' | 'createdAt'>>,
    ): ActionResult<ManagedPortalUser> => {
      if (!hasCapability('users.manage')) return forbidden('users.manage');
      const existing = state.users.find((u) => u.id === id);
      if (!existing) return { ok: false, error: 'USER_NOT_FOUND' };
      const updated: ManagedPortalUser = {
        ...existing,
        ...patch,
        id: existing.id,
        createdAt: existing.createdAt,
      };
      commitState(
        (prev) => ({
          ...prev,
          users: prev.users.map((u) => (u.id === id ? updated : u)),
        }),
        {
          action: 'update',
          entityType: 'user',
          entityId: id,
          summaryAr: `تحديث صلاحيات وبيانات المستخدم: ${updated.nameAr}`,
          summaryEn: `Updated user & capabilities: ${updated.nameEn}`,
          diffChips: [`role: ${updated.role}`, `caps: ${updated.capabilities.length}`],
        },
      );
      return { ok: true, data: updated };
    },
    [commitState, forbidden, hasCapability, state.users],
  );

  const deleteUser = useCallback(
    (id: string): ActionResult => {
      if (!hasCapability('users.manage')) return forbidden('users.manage');
      if (id === state.currentUserId) {
        return {
          ok: false,
          error: 'CANNOT_DELETE_SELF',
          errorAr: 'لا يمكنك حذف حسابك النشط حالياً.',
          errorEn: 'You cannot delete the currently active administrator account.',
        };
      }
      commitState(
        (prev) => ({ ...prev, users: prev.users.filter((u) => u.id !== id) }),
        {
          action: 'delete',
          entityType: 'user',
          entityId: id,
          summaryAr: `حذف حساب مستخدم (${id}).`,
          summaryEn: `Removed portal user (${id}).`,
        },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability, state.currentUserId],
  );

  // === Site Settings ===
  const updateSiteSettings = useCallback(
    (patch: Partial<SiteSettingsConfig>): ActionResult => {
      if (!hasCapability('settings.manage')) return forbidden('settings.manage');
      commitState(
        (prev) => ({
          ...prev,
          siteSettings: {
            ...prev.siteSettings,
            ...patch,
            ticker: patch.ticker
              ? { ...prev.siteSettings.ticker, ...patch.ticker }
              : prev.siteSettings.ticker,
            accessibility: patch.accessibility
              ? { ...prev.siteSettings.accessibility, ...patch.accessibility }
              : prev.siteSettings.accessibility,
          },
        }),
        {
          action: 'update',
          entityType: 'site_settings',
          summaryAr: 'تحديث إعدادات الموقع والهوية وروابط التواصل وشريط الإعلانات.',
          summaryEn: 'Updated site-wide settings, branding, contact details, and announcements ticker.',
        },
        { scope: 'siteSettings', note: 'Site settings updated' },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  // === Notifications ===
  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  // === Revisions, JSON Backup Export/Import & Safe Reset ===
  const createRevisionSnapshot = useCallback(
    (scope: string, note: string): ActionResult<CmsRevisionSnapshot> => {
      if (!hasAnyCapability(['settings.manage', 'cms.pages', 'cms.navigation'])) {
        return forbidden('settings.manage');
      }
      const actor = actorInfo();
      const snapshot: CmsRevisionSnapshot = {
        id: makeId('rev'),
        createdAt: nowIso(),
        actorName: actor.name,
        actorRole: actor.role,
        scope,
        note,
        snapshot: extractSnapshot(state),
      };
      setState((prev) => ({
        ...prev,
        revisions: [snapshot, ...prev.revisions].slice(0, MAX_REVISIONS),
      }));
      return { ok: true, data: snapshot };
    },
    [actorInfo, forbidden, hasAnyCapability, state],
  );

  const rollbackToRevision = useCallback(
    (revisionId: string): ActionResult => {
      if (!hasAnyCapability(['settings.manage', 'cms.pages'])) {
        return forbidden('settings.manage');
      }
      const target = state.revisions.find((r) => r.id === revisionId);
      if (!target) {
        return {
          ok: false,
          error: 'REVISION_NOT_FOUND',
          errorAr: 'لم يتم العثور على نسخة الاسترجاع المطلوبة.',
          errorEn: 'Revision snapshot not found.',
        };
      }
      commitState(
        (prev) => ({
          ...prev,
          ...target.snapshot,
          stories: target.snapshot.stories ?? prev.stories,
          staffProfiles: target.snapshot.staffProfiles ?? prev.staffProfiles,
          knowledgeDocs: target.snapshot.knowledgeDocs ?? prev.knowledgeDocs,
          aiSettings: target.snapshot.aiSettings
            ? {
                ...target.snapshot.aiSettings,
                customApiKey: prev.aiSettings.customApiKey,
              }
            : prev.aiSettings,
        }),
        {
          action: 'rollback',
          entityType: 'revision',
          entityId: revisionId,
          summaryAr: `استرجاع حالة نظام المحتوى إلى المراجعة (${target.note}).`,
          summaryEn: `Rolled back CMS state to snapshot: ${target.note}.`,
          diffChips: [`scope: ${target.scope}`],
        },
        { scope: 'pre-rollback', note: `Auto-backup before rollback to ${target.note}` },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasAnyCapability, state.revisions],
  );

  // === Interactive Field & Staff Stories CRUD (stories.manage) ===
  const createStory = useCallback(
    (input: Omit<StoryItem, 'id' | 'order'>): ActionResult<StoryItem> => {
      if (!hasCapability('stories.manage')) return forbidden('stories.manage');
      const nextOrder =
        state.stories.length > 0 ? Math.max(...state.stories.map((s) => s.order)) + 1 : 1;
      const story: StoryItem = {
        ...input,
        id: makeId('story'),
        order: nextOrder,
        imageUrl: input.imageUrl ? sanitizeMediaUrl(input.imageUrl) ?? undefined : undefined,
        publishedAt: input.publishedAt || todayDate(),
        durationSec: Math.min(20, Math.max(3, Number(input.durationSec) || 6)),
      };
      commitState(
        (prev) => ({
          ...prev,
          stories: [...prev.stories, story],
        }),
        {
          action: 'create',
          entityType: 'story',
          entityId: story.id,
          summaryAr: `إضافة قصة ميدانية تفاعلية: ${story.titleAr}.`,
          summaryEn: `Created field story: ${story.titleEn}.`,
          diffChips: [`theme: ${story.accentTheme}`, `active: ${story.active}`],
        },
      );
      return { ok: true, data: story };
    },
    [commitState, forbidden, hasCapability, state.stories],
  );

  const updateStory = useCallback(
    (id: string, patch: Partial<Omit<StoryItem, 'id'>>): ActionResult<StoryItem> => {
      if (!hasCapability('stories.manage')) return forbidden('stories.manage');
      const existing = state.stories.find((s) => s.id === id);
      if (!existing) {
        return {
          ok: false,
          error: 'STORY_NOT_FOUND',
          errorAr: 'لم يتم العثور على القصة المطلوبة.',
          errorEn: 'Story not found.',
        };
      }
      const updated: StoryItem = {
        ...existing,
        ...patch,
        imageUrl:
          patch.imageUrl !== undefined
            ? patch.imageUrl
              ? sanitizeMediaUrl(patch.imageUrl) ?? undefined
              : undefined
            : existing.imageUrl,
        durationSec:
          patch.durationSec !== undefined
            ? Math.min(20, Math.max(3, Number(patch.durationSec) || existing.durationSec))
            : existing.durationSec,
      };
      commitState(
        (prev) => ({
          ...prev,
          stories: prev.stories.map((s) => (s.id === id ? updated : s)),
        }),
        {
          action: 'update',
          entityType: 'story',
          entityId: id,
          summaryAr: `تحديث القصة التفاعلية: ${updated.titleAr}.`,
          summaryEn: `Updated field story: ${updated.titleEn}.`,
        },
      );
      return { ok: true, data: updated };
    },
    [commitState, forbidden, hasCapability, state.stories],
  );

  const deleteStory = useCallback(
    (id: string): ActionResult => {
      if (!hasCapability('stories.manage')) return forbidden('stories.manage');
      const existing = state.stories.find((s) => s.id === id);
      if (!existing) {
        return {
          ok: false,
          error: 'STORY_NOT_FOUND',
          errorAr: 'لم يتم العثور على القصة المطلوبة.',
          errorEn: 'Story not found.',
        };
      }
      commitState(
        (prev) => ({
          ...prev,
          stories: prev.stories
            .filter((s) => s.id !== id)
            .sort((a, b) => a.order - b.order)
            .map((s, idx) => ({ ...s, order: idx + 1 })),
        }),
        {
          action: 'delete',
          entityType: 'story',
          entityId: id,
          summaryAr: `حذف القصة التفاعلية: ${existing.titleAr}.`,
          summaryEn: `Deleted field story: ${existing.titleEn}.`,
        },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability, state.stories],
  );

  const reorderStory = useCallback(
    (id: string, direction: 'up' | 'down'): ActionResult => {
      if (!hasCapability('stories.manage')) return forbidden('stories.manage');
      commitState(
        (prev) => ({
          ...prev,
          stories: reorderList(prev.stories, id, direction),
        }),
        {
          action: 'reorder',
          entityType: 'story',
          entityId: id,
          summaryAr: `إعادة ترتيب القصص التفاعلية (${direction === 'up' ? 'للأعلى' : 'للأسفل'}).`,
          summaryEn: `Reordered field story (${direction}).`,
        },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  const toggleStoryActive = useCallback(
    (id: string): ActionResult<StoryItem> => {
      if (!hasCapability('stories.manage')) return forbidden('stories.manage');
      const existing = state.stories.find((s) => s.id === id);
      if (!existing) {
        return {
          ok: false,
          error: 'STORY_NOT_FOUND',
          errorAr: 'لم يتم العثور على القصة المطلوبة.',
          errorEn: 'Story not found.',
        };
      }
      const updated: StoryItem = { ...existing, active: !existing.active };
      commitState(
        (prev) => ({
          ...prev,
          stories: prev.stories.map((s) => (s.id === id ? updated : s)),
        }),
        {
          action: 'update',
          entityType: 'story',
          entityId: id,
          summaryAr: `${updated.active ? 'تفعيل' : 'إخفاء'} القصة: ${updated.titleAr}.`,
          summaryEn: `${updated.active ? 'Activated' : 'Hidden'} field story: ${updated.titleEn}.`,
          diffChips: [`active: ${updated.active}`],
        },
      );
      return { ok: true, data: updated };
    },
    [commitState, forbidden, hasCapability, state.stories],
  );

  // === Staff Directory & HR Tasks CRUD ===
  const createStaffProfile = useCallback(
    (input: Omit<StaffProfile, 'id'>): ActionResult<StaffProfile> => {
      if (!hasCapability('users.manage')) return forbidden('users.manage');
      const profile: StaffProfile = {
        ...input,
        id: makeId('staff'),
        capabilities:
          Array.isArray(input.capabilities) && input.capabilities.length > 0
            ? [...input.capabilities]
            : [...(ROLE_DEFAULT_CAPABILITIES[input.role] ?? [])],
        tasks: Array.isArray(input.tasks) ? input.tasks : [],
        storiesCount: Number(input.storiesCount) || 0,
      };
      commitState(
        (prev) => ({
          ...prev,
          staffProfiles: [...prev.staffProfiles, profile],
        }),
        {
          action: 'create',
          entityType: 'staff',
          entityId: profile.id,
          summaryAr: `إضافة ملف موظف/ة جديد: ${profile.nameAr} (${profile.titleAr}).`,
          summaryEn: `Created staff profile: ${profile.nameEn} (${profile.titleEn}).`,
          diffChips: [`dept: ${profile.department}`, `office: ${profile.office}`],
        },
      );
      return { ok: true, data: profile };
    },
    [commitState, forbidden, hasCapability],
  );

  const updateStaffProfile = useCallback(
    (id: string, patch: Partial<Omit<StaffProfile, 'id'>>): ActionResult<StaffProfile> => {
      if (!hasCapability('users.manage')) return forbidden('users.manage');
      const existing = state.staffProfiles.find((s) => s.id === id);
      if (!existing) {
        return {
          ok: false,
          error: 'STAFF_NOT_FOUND',
          errorAr: 'لم يتم العثور على ملف الموظف المطلوب.',
          errorEn: 'Staff profile not found.',
        };
      }
      const updated: StaffProfile = { ...existing, ...patch };
      commitState(
        (prev) => ({
          ...prev,
          staffProfiles: prev.staffProfiles.map((s) => (s.id === id ? updated : s)),
        }),
        {
          action: 'update',
          entityType: 'staff',
          entityId: id,
          summaryAr: `تحديث بيانات الموظف/ة: ${updated.nameAr}.`,
          summaryEn: `Updated staff profile: ${updated.nameEn}.`,
        },
      );
      return { ok: true, data: updated };
    },
    [commitState, forbidden, hasCapability, state.staffProfiles],
  );

  const deleteStaffProfile = useCallback(
    (id: string): ActionResult => {
      if (!hasCapability('users.manage')) return forbidden('users.manage');
      const existing = state.staffProfiles.find((s) => s.id === id);
      if (!existing) {
        return {
          ok: false,
          error: 'STAFF_NOT_FOUND',
          errorAr: 'لم يتم العثور على ملف الموظف المطلوب.',
          errorEn: 'Staff profile not found.',
        };
      }
      commitState(
        (prev) => ({
          ...prev,
          staffProfiles: prev.staffProfiles.filter((s) => s.id !== id),
        }),
        {
          action: 'delete',
          entityType: 'staff',
          entityId: id,
          summaryAr: `حذف ملف الموظف/ة: ${existing.nameAr}.`,
          summaryEn: `Deleted staff profile: ${existing.nameEn}.`,
        },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability, state.staffProfiles],
  );

  const addStaffTask = useCallback(
    (staffId: string, task: Omit<StaffTaskItem, 'id'>): ActionResult<StaffTaskItem> => {
      const existing = state.staffProfiles.find((s) => s.id === staffId);
      if (!existing) {
        return {
          ok: false,
          error: 'STAFF_NOT_FOUND',
          errorAr: 'لم يتم العثور على ملف الموظف المطلوب.',
          errorEn: 'Staff profile not found.',
        };
      }
      const isSelf = Boolean(currentUser && existing.userId && existing.userId === currentUser.id);
      if (!hasAnyCapability(['users.manage', 'programs.manage']) && !isSelf) {
        return forbidden('users.manage');
      }
      const newTask: StaffTaskItem = {
        ...task,
        id: makeId('tsk'),
      };
      commitState(
        (prev) => ({
          ...prev,
          staffProfiles: prev.staffProfiles.map((s) =>
            s.id === staffId ? { ...s, tasks: [newTask, ...s.tasks] } : s,
          ),
        }),
        {
          action: 'create',
          entityType: 'staff_task',
          entityId: newTask.id,
          summaryAr: `إسناد مهمة جديدة إلى ${existing.nameAr}: ${newTask.titleAr}.`,
          summaryEn: `Assigned task to ${existing.nameEn}: ${newTask.titleEn}.`,
          diffChips: [`priority: ${newTask.priority}`, `due: ${newTask.dueDate}`],
        },
      );
      return { ok: true, data: newTask };
    },
    [commitState, currentUser, forbidden, hasAnyCapability, state.staffProfiles],
  );

  const toggleStaffTaskStatus = useCallback(
    (
      staffId: string,
      taskId: string,
      nextStatus?: StaffTaskItem['status'],
    ): ActionResult<StaffTaskItem> => {
      const existing = state.staffProfiles.find((s) => s.id === staffId);
      if (!existing) {
        return {
          ok: false,
          error: 'STAFF_NOT_FOUND',
          errorAr: 'لم يتم العثور على ملف الموظف المطلوب.',
          errorEn: 'Staff profile not found.',
        };
      }
      const isSelf = Boolean(currentUser && existing.userId && existing.userId === currentUser.id);
      if (!hasAnyCapability(['users.manage', 'programs.manage']) && !isSelf) {
        return forbidden('users.manage');
      }
      const targetTask = existing.tasks.find((t) => t.id === taskId);
      if (!targetTask) {
        return {
          ok: false,
          error: 'TASK_NOT_FOUND',
          errorAr: 'لم يتم العثور على المهمة المطلوبة.',
          errorEn: 'Staff task not found.',
        };
      }
      const cycle: Record<StaffTaskItem['status'], StaffTaskItem['status']> = {
        todo: 'in_progress',
        in_progress: 'done',
        done: 'todo',
      };
      const resolvedStatus = nextStatus ?? cycle[targetTask.status];
      const updatedTask: StaffTaskItem = { ...targetTask, status: resolvedStatus };
      commitState(
        (prev) => ({
          ...prev,
          staffProfiles: prev.staffProfiles.map((s) =>
            s.id === staffId
              ? { ...s, tasks: s.tasks.map((t) => (t.id === taskId ? updatedTask : t)) }
              : s,
          ),
        }),
        {
          action: 'update',
          entityType: 'staff_task',
          entityId: taskId,
          summaryAr: `تحديث حالة مهمة (${existing.nameAr}) إلى ${resolvedStatus}.`,
          summaryEn: `Updated ${existing.nameEn}'s task status to ${resolvedStatus}.`,
          diffChips: [`status: ${resolvedStatus}`],
        },
      );
      return { ok: true, data: updatedTask };
    },
    [commitState, currentUser, forbidden, hasAnyCapability, state.staffProfiles],
  );

  // === AI Knowledge Documents & Assistant Settings CRUD (ai.manage) ===
  const createKnowledgeDoc = useCallback(
    (
      input: Omit<KnowledgeDocument, 'id' | 'updatedAt' | 'sizeKb'> & { sizeKb?: number },
    ): ActionResult<KnowledgeDocument> => {
      if (!hasCapability('ai.manage')) return forbidden('ai.manage');
      const computedKb = Math.max(
        1,
        input.sizeKb ?? Math.ceil(new Blob([input.content || '']).size / 1024),
      );
      const doc: KnowledgeDocument = {
        ...input,
        id: makeId('kdoc'),
        sourceUrl: input.sourceUrl ? sanitizeMediaUrl(input.sourceUrl) ?? undefined : undefined,
        updatedAt: todayDate(),
        sizeKb: computedKb,
      };
      commitState(
        (prev) => ({
          ...prev,
          knowledgeDocs: [doc, ...prev.knowledgeDocs],
        }),
        {
          action: 'create',
          entityType: 'knowledge_doc',
          entityId: doc.id,
          summaryAr: `إرفاق وثيقة معرفة للمساعد الذكي: ${doc.titleAr}.`,
          summaryEn: `Attached AI knowledge document: ${doc.titleEn}.`,
          diffChips: [`category: ${doc.category}`, `${doc.sizeKb} KB`],
        },
      );
      return { ok: true, data: doc };
    },
    [commitState, forbidden, hasCapability],
  );

  const updateKnowledgeDoc = useCallback(
    (
      id: string,
      patch: Partial<Omit<KnowledgeDocument, 'id'>>,
    ): ActionResult<KnowledgeDocument> => {
      if (!hasCapability('ai.manage')) return forbidden('ai.manage');
      const existing = state.knowledgeDocs.find((d) => d.id === id);
      if (!existing) {
        return {
          ok: false,
          error: 'KDOC_NOT_FOUND',
          errorAr: 'لم يتم العثور على وثيقة المعرفة المطلوبة.',
          errorEn: 'Knowledge document not found.',
        };
      }
      const nextContent = patch.content !== undefined ? patch.content : existing.content;
      const updated: KnowledgeDocument = {
        ...existing,
        ...patch,
        sourceUrl:
          patch.sourceUrl !== undefined
            ? patch.sourceUrl
              ? sanitizeMediaUrl(patch.sourceUrl) ?? undefined
              : undefined
            : existing.sourceUrl,
        sizeKb:
          patch.sizeKb ??
          (patch.content !== undefined
            ? Math.max(1, Math.ceil(new Blob([nextContent]).size / 1024))
            : existing.sizeKb),
        updatedAt: todayDate(),
      };
      commitState(
        (prev) => ({
          ...prev,
          knowledgeDocs: prev.knowledgeDocs.map((d) => (d.id === id ? updated : d)),
        }),
        {
          action: 'update',
          entityType: 'knowledge_doc',
          entityId: id,
          summaryAr: `تحديث وثيقة المعرفة: ${updated.titleAr}.`,
          summaryEn: `Updated AI knowledge document: ${updated.titleEn}.`,
        },
      );
      return { ok: true, data: updated };
    },
    [commitState, forbidden, hasCapability, state.knowledgeDocs],
  );

  const deleteKnowledgeDoc = useCallback(
    (id: string): ActionResult => {
      if (!hasCapability('ai.manage')) return forbidden('ai.manage');
      const existing = state.knowledgeDocs.find((d) => d.id === id);
      if (!existing) {
        return {
          ok: false,
          error: 'KDOC_NOT_FOUND',
          errorAr: 'لم يتم العثور على وثيقة المعرفة المطلوبة.',
          errorEn: 'Knowledge document not found.',
        };
      }
      commitState(
        (prev) => ({
          ...prev,
          knowledgeDocs: prev.knowledgeDocs.filter((d) => d.id !== id),
        }),
        {
          action: 'delete',
          entityType: 'knowledge_doc',
          entityId: id,
          summaryAr: `حذف وثيقة المعرفة: ${existing.titleAr}.`,
          summaryEn: `Deleted AI knowledge document: ${existing.titleEn}.`,
        },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability, state.knowledgeDocs],
  );

  const toggleKnowledgeDoc = useCallback(
    (id: string): ActionResult<KnowledgeDocument> => {
      if (!hasCapability('ai.manage')) return forbidden('ai.manage');
      const existing = state.knowledgeDocs.find((d) => d.id === id);
      if (!existing) {
        return {
          ok: false,
          error: 'KDOC_NOT_FOUND',
          errorAr: 'لم يتم العثور على وثيقة المعرفة المطلوبة.',
          errorEn: 'Knowledge document not found.',
        };
      }
      const updated: KnowledgeDocument = {
        ...existing,
        enabled: !existing.enabled,
        updatedAt: todayDate(),
      };
      commitState(
        (prev) => ({
          ...prev,
          knowledgeDocs: prev.knowledgeDocs.map((d) => (d.id === id ? updated : d)),
        }),
        {
          action: 'update',
          entityType: 'knowledge_doc',
          entityId: id,
          summaryAr: `${updated.enabled ? 'تفعيل' : 'تعطيل'} وثيقة المعرفة: ${updated.titleAr}.`,
          summaryEn: `${updated.enabled ? 'Enabled' : 'Disabled'} AI knowledge doc: ${updated.titleEn}.`,
          diffChips: [`enabled: ${updated.enabled}`],
        },
      );
      return { ok: true, data: updated };
    },
    [commitState, forbidden, hasCapability, state.knowledgeDocs],
  );

  const updateAiSettings = useCallback(
    (patch: Partial<AiChatbotSettings>): ActionResult<AiChatbotSettings> => {
      if (!hasCapability('ai.manage')) return forbidden('ai.manage');
      const updated: AiChatbotSettings = {
        ...state.aiSettings,
        ...patch,
      };
      commitState(
        (prev) => ({
          ...prev,
          aiSettings: {
            ...prev.aiSettings,
            ...patch,
          },
        }),
        {
          action: 'update',
          entityType: 'ai_settings',
          summaryAr: `تحديث إعدادات المساعد الذكي (${updated.providerMode} / ${updated.modelName}).`,
          summaryEn: `Updated AI assistant settings (${updated.providerMode} / ${updated.modelName}).`,
          diffChips: [
            `enabled: ${updated.enabled}`,
            `provider: ${updated.providerMode}`,
            ...(patch.customApiKey !== undefined ? ['apiKey: updated (redacted)'] : []),
          ],
        },
      );
      return { ok: true, data: updated };
    },
    [commitState, forbidden, hasCapability, state.aiSettings],
  );

  // === Quick Inline Edit Helpers (for non-technical staff live page editing) ===
  const quickUpdateHeroSlide = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<
          HeroSlideItem,
          'badgeAr' | 'badgeEn' | 'titleAr' | 'titleEn' | 'subtitleAr' | 'subtitleEn' | 'imageUrl'
        >
      >,
    ): ActionResult => {
      if (!hasAnyCapability(['cms.hero', 'cms.pages'])) return forbidden('cms.hero');
      const existing = state.heroSlides.find((s) => s.id === id);
      if (!existing) {
        return {
          ok: false,
          error: 'SLIDE_NOT_FOUND',
          errorAr: 'لم يتم العثور على شريحة الواجهة الرئيسية.',
          errorEn: 'Hero slide not found.',
        };
      }
      const cleanPatch: Partial<HeroSlideItem> = {
        ...patch,
        ...(patch.imageUrl !== undefined
          ? { imageUrl: sanitizeMediaUrl(patch.imageUrl) ?? existing.imageUrl }
          : {}),
      };
      commitState(
        (prev) => ({
          ...prev,
          heroSlides: prev.heroSlides.map((s) => (s.id === id ? { ...s, ...cleanPatch } : s)),
        }),
        {
          action: 'inline_edit',
          entityType: 'hero_slide',
          entityId: id,
          summaryAr: `تحرير مباشر لشريحة الواجهة الرئيسية: ${patch.titleAr || existing.titleAr}.`,
          summaryEn: `Inline-edited hero slide: ${patch.titleEn || existing.titleEn}.`,
          diffChips: Object.keys(patch),
        },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasAnyCapability, state.heroSlides],
  );

  const quickUpdateMetric = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<
          ImpactMetric,
          'value' | 'suffix' | 'labelAr' | 'labelEn' | 'sourceNoteAr' | 'sourceNoteEn'
        >
      >,
    ): ActionResult<ImpactMetric> => {
      if (!hasAnyCapability(['metrics.manage', 'cms.pages'])) return forbidden('metrics.manage');
      const existing = state.metrics.find((m) => m.id === id);
      if (!existing) {
        return {
          ok: false,
          error: 'METRIC_NOT_FOUND',
          errorAr: 'لم يتم العثور على مؤشر الأثر المطلوب.',
          errorEn: 'Impact metric not found.',
        };
      }
      const updated: ImpactMetric = {
        ...existing,
        ...patch,
        value:
          patch.value !== undefined && Number.isFinite(Number(patch.value))
            ? Math.max(0, Math.round(Number(patch.value)))
            : existing.value,
      };
      commitState(
        (prev) => ({
          ...prev,
          metrics: prev.metrics.map((m) => (m.id === id ? updated : m)),
        }),
        {
          action: 'inline_edit',
          entityType: 'metric',
          entityId: id,
          summaryAr: `تحرير مباشر لمؤشر الأثر (${updated.labelAr}): ${updated.value}${updated.suffix}.`,
          summaryEn: `Inline-edited impact metric (${updated.labelEn}): ${updated.value}${updated.suffix}.`,
          diffChips: [`value: ${updated.value}${updated.suffix}`],
        },
      );
      return { ok: true, data: updated };
    },
    [commitState, forbidden, hasAnyCapability, state.metrics],
  );

  const quickUpdatePageHeader = useCallback(
    (
      pageId: string,
      patch: Partial<
        Pick<
          PageCmsDocument,
          'eyebrowAr' | 'eyebrowEn' | 'titleAr' | 'titleEn' | 'subtitleAr' | 'subtitleEn'
        >
      >,
    ): ActionResult => {
      if (!hasCapability('cms.pages')) return forbidden('cms.pages');
      const existing = state.pages[pageId] ?? DEFAULT_PAGES_CMS[pageId];
      if (!existing) {
        return {
          ok: false,
          error: 'PAGE_NOT_FOUND',
          errorAr: 'لم يتم العثور على الصفحة المطلوبة.',
          errorEn: 'Page document not found.',
        };
      }
      commitState(
        (prev) => ({
          ...prev,
          pages: {
            ...prev.pages,
            [pageId]: {
              ...(prev.pages[pageId] ?? existing),
              ...patch,
              updatedAt: todayDate(),
            },
          },
        }),
        {
          action: 'inline_edit',
          entityType: 'page',
          entityId: pageId,
          summaryAr: `تحرير مباشر لترويسة صفحة (${pageId}).`,
          summaryEn: `Inline-edited page header (${pageId}).`,
          diffChips: Object.keys(patch),
        },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability, state.pages],
  );

  const exportCmsJson = useCallback((): ActionResult<string> => {
    if (!hasAnyCapability(['settings.manage', 'audit.view'])) {
      return forbidden('settings.manage');
    }
    const sanitizedState: ReformCmsState = {
      ...state,
      aiSettings: stripAiSecret(state.aiSettings),
      revisions: state.revisions.map((rev) => ({
        ...rev,
        snapshot: rev.snapshot.aiSettings
          ? { ...rev.snapshot, aiSettings: stripAiSecret(rev.snapshot.aiSettings) }
          : rev.snapshot,
      })),
    };
    return { ok: true, data: JSON.stringify(sanitizedState, null, 2) };
  }, [forbidden, hasAnyCapability, state]);

  const importCmsJson = useCallback(
    (
      rawJson: string,
    ): ActionResult<{ postsCount: number; programsCount: number; videosCount: number }> => {
      if (!hasCapability('settings.manage')) return forbidden('settings.manage');
      try {
        const parsed = JSON.parse(rawJson) as Partial<ReformCmsState>;
        if (
          !parsed ||
          typeof parsed !== 'object' ||
          typeof parsed.schemaVersion !== 'number' ||
          !parsed.navigation ||
          !Array.isArray(parsed.posts) ||
          !parsed.siteSettings
        ) {
          return {
            ok: false,
            error: 'INVALID_BACKUP_SCHEMA',
            errorAr: 'ملف النسخة الاحتياطية غير مكتمل أو لا يطابق بنية نظام ريفورم.',
            errorEn:
              'Invalid JSON backup: missing required keys (schemaVersion, navigation, posts, siteSettings).',
          };
        }
        const hydrated = hydrateState(parsed);
        commitState(
          (prev) => ({
            ...hydrated,
            // Preserve active administrator session cleanly!
            currentUserId: prev.currentUserId,
            revisions: prev.revisions,
            auditLog: prev.auditLog,
          }),
          {
            action: 'import',
            entityType: 'backup',
            summaryAr: `استيراد نسخة احتياطية كاملة (${hydrated.posts.length} منشوراً، ${hydrated.programs.length} برنامجاً).`,
            summaryEn: `Imported full CMS JSON backup (${hydrated.posts.length} posts, ${hydrated.programs.length} programs).`,
          },
          { scope: 'pre-import', note: 'Automatic safety snapshot before JSON import' },
        );
        return {
          ok: true,
          data: {
            postsCount: hydrated.posts.length,
            programsCount: hydrated.programs.length,
            videosCount: hydrated.videos.length,
          },
        };
      } catch {
        return {
          ok: false,
          error: 'JSON_PARSE_ERROR',
          errorAr: 'تعذر قراءة ملف JSON. تأكد من صحة الملف المختار.',
          errorEn: 'Failed to parse JSON file. Please verify the backup file format.',
        };
      }
    },
    [commitState, forbidden, hasCapability],
  );

  const resetToDefaults = useCallback(
    (scope: ResetScope = 'all'): ActionResult => {
      const capMap: Record<ResetScope, Capability> = {
        all: 'settings.manage',
        siteSettings: 'settings.manage',
        navigation: 'cms.navigation',
        heroSlides: 'cms.hero',
        pages: 'cms.pages',
        posts: 'settings.manage',
        videos: 'media.manage',
        programs: 'programs.manage',
        metrics: 'metrics.manage',
        partners: 'programs.manage',
        opportunities: 'opportunities.manage',
        stories: 'stories.manage',
        staffProfiles: 'users.manage',
        knowledgeDocs: 'ai.manage',
        aiSettings: 'ai.manage',
      };
      const requiredCap = capMap[scope];
      if (!hasCapability(requiredCap)) return forbidden(requiredCap);

      commitState(
        (prev) => {
          if (scope === 'all') {
            // Preserve active user session so reset NEVER logs out the current admin!
            const activeUser = prev.users.find((u) => u.id === prev.currentUserId);
            const nextUsers =
              activeUser &&
              !DEFAULT_REFORM_CMS_STATE.users.some((u) => u.id === activeUser.id)
                ? [activeUser, ...DEFAULT_REFORM_CMS_STATE.users]
                : DEFAULT_REFORM_CMS_STATE.users;
            return {
              ...DEFAULT_REFORM_CMS_STATE,
              users: nextUsers,
              currentUserId: prev.currentUserId,
              revisions: prev.revisions,
              auditLog: prev.auditLog,
            };
          }
          return {
            ...prev,
            [scope]: DEFAULT_REFORM_CMS_STATE[scope],
          };
        },
        {
          action: 'reset',
          entityType: scope,
          summaryAr: `استعادة (${scope}) إلى البيانات الرسمية الموثقة لمؤسسة REFORM.`,
          summaryEn: `Reset ${scope} to verified REFORM factory defaults (session preserved).`,
        },
        { scope: `pre-reset:${scope}`, note: `Auto-snapshot before resetting ${scope}` },
      );
      return { ok: true };
    },
    [commitState, forbidden, hasCapability],
  );

  // === Unified Arabic-Normalized Site Search ===
  const searchSite = useCallback(
    (query: string, _locale: CmsLocale): SearchResultItem[] => {
      const scored: Array<{ score: number; item: SearchResultItem }> = [];

      for (const p of STATIC_SEARCH_PAGES) {
        const s = scoreSmartSearch(query, [p.titleAr, p.titleEn], [p.subtitleAr, p.subtitleEn, p.keywords]);
        if (s > 0) {
          scored.push({
            score: s + 4,
            item: {
              id: p.id,
              type: 'page',
              titleAr: p.titleAr,
              titleEn: p.titleEn,
              subtitleAr: p.subtitleAr,
              subtitleEn: p.subtitleEn,
              path: p.path,
              badgeAr: 'صفحة',
              badgeEn: 'Page',
            },
          });
        }
      }

      for (const prog of state.programs) {
        const s = scoreSmartSearch(
          query,
          [prog.titleAr, prog.titleEn],
          [prog.summaryAr, prog.summaryEn, prog.locationsAr, prog.locationsEn, prog.partnerNames.join(' ')],
        );
        if (s > 0) {
          scored.push({
            score: s + (prog.isOverarching ? 12 : 6),
            item: {
              id: prog.id,
              type: 'program',
              titleAr: prog.titleAr,
              titleEn: prog.titleEn,
              subtitleAr: prog.summaryAr,
              subtitleEn: prog.summaryEn,
              path: `/programs/${prog.slug}`,
              badgeAr: prog.isOverarching ? 'برنامج محوري' : 'مشروع',
              badgeEn: prog.isOverarching ? 'Core Programme' : 'Project',
            },
          });
        }
      }

      for (const post of publishedPosts) {
        const s = scoreSmartSearch(
          query,
          [post.titleAr, post.titleEn],
          [
            post.summaryAr,
            post.summaryEn,
            post.bodyAr,
            post.bodyEn,
            post.authorAr,
            post.authorEn,
            post.tags.join(' '),
            post.categoryLabelAr,
            post.categoryLabelEn,
          ],
        );
        if (s > 0) {
          const isPub = post.type === 'publication';
          scored.push({
            score: s + (post.isFeatured ? 5 : 0),
            item: {
              id: post.id,
              type: isPub ? 'publication' : 'news',
              titleAr: post.titleAr,
              titleEn: post.titleEn,
              subtitleAr: post.summaryAr,
              subtitleEn: post.summaryEn,
              path: isPub ? `/publications/${post.slug}` : `/news/${post.slug}`,
              badgeAr: isPub ? 'إصدار PDF' : 'خبر / مقال',
              badgeEn: isPub ? 'Publication PDF' : 'News & Update',
              date: post.publishedAt,
            },
          });
        }
      }

      for (const vid of state.videos) {
        const s = scoreSmartSearch(
          query,
          [vid.titleAr, vid.titleEn],
          [vid.descriptionAr, vid.descriptionEn, vid.captionsAr, vid.captionsEn, vid.category],
        );
        if (s > 0) {
          scored.push({
            score: s,
            item: {
              id: vid.id,
              type: 'video',
              titleAr: vid.titleAr,
              titleEn: vid.titleEn,
              subtitleAr: vid.descriptionAr,
              subtitleEn: vid.descriptionEn,
              path: `/media?video=${vid.id}`,
              badgeAr: 'فيديو',
              badgeEn: 'Video',
              date: vid.publishedAt,
            },
          });
        }
      }

      for (const opp of state.opportunities) {
        const s = scoreSmartSearch(
          query,
          [opp.titleAr, opp.titleEn, opp.refCode],
          [opp.summaryAr, opp.summaryEn, opp.locationAr, opp.locationEn, opp.type],
        );
        if (s > 0) {
          scored.push({
            score: s + (opp.status === 'open' ? 6 : 0),
            item: {
              id: opp.id,
              type: 'opportunity',
              titleAr: opp.titleAr,
              titleEn: opp.titleEn,
              subtitleAr: `${opp.refCode} • ${opp.locationAr}`,
              subtitleEn: `${opp.refCode} • ${opp.locationEn}`,
              path: `/opportunities?type=${opp.type}&id=${opp.id}`,
              badgeAr: opp.type === 'tender' ? 'عطاء' : opp.type === 'vacancy' ? 'وظيفة' : 'تطوع',
              badgeEn: opp.type === 'tender' ? 'Tender' : opp.type === 'vacancy' ? 'Vacancy' : 'Volunteer',
              date: opp.deadline,
            },
          });
        }
      }

      for (const partner of state.partners) {
        const s = scoreSmartSearch(
          query,
          [partner.nameAr, partner.nameEn],
          [partner.focusAr, partner.focusEn, partner.countryOrType],
        );
        if (s > 0) {
          scored.push({
            score: s - 2,
            item: {
              id: partner.id,
              type: 'partner',
              titleAr: partner.nameAr,
              titleEn: partner.nameEn,
              subtitleAr: partner.focusAr,
              subtitleEn: partner.focusEn,
              path: '/partners',
              badgeAr: 'شريك / مانح',
              badgeEn: 'Partner / Donor',
            },
          });
        }
      }

      scored.sort((a, b) => b.score - a.score);
      return scored.map((entry) => entry.item);
    },
    [publishedPosts, state.opportunities, state.partners, state.programs, state.videos],
  );

  const value = useMemo<PlatformContextValue>(
    () => ({
      state,
      siteSettings: state.siteSettings,
      navigation: state.navigation,
      heroSlides: state.heroSlides,
      pages: state.pages,
      posts: state.posts,
      publishedPosts,
      videos: state.videos,
      programs: state.programs,
      metrics: state.metrics,
      partners: state.partners,
      opportunities: state.opportunities,
      boardMembers: state.boardMembers,
      teamMembers: state.teamMembers,
      stories: state.stories,
      activeStories,
      staffProfiles: state.staffProfiles,
      knowledgeDocs: state.knowledgeDocs,
      aiSettings: state.aiSettings,
      submissions: scopedSubmissions,
      users: state.users,
      notifications: visibleNotifications,
      unreadNotificationsCount,
      revisions: state.revisions,
      auditLog: state.auditLog,
      currentUser,
      storageWarning,
      inlineEditMode: inlineEditModeState,
      setInlineEditMode,
      simpleStaffMode: simpleStaffModeState,
      setSimpleStaffMode,
      hasCapability,
      hasAnyCapability,
      loginWithDemoRole,
      switchPortalRole,
      loginWithEmail,
      registerCommunityAccount,
      logout,
      toggleBookmarkPost,
      updateNavigation,
      addHeaderNavItem,
      updateHeaderNavItem,
      deleteHeaderNavItem,
      reorderHeaderNavItem,
      toggleHeaderNavVisibility,
      resetNavigation,
      addHeroSlide,
      updateHeroSlide,
      deleteHeroSlide,
      reorderHeroSlide,
      pinPostToHero,
      unpinPostFromHero,
      resetHeroSlides,
      updatePageCms,
      togglePageSectionVisibility,
      addCustomBlock,
      updateCustomBlock,
      deleteCustomBlock,
      reorderCustomBlock,
      resetPageCms,
      createPost,
      updatePost,
      transitionPostStatus,
      togglePostFeatured,
      deletePost,
      incrementPostDownload,
      createVideo,
      updateVideo,
      deleteVideo,
      getVideosForHome,
      getVideosForProgram,
      getVideosForPost,
      createProgram,
      updateProgram,
      deleteProgram,
      updateMetric,
      updateMetricValue,
      createPartner,
      updatePartner,
      deletePartner,
      createOpportunity,
      updateOpportunity,
      deleteOpportunity,
      submitPublicForm,
      lookupSubmissionByTrackingCode,
      triageSubmission,
      deleteSubmission,
      subscribeNewsletter,
      createUser,
      updateUser,
      deleteUser,
      updateSiteSettings,
      createStory,
      updateStory,
      deleteStory,
      reorderStory,
      toggleStoryActive,
      createStaffProfile,
      updateStaffProfile,
      deleteStaffProfile,
      addStaffTask,
      toggleStaffTaskStatus,
      createKnowledgeDoc,
      updateKnowledgeDoc,
      deleteKnowledgeDoc,
      toggleKnowledgeDoc,
      updateAiSettings,
      quickUpdateHeroSlide,
      quickUpdateMetric,
      quickUpdatePageHeader,
      markNotificationRead,
      markAllNotificationsRead,
      createRevisionSnapshot,
      rollbackToRevision,
      exportCmsJson,
      importCmsJson,
      resetToDefaults,
      searchSite,
    }),
    [
      state,
      activeStories,
      publishedPosts,
      scopedSubmissions,
      visibleNotifications,
      unreadNotificationsCount,
      currentUser,
      storageWarning,
      inlineEditModeState,
      setInlineEditMode,
      simpleStaffModeState,
      setSimpleStaffMode,
      hasCapability,
      hasAnyCapability,
      loginWithDemoRole,
      switchPortalRole,
      loginWithEmail,
      registerCommunityAccount,
      logout,
      toggleBookmarkPost,
      updateNavigation,
      addHeaderNavItem,
      updateHeaderNavItem,
      deleteHeaderNavItem,
      reorderHeaderNavItem,
      toggleHeaderNavVisibility,
      resetNavigation,
      addHeroSlide,
      updateHeroSlide,
      deleteHeroSlide,
      reorderHeroSlide,
      pinPostToHero,
      unpinPostFromHero,
      resetHeroSlides,
      updatePageCms,
      togglePageSectionVisibility,
      addCustomBlock,
      updateCustomBlock,
      deleteCustomBlock,
      reorderCustomBlock,
      resetPageCms,
      createPost,
      updatePost,
      transitionPostStatus,
      togglePostFeatured,
      deletePost,
      incrementPostDownload,
      createVideo,
      updateVideo,
      deleteVideo,
      getVideosForHome,
      getVideosForProgram,
      getVideosForPost,
      createProgram,
      updateProgram,
      deleteProgram,
      updateMetric,
      updateMetricValue,
      createPartner,
      updatePartner,
      deletePartner,
      createOpportunity,
      updateOpportunity,
      deleteOpportunity,
      submitPublicForm,
      lookupSubmissionByTrackingCode,
      triageSubmission,
      deleteSubmission,
      subscribeNewsletter,
      createUser,
      updateUser,
      deleteUser,
      updateSiteSettings,
      createStory,
      updateStory,
      deleteStory,
      reorderStory,
      toggleStoryActive,
      createStaffProfile,
      updateStaffProfile,
      deleteStaffProfile,
      addStaffTask,
      toggleStaffTaskStatus,
      createKnowledgeDoc,
      updateKnowledgeDoc,
      deleteKnowledgeDoc,
      toggleKnowledgeDoc,
      updateAiSettings,
      quickUpdateHeroSlide,
      quickUpdateMetric,
      quickUpdatePageHeader,
      markNotificationRead,
      markAllNotificationsRead,
      createRevisionSnapshot,
      rollbackToRevision,
      exportCmsJson,
      importCmsJson,
      resetToDefaults,
      searchSite,
    ],
  );

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
}

export function usePlatform(): PlatformContextValue {
  const ctx = useContext(PlatformContext);
  if (!ctx) {
    throw new Error('usePlatform must be used inside PlatformProvider');
  }
  return ctx;
}
