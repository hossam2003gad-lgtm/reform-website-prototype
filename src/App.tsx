import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { I18nProvider, isValidLocale, readInitialLocale } from '@/i18n';
import { PlatformProvider } from '@/context/PlatformContext';
import { ToastProvider } from '@/components/ui';
import { ScrollToTop } from '@/components/motion/ScrollToTop';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { HomePage } from '@/pages/public/HomePage';

// Code-split secondary public pages, auth gateway, and full institutional portal suite
const AboutPage = lazy(() =>
  import('@/pages/public/AboutPage').then((m) => ({ default: m.AboutPage })),
);
const ProgramsPage = lazy(() =>
  import('@/pages/public/ProgramsPage').then((m) => ({ default: m.ProgramsPage })),
);
const ProgramDetailPage = lazy(() =>
  import('@/pages/public/ProgramDetailPage').then((m) => ({ default: m.ProgramDetailPage })),
);
const NewsPage = lazy(() =>
  import('@/pages/public/NewsPage').then((m) => ({ default: m.NewsPage })),
);
const NewsDetailPage = lazy(() =>
  import('@/pages/public/NewsDetailPage').then((m) => ({ default: m.NewsDetailPage })),
);
const PublicationsPage = lazy(() =>
  import('@/pages/public/PublicationsPage').then((m) => ({ default: m.PublicationsPage })),
);
const PublicationDetailPage = lazy(() =>
  import('@/pages/public/PublicationDetailPage').then((m) => ({
    default: m.PublicationDetailPage,
  })),
);
const MediaPage = lazy(() =>
  import('@/pages/public/MediaPage').then((m) => ({ default: m.MediaPage })),
);
const PartnersPage = lazy(() =>
  import('@/pages/public/PartnersPage').then((m) => ({ default: m.PartnersPage })),
);
const OpportunitiesPage = lazy(() =>
  import('@/pages/public/OpportunitiesPage').then((m) => ({ default: m.OpportunitiesPage })),
);
const ContactPage = lazy(() =>
  import('@/pages/public/ContactPage').then((m) => ({ default: m.ContactPage })),
);
const TrackApplicationPage = lazy(() =>
  import('@/pages/public/TrackApplicationPage').then((m) => ({
    default: m.TrackApplicationPage,
  })),
);
const NotFoundPage = lazy(() =>
  import('@/pages/public/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);
const LoginPage = lazy(() =>
  import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const PortalDashboardPage = lazy(() =>
  import('@/pages/portal/PortalDashboardPage').then((m) => ({
    default: m.PortalDashboardPage,
  })),
);

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[50dvh] w-full items-center justify-center bg-canvas px-4 py-16"
    >
      <div className="flex flex-col items-center gap-3">
        <div
          className="h-9 w-9 animate-spin rounded-full border-3 border-brand-border border-t-brand"
          aria-hidden="true"
        />
        <span className="text-xs font-bold text-ink-muted">REFORM</span>
      </div>
    </div>
  );
}

/**
 * Redirects unprefixed root or legacy paths (`/about`, `/programs`, `/portal`, etc.)
 * to `/${preferredLocale}${pathname}${search}${hash}` cleanly.
 */
function LocaleRedirect() {
  const location = useLocation();
  const preferred = readInitialLocale();
  const cleanPath = location.pathname === '/' ? '' : location.pathname;
  return (
    <Navigate
      to={`/${preferred}${cleanPath}${location.search}${location.hash}`}
      replace
    />
  );
}

/**
 * Syncs `I18nProvider` directly with the `:lang` URL parameter (`ar` | `en`).
 * If `:lang` is not a valid locale, cleanly redirects to the preferred locale prefix.
 */
function LocaleShell() {
  const { lang } = useParams<{ lang: string }>();
  const location = useLocation();

  if (!isValidLocale(lang)) {
    const preferred = readInitialLocale();
    return (
      <Navigate
        to={`/${preferred}${location.pathname}${location.search}${location.hash}`}
        replace
      />
    );
  }

  return (
    <I18nProvider localeOverride={lang}>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Outlet />
      </Suspense>
    </I18nProvider>
  );
}

export function App() {
  return (
    <ToastProvider>
      <PlatformProvider>
        <ScrollToTop />
        <Routes>
          {/* Root & Legacy Unprefixed Routes -> Bilingual Prefix Redirect */}
          <Route path="/" element={<LocaleRedirect />} />
          <Route path="/about" element={<LocaleRedirect />} />
          <Route path="/programs/*" element={<LocaleRedirect />} />
          <Route path="/publications/*" element={<LocaleRedirect />} />
          <Route path="/media" element={<LocaleRedirect />} />
          <Route path="/news/*" element={<LocaleRedirect />} />
          <Route path="/partners" element={<LocaleRedirect />} />
          <Route path="/opportunities/*" element={<LocaleRedirect />} />
          <Route path="/contact" element={<LocaleRedirect />} />
          <Route path="/track" element={<LocaleRedirect />} />
          <Route path="/login" element={<LocaleRedirect />} />
          <Route path="/portals" element={<LocaleRedirect />} />
          <Route path="/portal/*" element={<LocaleRedirect />} />

          {/* Canonical Bilingual /:lang Routes */}
          <Route path="/:lang" element={<LocaleShell />}>
            {/* Auth / Portals Gateway & Institutional Multi-Role Portals */}
            <Route path="login" element={<LoginPage />} />
            <Route path="portals" element={<LoginPage />} />
            <Route path="portal" element={<PortalDashboardPage />} />
            <Route path="portal/:section" element={<PortalDashboardPage />} />

            {/* Public Institutional Website under PublicLayout */}
            <Route element={<PublicLayout />}>
              <Route index element={<HomePage />} />
              <Route path="about" element={<AboutPage />} />
              <Route path="programs" element={<ProgramsPage />} />
              <Route path="programs/:slug" element={<ProgramDetailPage />} />
              <Route path="news" element={<NewsPage />} />
              <Route path="news/:slug" element={<NewsDetailPage />} />
              <Route path="publications" element={<PublicationsPage />} />
              <Route path="publications/:slug" element={<PublicationDetailPage />} />
              <Route path="media" element={<MediaPage />} />
              <Route path="partners" element={<PartnersPage />} />
              <Route path="opportunities" element={<OpportunitiesPage />} />
              <Route path="contact" element={<ContactPage />} />
              <Route path="track" element={<TrackApplicationPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>

          {/* Ultimate Fallback */}
          <Route path="*" element={<LocaleRedirect />} />
        </Routes>
      </PlatformProvider>
    </ToastProvider>
  );
}

export default App;
