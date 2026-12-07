import type { Capability, PortalRole, PublishStatus, SubmissionStatus } from '@/types/cms';
import type { BadgeVariant } from '@/components/ui';

export type PortalSectionId =
  | 'overview'
  | 'simple-hub'
  | 'analytics'
  | 'navigation'
  | 'pages'
  | 'publishing'
  | 'videos'
  | 'programs'
  | 'staff-stories'
  | 'inbox'
  | 'users'
  | 'ai-knowledge'
  | 'settings'
  | 'handover'
  | 'partner'
  | 'youth';

export type PortalNavGroupId =
  | 'command'
  | 'cms'
  | 'publishing'
  | 'operations'
  | 'stakeholder'
  | 'governance';

export interface PortalSectionMeta {
  id: PortalSectionId;
  group: PortalNavGroupId;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  /** User must possess at least one of these capabilities to access the section */
  requiredAnyCapabilities?: Capability[];
  /** Optional explicit role restriction (e.g. partner/youth scoped views) */
  allowedRoles?: PortalRole[];
}

export interface PortalNavGroupMeta {
  id: PortalNavGroupId;
  labelAr: string;
  labelEn: string;
}

export const PORTAL_NAV_GROUPS: PortalNavGroupMeta[] = [
  { id: 'command', labelAr: 'القيادة والمركز المبسط', labelEn: 'Command & Easy Hub' },
  { id: 'cms', labelAr: 'هيكلة الموقع والـ CMS', labelEn: 'Website & CMS' },
  { id: 'publishing', labelAr: 'النشر والإعلام', labelEn: 'Publishing & Media' },
  { id: 'operations', labelAr: 'البرامج والفريق والطلبات', labelEn: 'Programs, Staff & Inbox' },
  { id: 'stakeholder', labelAr: 'بوابات الشركاء والشباب', labelEn: 'Stakeholder Spaces' },
  { id: 'governance', labelAr: 'الذكاء الاصطناعي والحوكمة', labelEn: 'AI & Governance' },
];

export const PORTAL_SECTIONS: PortalSectionMeta[] = [
  {
    id: 'overview',
    group: 'command',
    labelAr: 'نظرة عامة',
    labelEn: 'Overview',
    descAr: 'مؤشرات المنصة والإجراءات السريعة وسجل النشاط.',
    descEn: 'Institutional telemetry, quick actions, and recent audit trail.',
  },
  {
    id: 'simple-hub',
    group: 'command',
    labelAr: 'المركز المبسط للموظفين',
    labelEn: 'Simple Staff Hub',
    descAr: 'تحكم يومي كامل بالموقع والأخبار والقصص بدون أي خبرة تقنية أو برمجة.',
    descEn: 'Zero-jargon guided control center for non-technical staff.',
    requiredAnyCapabilities: [
      'cms.pages',
      'publishing.create',
      'stories.manage',
      'programs.manage',
      'inbox.view',
      'analytics.view',
      'ai.manage',
    ],
  },
  {
    id: 'analytics',
    group: 'command',
    labelAr: 'تحليلات الزوار والكوكيز',
    labelEn: 'Visitor & Cookie Analytics',
    descAr: 'تتبع دقيق للزيارات والزوار الفريدين ومدة التصفح وعمق القراءة وموافقة الكوكيز.',
    descEn: 'High-precision visitor telemetry, dwell time, scroll depth, and cookie compliance.',
    requiredAnyCapabilities: ['analytics.view'],
  },
  {
    id: 'navigation',
    group: 'cms',
    labelAr: 'محرر القوائم والتنقل',
    labelEn: 'Navigation Builder',
    descAr: 'تحرير القوائم العلوية وقائمة الاستكشاف وأعمدة التذييل.',
    descEn: 'Live visual editor for header dropdowns, Explore mega-menu, and footer.',
    requiredAnyCapabilities: ['cms.navigation'],
  },
  {
    id: 'pages',
    group: 'cms',
    labelAr: 'الصفحات وشرائح الرئيسية',
    labelEn: 'Pages & Hero Slides',
    descAr: 'إدارة شرائح الواجهة الرئيسية، SEO، إخفاء الأقسام، والبلوكات المخصصة.',
    descEn: 'Manage home hero carousel, page headers, SEO, visibility, and blocks.',
    requiredAnyCapabilities: ['cms.pages', 'cms.hero'],
  },
  {
    id: 'publishing',
    group: 'publishing',
    labelAr: 'استوديو النشر والمحتوى',
    labelEn: 'Publishing Studio',
    descAr: 'إنشاء واعتماد الأخبار والمنشورات الاجتماعية والإصدارات مع قفل تاريخ النشر.',
    descEn: 'Bilingual editorial studio with workflow states and immutable publishedAt lock.',
    requiredAnyCapabilities: ['publishing.create', 'publishing.edit', 'publishing.approve'],
  },
  {
    id: 'videos',
    group: 'publishing',
    labelAr: 'مكتبة الفيديو والوسائط',
    labelEn: 'Video Library',
    descAr: 'تضمين وتوزيع فيديوهات يوتيوب وفيميو وMP4 على صفحات وبرامج الموقع.',
    descEn: 'Sanitized cross-site video library placed across Home, Media, Programs, and Posts.',
    requiredAnyCapabilities: ['media.manage'],
  },
  {
    id: 'programs',
    group: 'operations',
    labelAr: 'البرامج والأثر والفرص',
    labelEn: 'Programs, MEAL & Calls',
    descAr: 'إدارة البرامج الميدانية، عدادات الأثر الحية، العطاءات والوظائف، والشركاء.',
    descEn: 'Manage strategic programmes, live impact counters, opportunities, and partners.',
    requiredAnyCapabilities: ['programs.manage', 'metrics.manage', 'opportunities.manage'],
  },
  {
    id: 'staff-stories',
    group: 'operations',
    labelAr: 'الموظفون والقصص الميدانية',
    labelEn: 'Staff HR & Field Stories',
    descAr: 'دليل الموظفين ومصفوفة الصلاحيات ومهام الفريق واستوديو القصص التفاعلية.',
    descEn: 'Staff directory, RBAC permissions, team task board, and interactive field stories studio.',
    requiredAnyCapabilities: ['stories.manage', 'users.manage'],
  },
  {
    id: 'inbox',
    group: 'operations',
    labelAr: 'صندوق الطلبات (5 طوابير)',
    labelEn: 'Submissions Inbox',
    descAr: 'فرز رسائل التواصل وطلبات التطوع والوظائف والعطاءات ومقترحات الشراكة.',
    descEn: 'Unified 5-queue triage desk with REF-2026 tracking codes and CSV export.',
    requiredAnyCapabilities: ['inbox.view', 'inbox.triage'],
  },
  {
    id: 'partner',
    group: 'stakeholder',
    labelAr: 'مساحة الشركاء والمانحين',
    labelEn: 'Partners & Donors Space',
    descAr: 'ملخصات الأثر، التقارير السنوية والمالية، وتقديم مقترحات الشراكة.',
    descEn: 'Executive impact briefs, audited reports, co-funded projects, and proposals.',
    requiredAnyCapabilities: ['partner.view'],
  },
  {
    id: 'youth',
    group: 'stakeholder',
    labelAr: 'مساحة الشباب والمتطوعين',
    labelEn: 'Youth & Volunteers Space',
    descAr: 'التقديم لفرص التطوع والزمالة، متابعة الطلبات، والمواد المحفوظة.',
    descEn: 'Open volunteer fellowships, live REF-2026 tracking, and bookmarked resources.',
    requiredAnyCapabilities: ['youth.participate'],
  },
  {
    id: 'ai-knowledge',
    group: 'governance',
    labelAr: 'الشات بوت وملفات المعرفة',
    labelEn: 'AI Assistant & Knowledge Files',
    descAr: 'إدارة ملفات المؤسسة المرفقة، إعدادات النماذج المجانية والصينية، ومختبر اختبار الشات بوت.',
    descEn: 'Manage attached org knowledge files, Free/Chinese LLM router settings, and live test sandbox.',
    requiredAnyCapabilities: ['ai.manage'],
  },
  {
    id: 'users',
    group: 'governance',
    labelAr: 'المستخدمون والصلاحيات',
    labelEn: 'Users & Permissions',
    descAr: 'إدارة حسابات البوابات، مصفوفة الصلاحيات التفصيلية، وسجل التدقيق.',
    descEn: 'User directory, categorized PermissionsPicker, and full chronological audit log.',
    requiredAnyCapabilities: ['users.manage', 'audit.view'],
  },
  {
    id: 'settings',
    group: 'governance',
    labelAr: 'الإعدادات والنسخ الاحتياطي',
    labelEn: 'Site Settings & Backup',
    descAr: 'الهوية والمكاتب والقنوات الرسمية وشريط الإعلانات وتصدير واستيراد JSON.',
    descEn: 'Identity, offices, 9 social channels, ticker, JSON backup/restore, and safe reset.',
    requiredAnyCapabilities: ['settings.manage'],
  },
  {
    id: 'handover',
    group: 'governance',
    labelAr: 'مركز تسليم Kualo والـ SLA',
    labelEn: 'Kualo Handover & SLA',
    descAr: 'معمارية PHP/Laravel، تحويلات 301، التراخيص، التدريب، واتفاقية الدعم 12 شهراً.',
    descEn: 'Kualo/Laravel production stack, 301 map, licenses, staff orientation, and 12-month SLA.',
    requiredAnyCapabilities: ['settings.manage', 'audit.view'],
  },
];

const SECTION_ALIASES: Record<string, PortalSectionId> = {
  overview: 'overview',
  admin: 'overview',
  dashboard: 'overview',
  'simple-hub': 'simple-hub',
  simple: 'simple-hub',
  hub: 'simple-hub',
  easy: 'simple-hub',
  analytics: 'analytics',
  visitors: 'analytics',
  cookies: 'analytics',
  telemetry: 'analytics',
  navigation: 'navigation',
  nav: 'navigation',
  menu: 'navigation',
  pages: 'pages',
  hero: 'pages',
  publishing: 'publishing',
  cms: 'publishing',
  media: 'publishing',
  posts: 'publishing',
  videos: 'videos',
  video: 'videos',
  programs: 'programs',
  meal: 'programs',
  opportunities: 'programs',
  'staff-stories': 'staff-stories',
  staff: 'staff-stories',
  stories: 'staff-stories',
  hr: 'staff-stories',
  team: 'staff-stories',
  inbox: 'inbox',
  submissions: 'inbox',
  'ai-knowledge': 'ai-knowledge',
  ai: 'ai-knowledge',
  chatbot: 'ai-knowledge',
  knowledge: 'ai-knowledge',
  users: 'users',
  rbac: 'users',
  audit: 'users',
  settings: 'settings',
  backup: 'settings',
  handover: 'handover',
  kualo: 'handover',
  sla: 'handover',
  partner: 'partner',
  partners: 'partner',
  donors: 'partner',
  youth: 'youth',
  volunteers: 'youth',
};

export function resolvePortalSection(raw?: string): PortalSectionId | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase();
  return SECTION_ALIASES[cleaned] ?? null;
}

export function canAccessSection(
  sectionId: PortalSectionId,
  role: PortalRole,
  hasAnyCapability: (caps: Capability[]) => boolean,
): boolean {
  const meta = PORTAL_SECTIONS.find((s) => s.id === sectionId);
  if (!meta) return false;
  if (meta.allowedRoles && !meta.allowedRoles.includes(role)) return false;
  if (meta.requiredAnyCapabilities && meta.requiredAnyCapabilities.length > 0) {
    return hasAnyCapability(meta.requiredAnyCapabilities);
  }
  return true;
}

export function getDefaultSectionForRole(role: PortalRole): PortalSectionId {
  switch (role) {
    case 'super_admin':
      return 'overview';
    case 'comms_editor':
      return 'publishing';
    case 'programs_meal':
      return 'programs';
    case 'partner':
      return 'partner';
    case 'youth':
      return 'youth';
    default:
      return 'overview';
  }
}

export function publishStatusVariant(status: PublishStatus): BadgeVariant {
  switch (status) {
    case 'published':
      return 'olive';
    case 'review':
      return 'info';
    case 'scheduled':
      return 'amber';
    case 'draft':
      return 'neutral';
    case 'archived':
      return 'outline';
    default:
      return 'neutral';
  }
}

export function submissionStatusVariant(status: SubmissionStatus): BadgeVariant {
  switch (status) {
    case 'new':
      return 'amber';
    case 'in_review':
      return 'info';
    case 'approved':
      return 'olive';
    case 'rejected':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function escapeCsvCell(value: string | number | undefined | null): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
