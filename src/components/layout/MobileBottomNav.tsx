import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Compass, Home, LayoutGrid, Newspaper, Search } from 'lucide-react';
import { stripLocalePrefix } from '@/i18n/config';
import { useI18n } from '@/i18n/I18nContext';

export interface MobileBottomNavProps {
  onOpenSearch: () => void;
  onOpenMenu: () => void;
  unreadCount?: number;
}

function readReducedMotionAttr(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.getAttribute('data-motion') === 'reduced';
}

function useEffectiveReducedMotion(): boolean {
  const osReduced = useReducedMotion();
  const [attrReduced, setAttrReduced] = useState<boolean>(() => readReducedMotionAttr());

  useEffect(() => {
    if (typeof document === 'undefined') return;
    setAttrReduced(readReducedMotionAttr());
    const observer = new MutationObserver(() => {
      setAttrReduced(readReducedMotionAttr());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-motion'],
    });
    return () => observer.disconnect();
  }, []);

  return Boolean(osReduced) || attrReduced;
}

/**
 * Dedicated Mobile Native-App Floating Bottom Bar (`md:hidden`).
 * Frosted rounded pill anchored safely above iOS/Android gesture home indicators,
 * featuring 5 >= 48px touch targets (Home, Programs, News, Search, Menu/Portals)
 * with a golden morphing active indicator pill.
 */
export function MobileBottomNav({
  onOpenSearch,
  onOpenMenu,
  unreadCount = 0,
}: MobileBottomNavProps) {
  const { locale, dict, localizePath } = useI18n();
  const location = useLocation();
  const reducedMotion = useEffectiveReducedMotion();
  const isRtl = locale === 'ar';

  const cleanPath = stripLocalePrefix(location.pathname);

  const isHomeActive = cleanPath === '/' || cleanPath === '';
  const isProgramsActive = cleanPath.startsWith('/programs');
  const isNewsActive = cleanPath.startsWith('/news');

  const routeTabs = [
    {
      id: 'home',
      to: localizePath('/'),
      end: true,
      active: isHomeActive,
      label: isRtl ? 'الرئيسية' : 'Home',
      ariaLabel: dict.nav.home,
      icon: Home,
    },
    {
      id: 'programs',
      to: localizePath('/programs'),
      end: false,
      active: isProgramsActive,
      label: isRtl ? 'البرامج' : 'Programs',
      ariaLabel: dict.nav.programs,
      icon: Compass,
    },
    {
      id: 'news',
      to: localizePath('/news'),
      end: false,
      active: isNewsActive,
      label: isRtl ? 'الأخبار' : 'News',
      ariaLabel: dict.nav.news,
      icon: Newspaper,
    },
  ] as const;

  const badgeText = unreadCount > 9 ? '9+' : String(unreadCount);

  return (
    <nav
      dir={isRtl ? 'rtl' : 'ltr'}
      data-no-print="true"
      aria-label={isRtl ? 'التنقل السريع للجوال' : 'Mobile quick navigation'}
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 md:hidden"
    >
      <div className="mx-auto max-w-md rounded-3xl border border-border-subtle/90 bg-surface/95 p-1.5 shadow-floating ring-1 ring-white/70 backdrop-blur-xl">
        <div className="grid grid-cols-5 items-center gap-0.5">
          {routeTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.id}
                to={tab.to}
                end={tab.end}
                aria-label={tab.ariaLabel}
                aria-current={tab.active ? 'page' : undefined}
                className={`relative flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-semibold transition-colors duration-200 ${
                  tab.active
                    ? 'text-brand-text'
                    : 'text-ink-muted hover:text-ink active:scale-[0.97]'
                }`}
              >
                {tab.active &&
                  (reducedMotion ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-2xl border border-amber-brand-border/90 bg-amber-brand-soft"
                    />
                  ) : (
                    <motion.span
                      layoutId="reform-mobile-bottom-active-pill"
                      aria-hidden="true"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-2xl border border-amber-brand-border/90 bg-amber-brand-soft"
                    />
                  ))}

                <span className="relative z-10 flex items-center justify-center">
                  <Icon
                    className={`h-[19px] w-[19px] transition-transform duration-200 ${
                      tab.active ? 'scale-105 stroke-[2.3]' : 'stroke-[1.9]'
                    }`}
                    aria-hidden="true"
                  />
                </span>
                <span className="relative z-10 truncate leading-none">
                  {tab.label}
                </span>
                {tab.active && (
                  <span
                    aria-hidden="true"
                    className="relative z-10 mt-0.5 h-1 w-4 rounded-full bg-amber-brand-emblem"
                  />
                )}
              </NavLink>
            );
          })}

          {/* Search Tab */}
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={dict.nav.search}
            className="relative flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-semibold text-ink-muted transition-colors duration-200 hover:bg-surface-subtle hover:text-ink active:scale-[0.97]"
          >
            <Search className="h-[19px] w-[19px] stroke-[1.9]" aria-hidden="true" />
            <span className="truncate leading-none">
              {isRtl ? 'بحث' : 'Search'}
            </span>
          </button>

          {/* Menu / Portals Tab */}
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label={isRtl ? 'القائمة والبوابات' : 'Menu and Portals'}
            className="relative flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-semibold text-ink-muted transition-colors duration-200 hover:bg-surface-subtle hover:text-ink active:scale-[0.97]"
          >
            <span className="relative inline-flex items-center justify-center">
              <LayoutGrid className="h-[19px] w-[19px] stroke-[1.9]" aria-hidden="true" />
              {unreadCount > 0 && (
                <span
                  aria-label={
                    isRtl
                      ? `${unreadCount} تنبيهات غير مقروءة`
                      : `${unreadCount} unread notifications`
                  }
                  className="tabular-nums absolute -end-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-brand-emblem px-1 text-[10px] font-extrabold leading-none text-charcoal-brand-deep ring-2 ring-surface"
                >
                  {badgeText}
                </span>
              )}
            </span>
            <span className="truncate leading-none">
              {isRtl ? 'القائمة' : 'Menu'}
            </span>
          </button>
        </div>
      </div>
    </nav>
  );
}
