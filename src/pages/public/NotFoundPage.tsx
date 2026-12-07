import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Home, Layers, Mail, Newspaper } from 'lucide-react';
import { ReformEmblem, ReformRingWatermark } from '@/components/brand/ReformLogo';
import { useI18n } from '@/i18n/I18nContext';
import { usePageMeta } from '@/lib/usePageMeta';

export function NotFoundPage() {
  const { locale, dict, localizePath } = useI18n();

  usePageMeta({
    title: locale === 'ar' ? 'الصفحة غير موجودة (404)' : 'Page Not Found (404)',
    locale,
    noIndex: true,
  });

  const quickLinks = [
    { path: '/programs', label: dict.nav.programs, icon: Layers },
    { path: '/publications', label: dict.nav.publications, icon: BookOpen },
    { path: '/news', label: dict.nav.news, icon: Newspaper },
    { path: '/contact', label: dict.nav.contact, icon: Mail },
  ];

  return (
    <section className="relative overflow-hidden bg-canvas py-20 sm:py-28">
      <ReformRingWatermark
        size={420}
        opacity={0.07}
        className="pointer-events-none absolute top-1/2 start-1/2 -translate-x-1/2 -translate-y-1/2"
      />
      <div className="relative mx-auto max-w-2xl px-4 text-center sm:px-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-brand-border bg-surface shadow-xs">
          <ReformEmblem size={42} />
        </div>

        <p className="tabular-nums mt-5 text-sm font-extrabold text-brand-text">404</p>
        <h1 className="mt-2 text-3xl font-extrabold text-ink sm:text-4xl">
          {locale === 'ar' ? 'الصفحة المطلوبة غير موجودة' : 'Page Not Found'}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-secondary sm:text-base">
          {locale === 'ar'
            ? 'ربما تم نقل هذه الصفحة أو تحديث رابطها. يمكنك العودة إلى الصفحة الرئيسية أو استكشاف الأقسام التالية.'
            : 'The page you are looking for may have moved or been updated. Return to the homepage or jump directly to our core sections.'}
        </p>

        <div className="mt-7 flex justify-center">
          <Link
            to={localizePath('/')}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-charcoal-brand px-6 text-sm font-bold text-white shadow-soft transition-colors hover:bg-brand"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>{locale === 'ar' ? 'العودة إلى الصفحة الرئيسية' : 'Back to Homepage'}</span>
            <ArrowRight className="rtl-flip h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={localizePath(item.path)}
                className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border-subtle bg-surface p-4 text-xs font-bold text-ink transition-colors hover:border-brand-border hover:bg-brand-tint hover:text-brand-text"
              >
                <Icon className="h-4 w-4 text-brand-deep" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
