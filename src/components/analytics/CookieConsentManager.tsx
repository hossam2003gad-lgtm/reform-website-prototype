import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  Check,
  Cookie,
  Globe,
  Lock,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useI18n } from '@/i18n/I18nContext';
import {
  getActiveBrowserCookies,
  getCookieConsent,
  hasDecidedCookieConsent,
  saveCookieConsent,
  subscribeAnalyticsUpdates,
  useVisitorTracker,
  type ActiveBrowserCookie,
} from '@/lib/visitorAnalytics';

export const OPEN_COOKIE_SETTINGS_EVENT = 'reform-open-cookie-settings';

export function openCookieSettingsModal(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_COOKIE_SETTINGS_EVENT));
}

export interface CookieSettingsTriggerProps {
  className?: string;
}

/**
 * Compact button for the site footer (or settings areas) that re-opens
 * the Cookie Consent & Active Cookies Inspector modal at any time.
 */
export function CookieSettingsTrigger({ className = '' }: CookieSettingsTriggerProps) {
  const { locale } = useI18n();
  const isAr = locale === 'ar';

  return (
    <button
      type="button"
      onClick={openCookieSettingsModal}
      className={`inline-flex items-center gap-1.5 rounded-full border border-current/20 px-3 py-1.5 text-xs font-medium transition-colors hover:border-amber-brand-light hover:text-amber-brand-light ${className}`}
    >
      <Cookie className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{isAr ? 'إعدادات ملفات الارتباط' : 'Cookie Preferences'}</span>
    </button>
  );
}

interface ConsentToggleRowProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  cookiesBadge: string;
  checked: boolean;
  locked?: boolean;
  lockedLabel?: string;
  onChange?: (next: boolean) => void;
}

function ConsentToggleRow({
  icon,
  title,
  description,
  cookiesBadge,
  checked,
  locked = false,
  lockedLabel,
  onChange,
}: ConsentToggleRowProps) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-2xl border border-border-subtle bg-canvas/65 p-4">
      <div className="flex min-w-0 items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-amber-brand-deep shadow-xs ring-1 ring-border-subtle">
          {icon}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-ink">{title}</h3>
            {locked && lockedLabel && (
              <span className="inline-flex items-center gap-1 rounded-full bg-olive-brand-soft px-2 py-0.5 text-[10px] font-bold text-olive-brand-deep">
                <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                {lockedLabel}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">{description}</p>
          <p
            dir="ltr"
            className="mt-1.5 inline-block rounded-md bg-surface-subtle px-2 py-0.5 font-mono text-[10.5px] text-ink-secondary"
          >
            {cookiesBadge}
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        disabled={locked}
        onClick={() => {
          if (!locked && onChange) onChange(!checked);
        }}
        className={`relative mt-1 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-brand ${
          checked ? 'bg-amber-brand' : 'bg-charcoal-brand-soft border border-border-strong'
        } ${locked ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'}`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
            checked
              ? 'translate-x-5 rtl:-translate-x-5'
              : 'translate-x-1 rtl:-translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export function CookieConsentManager() {
  const { locale, dir } = useI18n();
  const isAr = locale === 'ar';
  const prefersReduced = useReducedMotion();

  // Automatically activates route, dwell-time, scroll-depth, and interaction telemetry
  const { refreshConsent } = useVisitorTracker();

  const [showBanner, setShowBanner] = useState<boolean>(() => !hasDecidedCookieConsent());
  const [modalOpen, setModalOpen] = useState(false);

  const initialConsent = getCookieConsent();
  const [draftAnalytics, setDraftAnalytics] = useState<boolean>(
    initialConsent.decidedAt ? initialConsent.analytics : true,
  );
  const [draftFunctional, setDraftFunctional] = useState<boolean>(
    initialConsent.decidedAt ? initialConsent.functional : true,
  );
  const [activeCookies, setActiveCookies] = useState<ActiveBrowserCookie[]>(() =>
    getActiveBrowserCookies(),
  );

  const refreshInspector = useCallback(() => {
    setActiveCookies(getActiveBrowserCookies());
  }, []);

  // Listen for footer trigger or external request to open Cookie Preferences modal
  useEffect(() => {
    const handleOpenEvent = () => {
      const current = getCookieConsent();
      setDraftAnalytics(current.decidedAt ? current.analytics : true);
      setDraftFunctional(current.decidedAt ? current.functional : true);
      refreshInspector();
      setModalOpen(true);
    };

    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, handleOpenEvent);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, handleOpenEvent);
  }, [refreshInspector]);

  // Keep live cookie inspector synced whenever consent or telemetry updates
  useEffect(() => {
    return subscribeAnalyticsUpdates(() => {
      refreshInspector();
    });
  }, [refreshInspector]);

  const applyConsent = useCallback(
    (prefs: { analytics: boolean; functional: boolean }) => {
      saveCookieConsent(prefs, locale);
      refreshConsent();
      refreshInspector();
      setShowBanner(false);
      setModalOpen(false);
    },
    [locale, refreshConsent, refreshInspector],
  );

  const isReducedMotion =
    Boolean(prefersReduced) ||
    (typeof document !== 'undefined' &&
      document.documentElement.getAttribute('data-motion') === 'reduced');

  const categoryBadgeLabel = (cat: ActiveBrowserCookie['category']) => {
    if (cat === 'essential') return isAr ? 'ضروري' : 'Essential';
    if (cat === 'analytics') return isAr ? 'تحليلات' : 'Analytics';
    if (cat === 'functional') return isAr ? 'وظيفي' : 'Functional';
    return isAr ? 'تقني' : 'Other';
  };

  const categoryBadgeStyle = (cat: ActiveBrowserCookie['category']) => {
    if (cat === 'essential') return 'bg-olive-brand-soft text-olive-brand-deep';
    if (cat === 'analytics') return 'bg-amber-brand-soft text-brand-text';
    if (cat === 'functional') return 'bg-blue-50 text-blue-700';
    return 'bg-surface-subtle text-ink-muted';
  };

  return (
    <div dir={dir} data-no-print="true" className="no-print">
      {/* First-Visit Soft Unobtrusive Cookie Banner */}
      <AnimatePresence>
        {showBanner && !modalOpen && (
          <motion.aside
            role="region"
            aria-label={isAr ? 'إشعار ملفات تعريف الارتباط والخصوصية' : 'Cookie and Privacy Notice'}
            initial={isReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
            animate={isReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={isReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
            transition={{ duration: isReducedMotion ? 0.1 : 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-24 md:bottom-5 start-3 end-3 sm:start-6 sm:end-auto sm:w-[min(460px,calc(100vw-3rem))] z-40 rounded-[1.75rem] border border-border-subtle bg-surface/95 p-4 sm:p-5 text-ink shadow-floating backdrop-blur-md"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-brand-soft text-amber-brand-deep ring-1 ring-amber-brand-border">
                <Cookie className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold text-ink">
                  {isAr
                    ? 'خصوصيتك وملفات تعريف الارتباط في ريفورم'
                    : 'Your Privacy & Cookie Preferences at REFORM'}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  {isAr
                    ? 'نستخدم ملفات ارتباط ضرورية لعمل الموقع، وملفات تحليلات عالية الدقة لقياس الأثر وتحسين الوصول لإصداراتنا وبرامجنا — فقط بموافقتك الكاملة.'
                    : 'We use essential cookies to keep the platform secure, plus high-precision visitor analytics to improve access to our programmes and reports — strictly with your consent.'}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => applyConsent({ analytics: true, functional: true })}
                className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-amber-brand px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-amber-brand-deep"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAr ? 'قبول الكل' : 'Accept All'}</span>
              </button>

              <button
                type="button"
                onClick={() => applyConsent({ analytics: false, functional: false })}
                className="inline-flex flex-1 sm:flex-none items-center justify-center rounded-xl border border-border-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-subtle"
              >
                {isAr ? 'الضرورية فقط' : 'Essential Only'}
              </button>

              <button
                type="button"
                onClick={() => {
                  refreshInspector();
                  setModalOpen(true);
                }}
                className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-brand-text transition-colors hover:bg-amber-brand-tint"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAr ? 'تخصيص التفضيلات' : 'Customize Preferences'}</span>
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Accessible Cookie Preferences & Live Active Cookies Inspector Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        size="lg"
        closeLabel={isAr ? 'إغلاق إعدادات ملفات الارتباط' : 'Close cookie settings'}
        title={
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-amber-brand-deep" aria-hidden="true" />
            <span>
              {isAr ? 'إعدادات الخصوصية وملفات تعريف الارتباط' : 'Privacy & Cookie Preferences'}
            </span>
          </span>
        }
        subtitle={
          isAr
            ? 'تحكّم بشفافية كاملة في ملفات الارتباط المخزّنة في متصفحك واستعرض حالتها المباشرة.'
            : 'Control every cookie stored in your browser with full transparency and inspect active cookies live.'
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => applyConsent({ analytics: false, functional: false })}
              className="rounded-xl border border-border-strong bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-subtle"
            >
              {isAr ? 'الضرورية فقط' : 'Essential Only'}
            </button>
            <button
              type="button"
              onClick={() =>
                applyConsent({ analytics: draftAnalytics, functional: draftFunctional })
              }
              className="rounded-xl border border-amber-brand-border bg-amber-brand-soft px-4 py-2 text-xs font-bold text-brand-text transition-colors hover:bg-amber-brand-border/60"
            >
              {isAr ? 'حفظ تفضيلاتي' : 'Save Preferences'}
            </button>
            <button
              type="button"
              onClick={() => applyConsent({ analytics: true, functional: true })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-brand px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-amber-brand-deep"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? 'قبول الكل' : 'Accept All'}</span>
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-3">
            <ConsentToggleRow
              icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
              title={isAr ? 'ملفات الارتباط الضرورية' : 'Essential Cookies'}
              description={
                isAr
                  ? 'لازمة لتشغيل الموقع بأمان وتذكر قرارك بشأن الخصوصية وحماية النماذج. لا يمكن تعطيلها.'
                  : 'Required for secure platform navigation, form integrity, and remembering your privacy choice. Always active.'
              }
              cookiesBadge="reform_cookie_consent"
              checked={true}
              locked={true}
              lockedLabel={isAr ? 'مفعّلة دائماً' : 'Always On'}
            />

            <ConsentToggleRow
              icon={<Activity className="h-4 w-4" aria-hidden="true" />}
              title={
                isAr
                  ? 'تحليلات الزوار عالية الدقة'
                  : 'High-Precision Visitor Analytics'
              }
              description={
                isAr
                  ? 'تقيس عدد الزوار الفريدين والعائدين، مدة القراءة الفعلية، عمق التمرير (25–100%)، وتحميلات التقارير دون جمع أي بيانات شخصية حساسة.'
                  : 'Measures unique & returning visitors, active reading time, scroll depth (25–100%), and report downloads without collecting personal identifiers.'
              }
              cookiesBadge="reform_vid (365d) · reform_sid (30m) · reform_visit_count"
              checked={draftAnalytics}
              onChange={setDraftAnalytics}
            />

            <ConsentToggleRow
              icon={<Globe className="h-4 w-4" aria-hidden="true" />}
              title={
                isAr
                  ? 'التخصيص الوظيفي وتفضيل اللغة'
                  : 'Functional Personalization'
              }
              description={
                isAr
                  ? 'تحفظ تفضيل اللغة (العربية أو الإنجليزية) لتوفير تجربة تصفح متسقة ومريحة عند عودتك.'
                  : 'Remembers your preferred language (Arabic or English) for a consistent reading experience across visits.'
              }
              cookiesBadge="reform_pref_lang (365d)"
              checked={draftFunctional}
              onChange={setDraftFunctional}
            />
          </div>

          {/* Live Active Cookies Inspector Table */}
          <div className="rounded-2xl border border-border-subtle bg-surface overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-canvas/70 px-4 py-2.5">
              <div>
                <h3 className="text-xs font-bold text-ink">
                  {isAr
                    ? 'فاحص ملفات الارتباط النشطة حالياً (شفافية مباشرة)'
                    : 'Active Cookies Inspector (Live Browser Transparency)'}
                </h3>
                <p className="text-[11px] text-ink-muted">
                  {isAr
                    ? `يتم قراءة document.cookie مباشرة — العدد النشط: ${activeCookies.length}`
                    : `Parsed directly from document.cookie — Active count: ${activeCookies.length}`}
                </p>
              </div>
              <button
                type="button"
                onClick={refreshInspector}
                className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink-secondary transition-colors hover:bg-surface-subtle"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>{isAr ? 'تحديث' : 'Refresh'}</span>
              </button>
            </div>

            {activeCookies.length === 0 ? (
              <div className="px-4 py-5 text-center text-xs text-ink-muted">
                {isAr
                  ? 'لا توجد ملفات ارتباط نشطة مخزّنة في متصفحك لهذا الموقع حالياً.'
                  : 'No active cookies are currently stored in your browser for this site.'}
              </div>
            ) : (
              <div className="table-scroll overflow-x-auto">
                <table className="shat-table-stacked w-full text-start text-xs">
                  <thead>
                    <tr className="border-b border-border-subtle bg-canvas/40 text-[11px] font-semibold text-ink-muted">
                      <th className="px-3.5 py-2 text-start">{isAr ? 'الاسم' : 'Cookie'}</th>
                      <th className="px-3.5 py-2 text-start">{isAr ? 'الفئة' : 'Category'}</th>
                      <th className="px-3.5 py-2 text-start">{isAr ? 'القيمة' : 'Value'}</th>
                      <th className="px-3.5 py-2 text-start">{isAr ? 'المدة' : 'Retention'}</th>
                      <th className="px-3.5 py-2 text-start">{isAr ? 'الغرض' : 'Purpose'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {activeCookies.map((cookie) => (
                      <tr key={cookie.name} className="hover:bg-canvas/40">
                        <td
                          data-label={isAr ? 'الاسم' : 'Cookie'}
                          className="px-3.5 py-2 font-mono text-[11px] font-semibold text-ink"
                        >
                          <span dir="ltr">{cookie.name}</span>
                        </td>
                        <td data-label={isAr ? 'الفئة' : 'Category'} className="px-3.5 py-2">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${categoryBadgeStyle(
                              cookie.category,
                            )}`}
                          >
                            {categoryBadgeLabel(cookie.category)}
                          </span>
                        </td>
                        <td
                          data-label={isAr ? 'القيمة' : 'Value'}
                          className="px-3.5 py-2 font-mono text-[10.5px] text-ink-muted"
                        >
                          <span dir="ltr" className="inline-block max-w-[140px] truncate">
                            {cookie.value}
                          </span>
                        </td>
                        <td
                          data-label={isAr ? 'المدة' : 'Retention'}
                          className="px-3.5 py-2 whitespace-nowrap text-[11px] text-ink-secondary"
                        >
                          {isAr ? cookie.retentionAr : cookie.retentionEn}
                        </td>
                        <td
                          data-label={isAr ? 'الغرض' : 'Purpose'}
                          className="px-3.5 py-2 text-[11px] text-ink-secondary"
                        >
                          {isAr ? cookie.purposeAr : cookie.purposeEn}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
