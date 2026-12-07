export type CmsLocale = 'ar' | 'en';

export interface BilingualText {
  ar: string;
  en: string;
}

export type PortalRole =
  | 'super_admin'
  | 'comms_editor'
  | 'programs_meal'
  | 'partner'
  | 'youth';

export type Capability =
  | 'cms.navigation'
  | 'cms.pages'
  | 'cms.hero'
  | 'publishing.create'
  | 'publishing.edit'
  | 'publishing.approve'
  | 'publishing.delete'
  | 'media.manage'
  | 'programs.manage'
  | 'metrics.manage'
  | 'opportunities.manage'
  | 'inbox.view'
  | 'inbox.triage'
  | 'users.manage'
  | 'settings.manage'
  | 'audit.view'
  | 'analytics.view'
  | 'stories.manage'
  | 'ai.manage'
  | 'partner.view'
  | 'youth.participate';

export interface CapabilityDefinition {
  id: Capability;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
}

export interface CapabilityGroup {
  id: 'cms' | 'publishing' | 'programs' | 'inbox' | 'governance';
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  capabilities: CapabilityDefinition[];
}

export const ALL_CAPABILITIES: readonly Capability[] = [
  'cms.navigation',
  'cms.pages',
  'cms.hero',
  'publishing.create',
  'publishing.edit',
  'publishing.approve',
  'publishing.delete',
  'media.manage',
  'programs.manage',
  'metrics.manage',
  'opportunities.manage',
  'inbox.view',
  'inbox.triage',
  'users.manage',
  'settings.manage',
  'audit.view',
  'analytics.view',
  'stories.manage',
  'ai.manage',
  'partner.view',
  'youth.participate',
] as const;

export const ROLE_DEFAULT_CAPABILITIES: Record<PortalRole, Capability[]> = {
  super_admin: [...ALL_CAPABILITIES],
  comms_editor: [
    'cms.pages',
    'cms.hero',
    'publishing.create',
    'publishing.edit',
    'publishing.approve',
    'publishing.delete',
    'media.manage',
    'stories.manage',
    'analytics.view',
    'inbox.view',
    'inbox.triage',
    'audit.view',
  ],
  programs_meal: [
    'programs.manage',
    'metrics.manage',
    'opportunities.manage',
    'publishing.create',
    'publishing.edit',
    'stories.manage',
    'inbox.view',
    'inbox.triage',
    'audit.view',
  ],
  partner: ['partner.view'],
  youth: ['youth.participate'],
};

export const CAPABILITY_GROUPS: CapabilityGroup[] = [
  {
    id: 'cms',
    labelAr: 'نظام إدارة المحتوى والقوائم',
    labelEn: 'CMS & Navigation Architecture',
    descAr: 'التحكم المباشر بقوائم التصفح العلوية والسفلية، شرائح الواجهة الرئيسية، ومحتوى الصفحات.',
    descEn: 'Live control of header/footer navigation, hero carousel slides, and page section overrides.',
    capabilities: [
      {
        id: 'cms.navigation',
        labelAr: 'إدارة القوائم والروابط',
        labelEn: 'Manage Navigation & Footer Menus',
        descAr: 'إضافة وتعديل وإعادة ترتيب وإخفاء عناصر القائمة الرئيسية وقائمة الاستكشاف وتذييل الموقع.',
        descEn: 'Add, edit, reorder, hide, and reset header dropdowns, Explore mega-menu, and footer columns.',
      },
      {
        id: 'cms.pages',
        labelAr: 'تحرير الصفحات والأقسام',
        labelEn: 'Edit Page Headers, SEO & Blocks',
        descAr: 'تعديل عناوين الصفحات ووسوم SEO وإخفاء الأقسام وإضافة بلوكات محتوى مخصصة.',
        descEn: 'Customize page headers, SEO metadata, section visibility, and custom content blocks.',
      },
      {
        id: 'cms.hero',
        labelAr: 'إدارة شرائح الواجهة الرئيسية',
        labelEn: 'Manage Home Hero Slides',
        descAr: 'إنشاء وتعديل وترتيب شرائح الواجهة الرئيسية وتثبيت الأخبار والبرامج عليها.',
        descEn: 'Create, edit, reorder hero slides and pin featured posts or programs to the homepage carousel.',
      },
    ],
  },
  {
    id: 'publishing',
    labelAr: 'النشر التحريري والإعلام',
    labelEn: 'Editorial Publishing & Media',
    descAr: 'دورة النشر الثنائية اللغة للأخبار والمنشورات الاجتماعية والأوراق السياساتية ومكتبة الفيديو.',
    descEn: 'Bilingual editorial workflow for news, verified social posts, publications, and cross-site videos.',
    capabilities: [
      {
        id: 'publishing.create',
        labelAr: 'إنشاء مسودات ومنشورات',
        labelEn: 'Create Drafts & Content Items',
        descAr: 'إنشاء أخبار جديدة ومنشورات اجتماعية وأوراق سياسات وحملات باللغتين العربية والإنجليزية.',
        descEn: 'Compose new bilingual news updates, social highlights, publications, and campaigns.',
      },
      {
        id: 'publishing.edit',
        labelAr: 'تحرير المحتوى مع قفل تاريخ النشر',
        labelEn: 'Edit Content (With Date Lock)',
        descAr: 'تعديل المحتوى القائم مع الحفاظ التلقائي على تاريخ النشر الأصلي وتسجيل المراجعات.',
        descEn: 'Update existing entries while strictly preserving original publishedAt dates and logging revisions.',
      },
      {
        id: 'publishing.approve',
        labelAr: 'اعتماد ونشر المحتوى',
        labelEn: 'Approve, Schedule & Publish',
        descAr: 'اعتماد المسودات وقيد المراجعة ونشرها على الموقع العام أو جدولتها أو تمييزها.',
        descEn: 'Approve items in review, publish live to the public site, schedule publication, or feature items.',
      },
      {
        id: 'publishing.delete',
        labelAr: 'حذف وأرشفة المنشورات',
        labelEn: 'Delete & Archive Content',
        descAr: 'نقل المنشورات إلى الأرشيف أو حذفها نهائياً مع توثيق العملية في سجل التدقيق.',
        descEn: 'Archive or permanently remove publishing records with audit trail logging.',
      },
      {
        id: 'media.manage',
        labelAr: 'إدارة الفيديوهات والتضمين متعدد المواقع',
        labelEn: 'Manage Cross-Site Video Library',
        descAr: 'إضافة وتعديل وتضمين فيديوهات يوتيوب وفيميو وMP4 وتوزيعها على الصفحة الرئيسية والبرامج والأخبار.',
        descEn: 'Add, edit, sanitize, and place YouTube/Vimeo/MP4 videos across Home, Media Center, Programs, and Posts.',
      },
      {
        id: 'stories.manage',
        labelAr: 'إدارة قصص الميدان والفريق التفاعلية',
        labelEn: 'Manage Field & Staff Stories',
        descAr: 'نشر وتحديث وترتيب وتفعيل القصص التفاعلية السريعة (Stories) من الميدان والمحافظات.',
        descEn: 'Create, update, reorder, and toggle interactive circular field and team stories.',
      },
    ],
  },
  {
    id: 'programs',
    labelAr: 'البرامج والمتابعة والفرص',
    labelEn: 'Programs, MEAL & Opportunities',
    descAr: 'إدارة البرامج والمشاريع الميدانية ومؤشرات الأثر السنوية والشركاء والعطاءات والوظائف.',
    descEn: 'Manage strategic programmes, field projects, cited impact metrics, partners, tenders, and calls.',
    capabilities: [
      {
        id: 'programs.manage',
        labelAr: 'إدارة البرامج والمشاريع والشركاء',
        labelEn: 'Manage Programs & Partners',
        descAr: 'إضافة وتحديث البرامج المحورية والمشاريع وأعداد المستفيدين ودليل المانحين والشركاء.',
        descEn: 'Create and update REFORM programmes, active projects, beneficiary counts, and partner directory.',
      },
      {
        id: 'metrics.manage',
        labelAr: 'تحديث مؤشرات الأثر الحية',
        labelEn: 'Update Live Impact Metrics',
        descAr: 'تعديل أرقام الأثر الموثقة ومصادرها المعروضة في شريط الإحصاءات التفاعلي.',
        descEn: 'Update verified impact counters and source citations displayed on the homepage and dashboards.',
      },
      {
        id: 'opportunities.manage',
        labelAr: 'إدارة العطاءات والوظائف والتطوع',
        labelEn: 'Manage Tenders, Vacancies & Volunteering',
        descAr: 'نشر وتحديث وإغلاق إعلانات العطاءات والوظائف الشاغرة ودعوات التطوع والزمالة الشبابية.',
        descEn: 'Publish, update, and close procurement tenders/RFQs, job vacancies, and youth volunteer calls.',
      },
    ],
  },
  {
    id: 'inbox',
    labelAr: 'صندوق الطلبات والمراسلات',
    labelEn: 'Submissions & Triage Inbox',
    descAr: 'استعراض ومعالجة الطوابير الخمسة لطلبات الجمهور والمتطوعين والوظائف والعطاءات والشراكات.',
    descEn: 'Review and triage the 5 unified public submission queues with tracking codes.',
    capabilities: [
      {
        id: 'inbox.view',
        labelAr: 'الاطلاع على صندوق الطلبات',
        labelEn: 'View Unified Submissions Inbox',
        descAr: 'استعراض رسائل التواصل وطلبات التطوع والوظائف وعروض العطاءات ومقترحات الشراكة.',
        descEn: 'Inspect contact inquiries, volunteer/vacancy applications, tender submissions, and partnership requests.',
      },
      {
        id: 'inbox.triage',
        labelAr: 'فرز واعتماد ورفض الطلبات',
        labelEn: 'Triage, Approve & Reject Submissions',
        descAr: 'تحديث حالات الطلبات وإضافة ملاحظات المراجعة واعتماد أو رفض الطلبات مع بيان السبب.',
        descEn: 'Change submission workflow statuses, record internal reviewer notes, and approve or reject with reason.',
      },
    ],
  },
  {
    id: 'governance',
    labelAr: 'الحوكمة والمستخدمون وبوابات المستفيدين',
    labelEn: 'Governance, System & Stakeholder Portals',
    descAr: 'إدارة الحسابات والصلاحيات وإعدادات الموقع وسجل التدقيق وصلاحيات بوابات الشركاء والشباب.',
    descEn: 'User directory, system settings, backup/handover, audit logs, and external stakeholder portals.',
    capabilities: [
      {
        id: 'users.manage',
        labelAr: 'إدارة المستخدمين والصلاحيات',
        labelEn: 'Manage Users & Role Capabilities',
        descAr: 'إضافة مستخدمين وتعديل أدوارهم وصلاحياتهم التفصيلية وتفعيل أو تعليق الحسابات.',
        descEn: 'Create portal accounts, assign roles and granular capabilities, and manage account status.',
      },
      {
        id: 'settings.manage',
        labelAr: 'إعدادات الموقع والنسخ الاحتياطي',
        labelEn: 'Site Settings, Backup & Reset',
        descAr: 'تعديل الهوية وبيانات التواصل وشريط الإعلانات وتصدير واستيراد النسخ الاحتياطية واستعادة الافتراضي.',
        descEn: 'Manage branding, offices, social links, announcements ticker, JSON backup export/import, and resets.',
      },
      {
        id: 'audit.view',
        labelAr: 'استعراض سجل التدقيق والمراجعات',
        labelEn: 'View Audit Trail & Revisions',
        descAr: 'الاطلاع على سجل الإجراءات الزمني واسترجاع نسخ سابقة من حالة نظام المحتوى.',
        descEn: 'Inspect chronological audit events and inspect/restore CMS state revision snapshots.',
      },
      {
        id: 'analytics.view',
        labelAr: 'استعراض تحليلات الموقع والأثر الرقمي',
        labelEn: 'View Platform Analytics & Engagement',
        descAr: 'متابعة مؤشرات الزيارات والتحميلات وأداء القصص والمنشورات واستجابة البوابات.',
        descEn: 'Monitor publication downloads, audience reach, story engagement, and portal activity metrics.',
      },
      {
        id: 'ai.manage',
        labelAr: 'إدارة المساعد الذكي وقاعدة المعرفة',
        labelEn: 'Manage AI Assistant & Knowledge Base',
        descAr: 'إرفاق وتفعيل ملفات المؤسسة المرجعية وضبط إعدادات ونموذج المساعد الذكي الثنائي اللغة.',
        descEn: 'Attach and toggle institutional knowledge documents and configure the bilingual AI assistant.',
      },
      {
        id: 'partner.view',
        labelAr: 'بوابة الشركاء والمانحين',
        labelEn: 'Partners & Donors Portal Access',
        descAr: 'الوصول إلى ملخصات الأثر وتقارير الشفافية المالية والسنوية وتقديم مقترحات الشراكة.',
        descEn: 'Access executive impact briefs, audited transparency packs, and submit partnership inquiries.',
      },
      {
        id: 'youth.participate',
        labelAr: 'بوابة الشباب والمتطوعين',
        labelEn: 'Youth & Volunteers Portal Access',
        descAr: 'التقديم لفرص التطوع والزمالة وتتبع حالة الطلبات برمز المتابعة وحفظ الموارد المفضلة.',
        descEn: 'Apply to volunteer/fellowship calls, track application status by code, and bookmark resources.',
      },
    ],
  },
];

export interface NavMenuItem {
  id: string;
  labelAr: string;
  labelEn: string;
  descAr?: string;
  descEn?: string;
  path: string;
  external?: boolean;
  openInNewTab?: boolean;
  icon?: string;
  badgeAr?: string;
  badgeEn?: string;
  visible: boolean;
  order: number;
  locked?: boolean;
  children?: NavMenuItem[];
}

export interface NavGroup {
  id: string;
  titleAr: string;
  titleEn: string;
  visible: boolean;
  order: number;
  items: NavMenuItem[];
}

export interface FooterColumn {
  id: string;
  titleAr: string;
  titleEn: string;
  visible: boolean;
  order: number;
  links: NavMenuItem[];
}

export interface NavigationConfig {
  headerItems: NavMenuItem[];
  moreGroups: NavGroup[];
  footerColumns: FooterColumn[];
}

export interface HeroSlideCta {
  labelAr: string;
  labelEn: string;
  path: string;
}

export interface HeroSlideItem {
  id: string;
  badgeAr: string;
  badgeEn: string;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  imageUrl: string;
  primaryCta: HeroSlideCta;
  secondaryCta?: HeroSlideCta;
  active: boolean;
  order: number;
  pinnedFromPostId?: string;
}

export type CustomBlockType =
  | 'rich_text'
  | 'stats_band'
  | 'cta_banner'
  | 'gallery'
  | 'faq'
  | 'video_embed';

export interface CustomContentBlock {
  id: string;
  type: CustomBlockType;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  ctaLabelAr?: string;
  ctaLabelEn?: string;
  ctaPath?: string;
  mediaUrl?: string;
  visible: boolean;
  order: number;
}

export interface PageCmsDocument {
  pageId: string;
  route: string;
  eyebrowAr: string;
  eyebrowEn: string;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  seoTitleAr: string;
  seoTitleEn: string;
  seoDescriptionAr: string;
  seoDescriptionEn: string;
  hiddenSectionIds: string[];
  sectionOrder?: string[];
  customBlocks: CustomContentBlock[];
  updatedAt?: string;
}

export type PublishStatus = 'draft' | 'review' | 'scheduled' | 'published' | 'archived';

export type ContentType = 'news' | 'social' | 'publication' | 'campaign';

export type ContentPlatform =
  | 'website'
  | 'facebook'
  | 'instagram'
  | 'linkedin'
  | 'youtube'
  | 'x'
  | 'tiktok';

export interface ContentRevision {
  id: string;
  editedAt: string;
  editedBy: string;
  role: PortalRole;
  note: string;
}

export interface SocialLinkReference {
  platform: ContentPlatform;
  url: string;
  labelAr?: string;
  labelEn?: string;
}

export interface PublishingItem {
  id: string;
  slug: string;
  type: ContentType;
  status: PublishStatus;
  category: string;
  categoryLabelAr?: string;
  categoryLabelEn?: string;
  platform: ContentPlatform;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  bodyAr: string;
  bodyEn: string;
  authorAr: string;
  authorEn: string;
  tags: string[];
  imageUrl?: string;
  sourceUrl?: string;
  sourceUrlAr?: string;
  socialLinks: SocialLinkReference[];
  pdfUrl?: string;
  pagesCount?: number;
  year: number;
  programIds: string[];
  videoId?: string;
  isFeatured: boolean;
  pinnedToHero: boolean;
  /** IMMUTABLE once published — editing content never alters original publishedAt */
  publishedAt: string;
  scheduledFor?: string;
  updatedAt?: string;
  editCount: number;
  revisions: ContentRevision[];
  downloadsCount: number;
}

export type VideoSourceType = 'youtube' | 'vimeo' | 'mp4';

export type VideoCategory =
  | 'governance'
  | 'social_cohesion'
  | 'women_rights'
  | 'youth'
  | 'humanitarian'
  | 'resilience'
  | 'documentary';

export interface VideoPlacements {
  home?: boolean;
  mediaCenter?: boolean;
  programIds?: string[];
  postIds?: string[];
}

export interface VideoItem {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  category: VideoCategory;
  sourceType: VideoSourceType;
  url: string;
  embedUrl: string;
  posterUrl?: string;
  duration: string;
  captionsAr?: string;
  captionsEn?: string;
  publishedAt: string;
  placements: VideoPlacements;
}

export type ProgramPillar =
  | 'diversity_cohesion'
  | 'governance_policy'
  | 'youth_innovation'
  | 'gender_justice';

export type ProgramStatus = 'active' | 'ongoing' | 'completed';

export interface ProgramItem {
  id: string;
  slug: string;
  isOverarching?: boolean;
  parentProgrammeId?: string;
  pillar: ProgramPillar;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  bodyAr: string;
  bodyEn: string;
  objectivesAr: string[];
  objectivesEn: string[];
  targetGroupsAr: string[];
  targetGroupsEn: string[];
  locationsAr: string;
  locationsEn: string;
  status: ProgramStatus;
  year?: string;
  beneficiariesCount: number;
  partnerNames: string[];
  coverImage?: string;
  sourceUrl?: string;
  featured: boolean;
}

export type PartnerCategory =
  | 'un_agency'
  | 'international_donor'
  | 'local_partner'
  | 'ministry_public';

export interface PartnerItem {
  id: string;
  nameAr: string;
  nameEn: string;
  category: PartnerCategory;
  countryOrType: string;
  focusAr: string;
  focusEn: string;
  logoUrl?: string;
  websiteUrl?: string;
}

export type OpportunityType = 'tender' | 'vacancy' | 'volunteer';

export type OpportunityStatus = 'open' | 'closed';

export interface OpportunityItem {
  id: string;
  slug: string;
  type: OpportunityType;
  refCode: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  requirementsAr: string[];
  requirementsEn: string[];
  locationAr: string;
  locationEn: string;
  deadline: string;
  status: OpportunityStatus;
  documentUrl?: string;
  contactEmail: string;
}

export type SubmissionQueue =
  | 'contact'
  | 'volunteer'
  | 'vacancy'
  | 'tender'
  | 'partnership';

export type SubmissionStatus = 'new' | 'in_review' | 'approved' | 'rejected';

export interface SubmissionItem {
  id: string;
  queue: SubmissionQueue;
  trackingCode: string;
  name: string;
  email: string;
  phone?: string;
  organization?: string;
  subject: string;
  message: string;
  opportunityId?: string;
  status: SubmissionStatus;
  reviewerNote?: string;
  rejectionReason?: string;
  submittedByUserId?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ImpactMetric {
  id: string;
  labelAr: string;
  labelEn: string;
  value: number;
  suffix: string;
  sourceNoteAr: string;
  sourceNoteEn: string;
  sourceUrl?: string;
  icon: string;
}

export interface TeamMember {
  id: string;
  nameAr: string;
  nameEn: string;
  roleAr: string;
  roleEn: string;
  imageUrl?: string;
  sourceUrl?: string;
}

export interface BoardMember {
  id: string;
  nameAr: string;
  nameEn: string;
  roleAr: string;
  roleEn: string;
}

export interface GuidingPrinciple {
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
}

export interface StrategicObjective {
  number: number;
  titleAr: string;
  titleEn: string;
  sourceUrl: string;
}

export interface AffiliatedInitiative {
  id: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  sourceUrl: string;
}

export interface OfficeLocation {
  id: string;
  nameAr: string;
  nameEn: string;
  addressAr: string;
  addressEn: string;
}

export interface SocialAccountConfig {
  platform:
    | 'facebook'
    | 'instagram'
    | 'linkedin'
    | 'x'
    | 'youtube'
    | 'tiktok'
    | 'threads'
    | 'whatsapp'
    | 'linktree';
  labelAr: string;
  labelEn: string;
  handle: string;
  url: string;
  channelId?: string;
  rssFeedUrl?: string;
  directChatUrl?: string;
}

export interface AnnouncementTickerConfig {
  enabled: boolean;
  tone: 'brand' | 'gold' | 'urgent';
  messageAr: string;
  messageEn: string;
  ctaLabelAr?: string;
  ctaLabelEn?: string;
  ctaPath?: string;
}

export interface AccessibilityDefaults {
  showFloatingToolbar: boolean;
  defaultLocale: CmsLocale;
  enableCookieNotice: boolean;
  cookieTextAr: string;
  cookieTextEn: string;
}

export interface SiteSettingsConfig {
  acronym: string;
  nameAr: string;
  nameEn: string;
  shortNameAr: string;
  shortNameEn: string;
  taglineAr: string;
  taglineEn: string;
  heroStatementAr: string;
  heroStatementEn: string;
  foundedYear: number;
  legalStatusAr: string;
  legalStatusEn: string;
  aboutAr: string;
  aboutEn: string;
  visionAr: string;
  visionEn: string;
  missionAr: string;
  missionEn: string;
  theoryOfChangeAr: string;
  theoryOfChangeEn: string;
  guidingPrinciples: GuidingPrinciple[];
  strategicObjectives: StrategicObjective[];
  affiliatedInitiatives: AffiliatedInitiative[];
  website: string;
  websiteAr: string;
  email: string;
  procurementEmail: string;
  phone: string;
  telefax: string;
  whatsapp: string;
  whatsappUrl: string;
  poBoxAr: string;
  poBoxEn: string;
  offices: OfficeLocation[];
  newsletterSignupUrl: string;
  eConnectPortal: string;
  socialAccounts: SocialAccountConfig[];
  ticker: AnnouncementTickerConfig;
  accessibility: AccessibilityDefaults;
}

export interface ManagedPortalUser {
  id: string;
  nameAr: string;
  nameEn: string;
  email: string;
  role: PortalRole;
  capabilities: Capability[];
  departmentAr: string;
  departmentEn: string;
  organizationAr: string;
  organizationEn: string;
  status: 'active' | 'suspended';
  avatarInitials: string;
  bookmarkedPostIds: string[];
  createdAt: string;
  lastActiveAt?: string;
}

export type StoryAccentTheme = 'amber' | 'olive' | 'charcoal' | 'terracotta';

export interface StoryItem {
  id: string;
  titleAr: string;
  titleEn: string;
  captionAr: string;
  captionEn: string;
  categoryAr: string;
  categoryEn: string;
  imageUrl?: string;
  accentTheme: StoryAccentTheme;
  authorNameAr: string;
  authorNameEn: string;
  authorRoleAr: string;
  authorRoleEn: string;
  publishedAt: string;
  durationSec: number;
  linkedPath?: string;
  active: boolean;
  order: number;
}

export type StaffDepartment =
  | 'executive'
  | 'programs_meal'
  | 'comms_media'
  | 'finance_admin'
  | 'gaza_office'
  | 'innovation_hub';

export interface StaffTaskItem {
  id: string;
  titleAr: string;
  titleEn: string;
  status: 'todo' | 'in_progress' | 'done';
  dueDate: string;
  priority: 'low' | 'medium' | 'high';
}

export interface StaffProfile {
  id: string;
  userId?: string;
  nameAr: string;
  nameEn: string;
  titleAr: string;
  titleEn: string;
  department: StaffDepartment;
  office: 'ramallah' | 'gaza' | 'field';
  email: string;
  phone?: string;
  role: PortalRole;
  capabilities: Capability[];
  status: 'active' | 'on_leave' | 'inactive';
  joinedYear: number;
  bioAr: string;
  bioEn: string;
  avatarInitials: string;
  tasks: StaffTaskItem[];
  storiesCount: number;
}

export type KnowledgeDocumentCategory =
  | 'profile'
  | 'annual_report'
  | 'programs'
  | 'publications'
  | 'policies'
  | 'faq'
  | 'custom';

export interface KnowledgeDocument {
  id: string;
  titleAr: string;
  titleEn: string;
  category: KnowledgeDocumentCategory;
  summaryAr: string;
  summaryEn: string;
  content: string;
  sourceUrl?: string;
  updatedAt: string;
  enabled: boolean;
  sizeKb: number;
}

export type AiProviderMode =
  | 'auto_free'
  | 'deepseek'
  | 'qwen'
  | 'openrouter'
  | 'groq'
  | 'local_rag';

export interface AiChatbotSettings {
  enabled: boolean;
  providerMode: AiProviderMode;
  modelName: string;
  greetingAr: string;
  greetingEn: string;
  customInstructions: string;
  showAttachedFiles: boolean;
  customApiKey?: string;
}

export interface CmsSnapshotPayload {
  siteSettings: SiteSettingsConfig;
  navigation: NavigationConfig;
  heroSlides: HeroSlideItem[];
  pages: Record<string, PageCmsDocument>;
  posts: PublishingItem[];
  videos: VideoItem[];
  programs: ProgramItem[];
  metrics: ImpactMetric[];
  partners: PartnerItem[];
  opportunities: OpportunityItem[];
  stories?: StoryItem[];
  staffProfiles?: StaffProfile[];
  knowledgeDocs?: KnowledgeDocument[];
  aiSettings?: AiChatbotSettings;
}

export interface CmsRevisionSnapshot {
  id: string;
  createdAt: string;
  actorName: string;
  actorRole: PortalRole;
  scope: string;
  note: string;
  snapshot: CmsSnapshotPayload;
}

export interface CmsAuditEvent {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: PortalRole;
  action: string;
  entityType: string;
  entityId?: string;
  summaryAr: string;
  summaryEn: string;
  diffChips?: string[];
}

export interface PortalNotification {
  id: string;
  category: 'cms' | 'inbox' | 'programs' | 'system';
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  route: string;
  createdAt: string;
  read: boolean;
  targetRoles?: PortalRole[];
}

export interface PortalDefinition {
  role: PortalRole;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  badgeAr: string;
  badgeEn: string;
  defaultRoute: string;
  accent: 'navy' | 'amber' | 'olive' | 'emerald' | 'slate';
  icon: string;
  demoEmail: string;
  capabilitiesSummaryAr: string[];
  capabilitiesSummaryEn: string[];
}

export interface KualoHandoverData {
  stackOverview: {
    runtime: string;
    framework: string;
    database: string;
    hosting: string;
    phpVersion: string;
    sslAndSecurity: string[];
  };
  deploymentChecklist: {
    id: string;
    titleAr: string;
    titleEn: string;
    status: 'ready' | 'verified';
    detailAr: string;
    detailEn: string;
  }[];
  redirectMap: {
    legacyPath: string;
    newPathEn: string;
    newPathAr: string;
    httpCode: 301;
    notes: string;
  }[];
  licenseInventory: {
    package: string;
    license: string;
    usageAr: string;
    usageEn: string;
    cost: string;
  }[];
  orientationModules: {
    id: string;
    durationMinutes: number;
    audienceAr: string;
    audienceEn: string;
    titleAr: string;
    titleEn: string;
    topicsAr: string[];
    topicsEn: string[];
  }[];
  slaTiers: {
    priority: 'P1' | 'P2' | 'P3';
    labelAr: string;
    labelEn: string;
    responseTimeAr: string;
    responseTimeEn: string;
    resolutionTargetAr: string;
    resolutionTargetEn: string;
    examplesAr: string;
    examplesEn: string;
  }[];
}

export type ResetScope =
  | 'all'
  | 'navigation'
  | 'heroSlides'
  | 'pages'
  | 'posts'
  | 'videos'
  | 'programs'
  | 'metrics'
  | 'partners'
  | 'opportunities'
  | 'siteSettings'
  | 'stories'
  | 'staffProfiles'
  | 'knowledgeDocs'
  | 'aiSettings';

export interface SearchResultItem {
  id: string;
  type: 'page' | 'program' | 'news' | 'publication' | 'video' | 'opportunity' | 'partner';
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  path: string;
  badgeAr: string;
  badgeEn: string;
  date?: string;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  errorAr?: string;
  errorEn?: string;
  data?: T;
}

export interface ReformCmsState {
  schemaVersion: number;
  updatedAt: string;
  updatedBy: { name: string; role: PortalRole };
  siteSettings: SiteSettingsConfig;
  navigation: NavigationConfig;
  heroSlides: HeroSlideItem[];
  pages: Record<string, PageCmsDocument>;
  posts: PublishingItem[];
  videos: VideoItem[];
  programs: ProgramItem[];
  metrics: ImpactMetric[];
  partners: PartnerItem[];
  opportunities: OpportunityItem[];
  boardMembers: BoardMember[];
  teamMembers: TeamMember[];
  stories: StoryItem[];
  staffProfiles: StaffProfile[];
  knowledgeDocs: KnowledgeDocument[];
  aiSettings: AiChatbotSettings;
  submissions: SubmissionItem[];
  users: ManagedPortalUser[];
  notifications: PortalNotification[];
  revisions: CmsRevisionSnapshot[];
  auditLog: CmsAuditEvent[];
  currentUserId: string | null;
  newsletterSubscribers: string[];
}
