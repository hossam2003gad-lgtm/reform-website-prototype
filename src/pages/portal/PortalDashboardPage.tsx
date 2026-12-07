import { useEffect, useMemo } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useI18n } from '@/i18n';
import { usePlatform } from '@/context/PlatformContext';
import { usePageMeta } from '@/lib/usePageMeta';
import { PortalLayout } from '@/components/layout/PortalLayout';
import { OverviewModule } from '@/components/portal/OverviewModule';
import { SimpleStaffHubModule } from '@/components/portal/SimpleStaffHubModule';
import { StaffAndStoriesModule } from '@/components/portal/StaffAndStoriesModule';
import { VisitorAnalyticsModule } from '@/components/portal/VisitorAnalyticsModule';
import { AiKnowledgeModule } from '@/components/portal/AiKnowledgeModule';
import { NavigationBuilderModule } from '@/components/portal/NavigationBuilderModule';
import { PagesAndHeroModule } from '@/components/portal/PagesAndHeroModule';
import { PublishingStudioModule } from '@/components/portal/PublishingStudioModule';
import { VideoLibraryModule } from '@/components/portal/VideoLibraryModule';
import { ProgramsMealModule } from '@/components/portal/ProgramsMealModule';
import { SubmissionsInboxModule } from '@/components/portal/SubmissionsInboxModule';
import { UsersAndRbacModule } from '@/components/portal/UsersAndRbacModule';
import { SiteSettingsAndBackupModule } from '@/components/portal/SiteSettingsAndBackupModule';
import { KualoHandoverModule } from '@/components/portal/KualoHandoverModule';
import { StakeholderPortalModule } from '@/components/portal/StakeholderPortalModule';
import {
  canAccessSection,
  getDefaultSectionForRole,
  resolvePortalSection,
  type PortalSectionId,
} from '@/components/portal/portalTypes';

export function PortalDashboardPage() {
  const { section } = useParams<{ section?: string }>();
  const navigate = useNavigate();
  const { locale, localizePath, tRole } = useI18n();
  const isAr = locale === 'ar';
  const { currentUser, hasAnyCapability, simpleStaffMode } = usePlatform();

  const resolvedRequested = resolvePortalSection(section);

  const { activeSection, accessDeniedNotice } = useMemo(() => {
    if (!currentUser) {
      return { activeSection: 'overview' as PortalSectionId, accessDeniedNotice: false };
    }
    const defaultForRole = getDefaultSectionForRole(currentUser.role);
    if (!resolvedRequested) {
      return { activeSection: defaultForRole, accessDeniedNotice: false };
    }
    if (canAccessSection(resolvedRequested, currentUser.role, hasAnyCapability)) {
      return { activeSection: resolvedRequested, accessDeniedNotice: false };
    }
    return { activeSection: defaultForRole, accessDeniedNotice: true };
  }, [currentUser, resolvedRequested, hasAnyCapability]);

  usePageMeta({
    title: isAr ? 'بوابات مؤسسة REFORM المؤسسية' : 'REFORM Institutional Portals',
    description: isAr
      ? 'لوحة التحكم ونظام إدارة المحتوى الثنائي اللغة لمؤسسة REFORM.'
      : 'Role-based institutional CMS and stakeholder portals for REFORM Association.',
    locale,
    path: `/portal/${activeSection}`,
    noIndex: true,
  });

  // Normalize URL when an alias or unprefixed /portal is visited
  useEffect(() => {
    if (!currentUser) return;
    if (!section || (resolvedRequested && section !== activeSection && !accessDeniedNotice)) {
      navigate(localizePath(`/portal/${activeSection}`), { replace: true });
    }
  }, [currentUser, section, resolvedRequested, activeSection, accessDeniedNotice, navigate, localizePath]);

  if (!currentUser) {
    return <Navigate to={localizePath('/portals')} replace />;
  }

  const handleSelectSection = (next: PortalSectionId) => {
    navigate(localizePath(`/portal/${next}`));
  };

  const canUseSimpleHub = canAccessSection('simple-hub', currentUser.role, hasAnyCapability);

  const renderWorkspace = () => {
    switch (activeSection) {
      case 'overview':
        return simpleStaffMode && canUseSimpleHub ? (
          <SimpleStaffHubModule onNavigateSection={handleSelectSection} />
        ) : (
          <OverviewModule onNavigateSection={handleSelectSection} />
        );
      case 'simple-hub':
        return <SimpleStaffHubModule onNavigateSection={handleSelectSection} />;
      case 'analytics':
        return <VisitorAnalyticsModule />;
      case 'staff-stories':
        return <StaffAndStoriesModule />;
      case 'ai-knowledge':
        return <AiKnowledgeModule />;
      case 'navigation':
        return <NavigationBuilderModule />;
      case 'pages':
        return <PagesAndHeroModule />;
      case 'publishing':
        return <PublishingStudioModule />;
      case 'videos':
        return <VideoLibraryModule />;
      case 'programs':
        return <ProgramsMealModule />;
      case 'inbox':
        return <SubmissionsInboxModule />;
      case 'users':
        return <UsersAndRbacModule />;
      case 'settings':
        return <SiteSettingsAndBackupModule />;
      case 'handover':
        return <KualoHandoverModule />;
      case 'partner':
        return <StakeholderPortalModule mode="partner" />;
      case 'youth':
        return <StakeholderPortalModule mode="youth" />;
      default:
        return <OverviewModule onNavigateSection={handleSelectSection} />;
    }
  };

  return (
    <PortalLayout activeSection={activeSection} onSelectSection={handleSelectSection}>
      {accessDeniedNotice && (
        <div
          role="status"
          className="mb-5 flex items-start gap-3 rounded-2xl border border-brand-border bg-brand-soft px-4 py-3 text-xs text-brand-text"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" aria-hidden="true" />
          <div>
            <p className="font-extrabold">
              {isAr
                ? `تمت حمايتك عبر نظام الصلاحيات (RBAC) — دورك الحالي: ${tRole(currentUser.role)}`
                : `RBAC Enforcement Active — Current Role: ${tRole(currentUser.role)}`}
            </p>
            <p className="mt-0.5 text-ink-secondary">
              {isAr
                ? 'القسم المطلوب غير متاح ضمن صلاحيات هذا الدور؛ تم توجيهك تلقائياً إلى مساحة عملك المصرّح بها.'
                : 'The requested section is outside your assigned capabilities. You have been routed to your authorized workspace.'}
            </p>
          </div>
        </div>
      )}
      {renderWorkspace()}
    </PortalLayout>
  );
}
