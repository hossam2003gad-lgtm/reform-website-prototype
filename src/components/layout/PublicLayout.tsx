import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookMarked,
  BookOpen,
  Briefcase,
  Building2,
  ChevronDown,
  Compass,
  ExternalLink,
  FileCheck2,
  FileSpreadsheet,
  Globe,
  Handshake,
  Heart,
  HeartHandshake,
  Home,
  Landmark,
  Layers,
  LayoutGrid,
  LogOut,
  Mail,
  MapPin,
  Megaphone,
  Menu,
  MessageCircle,
  Newspaper,
  Phone,
  PlayCircle,
  Scale,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { ReformLogo, ReformRingWatermark } from '@/components/brand/ReformLogo';
import { ReformChatbotWidget } from '@/components/ai/ReformChatbotWidget';
import {
  CookieConsentManager,
  CookieSettingsTrigger,
} from '@/components/analytics/CookieConsentManager';
import { AccessibilityToolbar, Badge, Drawer, useToast } from '@/components/ui';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { GlobalSearchModal } from '@/components/layout/GlobalSearchModal';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { InlinePageEditorBar } from '@/components/portal/InlinePageEditorBar';
import { usePlatform } from '@/context/PlatformContext';
import { PORTAL_DEFINITIONS } from '@/data/seedData';
import { useI18n } from '@/i18n/I18nContext';
import { sanitizeExternalHref } from '@/lib/mediaSanitizer';
import { matchesSmartSearch } from '@/lib/smartSearch';
import { recordInteraction } from '@/lib/visitorAnalytics';
import type { NavMenuItem, PortalRole } from '@/types/cms';

export interface PublicLayoutProps {
  children?: React.ReactNode;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Home,
  Building2,
  Compass,
  Users,
  Handshake,
  FileCheck2,
  Layers,
  LayoutGrid,
  HeartHandshake,
  Landmark,
  Scale,
  Sparkles,
  BookOpen,
  BookMarked,
  Newspaper,
  PlayCircle,
  Megaphone,
  FileSpreadsheet,
  Briefcase,
  Heart,
  Mail,
  ShieldCheck,
  BarChart3,
  Globe,
};

function renderIcon(name: string | undefined, className = 'h-4 w-4') {
  const IconComp = (name && ICON_MAP[name]) || Compass;
  return <IconComp className={className} aria-hidden="true" />;
}

export function PublicLayout({ children }: PublicLayoutProps) {
  const { locale, dict, localizePath, tRole } = useI18n();
  const {
    siteSettings,
    navigation,
    currentUser,
    unreadNotificationsCount,
    knowledgeDocs,
    programs,
    publishedPosts,
    partners,
    opportunities,
    aiSettings,
    loginWithDemoRole,
    logout,
    subscribeNewsletter,
    searchSite,
  } = usePlatform();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [tickerDismissed, setTickerDismissed] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [megaOpen, setMegaOpen] = useState(false);
  const [megaQuery, setMegaQuery] = useState('');
  const [portalsOpen, setPortalsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileQuery, setMobileQuery] = useState('');
  const [mobileExpandedIds, setMobileExpandedIds] = useState<string[]>(['nav-programs']);
  const [newsletterEmail, setNewsletterEmail] = useState('');

  const headerRef = useRef<HTMLElement | null>(null);
  const megaInputRef = useRef<HTMLInputElement | null>(null);
  const hoverOpenTimerRef = useRef<number | null>(null);
  const hoverCloseTimerRef = useRef<number | null>(null);

  const clearHoverTimers = () => {
    if (hoverOpenTimerRef.current !== null) {
      window.clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  };

  // Close all floating menus on route change
  useEffect(() => {
    setOpenDropdownId(null);
    setMegaOpen(false);
    setMegaQuery('');
    setPortalsOpen(false);
    setMobileOpen(false);
    setMobileQuery('');
    clearHoverTimers();
  }, [location.pathname, location.search]);

  // Global keyboard shortcuts (Ctrl+K / Cmd+K for search, Escape to close popovers)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpenDropdownId(null);
        setMegaOpen(false);
        setPortalsOpen(false);
        setSearchOpen(true);
        return;
      }

      if (event.key === 'Escape') {
        setOpenDropdownId(null);
        setMegaOpen(false);
        setPortalsOpen(false);
      }
    };

    const onPointerDown = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setOpenDropdownId(null);
        setMegaOpen(false);
        setPortalsOpen(false);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
      clearHoverTimers();
    };
  }, []);

  // Focus Mega-Menu search input on open
  useEffect(() => {
    if (!megaOpen) return;
    const id = window.setTimeout(() => {
      megaInputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(id);
  }, [megaOpen]);

  // Track GlobalSearchModal queries via debounced input listener (preserves clean separation)
  useEffect(() => {
    if (!searchOpen) return;
    let debounceTimer: number | null = null;
    let lastRecorded = '';
    const handleInput = (event: Event) => {
      const target = event.target as HTMLInputElement | null;
      if (!target || target.id !== 'reform-global-search-input') return;
      const trimmed = target.value.trim();
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      if (trimmed.length < 2) return;
      debounceTimer = window.setTimeout(() => {
        if (trimmed && trimmed !== lastRecorded) {
          lastRecorded = trimmed;
          recordInteraction('search', trimmed);
        }
      }, 650);
    };
    document.addEventListener('input', handleInput, true);
    return () => {
      document.removeEventListener('input', handleInput, true);
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
    };
  }, [searchOpen]);

  // Track debounced mobile drawer & mega-menu filter queries
  useEffect(() => {
    const trimmed = mobileQuery.trim();
    if (trimmed.length < 2) return;
    const timer = window.setTimeout(() => {
      recordInteraction('search', trimmed);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [mobileQuery]);

  useEffect(() => {
    const trimmed = megaQuery.trim();
    if (trimmed.length < 2) return;
    const timer = window.setTimeout(() => {
      recordInteraction('search', trimmed);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [megaQuery]);

  const visibleHeaderItems = useMemo(
    () =>
      [...navigation.headerItems]
        .filter((item) => item.visible)
        .sort((a, b) => a.order - b.order),
    [navigation.headerItems],
  );

  const visibleMoreGroups = useMemo(
    () =>
      [...navigation.moreGroups]
        .filter((group) => group.visible)
        .sort((a, b) => a.order - b.order)
        .map((group) => ({
          ...group,
          items: [...group.items]
            .filter((item) => item.visible)
            .sort((a, b) => a.order - b.order),
        }))
        .filter((group) => group.items.length > 0),
    [navigation.moreGroups],
  );

  const filteredMoreGroups = useMemo(() => {
    const q = megaQuery.trim();
    if (!q) return visibleMoreGroups;
    return visibleMoreGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) =>
          matchesSmartSearch(
            q,
            item.labelAr,
            item.labelEn,
            item.descAr,
            item.descEn,
            group.titleAr,
            group.titleEn,
            item.path,
          ),
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [visibleMoreGroups, megaQuery]);

  const visibleFooterColumns = useMemo(
    () =>
      [...navigation.footerColumns]
        .filter((col) => col.visible)
        .sort((a, b) => a.order - b.order)
        .map((col) => ({
          ...col,
          links: [...col.links]
            .filter((link) => link.visible)
            .sort((a, b) => a.order - b.order),
        })),
    [navigation.footerColumns],
  );

  const mobileSearchResults = useMemo(() => {
    if (!mobileQuery.trim()) return [];
    return searchSite(mobileQuery, locale).slice(0, 8);
  }, [mobileQuery, searchSite, locale]);

  const handleDesktopEnter = (id: string) => {
    clearHoverTimers();
    hoverOpenTimerRef.current = window.setTimeout(() => {
      setMegaOpen(false);
      setPortalsOpen(false);
      setOpenDropdownId(id);
    }, 80);
  };

  const handleDesktopLeave = () => {
    clearHoverTimers();
    hoverCloseTimerRef.current = window.setTimeout(() => {
      setOpenDropdownId(null);
    }, 160);
  };

  const handleQuickPortalEntry = (role: PortalRole) => {
    const res = loginWithDemoRole(role);
    setPortalsOpen(false);
    setMobileOpen(false);
    if (res.ok) {
      const def = PORTAL_DEFINITIONS.find((p) => p.role === role);
      toast.success(
        locale === 'ar'
          ? `تم الدخول إلى ${def?.titleAr ?? tRole(role)}`
          : `Entered ${def?.titleEn ?? tRole(role)}`,
      );
      navigate(localizePath('/portal'));
    } else {
      toast.error(locale === 'ar' ? (res.errorAr ?? 'تعذر الدخول') : (res.errorEn ?? 'Sign-in failed'));
    }
  };

  const handleNewsletterSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const result = subscribeNewsletter(newsletterEmail);
    if (result.ok) {
      recordInteraction('form_submit', 'newsletter_subscribe');
      toast.success(dict.footer.newsletterSuccess);
      setNewsletterEmail('');
    } else {
      toast.error(
        locale === 'ar'
          ? (result.errorAr ?? 'يرجى إدخال بريد إلكتروني صالح.')
          : (result.errorEn ?? 'Please enter a valid email address.'),
      );
    }
  };

  const toggleMobileGroup = (id: string) => {
    setMobileExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const renderNavItemLink = (
    item: NavMenuItem,
    className: string,
    content: React.ReactNode,
    onClickExtra?: () => void,
  ) => {
    if (item.external) {
      const safeHref = sanitizeExternalHref(item.path);
      if (!safeHref) return null;
      return (
        <a
          key={item.id}
          href={safeHref}
          target={item.openInNewTab !== false ? '_blank' : undefined}
          rel="noopener noreferrer"
          onClick={onClickExtra}
          className={className}
        >
          {content}
        </a>
      );
    }
    return (
      <Link
        key={item.id}
        to={localizePath(item.path)}
        onClick={onClickExtra}
        className={className}
      >
        {content}
      </Link>
    );
  };

  const ticker = siteSettings.ticker;
  const showTicker = ticker.enabled && !tickerDismissed && Boolean(ticker.messageAr || ticker.messageEn);

  const tickerToneClass =
    ticker.tone === 'urgent'
      ? 'bg-red-50 text-red-900 border-red-200'
      : ticker.tone === 'gold'
        ? 'bg-brand-soft text-brand-text border-brand-border'
        : 'bg-canvas-warm text-ink border-border-subtle';

  return (
    <div className="flex min-h-[100dvh] flex-col overflow-x-clip bg-canvas text-ink">
      {/* Skip to main content */}
      <a href="#main-content" className="skip-link">
        {dict.nav.skipToContent}
      </a>

      {/* Optional CMS Announcements Ticker Bar */}
      {showTicker && (
        <div
          role="region"
          aria-label={locale === 'ar' ? 'إعلان مؤسسي' : 'Institutional announcement'}
          className={`border-b text-xs ${tickerToneClass}`}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex h-2 w-2 shrink-0 rounded-full bg-brand" aria-hidden="true" />
              <p className="font-medium leading-snug">
                {locale === 'ar' ? ticker.messageAr : ticker.messageEn}
              </p>
              {ticker.ctaPath && (ticker.ctaLabelAr || ticker.ctaLabelEn) && (
                <Link
                  to={localizePath(ticker.ctaPath)}
                  className="inline-flex items-center gap-1 font-bold text-brand-text underline decoration-brand-border underline-offset-4 hover:text-brand-deep"
                >
                  <span>{locale === 'ar' ? ticker.ctaLabelAr : ticker.ctaLabelEn}</span>
                  <ArrowRight className="rtl-flip h-3 w-3" aria-hidden="true" />
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={() => setTickerDismissed(true)}
              aria-label={dict.labels.close}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-current/70 transition-colors hover:bg-black/5 hover:text-current"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Sticky Minimalist Institutional Header */}
      <header
        ref={headerRef}
        className="sticky top-0 z-40 border-b border-border-subtle bg-surface/95 pt-[env(safe-area-inset-top)] backdrop-blur-md"
      >
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:min-h-[72px] sm:px-6 lg:px-8">
          {/* Brand Lockup */}
          <Link
            to={localizePath('/')}
            className="flex min-w-0 shrink-0 items-center rounded-xl py-1 focus-visible:outline-none"
            aria-label={locale === 'ar' ? siteSettings.nameAr : siteSettings.nameEn}
          >
            <span className="2xl:hidden">
              <ReformLogo variant="compact" locale={locale} size="sm" />
            </span>
            <span className="hidden 2xl:inline-flex">
              <ReformLogo variant="compact" locale={locale} size="sm" showSubtitle />
            </span>
          </Link>

          {/* Desktop CMS-Driven Navigation + Mega-Menu */}
          <nav
            aria-label={locale === 'ar' ? 'القائمة الرئيسية' : 'Primary navigation'}
            className="hidden items-center gap-0.5 lg:flex xl:gap-1"
          >
            {visibleHeaderItems.map((item) => {
              const visibleChildren = (item.children ?? [])
                .filter((child) => child.visible)
                .sort((a, b) => a.order - b.order);
              const hasDropdown = visibleChildren.length > 0;
              const isOpen = openDropdownId === item.id;

              if (!hasDropdown) {
                return (
                  <NavLink
                    key={item.id}
                    to={localizePath(item.path)}
                    end={item.path === '/'}
                      className={({ isActive }) =>
                        `inline-flex h-10 shrink-0 whitespace-nowrap items-center rounded-full px-3 text-[13px] font-semibold transition-colors xl:text-sm ${
                          isActive
                            ? 'bg-brand-soft text-brand-text'
                            : 'text-ink-secondary hover:bg-canvas hover:text-ink'
                        }`
                      }
                  >
                    {locale === 'ar' ? item.labelAr : item.labelEn}
                  </NavLink>
                );
              }

              return (
                <div
                  key={item.id}
                  className="relative"
                  onMouseEnter={() => handleDesktopEnter(item.id)}
                  onMouseLeave={handleDesktopLeave}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-haspopup="menu"
                    onClick={() => {
                      clearHoverTimers();
                      setMegaOpen(false);
                      setPortalsOpen(false);
                      setOpenDropdownId((prev) => (prev === item.id ? null : item.id));
                    }}
                    className={`inline-flex h-10 shrink-0 whitespace-nowrap items-center gap-1 rounded-full px-3 text-[13px] font-semibold transition-colors xl:text-sm ${
                      isOpen
                        ? 'bg-brand-soft text-brand-text'
                        : 'text-ink-secondary hover:bg-canvas hover:text-ink'
                    }`}
                  >
                    <span>{locale === 'ar' ? item.labelAr : item.labelEn}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-brand-deep' : 'text-ink-muted'
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {isOpen && (
                    <div
                      role="menu"
                      onMouseEnter={clearHoverTimers}
                      onMouseLeave={handleDesktopLeave}
                      className={`absolute start-0 top-full z-50 mt-2.5 overflow-hidden rounded-[1.75rem] border border-border-subtle bg-surface p-3 shadow-floating ${
                        visibleChildren.length >= 4
                          ? 'w-[min(540px,calc(100vw-2rem))]'
                          : 'w-80'
                      }`}
                    >
                      <div
                        className={`grid gap-1.5 ${
                          visibleChildren.length >= 4 ? 'sm:grid-cols-2' : 'grid-cols-1'
                        }`}
                      >
                        {visibleChildren.map((child) =>
                          renderNavItemLink(
                            child,
                            'group flex items-start gap-3 rounded-2xl p-2.5 text-start transition-colors hover:bg-brand-tint',
                            <>
                              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-brand-deep transition-colors group-hover:border-brand-border group-hover:bg-brand-soft">
                                {renderIcon(child.icon, 'h-4 w-4')}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex items-center gap-1.5 text-sm font-bold text-ink group-hover:text-brand-text">
                                  <span className="truncate">
                                    {locale === 'ar' ? child.labelAr : child.labelEn}
                                  </span>
                                  {(child.badgeAr || child.badgeEn) && (
                                    <Badge variant="amber" size="sm">
                                      {locale === 'ar' ? child.badgeAr : child.badgeEn}
                                    </Badge>
                                  )}
                                  {child.external && (
                                    <ExternalLink className="rtl-flip h-3 w-3 shrink-0 text-ink-muted" aria-hidden="true" />
                                  )}
                                </span>
                                {(child.descAr || child.descEn) && (
                                  <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-ink-muted">
                                    {locale === 'ar' ? child.descAr : child.descEn}
                                  </span>
                                )}
                              </span>
                            </>,
                            () => setOpenDropdownId(null),
                          ),
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Explore / More Searchable Command Mega-Menu */}
            {visibleMoreGroups.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={megaOpen}
                  aria-haspopup="dialog"
                  onClick={() => {
                    clearHoverTimers();
                    setOpenDropdownId(null);
                    setPortalsOpen(false);
                    setMegaOpen((prev) => !prev);
                  }}
                  className={`inline-flex h-10 shrink-0 whitespace-nowrap items-center gap-1 rounded-full px-3 text-[13px] font-semibold transition-colors xl:text-sm ${
                    megaOpen
                      ? 'bg-charcoal-brand text-white'
                      : 'text-ink-secondary hover:bg-canvas hover:text-ink'
                  }`}
                >
                  <span>{dict.nav.explore}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      megaOpen ? 'rotate-180 text-brand-emblem' : 'text-ink-muted'
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {megaOpen && (
                  <div
                    role="dialog"
                    aria-label={dict.nav.explore}
                    className="absolute end-0 top-full z-50 mt-3 w-[min(760px,calc(100vw-2rem))] overflow-hidden rounded-3xl border border-border-subtle bg-surface shadow-floating"
                  >
                    <div className="border-b border-border-subtle bg-canvas/70 p-4">
                      <div className="flex items-center gap-2.5">
                        <div className="relative flex-1">
                          <label htmlFor="mega-menu-search" className="sr-only">
                            {dict.nav.search}
                          </label>
                          <Search
                            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-deep"
                            aria-hidden="true"
                          />
                          <input
                            id="mega-menu-search"
                            ref={megaInputRef}
                            type="search"
                            value={megaQuery}
                            onChange={(e) => setMegaQuery(e.target.value)}
                            placeholder={
                              locale === 'ar'
                                ? 'تصفية سريعة للأقسام والصفحات...'
                                : 'Quickly filter sections and pages...'
                            }
                            className="h-10 w-full rounded-full border border-border-subtle bg-surface ps-9 pe-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setMegaOpen(false);
                            setSearchOpen(true);
                          }}
                          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-4 text-xs font-bold text-brand-text transition-colors hover:bg-brand hover:text-white"
                        >
                          <Search className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{locale === 'ar' ? 'بحث شامل (Ctrl+K)' : 'Full Search (Ctrl+K)'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="portal-scroll max-h-[65dvh] overflow-y-auto p-5">
                      {filteredMoreGroups.length === 0 ? (
                        <div className="py-8 text-center">
                          <p className="text-sm font-semibold text-ink">{dict.labels.searchEmpty}</p>
                          <button
                            type="button"
                            onClick={() => {
                              setMegaOpen(false);
                              setSearchOpen(true);
                            }}
                            className="mt-2 text-xs font-bold text-brand-text underline underline-offset-4"
                          >
                            {locale === 'ar' ? 'ابحث في كامل محتوى الموقع' : 'Search entire website instead'}
                          </button>
                        </div>
                      ) : (
                        <div className="grid gap-6 sm:grid-cols-3">
                          {filteredMoreGroups.map((group) => (
                            <div key={group.id}>
                              <p className="reform-accent-bar mb-3 text-xs font-bold uppercase text-ink-muted rtl:tracking-normal">
                                {locale === 'ar' ? group.titleAr : group.titleEn}
                              </p>
                              <ul className="space-y-1">
                                {group.items.map((item) => (
                                  <li key={item.id}>
                                    {renderNavItemLink(
                                      item,
                                      'flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-semibold text-ink-secondary transition-colors hover:bg-brand-tint hover:text-brand-text',
                                      <>
                                        <span className="text-brand-deep">
                                          {renderIcon(item.icon, 'h-4 w-4')}
                                        </span>
                                        <span className="truncate">
                                          {locale === 'ar' ? item.labelAr : item.labelEn}
                                        </span>
                                      </>,
                                      () => setMegaOpen(false),
                                    )}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* End Utility & Portals Gateway Controls */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={dict.nav.search}
              title={dict.hero.ctaSearch}
              className="inline-flex h-10 shrink-0 whitespace-nowrap items-center justify-center gap-2 rounded-full border border-border-subtle bg-surface px-3 text-ink-secondary transition-colors hover:border-brand-border hover:bg-brand-tint hover:text-brand-text 2xl:px-3.5"
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden text-xs font-medium 2xl:inline">
                {locale === 'ar' ? 'بحث' : 'Search'}
              </span>
              <kbd className="hidden whitespace-nowrap rounded-md border border-border-subtle bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink-muted 2xl:inline">
                Ctrl K
              </kbd>
            </button>

            <div className="hidden sm:block">
              <AccessibilityToolbar variant="popover" />
            </div>

            <div className="hidden sm:block">
              <LanguageSwitcher compact />
            </div>

            {/* Portals Gateway Dropdown CTA (hidden on <sm mobile where it lives in Mobile Drawer) */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                aria-expanded={portalsOpen}
                aria-haspopup="menu"
                onClick={() => {
                  clearHoverTimers();
                  setOpenDropdownId(null);
                  setMegaOpen(false);
                  setPortalsOpen((prev) => !prev);
                }}
                className="inline-flex h-10 shrink-0 whitespace-nowrap items-center gap-2 rounded-full border border-charcoal-brand bg-charcoal-brand px-3.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-charcoal-brand-mid sm:px-4 sm:text-sm"
              >
                <span
                  className="h-2 w-2 rounded-full bg-brand-emblem"
                  aria-hidden="true"
                />
                <span className="max-w-[110px] truncate">
                  {currentUser
                    ? locale === 'ar'
                      ? currentUser.nameAr.split(' ')[0]
                      : currentUser.nameEn.split(' ')[0]
                    : dict.nav.portals}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-brand-emblem transition-transform duration-200 ${
                    portalsOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {portalsOpen && (
                <div
                  role="menu"
                  className="absolute end-0 top-full z-50 mt-2.5 w-[min(372px,calc(100vw-1.5rem))] overflow-hidden rounded-[1.75rem] border border-border-subtle bg-surface shadow-floating"
                >
                  {currentUser && (
                    <div className="border-b border-border-subtle bg-brand-tint/80 px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink">
                            {locale === 'ar' ? currentUser.nameAr : currentUser.nameEn}
                          </p>
                          <p className="truncate text-xs text-ink-muted">
                            {tRole(currentUser.role)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <Link
                            to={localizePath('/portal')}
                            onClick={() => setPortalsOpen(false)}
                            className="rounded-lg bg-charcoal-brand px-2.5 py-1.5 text-xs font-bold text-white hover:bg-charcoal-brand-mid"
                          >
                            {locale === 'ar' ? 'لوحتي' : 'Dashboard'}
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              logout();
                              setPortalsOpen(false);
                              toast.info(
                                locale === 'ar' ? 'تم تسجيل الخروج بنجاح.' : 'Signed out cleanly.',
                              );
                            }}
                            aria-label={dict.portal.logout}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-muted hover:text-red-700"
                          >
                            <LogOut className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="px-4 pt-3 pb-2">
                    <p className="text-[11px] font-bold uppercase text-ink-muted rtl:tracking-normal">
                      {locale === 'ar'
                        ? 'دخول مباشر لبوابات ريفورم المؤسسية (5 بوابات)'
                        : 'REFORM Institutional Portals (5 Workspaces)'}
                    </p>
                  </div>

                  <div className="portal-scroll max-h-[55dvh] space-y-1 overflow-y-auto px-2 pb-2">
                    {PORTAL_DEFINITIONS.map((portal) => {
                      const isCurrent = currentUser?.role === portal.role;
                      return (
                        <button
                          key={portal.role}
                          type="button"
                          role="menuitem"
                          onClick={() => handleQuickPortalEntry(portal.role)}
                          className={`flex w-full items-start gap-3 rounded-xl p-2.5 text-start transition-colors ${
                            isCurrent
                              ? 'border border-brand-border bg-brand-tint'
                              : 'border border-transparent hover:bg-canvas'
                          }`}
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-border bg-brand-soft text-brand-deep">
                            {renderIcon(portal.icon, 'h-4 w-4')}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="truncate text-xs font-bold text-ink">
                                {locale === 'ar' ? portal.titleAr : portal.titleEn}
                              </span>
                              {isCurrent && (
                                <Badge variant="amber" size="sm">
                                  {locale === 'ar' ? 'نشط' : 'Active'}
                                </Badge>
                              )}
                            </span>
                            <span className="mt-0.5 line-clamp-1 block text-[11px] text-ink-muted">
                              {locale === 'ar' ? portal.subtitleAr : portal.subtitleEn}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="border-t border-border-subtle bg-canvas/70 px-3 py-2.5">
                    <Link
                      to={localizePath('/portals')}
                      onClick={() => setPortalsOpen(false)}
                      className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-bold text-brand-text transition-colors hover:bg-brand-soft"
                    >
                      <span>
                        {locale === 'ar'
                          ? 'فتح صفحة بوابات النظام وتسجيل الدخول'
                          : 'Open Full Portals Gateway & Sign In'}
                      </span>
                      <ArrowRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={dict.nav.openMenu}
              aria-expanded={mobileOpen}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-surface text-ink transition-colors hover:border-border-strong hover:bg-canvas lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Accordion Navigation Drawer */}
      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        side="end"
        closeLabel={dict.nav.closeMenu}
        header={
          <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-5 py-3.5">
            <Link to={localizePath('/')} onClick={() => setMobileOpen(false)}>
              <ReformLogo variant="compact" locale={locale} size="sm" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label={dict.nav.closeMenu}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border-subtle text-ink hover:bg-canvas"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        }
        footer={
          <Link
            to={localizePath(currentUser ? '/portal' : '/portals')}
            onClick={() => setMobileOpen(false)}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-charcoal-brand px-4 text-sm font-bold text-white transition-colors hover:bg-charcoal-brand-mid"
          >
            <ShieldCheck className="h-4 w-4 text-brand-emblem" aria-hidden="true" />
            <span>
              {currentUser
                ? locale === 'ar'
                  ? 'الذهاب إلى بوابتي'
                  : 'Open My Portal'
                : dict.sections.portalsBannerBtn}
            </span>
          </Link>
        }
      >
        <div className="space-y-5 p-5">
          {/* Mobile Smart Search (16px to prevent iOS Safari zoom) */}
          <div className="relative">
            <label htmlFor="mobile-drawer-search" className="sr-only">
              {dict.nav.search}
            </label>
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-deep"
              aria-hidden="true"
            />
            <input
              id="mobile-drawer-search"
              type="search"
              value={mobileQuery}
              onChange={(e) => setMobileQuery(e.target.value)}
              placeholder={dict.labels.searchPlaceholder}
              className="h-11 w-full rounded-xl border border-border-strong bg-canvas ps-10 pe-3 text-base text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
            />
          </div>

          {/* Live Mobile Search Results */}
          {mobileQuery.trim() ? (
            <div className="space-y-1.5">
              {mobileSearchResults.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border-strong p-4 text-center text-xs text-ink-muted">
                  {dict.labels.searchEmpty}
                </p>
              ) : (
                mobileSearchResults.map((res) => (
                  <Link
                    key={`${res.type}-${res.id}`}
                    to={localizePath(res.path)}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface px-3.5 py-3 text-sm font-semibold text-ink hover:border-brand-border hover:bg-brand-tint"
                  >
                    <span className="truncate">{locale === 'ar' ? res.titleAr : res.titleEn}</span>
                    <Badge variant="amber" size="sm">
                      {locale === 'ar' ? res.badgeAr : res.badgeEn}
                    </Badge>
                  </Link>
                ))
              )}
            </div>
          ) : (
            <>
              {/* 2x2 Quick Links Grid */}
              <div className="grid grid-cols-2 gap-2">
                {[
                  { path: '/', label: dict.nav.home, icon: Home },
                  { path: '/programs', label: dict.nav.programs, icon: Layers },
                  { path: '/publications', label: dict.nav.publications, icon: BookOpen },
                  { path: '/contact', label: dict.nav.contact, icon: Mail },
                ].map((quick) => {
                  const Icon = quick.icon;
                  return (
                    <Link
                      key={quick.path}
                      to={localizePath(quick.path)}
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-[46px] items-center gap-2 rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-xs font-bold text-ink transition-colors hover:border-brand-border hover:bg-brand-tint"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-brand-deep" aria-hidden="true" />
                      <span className="truncate">{quick.label}</span>
                    </Link>
                  );
                })}
              </div>

              {/* Collapsible Accordion Navigation Groups */}
              <div className="space-y-2">
                {visibleHeaderItems.map((item) => {
                  const visibleChildren = (item.children ?? [])
                    .filter((c) => c.visible)
                    .sort((a, b) => a.order - b.order);

                  if (visibleChildren.length === 0) {
                    return (
                      <Link
                        key={item.id}
                        to={localizePath(item.path)}
                        onClick={() => setMobileOpen(false)}
                        className="flex min-h-[44px] items-center justify-between rounded-xl border border-border-subtle bg-surface px-3.5 text-sm font-bold text-ink hover:bg-canvas"
                      >
                        <span>{locale === 'ar' ? item.labelAr : item.labelEn}</span>
                        <ArrowRight className="rtl-flip h-4 w-4 text-ink-muted" aria-hidden="true" />
                      </Link>
                    );
                  }

                  const expanded = mobileExpandedIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className="overflow-hidden rounded-xl border border-border-subtle bg-surface"
                    >
                      <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => toggleMobileGroup(item.id)}
                        className="flex min-h-[46px] w-full items-center justify-between px-3.5 text-start text-sm font-bold text-ink hover:bg-canvas"
                      >
                        <span>{locale === 'ar' ? item.labelAr : item.labelEn}</span>
                        <ChevronDown
                          className={`h-4 w-4 text-ink-muted transition-transform ${
                            expanded ? 'rotate-180 text-brand-deep' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                      {expanded && (
                        <div className="space-y-1 border-t border-border-subtle bg-canvas/50 p-2">
                          {visibleChildren.map((child) =>
                            renderNavItemLink(
                              child,
                              'flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-surface hover:text-brand-text',
                              <>
                                <span className="text-brand-deep">
                                  {renderIcon(child.icon, 'h-4 w-4')}
                                </span>
                                <span className="truncate">
                                  {locale === 'ar' ? child.labelAr : child.labelEn}
                                </span>
                              </>,
                              () => setMobileOpen(false),
                            ),
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Portals Gateway Quick Cards */}
              <div className="space-y-2">
                <p className="reform-accent-bar text-xs font-bold text-ink-muted">
                  {locale === 'ar' ? 'بوابات ريفورم المؤسسية' : 'REFORM Portals Gateway'}
                </p>
                <div className="grid gap-1.5">
                  {PORTAL_DEFINITIONS.map((portal) => (
                    <button
                      key={portal.role}
                      type="button"
                      onClick={() => handleQuickPortalEntry(portal.role)}
                      className="flex min-h-[46px] items-center gap-3 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-start transition-colors hover:border-brand-border hover:bg-brand-tint"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-deep">
                        {renderIcon(portal.icon, 'h-4 w-4')}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-bold text-ink">
                          {locale === 'ar' ? portal.titleAr : portal.titleEn}
                        </span>
                        <span className="block truncate text-[11px] text-ink-muted">
                          {locale === 'ar' ? portal.badgeAr : portal.badgeEn}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Language Switcher & Accessibility Controls */}
          <div className="space-y-3 border-t border-border-subtle pt-4">
            <LanguageSwitcher />
            <AccessibilityToolbar variant="inline" />
          </div>
        </div>
      </Drawer>

      {/* Main Content Outlet */}
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        {children ?? <Outlet />}
      </main>

      {/* Minimalist Institutional Footer */}
      <footer className="has-mobile-bottom-nav relative overflow-hidden border-t border-border-subtle bg-canvas-warm/75">
        <div
          className="h-[3px] w-full bg-gradient-to-r from-brand-emblem via-brand to-brand-border"
          aria-hidden="true"
        />
        <ReformRingWatermark
          size={360}
          opacity={0.055}
          className="pointer-events-none absolute -bottom-24 end-0"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          {/* Top Brand + Newsletter Strip */}
          <div className="grid gap-8 border-b border-border-subtle pb-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <ReformLogo variant="full" locale={locale} size="md" />
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-secondary">
                {locale === 'ar' ? siteSettings.taglineAr : siteSettings.taglineEn} —{' '}
                {locale === 'ar' ? siteSettings.legalStatusAr : siteSettings.legalStatusEn}.
              </p>
            </div>

            <div className="rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-organic lg:col-span-5 sm:p-6">
              <h2 className="text-sm font-bold text-ink">{dict.footer.newsletterTitle}</h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                {dict.footer.newsletterSubtitle}
              </p>
              <form onSubmit={handleNewsletterSubmit} className="mt-3.5 flex gap-2">
                <label htmlFor="footer-newsletter-email" className="sr-only">
                  {dict.auth.email}
                </label>
                <input
                  id="footer-newsletter-email"
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder={dict.footer.newsletterPlaceholder}
                  className="h-11 min-w-0 flex-1 rounded-full border border-border-strong bg-canvas px-4 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-charcoal-brand px-4.5 text-xs font-bold text-white transition-colors hover:bg-brand"
                >
                  <Send className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                  <span>{dict.footer.newsletterBtn}</span>
                </button>
              </form>
            </div>
          </div>

          {/* Main Footer Grid: Offices + 4 CMS-Driven Columns */}
          <div className="grid gap-8 py-10 md:grid-cols-2 lg:grid-cols-12">
            {/* Verified Offices & Contacts */}
            <div className="space-y-4 lg:col-span-4">
              <h3 className="reform-accent-bar text-sm font-bold text-ink">
                {dict.footer.connectHeading}
              </h3>

              <div className="space-y-3 text-xs leading-relaxed text-ink-secondary">
                {siteSettings.offices.map((office) => (
                  <div key={office.id} className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" aria-hidden="true" />
                    <div>
                      <p className="font-bold text-ink">
                        {locale === 'ar' ? office.nameAr : office.nameEn}
                      </p>
                      <p className="text-ink-muted">
                        {locale === 'ar' ? office.addressAr : office.addressEn}
                      </p>
                    </div>
                  </div>
                ))}

                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center gap-2.5">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-brand-deep" aria-hidden="true" />
                    <span>
                      {locale === 'ar' ? 'هاتف:' : 'Tel:'}{' '}
                      <a
                        href={`tel:${siteSettings.phone.replace(/\s+/g, '')}`}
                        className="font-semibold text-ink hover:text-brand-text"
                      >
                        <bdi dir="ltr">{siteSettings.phone}</bdi>
                      </a>
                      {' • '}
                      {locale === 'ar' ? 'تليفاكس:' : 'Telefax:'}{' '}
                      <bdi dir="ltr">{siteSettings.telefax}</bdi>
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <MessageCircle className="h-3.5 w-3.5 shrink-0 text-brand-deep" aria-hidden="true" />
                    <span>
                      {locale === 'ar' ? 'واتساب:' : 'WhatsApp:'}{' '}
                      <a
                        href={sanitizeExternalHref(siteSettings.whatsappUrl) ?? '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-ink hover:text-brand-text"
                      >
                        <bdi dir="ltr">{siteSettings.whatsapp}</bdi>
                      </a>
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-brand-deep" aria-hidden="true" />
                    <a
                      href={`mailto:${siteSettings.email}`}
                      className="font-semibold text-ink hover:text-brand-text"
                    >
                      <bdi dir="ltr">{siteSettings.email}</bdi>
                    </a>
                  </div>
                </div>
              </div>

              {/* Verified Social Channel Buttons */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {siteSettings.socialAccounts.map((acc) => {
                  const safeUrl = sanitizeExternalHref(acc.url);
                  if (!safeUrl) return null;
                  return (
                    <a
                      key={acc.platform}
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={locale === 'ar' ? acc.labelAr : acc.labelEn}
                      title={`${locale === 'ar' ? acc.labelAr : acc.labelEn} (${acc.handle})`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-border-subtle bg-surface px-2.5 text-[11px] font-semibold text-ink-secondary transition-colors hover:border-brand-border hover:bg-brand-soft hover:text-brand-text"
                    >
                      <span>{locale === 'ar' ? acc.labelAr : acc.labelEn}</span>
                      <ExternalLink className="rtl-flip h-3 w-3 opacity-60" aria-hidden="true" />
                    </a>
                  );
                })}
              </div>
            </div>

            {/* 4 CMS-Driven Footer Link Columns */}
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:col-span-8">
              {visibleFooterColumns.slice(0, 4).map((col) => (
                <div key={col.id}>
                  <h3 className="mb-3.5 text-sm font-bold text-ink">
                    {locale === 'ar' ? col.titleAr : col.titleEn}
                  </h3>
                  <ul className="space-y-2.5">
                    {col.links.map((link) => (
                      <li key={link.id}>
                        {renderNavItemLink(
                          link,
                          'inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary transition-colors hover:text-brand-text',
                          <>
                            <span>{locale === 'ar' ? link.labelAr : link.labelEn}</span>
                            {link.external && (
                              <ExternalLink className="rtl-flip h-3 w-3 opacity-60" aria-hidden="true" />
                            )}
                          </>,
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Copyright & Transparency Bar */}
          <div className="flex flex-col items-start justify-between gap-3 border-t border-border-subtle pt-6 text-xs text-ink-muted sm:flex-row sm:items-center">
            <p>{dict.footer.rights}</p>
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <Link
                to={localizePath('/track')}
                className="font-semibold text-ink-secondary hover:text-brand-text"
              >
                {locale === 'ar' ? 'تتبع حالة طلب' : 'Track Application'}
              </Link>
              <Link
                to={localizePath('/about#governance')}
                className="font-semibold text-ink-secondary hover:text-brand-text"
              >
                {dict.footer.privacy}
              </Link>
              <Link
                to={localizePath('/portals')}
                className="font-semibold text-ink-secondary hover:text-brand-text"
              >
                {dict.nav.portals}
              </Link>
              <CookieSettingsTrigger className="border-border-subtle bg-surface text-ink-secondary hover:border-brand-border hover:bg-brand-soft hover:text-brand-text" />
            </div>
          </div>
        </div>
      </footer>

      {/* Staff Direct Visual Edit Mode Floating Bar (Capability-Gated) */}
      <InlinePageEditorBar />

      {/* Dedicated Mobile Native-App Floating Bottom Bar */}
      <MobileBottomNav
        onOpenSearch={() => setSearchOpen(true)}
        onOpenMenu={() => setMobileOpen(true)}
        unreadCount={currentUser ? unreadNotificationsCount : 0}
      />

      {/* High-Precision Visitor Analytics & Cookie Consent Manager */}
      <CookieConsentManager />

      {/* Grounded Bilingual AI Assistant Widget */}
      {aiSettings.enabled !== false && (
        <ReformChatbotWidget
          knowledgeDocs={knowledgeDocs}
          programs={programs}
          posts={publishedPosts}
          partners={partners}
          opportunities={opportunities}
          siteSettings={siteSettings}
          aiSettings={aiSettings}
          onNavigate={(path) => navigate(localizePath(path))}
        />
      )}

      {/* Global Search Command Modal */}
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
