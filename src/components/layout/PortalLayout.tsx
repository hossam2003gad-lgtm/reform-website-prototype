import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileCode2,
  Film,
  Handshake,
  Inbox,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  MousePointerClick,
  Navigation,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { formatLocaleDate } from '@/i18n/config';
import { usePlatform } from '@/context/PlatformContext';
import { PORTAL_DEFINITIONS } from '@/data/seedData';
import type { PortalRole } from '@/types/cms';
import { ReformLogo } from '@/components/brand/ReformLogo';
import { Badge, Drawer, useToast } from '@/components/ui';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import {
  PORTAL_NAV_GROUPS,
  PORTAL_SECTIONS,
  canAccessSection,
  getDefaultSectionForRole,
  type PortalNavGroupId,
  type PortalSectionId,
} from '@/components/portal/portalTypes';

const SIDEBAR_GROUPS_STORAGE_KEY = 'reform_sidebar_groups_v1';

const SECTION_ICONS: Record<PortalSectionId, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  'simple-hub': Wand2,
  analytics: Activity,
  navigation: Navigation,
  pages: Layers,
  publishing: Newspaper,
  videos: Film,
  programs: BarChart3,
  'staff-stories': UserCheck,
  inbox: Inbox,
  partner: Handshake,
  youth: Users,
  'ai-knowledge': Bot,
  users: ShieldCheck,
  settings: Settings,
  handover: FileCode2,
};

function readInitialOpenGroups(): Record<PortalNavGroupId, boolean> {
  const defaults: Record<PortalNavGroupId, boolean> = {
    command: true,
    cms: true,
    publishing: true,
    operations: true,
    stakeholder: true,
    governance: true,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(SIDEBAR_GROUPS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<Record<PortalNavGroupId, boolean>>;
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
}

export interface PortalLayoutProps {
  activeSection: PortalSectionId;
  onSelectSection: (section: PortalSectionId) => void;
  children: React.ReactNode;
}

export function PortalLayout({
  activeSection,
  onSelectSection,
  children,
}: PortalLayoutProps) {
  const { locale, dict, localizePath, tRole } = useI18n();
  const isAr = locale === 'ar';
  const navigate = useNavigate();
  const toast = useToast();
  const {
    currentUser,
    hasAnyCapability,
    hasCapability,
    switchPortalRole,
    logout,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    submissions,
    posts,
    storageWarning,
    state,
    simpleStaffMode,
    setSimpleStaffMode,
    setInlineEditMode,
  } = usePlatform();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [tabletExpanded, setTabletExpanded] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<PortalNavGroupId, boolean>>(
    readInitialOpenGroups,
  );
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const mainScrollRef = useRef<HTMLDivElement | null>(null);
  const roleMenuRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  // Persist collapsible nav group states
  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_GROUPS_STORAGE_KEY, JSON.stringify(openGroups));
    } catch {
      // ignore storage errors
    }
  }, [openGroups]);

  // Auto-expand the group containing the active section
  useEffect(() => {
    const meta = PORTAL_SECTIONS.find((s) => s.id === activeSection);
    if (!meta) return;
    setOpenGroups((prev) => (prev[meta.group] ? prev : { ...prev, [meta.group]: true }));
  }, [activeSection]);

  // Reset independent scroll container to top on section change
  useLayoutEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
  }, [activeSection]);

  // Close popovers on outside click / Escape
  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (roleMenuRef.current && !roleMenuRef.current.contains(target)) setRoleMenuOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setRoleMenuOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const visibleGroups = useMemo(() => {
    if (!currentUser) return [];
    return PORTAL_NAV_GROUPS.map((group) => {
      const items = PORTAL_SECTIONS.filter(
        (section) =>
          section.group === group.id &&
          canAccessSection(section.id, currentUser.role, hasAnyCapability),
      );
      return { ...group, items };
    }).filter((g) => g.items.length > 0);
  }, [currentUser, hasAnyCapability]);

  const activeMeta = useMemo(
    () => PORTAL_SECTIONS.find((s) => s.id === activeSection) ?? PORTAL_SECTIONS[0],
    [activeSection],
  );

  const pendingReviewCount = useMemo(
    () => posts.filter((p) => p.status === 'review').length,
    [posts],
  );
  const newInboxCount = useMemo(
    () => (hasCapability('inbox.view') ? submissions.filter((s) => s.status === 'new').length : 0),
    [hasCapability, submissions],
  );

  const canUseSimpleMode = useMemo(
    () =>
      Boolean(
        currentUser && canAccessSection('simple-hub', currentUser.role, hasAnyCapability),
      ),
    [currentUser, hasAnyCapability],
  );

  const canUseVisualEdit = hasAnyCapability(['cms.pages', 'publishing.edit']);

  const flatVisibleSections = useMemo(
    () => visibleGroups.flatMap((g) => g.items),
    [visibleGroups],
  );

  const handleToggleSimpleMode = () => {
    const next = !simpleStaffMode;
    setSimpleStaffMode(next);
    if (next) {
      onSelectSection('simple-hub');
      toast.success(
        isAr ? 'تم تفعيل الوضع المبسط للموظفين' : 'Simple Staff Mode Enabled',
        isAr
          ? 'تحكم يومي سهل بالموقع بدون أي مصطلحات تقنية.'
          : 'Plain-language guided workspace for non-technical staff.',
      );
    } else {
      if (activeSection === 'simple-hub') {
        onSelectSection('overview');
      }
      toast.info(
        isAr ? 'تم العودة إلى وضع لوحة التحكم الكامل' : 'Switched to Full Admin Mode',
      );
    }
  };

  const handleQuickVisualEdit = () => {
    setInlineEditMode(true);
    toast.success(
      isAr ? 'وضع التعديل المباشر بالنقر جاهز!' : 'Live Visual Edit Mode Activated!',
      isAr
        ? 'انقر على النصوص والشرائح والأرقام مباشرة في الصفحة الرئيسية.'
        : 'Click text, hero slides, and impact numbers directly on the live homepage.',
    );
    navigate(localizePath('/'));
  };

  const handleRoleSwitch = (role: PortalRole) => {
    const res = switchPortalRole(role);
    setRoleMenuOpen(false);
    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'تعذر تبديل الدور') : (res.errorEn ?? 'Switch failed'));
      return;
    }
    const def = PORTAL_DEFINITIONS.find((d) => d.role === role);
    const nextSection = getDefaultSectionForRole(role);
    onSelectSection(nextSection);
    toast.success(
      isAr ? 'تم تبديل بوابة المعاينة' : 'Switched Portal Role',
      def ? (isAr ? def.titleAr : def.titleEn) : tRole(role),
    );
  };

  const handleSignOut = () => {
    setProfileOpen(false);
    logout();
    toast.info(isAr ? 'تم تسجيل الخروج بنجاح' : 'Signed out of portal');
    navigate(localizePath('/portals'));
  };

  const toggleGroup = (groupId: PortalNavGroupId) => {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-charcoal-brand text-white">
      {/* Brand Lockup */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 bg-charcoal-brand-deep/40 px-4">
        <Link
          to={localizePath('/')}
          className="inline-flex items-center gap-2 rounded-xl py-1 focus-visible:outline-amber-brand-light"
          onClick={() => isMobile && setMobileNavOpen(false)}
        >
          <ReformLogo variant="inverted" locale={locale} size="sm" showSubtitle />
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label={dict.nav.closeMenu}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Active Role Summary Pill */}
      {currentUser && (
        <div className="border-b border-white/10 px-4 py-3">
          <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-brand-emblem/20 text-xs font-extrabold text-amber-brand-light ring-1 ring-amber-brand-emblem/40">
              {currentUser.avatarInitials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-white">
                {isAr ? currentUser.nameAr : currentUser.nameEn}
              </p>
              <p className="truncate text-[11px] text-amber-brand-light/90">
                {tRole(currentUser.role)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Collapsible RBAC-Filtered Navigation */}
      <nav
        aria-label={isAr ? 'تنقل البوابة' : 'Portal Navigation'}
        className="sidebar-scroll flex-1 space-y-2.5 overflow-y-auto px-3 py-4"
      >
        {visibleGroups.map((group) => {
          const isOpen = openGroups[group.id] !== false;
          return (
            <div key={group.id}>
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-white/55 transition-colors hover:bg-white/5 hover:text-white/85"
              >
                <span className="truncate">{isAr ? group.labelAr : group.labelEn}</span>
                <span className="inline-flex items-center gap-1.5">
                  {!isOpen && (
                    <span className="tabular-nums rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-white/80">
                      {group.items.length}
                    </span>
                  )}
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      isOpen ? 'rotate-0' : '-rotate-90 rtl:rotate-90'
                    }`}
                    aria-hidden="true"
                  />
                </span>
              </button>

              {isOpen && (
                <ul className="mt-1 space-y-1">
                  {group.items.map((item) => {
                    const Icon = SECTION_ICONS[item.id];
                    const isActive = item.id === activeSection;
                    const countBadge =
                      item.id === 'inbox' && newInboxCount > 0
                        ? newInboxCount
                        : item.id === 'publishing' && pendingReviewCount > 0
                          ? pendingReviewCount
                          : null;

                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSection(item.id);
                            if (isMobile) setMobileNavOpen(false);
                          }}
                          aria-current={isActive ? 'page' : undefined}
                          className={`group relative flex w-full items-center gap-2.5 rounded-xl px-3 text-start text-sm font-semibold transition-all ${
                            isMobile ? 'min-h-[44px] py-2.5' : 'py-2'
                          } ${
                            isActive
                              ? 'bg-white/[0.11] text-white shadow-xs ring-1 ring-inset ring-amber-brand-emblem/35'
                              : 'text-white/72 hover:bg-white/[0.06] hover:text-white'
                          }`}
                        >
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-y-1.5 start-1 w-1 rounded-full bg-amber-brand-emblem shadow-[0_0_8px_rgba(229,154,29,0.75)]"
                            />
                          )}
                          <Icon
                            className={`ms-1 h-4 w-4 shrink-0 ${
                              isActive
                                ? 'text-amber-brand-light'
                                : 'text-white/55 group-hover:text-white/90'
                            }`}
                          />
                          <span className="min-w-0 flex-1 truncate">
                            {isAr ? item.labelAr : item.labelEn}
                          </span>
                          {countBadge !== null && (
                            <span className="tabular-nums rounded-full bg-amber-brand-emblem px-1.5 py-0.5 text-[10px] font-extrabold text-charcoal-brand-deep">
                              {countBadge}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Sticky Sidebar Footer */}
      <div className="shrink-0 border-t border-white/10 bg-charcoal-brand-deep/40 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Link
          to={localizePath('/')}
          onClick={() => isMobile && setMobileNavOpen(false)}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-bold text-white transition-colors hover:border-amber-brand-emblem/50 hover:bg-amber-brand-emblem/15 hover:text-amber-brand-light"
        >
          <span>{isAr ? 'العودة إلى الموقع العام' : 'Return to Public Website'}</span>
          <ExternalLink className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[100dvh] w-full max-w-full bg-canvas text-ink md:h-[100dvh] md:overflow-hidden">
      <a href="#portal-main-content" className="skip-link">
        {dict.nav.skipToContent}
      </a>

      {/* Dedicated Tablet Collapsible Icon-Rail (md..lg) */}
      <aside
        aria-label={isAr ? 'شريط تنقل التابلت' : 'Tablet Navigation Rail'}
        className={`hidden shrink-0 flex-col border-e border-white/10 bg-charcoal-brand text-white transition-[width] duration-200 md:flex lg:hidden ${
          tabletExpanded ? 'w-68' : 'w-20'
        }`}
      >
        {tabletExpanded ? (
          <div className="relative flex h-full flex-col">
            <div className="flex items-center justify-end border-b border-white/10 bg-charcoal-brand-deep/60 px-3 py-2">
              <button
                type="button"
                onClick={() => setTabletExpanded(false)}
                aria-label={isAr ? 'طي الشريط الجانبي' : 'Collapse sidebar to icon rail'}
                aria-expanded={true}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-2.5 text-[11px] font-bold text-white/85 hover:bg-white/10"
              >
                <PanelLeftClose className="rtl-flip h-4 w-4 text-amber-brand-light" />
                <span>{isAr ? 'تصغير' : 'Collapse'}</span>
              </button>
            </div>
            <div className="min-h-0 flex-1">{renderSidebarContent(false)}</div>
          </div>
        ) : (
          <div className="flex h-full flex-col items-center">
            {/* Compact Rail Header + Expand Toggle */}
            <div className="flex h-16 w-full shrink-0 items-center justify-center border-b border-white/10 bg-charcoal-brand-deep/40">
              <button
                type="button"
                onClick={() => setTabletExpanded(true)}
                aria-label={isAr ? 'توسيع قائمة البوابة' : 'Expand portal sidebar'}
                aria-expanded={false}
                title={isAr ? 'توسيع القائمة' : 'Expand Navigation'}
                className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-brand-emblem/35 bg-amber-brand-emblem/15 text-amber-brand-light transition-colors hover:bg-amber-brand-emblem/25"
              >
                <PanelLeftOpen className="rtl-flip h-5 w-5" />
              </button>
            </div>

            {/* Compact Icon Navigation Stack */}
            <nav
              aria-label={isAr ? 'أيقونات البوابة السريعة' : 'Portal Icon Rail'}
              className="sidebar-scroll flex w-full flex-1 flex-col items-center gap-2 overflow-y-auto px-2 py-3"
            >
              {flatVisibleSections.map((item) => {
                const Icon = SECTION_ICONS[item.id];
                const isActive = item.id === activeSection;
                const countBadge =
                  item.id === 'inbox' && newInboxCount > 0
                    ? newInboxCount
                    : item.id === 'publishing' && pendingReviewCount > 0
                      ? pendingReviewCount
                      : null;
                const title = isAr ? item.labelAr : item.labelEn;

                return (
                  <button
                    key={item.id}
                    type="button"
                    title={title}
                    aria-label={title}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onSelectSection(item.id)}
                    className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-all ${
                      isActive
                        ? 'bg-white/[0.14] text-amber-brand-light shadow-xs ring-1 ring-amber-brand-emblem/50'
                        : 'text-white/65 hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-2.5 start-0.5 w-1 rounded-full bg-amber-brand-emblem"
                      />
                    )}
                    <Icon className="h-5 w-5" />
                    {countBadge !== null && (
                      <span className="tabular-nums absolute -end-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-brand-emblem px-1 text-[9px] font-extrabold text-charcoal-brand-deep">
                        {countBadge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Compact Public Site Shortcut */}
            <div className="flex w-full shrink-0 justify-center border-t border-white/10 bg-charcoal-brand-deep/40 py-3">
              <Link
                to={localizePath('/')}
                title={isAr ? 'العودة إلى الموقع العام' : 'Return to Public Website'}
                aria-label={isAr ? 'العودة إلى الموقع العام' : 'Return to Public Website'}
                className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.06] text-white/85 hover:border-amber-brand-emblem/50 hover:text-amber-brand-light"
              >
                <ExternalLink className="rtl-flip h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </aside>

      {/* Desktop Charcoal Sidebar (lg+) */}
      <aside className="hidden w-68 shrink-0 border-e border-white/10 bg-charcoal-brand lg:flex lg:flex-col">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Start-Edge Drawer (< md) */}
      <Drawer
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        side="start"
        hideCloseButton
        widthClassName="w-[min(300px,calc(100vw-2rem))]"
        panelClassName="bg-charcoal-brand text-white border-white/10"
      >
        {renderSidebarContent(true)}
      </Drawer>

      {/* Right / End Independent Workspace Column */}
      <div className="flex min-w-0 flex-1 flex-col md:h-[100dvh] md:overflow-hidden">
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-30 flex min-h-16 shrink-0 items-center justify-between gap-2 border-b border-border-subtle bg-surface/95 px-3.5 backdrop-blur-md md:px-5 lg:px-6">
          {/* Start: Mobile Trigger (< md) + Breadcrumbs */}
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={dict.nav.openMenu}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-border-subtle bg-surface text-ink hover:bg-surface-subtle md:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
              <button
                type="button"
                onClick={() =>
                  onSelectSection(
                    currentUser ? getDefaultSectionForRole(currentUser.role) : 'overview',
                  )
                }
                className="hidden truncate font-semibold text-ink-muted transition-colors hover:text-ink sm:inline"
              >
                {dict.portal.title}
              </button>
              <ChevronRight
                className="rtl-flip hidden h-4 w-4 shrink-0 text-ink-muted sm:inline"
                aria-hidden="true"
              />
              <span className="truncate font-bold text-ink">
                {isAr ? activeMeta.labelAr : activeMeta.labelEn}
              </span>
            </nav>
          </div>

          {/* End: Simple Mode + Visual Edit + Role Switcher + Language + Notifications + Profile */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Simple Mode Toggle Button */}
            {canUseSimpleMode && (
              <button
                type="button"
                onClick={handleToggleSimpleMode}
                aria-pressed={simpleStaffMode}
                title={isAr ? 'تبديل الوضع المبسط للموظفين' : 'Toggle Simple Staff Mode'}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition-colors ${
                  simpleStaffMode
                    ? 'border-olive-brand bg-olive-brand text-white shadow-xs'
                    : 'border-border-subtle bg-surface text-ink-secondary hover:border-olive-brand-border hover:bg-olive-brand-soft hover:text-olive-brand-deep'
                }`}
              >
                <Wand2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden xl:inline">
                  {isAr ? 'الوضع المبسط' : 'Simple Mode'}
                </span>
              </button>
            )}

            {/* Quick Click-to-Edit Live Website Button */}
            {canUseVisualEdit && (
              <button
                type="button"
                onClick={handleQuickVisualEdit}
                title={isAr ? 'تعديل الموقع مباشرة بالنقر' : 'Click-to-Edit Live Website'}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-brand-emblem/50 bg-charcoal-brand px-2.5 text-xs font-bold text-amber-brand-light transition-colors hover:bg-charcoal-brand-mid"
              >
                <MousePointerClick className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden lg:inline">
                  {isAr ? 'تعديل مباشر' : 'Visual Edit'}
                </span>
              </button>
            )}
            {/* Sandbox Role Switcher Pill */}
            <div ref={roleMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setRoleMenuOpen((p) => !p);
                  setNotifOpen(false);
                  setProfileOpen(false);
                }}
                aria-haspopup="menu"
                aria-expanded={roleMenuOpen}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-brand-border bg-brand-soft px-2.5 text-xs font-bold text-brand-text transition-colors hover:bg-brand-border/50 sm:px-3"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-brand-deep" aria-hidden="true" />
                <span className="hidden max-w-[140px] truncate md:inline">
                  {currentUser ? tRole(currentUser.role) : dict.portal.switchRole}
                </span>
                <span className="md:hidden">{dict.portal.switchRole}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${roleMenuOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {roleMenuOpen && (
                <div
                  role="menu"
                  className="absolute end-0 top-full z-50 mt-2 w-[min(340px,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-border-subtle bg-surface p-2 shadow-floating"
                >
                  <div className="border-b border-border-subtle px-3 py-2">
                    <p className="text-xs font-extrabold text-ink">
                      {isAr
                        ? 'مبدّل البوابات التفاعلي (RBAC)'
                        : 'Interactive Portal Role Switcher (RBAC)'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      {isAr
                        ? 'جرّب الصلاحيات الفعلية لكل بوابة من البوابات الخمس فوراً.'
                        : 'Test real enforced permissions across all 5 REFORM portals.'}
                    </p>
                  </div>
                  <div className="mt-1.5 space-y-1">
                    {PORTAL_DEFINITIONS.map((def) => {
                      const active = currentUser?.role === def.role;
                      return (
                        <button
                          key={def.role}
                          type="button"
                          role="menuitem"
                          onClick={() => handleRoleSwitch(def.role)}
                          className={`flex w-full items-start justify-between gap-2 rounded-xl px-3 py-2 text-start transition-colors ${
                            active
                              ? 'bg-brand-soft text-ink ring-1 ring-brand-border'
                              : 'hover:bg-surface-subtle'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-ink">
                              {isAr ? def.titleAr : def.titleEn}
                            </p>
                            <p className="mt-0.5 line-clamp-1 text-[11px] text-ink-muted">
                              {isAr ? def.subtitleAr : def.subtitleEn}
                            </p>
                          </div>
                          {active && (
                            <Badge variant="amber" size="sm">
                              {isAr ? 'نشط' : 'Active'}
                            </Badge>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Compact Language Switcher */}
            <LanguageSwitcher compact />

            {/* Notifications Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setRoleMenuOpen(false);
                  setProfileOpen(false);
                }}
                aria-label={dict.portal.notifications}
                aria-expanded={notifOpen}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-surface text-ink-secondary transition-colors hover:border-border-strong hover:bg-surface-subtle hover:text-ink"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadNotificationsCount > 0 && (
                  <span className="tabular-nums absolute -end-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-extrabold text-white shadow-xs">
                    {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute end-0 top-full z-50 mt-2 w-[min(360px,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-floating">
                  <div className="flex items-center justify-between border-b border-border-subtle bg-canvas/70 px-4 py-3">
                    <span className="text-xs font-extrabold text-ink">
                      {dict.portal.notifications} ({unreadNotificationsCount})
                    </span>
                    {unreadNotificationsCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          markAllNotificationsRead();
                          toast.info(dict.portal.markAllRead);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-deep hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        {dict.portal.markAllRead}
                      </button>
                    )}
                  </div>
                  <div className="portal-scroll max-h-80 divide-y divide-border-subtle overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-xs text-ink-muted">
                        {dict.portal.noNotifications}
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifOpen(false);
                            if (n.category === 'inbox' && hasCapability('inbox.view')) {
                              onSelectSection('inbox');
                            } else if (n.category === 'cms' && hasCapability('publishing.edit')) {
                              onSelectSection('publishing');
                            } else if (
                              n.category === 'programs' &&
                              hasCapability('programs.manage')
                            ) {
                              onSelectSection('programs');
                            }
                          }}
                          className={`flex w-full items-start gap-2.5 px-4 py-3 text-start transition-colors hover:bg-surface-subtle ${
                            !n.read ? 'bg-brand-tint/60' : ''
                          }`}
                        >
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                              !n.read ? 'bg-brand' : 'bg-border-strong'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-ink">
                              {isAr ? n.titleAr : n.titleEn}
                            </p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">
                              {isAr ? n.bodyAr : n.bodyEn}
                            </p>
                            <p className="tabular-nums mt-1 text-[10px] text-ink-muted">
                              {formatLocaleDate(n.createdAt, locale)}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            {currentUser && (
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((p) => !p);
                    setRoleMenuOpen(false);
                    setNotifOpen(false);
                  }}
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  className="inline-flex h-9 items-center gap-2 rounded-xl border border-border-subtle bg-surface px-2 text-xs font-bold text-ink transition-colors hover:border-border-strong hover:bg-surface-subtle"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-charcoal-brand text-[10px] font-extrabold text-amber-brand-light">
                    {currentUser.avatarInitials}
                  </span>
                  <span className="hidden max-w-[110px] truncate xl:inline">
                    {isAr ? currentUser.nameAr : currentUser.nameEn}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                </button>

                {profileOpen && (
                  <div
                    role="menu"
                    className="absolute end-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-border-subtle bg-surface p-2 shadow-floating"
                  >
                    <div className="border-b border-border-subtle px-3 py-2.5">
                      <p className="text-sm font-bold text-ink">
                        {isAr ? currentUser.nameAr : currentUser.nameEn}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        <bdi dir="ltr">{currentUser.email}</bdi>
                      </p>
                      <div className="mt-2">
                        <Badge variant="amber" dot>
                          {tRole(currentUser.role)}
                        </Badge>
                      </div>
                    </div>
                    <div className="mt-1.5 space-y-1">
                      <Link
                        to={localizePath('/')}
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-ink-secondary hover:bg-surface-subtle hover:text-ink"
                      >
                        <span>{dict.portal.publicSite}</span>
                        <ExternalLink className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50"
                      >
                        <span>{dict.portal.logout}</span>
                        <LogOut className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Storage Quota Warning Banner if triggered */}
        {storageWarning && (
          <div className="border-b border-brand-border bg-brand-soft px-4 py-2 text-xs font-semibold text-brand-text">
            {storageWarning}
          </div>
        )}

        {/* Independent Scroll Main Workspace */}
        <main
          id="portal-main-content"
          ref={mainScrollRef}
          className="portal-scroll flex-1 overflow-y-auto"
        >
          <div className="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 lg:px-8">
            <div className="rounded-[1.75rem]">{children}</div>
          </div>

          {/* Compact Footer with Live Persistence Status */}
          <footer className="mt-8 border-t border-border-subtle bg-surface/70 px-4 py-3.5 text-xs text-ink-muted lg:px-8">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
              <span>{dict.footer.rights}</span>
              <span className="inline-flex items-center gap-2 font-semibold text-olive-brand-deep">
                <span className="h-2 w-2 rounded-full bg-olive-brand" aria-hidden="true" />
                <span>
                  {isAr
                    ? 'حفظ محلي نشط (localStorage + مزامنة فورية بين التبويبات)'
                    : 'localStorage + Cross-Tab Live Sync Active'}
                </span>
                <span className="tabular-nums text-ink-muted">
                  • {formatLocaleDate(state.updatedAt, locale)}
                </span>
              </span>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
