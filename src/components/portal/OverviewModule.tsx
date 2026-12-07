import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Clock,
  ExternalLink,
  FileCheck2,
  Film,
  Handshake,
  Inbox,
  Layers,
  Navigation,
  Newspaper,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { formatLocaleDate } from '@/i18n/config';
import { usePlatform } from '@/context/PlatformContext';
import { Badge, KpiStatCard, PortalHero } from '@/components/ui';
import { canAccessSection, type PortalSectionId } from './portalTypes';

export interface OverviewModuleProps {
  onNavigateSection: (section: PortalSectionId) => void;
}

export function OverviewModule({ onNavigateSection }: OverviewModuleProps) {
  const { locale, localizePath, tRole } = useI18n();
  const isAr = locale === 'ar';
  const {
    currentUser,
    posts,
    publishedPosts,
    videos,
    programs,
    opportunities,
    submissions,
    auditLog,
    hasCapability,
    hasAnyCapability,
  } = usePlatform();

  const pendingReviewCount = useMemo(
    () => posts.filter((p) => p.status === 'review' || p.status === 'draft').length,
    [posts],
  );
  const openOpportunitiesCount = useMemo(
    () => opportunities.filter((o) => o.status === 'open').length,
    [opportunities],
  );
  const unreadInboxCount = useMemo(
    () => submissions.filter((s) => s.status === 'new').length,
    [submissions],
  );

  const isStaff = Boolean(
    currentUser &&
      (currentUser.role === 'super_admin' ||
        currentUser.role === 'comms_editor' ||
        currentUser.role === 'programs_meal'),
  );

  const allQuickActions: Array<{
    id: PortalSectionId;
    titleAr: string;
    titleEn: string;
    descAr: string;
    descEn: string;
    icon: typeof Newspaper;
  }> = [
    {
      id: 'publishing',
      titleAr: 'استوديو النشر الثنائي اللغة',
      titleEn: 'Bilingual Publishing Studio',
      descAr: 'إنشاء واعتماد الأخبار والأوراق السياساتية مع قفل تاريخ النشر.',
      descEn: 'Compose, review, and publish news & PDFs with immutable dates.',
      icon: Newspaper,
    },
    {
      id: 'navigation',
      titleAr: 'محرر القوائم والتنقل',
      titleEn: 'Visual Menu Builder',
      descAr: 'تعديل القوائم العلوية وقائمة الاستكشاف وأعمدة التذييل مباشرة.',
      descEn: 'Live-edit header dropdowns, Explore mega-menu, and footer.',
      icon: Navigation,
    },
    {
      id: 'pages',
      titleAr: 'الصفحات وشرائح الواجهة',
      titleEn: 'Pages & Hero Carousel',
      descAr: 'تحرير شرائح الرئيسية، SEO، وإظهار أو إخفاء أقسام الصفحات.',
      descEn: 'Edit hero slides, SEO metadata, section visibility, and blocks.',
      icon: Layers,
    },
    {
      id: 'videos',
      titleAr: 'مكتبة الفيديو متعددة المواقع',
      titleEn: 'Cross-Site Video Library',
      descAr: 'توزيع فيديوهات يوتيوب وفيميو وMP4 على الرئيسية والبرامج والأخبار.',
      descEn: 'Place sanitized videos across Home, Media Center, Programs & Posts.',
      icon: Film,
    },
    {
      id: 'programs',
      titleAr: 'البرامج ومؤشرات الأثر والفرص',
      titleEn: 'Programs, MEAL & Calls',
      descAr: 'تحديث العدادات الحية والبرامج الميدانية والعطاءات والشركاء.',
      descEn: 'Update live impact counters, projects, partners, and open calls.',
      icon: BarChart3,
    },
    {
      id: 'inbox',
      titleAr: 'صندوق الطلبات (5 طوابير)',
      titleEn: '5-Queue Submissions Inbox',
      descAr: 'فرز رسائل التواصل، التطوع، الوظائف، العطاءات، ومقترحات الشراكة.',
      descEn: 'Triage inquiries, applications, RFQs, and partnership proposals.',
      icon: Inbox,
    },
    {
      id: 'partner',
      titleAr: 'مساحة الشركاء والمانحين',
      titleEn: 'Partners & Donors Space',
      descAr: 'التقارير السنوية والمالية المدققة ومتابعة المشاريع وتقديم شراكة.',
      descEn: 'Audited annual reports, co-funded projects, and proposals.',
      icon: Handshake,
    },
    {
      id: 'youth',
      titleAr: 'مساحة الشباب والمتطوعين',
      titleEn: 'Youth & Volunteers Space',
      descAr: 'فرص التطوع والزمالة وتتبع الطلبات برمز REF-2026 والمحفوظات.',
      descEn: 'Apply to fellowships, track REF-2026 status, and view bookmarks.',
      icon: Users,
    },
    {
      id: 'users',
      titleAr: 'المستخدمون ومصفوفة الصلاحيات',
      titleEn: 'Users & RBAC Permissions',
      descAr: 'إدارة حسابات البوابات والصلاحيات الـ 18 وسجل التدقيق الكامل.',
      descEn: 'Manage portal users, 18 granular capabilities, and audit trail.',
      icon: ShieldCheck,
    },
    {
      id: 'settings',
      titleAr: 'إعدادات الموقع والنسخ الاحتياطي',
      titleEn: 'Settings & JSON Backup',
      descAr: 'الهوية والمكاتب والقنوات التسعة وتصدير واستيراد نسخة JSON.',
      descEn: 'Branding, offices, 9 social links, ticker, and JSON export/import.',
      icon: Settings,
    },
  ];

  const quickActions = allQuickActions.filter(
    (action) =>
      currentUser && canAccessSection(action.id, currentUser.role, hasAnyCapability),
  );

  return (
    <div className="space-y-6">
      <PortalHero
        eyebrow={
          currentUser
            ? `${tRole(currentUser.role)} • ${
                isAr ? currentUser.departmentAr : currentUser.departmentEn
              }`
            : isAr
              ? 'بوابات ريفورم'
              : 'REFORM Portals'
        }
        statusBadge={
          <Badge variant="olive" dot>
            {isAr ? 'مزامنة حية مع الموقع العام' : 'Live Public Site Sync'}
          </Badge>
        }
        title={
          currentUser
            ? isAr
              ? `مرحباً، ${currentUser.nameAr}`
              : `Welcome back, ${currentUser.nameEn}`
            : isAr
              ? 'لوحة التحكم المؤسسية'
              : 'Institutional Command Overview'
        }
        subtitle={
          isAr
            ? 'جميع التعديلات المنفذة ضمن صلاحيات دورك تُحفظ محلياً وتنعكس فوراً على صفحات موقع مؤسسة REFORM العام باللغتين العربية والإنجليزية.'
            : 'Every change permitted by your role persists locally and updates the public bilingual REFORM website in real time across open tabs.'
        }
        actions={
          <>
            {hasCapability('publishing.create') && (
              <button
                type="button"
                onClick={() => onNavigateSection('publishing')}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white shadow-xs transition-colors hover:bg-brand-deep"
              >
                <Newspaper className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'منشور جديد' : 'New Post'}</span>
              </button>
            )}
            <Link
              to={localizePath('/')}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-border-strong bg-surface px-4 text-sm font-bold text-ink transition-colors hover:bg-surface-subtle"
            >
              <span>{isAr ? 'معاينة الموقع العام' : 'View Public Site'}</span>
              <ExternalLink className="rtl-flip h-4 w-4" aria-hidden="true" />
            </Link>
          </>
        }
      />

      {/* Role-Aware KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isStaff ? (
          <>
            <KpiStatCard
              label={isAr ? 'المنشورات والإصدارات المنشورة' : 'Published Live Items'}
              value={publishedPosts.length}
              sublabel={
                isAr
                  ? `من أصل ${posts.length} سجل في الاستوديو`
                  : `Out of ${posts.length} total studio records`
              }
              icon={<FileCheck2 className="h-4 w-4" />}
              accent="olive"
              locale={locale}
              onClick={
                hasAnyCapability(['publishing.create', 'publishing.edit'])
                  ? () => onNavigateSection('publishing')
                  : undefined
              }
            />
            <KpiStatCard
              label={isAr ? 'مسودات وقيد المراجعة' : 'Draft & In Review'}
              value={pendingReviewCount}
              sublabel={
                isAr
                  ? 'تنتظر الاستكمال أو الاعتماد التحريري'
                  : 'Awaiting editorial review or approval'
              }
              icon={<Clock className="h-4 w-4" />}
              accent="amber"
              locale={locale}
              onClick={
                hasAnyCapability(['publishing.create', 'publishing.edit'])
                  ? () => onNavigateSection('publishing')
                  : undefined
              }
            />
            <KpiStatCard
              label={isAr ? 'الفرص والعطاءات المفتوحة' : 'Open Calls & Tenders'}
              value={openOpportunitiesCount}
              sublabel={
                isAr
                  ? `${programs.length} برنامجاً ومشروعاً موثقاً`
                  : `${programs.length} active programmes & projects`
              }
              icon={<Briefcase className="h-4 w-4" />}
              accent="charcoal"
              locale={locale}
              onClick={
                hasAnyCapability(['programs.manage', 'opportunities.manage'])
                  ? () => onNavigateSection('programs')
                  : undefined
              }
            />
            <KpiStatCard
              label={isAr ? 'طلبات جديدة في الصندوق' : 'New Inbox Submissions'}
              value={unreadInboxCount}
              sublabel={
                isAr
                  ? `إجمالي ${submissions.length} طلب عبر 5 طوابير`
                  : `${submissions.length} total records across 5 queues`
              }
              icon={<Inbox className="h-4 w-4" />}
              accent="amber"
              locale={locale}
              onClick={
                hasCapability('inbox.view') ? () => onNavigateSection('inbox') : undefined
              }
            />
          </>
        ) : (
          <>
            <KpiStatCard
              label={isAr ? 'البرامج الميدانية الموثقة' : 'Active Programmes'}
              value={programs.length}
              icon={<BarChart3 className="h-4 w-4" />}
              accent="olive"
              locale={locale}
            />
            <KpiStatCard
              label={isAr ? 'الإصدارات والأخبار المتاحة' : 'Published Knowledge Items'}
              value={publishedPosts.length}
              icon={<FileCheck2 className="h-4 w-4" />}
              accent="amber"
              locale={locale}
            />
            <KpiStatCard
              label={isAr ? 'الفرص المفتوحة الآن' : 'Open Opportunities'}
              value={openOpportunitiesCount}
              icon={<Briefcase className="h-4 w-4" />}
              accent="charcoal"
              locale={locale}
            />
            <KpiStatCard
              label={isAr ? 'طلباتي المسجلة' : 'My Tracked Submissions'}
              value={submissions.length}
              icon={<Inbox className="h-4 w-4" />}
              accent="amber"
              locale={locale}
              onClick={() =>
                onNavigateSection(currentUser?.role === 'partner' ? 'partner' : 'youth')
              }
            />
          </>
        )}
      </div>

      {/* Quick Actions Grid */}
      <section className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-ink">
              {isAr ? 'الوحدات المتاحة لدورك' : 'Authorized Workspace Modules'}
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              {isAr
                ? 'تظهر فقط الوحدات المصرّح بها وفق صلاحيات دورك الحالي.'
                : 'Strictly scoped to the capabilities assigned to your active role.'}
            </p>
          </div>
          <Badge variant="neutral">
            {currentUser ? `${currentUser.capabilities.length} ` : '0 '}
            {isAr ? 'صلاحية' : 'capabilities'}
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigateSection(item.id)}
                className="group flex items-start gap-3.5 rounded-2xl border border-border-subtle bg-canvas/50 p-4 text-start transition-all hover:-translate-y-0.5 hover:border-brand-border hover:bg-surface hover:shadow-card-hover"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-border bg-brand-soft text-brand-deep transition-colors group-hover:bg-brand group-hover:text-white">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate text-sm font-bold text-ink">
                      {isAr ? item.titleAr : item.titleEn}
                    </h3>
                    <ArrowUpRight
                      className="rtl-flip h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:text-brand-deep"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                    {isAr ? item.descAr : item.descEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Audit Trail (Only for roles with audit.view) */}
      {hasCapability('audit.view') && (
        <section className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-ink">
                {isAr ? 'أحدث عمليات سجل التدقيق' : 'Recent Audit Trail Activity'}
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                {isAr
                  ? `إجمالي ${videos.length} فيديو و${posts.length} منشور مُدار داخل النظام.`
                  : `Tracking ${posts.length} publishing records and ${videos.length} cross-site videos.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection('users')}
              className="text-xs font-bold text-brand-deep hover:underline"
            >
              {isAr ? 'عرض السجل الكامل' : 'View Full Audit Log'}
            </button>
          </div>

          <div className="divide-y divide-border-subtle">
            {auditLog.slice(0, 6).map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">
                    {isAr ? ev.summaryAr : ev.summaryEn}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                    <span className="font-semibold text-ink-secondary">{ev.actorName}</span>
                    <Badge variant="neutral" size="sm">
                      {tRole(ev.actorRole)}
                    </Badge>
                    {ev.diffChips?.slice(0, 3).map((chip) => (
                      <span
                        key={chip}
                        className="rounded-md bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary"
                      >
                        <bdi dir="ltr">{chip}</bdi>
                      </span>
                    ))}
                  </div>
                </div>
                <span className="tabular-nums shrink-0 text-xs text-ink-muted">
                  {formatLocaleDate(ev.timestamp, locale, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
