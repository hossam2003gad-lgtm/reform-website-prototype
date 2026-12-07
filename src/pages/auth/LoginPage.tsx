import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Check,
  Globe,
  Handshake,
  KeyRound,
  LogIn,
  Mail,
  Newspaper,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { getAlternateLocale } from '@/i18n/config';
import { usePlatform } from '@/context/PlatformContext';
import { PORTAL_DEFINITIONS } from '@/data/seedData';
import { Badge, Tabs, useToast, type TabItem } from '@/components/ui';
import { ReformLogo, ReformRingWatermark } from '@/components/brand/ReformLogo';
import { usePageMeta } from '@/lib/usePageMeta';
import type { PortalDefinition, PortalRole } from '@/types/cms';

type AuthTabId = 'gateway' | 'signin' | 'register';

function PortalIcon({
  icon,
  className = 'h-5 w-5',
}: {
  icon: string;
  className?: string;
}) {
  switch (icon) {
    case 'ShieldCheck':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'Newspaper':
      return <Newspaper className={className} aria-hidden="true" />;
    case 'BarChart3':
      return <BarChart3 className={className} aria-hidden="true" />;
    case 'Handshake':
      return <Handshake className={className} aria-hidden="true" />;
    default:
      return <Users className={className} aria-hidden="true" />;
  }
}

function getAccentStyles(accent: PortalDefinition['accent']): {
  iconBg: string;
  badgeVariant: 'charcoal' | 'amber' | 'olive' | 'neutral';
} {
  switch (accent) {
    case 'navy':
      return {
        iconBg: 'border-charcoal-brand/15 bg-charcoal-brand text-white',
        badgeVariant: 'charcoal',
      };
    case 'amber':
      return {
        iconBg: 'border-brand-border bg-brand-soft text-brand-deep',
        badgeVariant: 'amber',
      };
    case 'olive':
    case 'emerald':
      return {
        iconBg: 'border-olive-brand-border bg-olive-brand-soft text-olive-brand-deep',
        badgeVariant: 'olive',
      };
    default:
      return {
        iconBg: 'border-border-strong bg-surface-subtle text-ink',
        badgeVariant: 'neutral',
      };
  }
}

export function LoginPage() {
  const { locale, dict, localizePath, toggleLocale, tRole } = useI18n();
  const { currentUser, loginWithDemoRole, loginWithEmail, registerCommunityAccount } =
    usePlatform();
  const navigate = useNavigate();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<AuthTabId>('gateway');

  // Sign-in form state
  const [signInEmail, setSignInEmail] = useState('');
  const [signInError, setSignInError] = useState<string | null>(null);

  // Registration form state (strictly partner or youth)
  const [regRole, setRegRole] = useState<'partner' | 'youth'>('youth');
  const [regNameEn, setRegNameEn] = useState('');
  const [regNameAr, setRegNameAr] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regOrganization, setRegOrganization] = useState('');
  const [regError, setRegError] = useState<string | null>(null);

  usePageMeta({
    title: dict.auth.gatewayTitle,
    description: dict.auth.gatewaySubtitle,
    locale,
    path: '/portals',
    noIndex: true,
  });

  const tabs = useMemo<TabItem<AuthTabId>[]>(
    () => [
      {
        id: 'gateway',
        label: dict.auth.quickDemoTab,
        icon: <Sparkles className="h-4 w-4" />,
        badge: 5,
      },
      {
        id: 'signin',
        label:
          locale === 'ar'
            ? 'دخول الموظفين والشركاء'
            : 'Staff & Partner Sign-In',
        icon: <LogIn className="h-4 w-4" />,
      },
      {
        id: 'register',
        label:
          locale === 'ar'
            ? 'تسجيل (شريك / متطوع)'
            : 'Register (Partner / Volunteer)',
        icon: <UserPlus className="h-4 w-4" />,
      },
    ],
    [dict.auth.quickDemoTab, locale],
  );

  const handleEnterDemoPortal = (role: PortalRole) => {
    const res = loginWithDemoRole(role);
    if (!res.ok) {
      toast.error(
        (locale === 'ar' ? res.errorAr : res.errorEn) || dict.auth.invalidCreds,
      );
      return;
    }
    toast.success(
      locale === 'ar' ? 'تم الدخول إلى البوابة' : 'Signed in to portal',
      tRole(role),
    );
    navigate(localizePath('/portal'));
  };

  const handleEmailSignIn = (event: React.FormEvent) => {
    event.preventDefault();
    setSignInError(null);

    const cleaned = signInEmail.trim();
    if (!cleaned) {
      setSignInError(
        locale === 'ar'
          ? 'يرجى إدخال البريد الإلكتروني المؤسسي.'
          : 'Please enter your institutional email address.',
      );
      return;
    }

    const res = loginWithEmail(cleaned);
    if (!res.ok || !res.data) {
      setSignInError(
        (locale === 'ar' ? res.errorAr : res.errorEn) || dict.auth.invalidCreds,
      );
      return;
    }

    toast.success(
      locale === 'ar' ? 'مرحباً بعودتك' : 'Welcome back',
      locale === 'ar' ? res.data.nameAr : res.data.nameEn,
    );
    navigate(localizePath('/portal'));
  };

  const handleRegister = (event: React.FormEvent) => {
    event.preventDefault();
    setRegError(null);

    if (!regNameEn.trim() || !regEmail.trim()) {
      setRegError(
        locale === 'ar'
          ? 'يرجى إدخال الاسم الكامل والبريد الإلكتروني.'
          : 'Please provide your full name and email address.',
      );
      return;
    }

    const res = registerCommunityAccount({
      nameEn: regNameEn.trim(),
      nameAr: regNameAr.trim() || regNameEn.trim(),
      email: regEmail.trim(),
      organization: regOrganization.trim() || undefined,
      role: regRole,
    });

    if (!res.ok || !res.data) {
      setRegError(
        (locale === 'ar' ? res.errorAr : res.errorEn) || dict.auth.emailExists,
      );
      return;
    }

    toast.success(
      locale === 'ar'
        ? 'تم إنشاء حسابك والدخول بنجاح'
        : 'Account created and signed in',
      tRole(res.data.role),
    );
    navigate(localizePath('/portal'));
  };

  const altLocale = getAlternateLocale(locale);

  return (
    <div className="relative min-h-screen overflow-hidden bg-canvas">
      <ReformRingWatermark
        size={460}
        opacity={0.07}
        className="pointer-events-none fixed -bottom-24 -end-24"
      />
      <ReformRingWatermark
        size={320}
        opacity={0.05}
        className="pointer-events-none fixed -start-24 -top-24"
      />

      {/* Minimal Top Bar */}
      <header className="relative z-10 border-b border-border-subtle bg-surface/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to={localizePath('/')} className="focus:outline-none">
            <ReformLogo variant="compact" locale={locale} size="sm" showSubtitle />
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleLocale}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs font-bold text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
            >
              <Globe className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
              <span>{altLocale === 'ar' ? 'العربية' : 'English'}</span>
            </button>

            <Link
              to={localizePath('/')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-brand-border hover:bg-brand-tint"
            >
              <ArrowLeft className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{dict.auth.backToSite}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Portals Gateway Container */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        {/* Already Signed In Banner */}
        {currentUser && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-olive-brand-border bg-olive-brand-soft/75 px-5 py-3.5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-olive-brand text-xs font-extrabold text-white">
                {currentUser.avatarInitials}
              </span>
              <div>
                <p className="text-xs font-semibold text-olive-brand-deep">
                  {locale === 'ar'
                    ? 'أنت مسجل الدخول حالياً بصلاحية:'
                    : 'Currently signed in as:'}{' '}
                  <strong>{tRole(currentUser.role)}</strong>
                </p>
                <p className="text-xs text-ink-secondary">
                  {locale === 'ar' ? currentUser.nameAr : currentUser.nameEn}
                </p>
              </div>
            </div>
            <Link
              to={localizePath('/portal')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-olive-brand px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-olive-brand-deep"
            >
              <span>{locale === 'ar' ? 'متابعة إلى البوابة' : 'Continue to Portal'}</span>
              <ArrowUpRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}

        {/* Heading & Segmented Tabs */}
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="amber" size="md" dot>
            {locale === 'ar'
              ? 'خمس بوابات مؤسسية بصلاحيات دقيقة'
              : '5 Role-Based Institutional Portals'}
          </Badge>
          <h1 className="mt-4 text-3xl font-extrabold text-ink sm:text-4xl">
            {dict.auth.gatewayTitle}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-secondary sm:text-base">
            {dict.auth.gatewaySubtitle}
          </p>

          <div className="mt-7 flex justify-center">
            <Tabs
              items={tabs}
              value={activeTab}
              onChange={setActiveTab}
              variant="pill"
              ariaLabel={dict.auth.gatewayTitle}
            />
          </div>
        </div>

        {/* Tab 1: Portal Gateway (5 Institutional Portals, Instant Demo Access) */}
        {activeTab === 'gateway' && (
          <section className="mt-10" aria-label={dict.auth.quickDemoTab}>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {PORTAL_DEFINITIONS.map((def) => {
                const styles = getAccentStyles(def.accent);
                const highlights =
                  locale === 'ar'
                    ? def.capabilitiesSummaryAr
                    : def.capabilitiesSummaryEn;
                const isCurrent = currentUser?.role === def.role;

                return (
                  <article
                    key={def.role}
                    className={`flex h-full flex-col rounded-2xl border bg-surface p-6 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-border hover:shadow-card-hover ${
                      isCurrent
                        ? 'border-brand ring-1 ring-brand/30'
                        : 'border-border-subtle'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${styles.iconBg}`}
                      >
                        <PortalIcon icon={def.icon} />
                      </div>
                      <Badge variant={styles.badgeVariant} size="md">
                        {locale === 'ar' ? def.badgeAr : def.badgeEn}
                      </Badge>
                    </div>

                    <h2 className="mt-4 text-lg font-extrabold leading-snug text-ink">
                      {locale === 'ar' ? def.titleAr : def.titleEn}
                    </h2>
                    <p className="mt-2 text-xs leading-relaxed text-ink-secondary sm:text-sm">
                      {locale === 'ar' ? def.subtitleAr : def.subtitleEn}
                    </p>

                    <ul className="mt-4 flex-1 space-y-2 border-t border-border-subtle pt-4">
                      {highlights.map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-xs leading-relaxed text-ink-secondary"
                        >
                          <Check
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-deep"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-border-subtle pt-4">
                      <span className="truncate text-[11px] font-medium text-ink-muted">
                        <bdi dir="ltr">{def.demoEmail}</bdi>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleEnterDemoPortal(def.role)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-charcoal-brand px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-brand"
                      >
                        <span>{dict.auth.enterPortal}</span>
                        <ArrowUpRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            <p className="mt-6 text-center text-xs text-ink-muted">
              {dict.auth.sandboxNotice}
            </p>
          </section>
        )}

        {/* Tab 2: Staff & Partner Email Sign-In */}
        {activeTab === 'signin' && (
          <section className="mx-auto mt-10 max-w-lg">
            <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-card sm:p-8">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-border bg-brand-soft text-brand-deep">
                  <KeyRound className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-ink">
                    {locale === 'ar'
                      ? 'تسجيل دخول الموظفين والشركاء'
                      : 'Staff & Partner Sign-In'}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    {locale === 'ar'
                      ? 'أدخل بريدك الإلكتروني المسجل في بوابات مؤسسة REFORM.'
                      : 'Enter your registered REFORM portal email address.'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleEmailSignIn} className="mt-6 space-y-4" noValidate>
                {signInError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
                  >
                    {signInError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="portal-signin-email"
                    className="mb-1.5 block text-xs font-bold text-ink"
                  >
                    {dict.auth.email} *
                  </label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="portal-signin-email"
                      type="email"
                      dir="ltr"
                      autoComplete="email"
                      required
                      value={signInEmail}
                      onChange={(e) => setSignInEmail(e.target.value)}
                      placeholder="name@reform.ps"
                      className="w-full rounded-xl border border-border-subtle bg-surface py-2.5 pe-4 ps-10 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-charcoal-brand px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-charcoal-brand-mid"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>{dict.auth.signInBtn}</span>
                </button>
              </form>

              <div className="mt-6 border-t border-border-subtle pt-4">
                <p className="text-xs font-semibold text-ink-muted">
                  {locale === 'ar'
                    ? 'حسابات بريد مسجلة في بيئة المعاينة:'
                    : 'Registered portal accounts in this workspace:'}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {PORTAL_DEFINITIONS.map((def) => (
                    <button
                      key={def.role}
                      type="button"
                      onClick={() => {
                        setSignInEmail(def.demoEmail);
                        setSignInError(null);
                      }}
                      className="rounded-full border border-border-subtle bg-canvas px-3 py-1 text-xs font-semibold text-ink-secondary transition-colors hover:border-brand-border hover:bg-brand-tint hover:text-brand-text"
                    >
                      <bdi dir="ltr">{def.demoEmail}</bdi>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Tab 3: Register (Partner / Volunteer ONLY) */}
        {activeTab === 'register' && (
          <section className="mx-auto mt-10 max-w-xl">
            <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-card sm:p-8">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-olive-brand-border bg-olive-brand-soft text-olive-brand-deep">
                  <UserPlus className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-ink">
                    {locale === 'ar'
                      ? 'إنشاء حساب شريك أو متطوع شبابي'
                      : 'Create a Partner or Youth Volunteer Account'}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    {locale === 'ar'
                      ? 'التسجيل الذاتي مخصص للشركاء والمانحين والشباب والمتطوعين فقط.'
                      : 'Self-registration is exclusively scoped to Partner/Donor and Youth/Volunteer portals.'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleRegister} className="mt-6 space-y-4" noValidate>
                {regError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
                  >
                    {regError}
                  </div>
                )}

                {/* Role Selector (strictly partner | youth) */}
                <fieldset>
                  <legend className="mb-2 block text-xs font-bold text-ink">
                    {dict.auth.role} *
                  </legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label
                      htmlFor="reg-role-youth"
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                        regRole === 'youth'
                          ? 'border-brand bg-brand-tint'
                          : 'border-border-subtle bg-canvas hover:border-border-strong'
                      }`}
                    >
                      <input
                        id="reg-role-youth"
                        type="radio"
                        name="communityRole"
                        value="youth"
                        checked={regRole === 'youth'}
                        onChange={() => setRegRole('youth')}
                        className="mt-1 accent-brand"
                      />
                      <div>
                        <span className="block text-sm font-bold text-ink">
                          {locale === 'ar'
                            ? 'الشباب والمتطوعون'
                            : 'Youth & Volunteers'}
                        </span>
                        <span className="mt-0.5 block text-xs text-ink-muted">
                          {locale === 'ar'
                            ? 'التقديم للزمالات وتتبع الطلبات وحفظ الموارد.'
                            : 'Apply to fellowships, track codes & bookmark resources.'}
                        </span>
                      </div>
                    </label>

                    <label
                      htmlFor="reg-role-partner"
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                        regRole === 'partner'
                          ? 'border-brand bg-brand-tint'
                          : 'border-border-subtle bg-canvas hover:border-border-strong'
                      }`}
                    >
                      <input
                        id="reg-role-partner"
                        type="radio"
                        name="communityRole"
                        value="partner"
                        checked={regRole === 'partner'}
                        onChange={() => setRegRole('partner')}
                        className="mt-1 accent-brand"
                      />
                      <div>
                        <span className="block text-sm font-bold text-ink">
                          {locale === 'ar'
                            ? 'الشركاء والمانحون'
                            : 'Partners & Donors'}
                        </span>
                        <span className="mt-0.5 block text-xs text-ink-muted">
                          {locale === 'ar'
                            ? 'ملخصات الأثر وتقارير الشفافية ومقترحات الشراكة.'
                            : 'Impact briefs, audited reports & partnership tracking.'}
                        </span>
                      </div>
                    </label>
                  </div>
                </fieldset>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="reg-name-en"
                      className="mb-1.5 block text-xs font-bold text-ink"
                    >
                      {locale === 'ar' ? 'الاسم الكامل (بالإنجليزية)' : 'Full Name (English)'} *
                    </label>
                    <input
                      id="reg-name-en"
                      type="text"
                      required
                      value={regNameEn}
                      onChange={(e) => setRegNameEn(e.target.value)}
                      className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-name-ar"
                      className="mb-1.5 block text-xs font-bold text-ink"
                    >
                      {locale === 'ar'
                        ? 'الاسم بالعربية (اختياري)'
                        : 'Arabic Name (Optional)'}
                    </label>
                    <input
                      id="reg-name-ar"
                      type="text"
                      dir="rtl"
                      value={regNameAr}
                      onChange={(e) => setRegNameAr(e.target.value)}
                      className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="mb-1.5 block text-xs font-bold text-ink"
                  >
                    {dict.auth.email} *
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    dir="ltr"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="you@organization.org"
                    className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-org"
                    className="mb-1.5 block text-xs font-bold text-ink"
                  >
                    {dict.auth.organization}
                  </label>
                  <input
                    id="reg-org"
                    type="text"
                    value={regOrganization}
                    onChange={(e) => setRegOrganization(e.target.value)}
                    className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-brand-deep"
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>{dict.auth.registerBtn}</span>
                </button>
              </form>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
