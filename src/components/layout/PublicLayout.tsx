import React, { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Search, ShieldCheck, X, UserCheck } from 'lucide-react';
import { useI18n } from '@/i18n';
import { usePlatform } from '@/context/PlatformContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { GlobalSearchModal } from './GlobalSearchModal';

export function ReformLogo() {
  return (
    <svg width="36" height="36" viewBox="0 0 48 48" fill="none" aria-hidden="true" className="shrink-0">
      <circle cx="24" cy="24" r="19" stroke="#E89B14" strokeWidth="3.5" strokeDasharray="96 18" />
      <circle cx="25.5" cy="24" r="13.5" stroke="#B46908" strokeWidth="2.2" opacity="0.65" />
    </svg>
  );
}

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { dict } = useI18n();
  const { currentUser } = usePlatform();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const navItems = [
    { to: '/', label: dict.nav.home },
    { to: '/about', label: dict.nav.about },
    { to: '/programs', label: dict.nav.programs },
    { to: '/publications', label: dict.nav.publications },
    { to: '/media', label: dict.nav.media },
    { to: '/contact', label: dict.nav.contact },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Prototype Compliance Banner */}
      <div className="bg-navy-brand-deep text-amber-200 px-4 py-1.5 text-center text-[11.5px] font-semibold">
        {dict.banner}
      </div>

      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-40 border-b border-border-subtle bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <ReformLogo />
            <div className="leading-tight">
              <div className="text-base font-black tracking-tight text-navy-brand">{dict.brandName}</div>
              <div className="hidden sm:block text-[10.5px] font-semibold text-ink-muted max-w-[230px] truncate">
                {dict.brandSub}
              </div>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2 text-xs font-bold transition ${
                    isActive
                      ? 'bg-amber-brand-soft text-amber-brand-deep'
                      : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={dict.nav.search}
              data-testid="open-search"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-2.5 text-xs font-semibold text-ink-secondary hover:border-amber-brand hover:text-ink cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-amber-brand-deep" />
              <span className="hidden md:inline">{dict.nav.search}</span>
            </button>

            <LanguageSwitcher />

            <Link
              to={currentUser ? '/portal' : '/login'}
              data-testid="header-portal-cta"
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-xl bg-navy-brand px-3.5 text-xs font-bold text-white shadow-soft transition hover:bg-navy-brand-mid"
            >
              {currentUser ? <UserCheck className="h-3.5 w-3.5 text-amber-300" /> : <ShieldCheck className="h-3.5 w-3.5 text-amber-300" />}
              <span>{currentUser ? dict.nav.portal : dict.nav.login}</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((p) => !p)}
              aria-label="Menu"
              className="lg:hidden rounded-xl border border-border-subtle p-2 text-ink cursor-pointer"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-border-subtle bg-surface px-4 py-3 space-y-1.5">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block rounded-xl px-3 py-2 text-sm font-bold ${
                    isActive ? 'bg-amber-brand-soft text-amber-brand-deep' : 'text-ink-secondary'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to={currentUser ? '/portal' : '/login'}
              onClick={() => setMobileOpen(false)}
              className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-navy-brand px-4 py-2.5 text-sm font-bold text-white"
            >
              <ShieldCheck className="h-4 w-4 text-amber-300" />
              <span>{currentUser ? dict.nav.portal : dict.nav.login}</span>
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border-subtle bg-navy-brand-deep text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              <ReformLogo />
              <div>
                <div className="text-sm font-extrabold text-white">{dict.brandName} — {dict.brandSub}</div>
                <div className="mt-0.5 text-xs text-slate-400">{dict.footer.address}</div>
              </div>
            </div>
            <div className="text-xs text-amber-300 font-semibold">{dict.footer.rfqNote}</div>
          </div>
          <div className="mt-6 border-t border-white/10 pt-4 text-xs text-slate-400">
            {dict.footer.rights}
          </div>
        </div>
      </footer>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
