import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, KeyRound, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';
import { INITIAL_DEMO_USERS, ROLE_LABELS, type PortalRole } from '@/data/seedData';
import { usePlatform } from '@/context/PlatformContext';
import { useI18n } from '@/i18n';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { ReformLogo } from '@/components/layout/PublicLayout';

export function LoginPage() {
  const { locale, isRtl, dict } = useI18n();
  const { currentUser, loginWithCredentials, loginAsDemoRole, registerTrialAccount } = usePlatform();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [tab, setTab] = useState<'login' | 'register'>(() =>
    params.get('mode') === 'register' ? 'register' : 'login',
  );
  const [email, setEmail] = useState('comms@reform.ps');
  const [password, setPassword] = useState('Reform@2026');
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [role, setRole] = useState<PortalRole>('comms_admin');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) {
      navigate('/portal', { replace: true });
    }
  }, [currentUser, navigate]);

  const ArrowIcon = isRtl ? ArrowRight : ArrowLeft;
  const isAr = locale === 'ar';

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = loginWithCredentials(email, password);
    if (!res.ok) {
      setErrorMsg(dict.auth.invalidCreds);
      return;
    }
    navigate('/portal');
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!fullName.trim() || !email.trim() || !password.trim()) return;
    const res = registerTrialAccount({
      name: fullName,
      email,
      password,
      organization,
      role,
    });
    if (!res.ok) {
      setErrorMsg(dict.auth.emailExists);
      return;
    }
    navigate('/portal');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#071526] via-[#0c1e33] to-[#132b47] text-white flex flex-col">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
        <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold text-slate-200 hover:text-amber-300">
          <ArrowIcon className="h-4 w-4" />
          <span>{dict.auth.backToSite}</span>
        </Link>
        <LanguageSwitcher />
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-8 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* Left: Auth + Trial Registration Card */}
        <div className="lg:col-span-6">
          <div className="rounded-3xl border border-white/15 bg-surface p-6 sm:p-8 text-ink shadow-floating">
            <div className="flex items-center gap-3">
              <ReformLogo />
              <div>
                <h1 className="text-lg sm:text-xl font-black text-navy-brand">{dict.auth.title}</h1>
                <p className="text-xs text-ink-muted">{dict.auth.subtitle}</p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 rounded-2xl bg-surface-subtle p-1">
              <button
                type="button"
                data-testid="tab-signin"
                onClick={() => {
                  setTab('login');
                  setErrorMsg(null);
                }}
                className={`rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
                  tab === 'login' ? 'bg-surface text-navy-brand shadow-soft' : 'text-ink-muted'
                }`}
              >
                {dict.auth.signInTab}
              </button>
              <button
                type="button"
                data-testid="tab-trial-register"
                onClick={() => {
                  setTab('register');
                  setErrorMsg(null);
                  setEmail('');
                  setPassword('');
                }}
                className={`rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
                  tab === 'register' ? 'bg-surface text-navy-brand shadow-soft' : 'text-ink-muted'
                }`}
              >
                {dict.auth.registerTab}
              </button>
            </div>

            {errorMsg && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700">
                {errorMsg}
              </div>
            )}

            {tab === 'login' ? (
              <form onSubmit={handleLogin} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-ink-secondary mb-1">{dict.auth.email}</label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-11 w-full rounded-xl border border-border-subtle px-3.5 text-sm outline-none focus:border-amber-brand"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink-secondary mb-1">{dict.auth.password}</label>
                  <input
                    required
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 w-full rounded-xl border border-border-subtle px-3.5 text-sm outline-none focus:border-amber-brand"
                  />
                </div>
                <button
                  type="submit"
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-navy-brand text-sm font-extrabold text-white transition hover:bg-navy-brand-mid cursor-pointer"
                >
                  <KeyRound className="h-4 w-4 text-amber-300" />
                  <span>{dict.auth.signInBtn}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="mt-5 space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-ink-secondary mb-1">{dict.auth.fullName}</label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={isAr ? 'مثال: تالا زغير / عضو لجنة المشتريات' : 'e.g., Tala Zughayer / Reviewer'}
                    className="h-10 w-full rounded-xl border border-border-subtle px-3.5 text-sm outline-none focus:border-amber-brand"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-ink-secondary mb-1">{dict.auth.email}</label>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="reviewer@reform.ps"
                      className="h-10 w-full rounded-xl border border-border-subtle px-3.5 text-sm outline-none focus:border-amber-brand"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-ink-secondary mb-1">{dict.auth.password}</label>
                    <input
                      required
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••"
                      className="h-10 w-full rounded-xl border border-border-subtle px-3.5 text-sm outline-none focus:border-amber-brand"
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-ink-secondary mb-1">{dict.auth.organization}</label>
                    <input
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="REFORM / Unit"
                      className="h-10 w-full rounded-xl border border-border-subtle px-3.5 text-sm outline-none focus:border-amber-brand"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-ink-secondary mb-1">{dict.auth.role}</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as PortalRole)}
                      className="h-10 w-full rounded-xl border border-border-subtle bg-surface px-3 text-xs font-bold outline-none focus:border-amber-brand"
                    >
                      {(Object.keys(ROLE_LABELS) as PortalRole[]).map((r) => (
                        <option key={r} value={r}>
                          {isAr ? ROLE_LABELS[r].ar : ROLE_LABELS[r].en}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-amber-brand text-sm font-extrabold text-navy-brand-deep transition hover:bg-amber-400 cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>{dict.auth.registerBtn}</span>
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Right: 1-Click Demo Role Access Cards */}
        <div className="lg:col-span-6 space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-200">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{dict.auth.demoQuickTitle}</span>
          </div>
          <p className="text-sm text-slate-300">{dict.auth.demoQuickSub}</p>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {INITIAL_DEMO_USERS.map((demo) => {
              const meta = ROLE_LABELS[demo.role];
              return (
                <div
                  key={demo.id}
                  className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-amber-300">
                        {isAr ? meta.ar : meta.en}
                      </span>
                      <ShieldCheck className="h-4 w-4 text-emerald-300 shrink-0" />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-200 leading-relaxed">
                      {isAr ? meta.descAr : meta.descEn}
                    </p>
                    <div className="mt-2 rounded-lg bg-black/25 px-2.5 py-1.5 text-[11px] font-mono text-slate-300">
                      {demo.email} / {demo.password}
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid={`quick-login-${demo.role}`}
                    onClick={() => {
                      loginAsDemoRole(demo.role);
                      navigate('/portal');
                    }}
                    className="w-full rounded-xl bg-amber-brand py-2 text-xs font-extrabold text-navy-brand-deep transition hover:bg-amber-400 cursor-pointer"
                  >
                    {dict.auth.oneClickLogin}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
