import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { I18nProvider } from '@/i18n';
import { PlatformProvider } from '@/context/PlatformContext';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { HomePage } from '@/pages/public/HomePage';
import { AboutPage } from '@/pages/public/AboutPage';
import { ProgramsPage } from '@/pages/public/ProgramsPage';
import { PublicationsPage } from '@/pages/public/PublicationsPage';
import { MediaPage } from '@/pages/public/MediaPage';
import { ContactPage } from '@/pages/public/ContactPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { PortalDashboardPage } from '@/pages/portal/PortalDashboardPage';

export function App() {
  return (
    <I18nProvider>
      <PlatformProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/portal" element={<PortalDashboardPage />} />
            <Route
              path="/"
              element={
                <PublicLayout>
                  <HomePage />
                </PublicLayout>
              }
            />
            <Route
              path="/about"
              element={
                <PublicLayout>
                  <AboutPage />
                </PublicLayout>
              }
            />
            <Route
              path="/programs"
              element={
                <PublicLayout>
                  <ProgramsPage />
                </PublicLayout>
              }
            />
            <Route
              path="/publications"
              element={
                <PublicLayout>
                  <PublicationsPage />
                </PublicLayout>
              }
            />
            <Route
              path="/media"
              element={
                <PublicLayout>
                  <MediaPage />
                </PublicLayout>
              }
            />
            <Route
              path="/contact"
              element={
                <PublicLayout>
                  <ContactPage />
                </PublicLayout>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </PlatformProvider>
    </I18nProvider>
  );
}

export default App;
