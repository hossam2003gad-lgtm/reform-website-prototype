import React, { useRef, useState } from 'react';
import {
  Database,
  Download,
  Megaphone,
  RotateCcw,
  Save,
  Share2,
  Upload,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { usePlatform } from '@/context/PlatformContext';
import type { ResetScope, SiteSettingsConfig } from '@/types/cms';
import { Badge, ConfirmDialog, PortalHero, Tabs, useToast } from '@/components/ui';
import { downloadTextFile } from './portalTypes';

type SettingsTab = 'identity' | 'social' | 'ticker' | 'backup';

export function SiteSettingsAndBackupModule() {
  const { locale, dict } = useI18n();
  const isAr = locale === 'ar';
  const toast = useToast();
  const {
    siteSettings,
    updateSiteSettings,
    exportCmsJson,
    importCmsJson,
    resetToDefaults,
  } = usePlatform();

  const [tab, setTab] = useState<SettingsTab>('identity');
  const [draft, setDraft] = useState<SiteSettingsConfig>(() => siteSettings);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [pendingImport, setPendingImport] = useState<{
    raw: string;
    summary: string;
  } | null>(null);
  const [resetScope, setResetScope] = useState<ResetScope | null>(null);

  const handleSaveSettings = () => {
    const res = updateSiteSettings(draft);
    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
      return;
    }
    toast.success(
      isAr
        ? 'تم حفظ إعدادات الموقع وتحديث الواجهة العامة فوراً'
        : 'Site settings saved and applied live',
    );
  };

  const handleExportJson = () => {
    const res = exportCmsJson();
    if (!res.ok || !res.data) {
      toast.error(isAr ? (res.errorAr ?? 'تعذر التصدير') : (res.errorEn ?? 'Export failed'));
      return;
    }
    downloadTextFile(
      `reform-cms-backup-${new Date().toISOString().slice(0, 10)}.json`,
      res.data,
      'application/json;charset=utf-8;',
    );
    toast.success(
      isAr ? 'تم تنزيل النسخة الاحتياطية الكاملة (JSON)' : 'Full CMS JSON backup downloaded',
    );
  };

  const handleImportFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      try {
        const parsed = JSON.parse(text) as Record<string, unknown>;
        if (!parsed.siteSettings || !Array.isArray(parsed.posts) || !parsed.navigation) {
          toast.error(
            isAr
              ? 'ملف النسخة الاحتياطية لا يطابق بنية REFORM CMS.'
              : 'Invalid backup file: missing required REFORM CMS keys.',
          );
          return;
        }
        const postsCount = Array.isArray(parsed.posts) ? parsed.posts.length : 0;
        const programsCount = Array.isArray(parsed.programs) ? parsed.programs.length : 0;
        const videosCount = Array.isArray(parsed.videos) ? parsed.videos.length : 0;
        setPendingImport({
          raw: text,
          summary: isAr
            ? `سيتم استيراد ${postsCount} منشوراً و${programsCount} برنامجاً و${videosCount} فيديو مع حفظ لقطة استرجاع تلقائية.`
            : `Restore ${postsCount} posts, ${programsCount} programmes, and ${videosCount} videos. A rollback snapshot is saved first.`,
        });
      } catch {
        toast.error(isAr ? 'ملف JSON تالف أو غير قابل للقراءة.' : 'Malformed JSON file.');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const confirmImport = () => {
    if (!pendingImport) return;
    const res = importCmsJson(pendingImport.raw);
    setPendingImport(null);
    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'فشل الاستيراد') : (res.errorEn ?? 'Import failed'));
      return;
    }
    toast.success(
      isAr ? 'تم استيراد النسخة الاحتياطية بنجاح' : 'CMS JSON backup imported successfully',
    );
  };

  const confirmReset = () => {
    if (!resetScope) return;
    const res = resetToDefaults(resetScope);
    setResetScope(null);
    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
      return;
    }
    toast.success(
      isAr
        ? 'تمت استعادة البيانات الافتراضية الموثقة مع الإبقاء على جلستك الحالية'
        : 'Restored verified REFORM defaults (active session preserved)',
    );
  };

  return (
    <div className="space-y-6">
      <PortalHero
        eyebrow={isAr ? 'إعدادات المنصة والنسخ الاحتياطي' : 'Platform Configuration & Backup'}
        title={isAr ? 'إعدادات الموقع، القنوات الرسمية، والنسخ الاحتياطي' : 'Site Settings, Social Channels & JSON Backup'}
        subtitle={
          isAr
            ? 'عدّل هوية المؤسسة، مكاتب رام الله وغزة، الحسابات الرسمية التسعة، شريط الإعلانات، وتصدير/استيراد قاعدة CMS الكاملة.'
            : 'Configure REFORM identity, Ramallah & Gaza offices, 9 official social accounts, announcements ticker, and full JSON backups.'
        }
        actions={
          tab !== 'backup' ? (
            <button
              type="button"
              onClick={handleSaveSettings}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-deep"
            >
              <Save className="h-4 w-4" />
              <span>{dict.labels.savePublish}</span>
            </button>
          ) : undefined
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: 'identity', label: isAr ? 'الهوية والمكاتب' : 'Identity & Offices' },
          {
            id: 'social',
            label: isAr ? 'القنوات الرسمية (9)' : 'Social Channels (9)',
            icon: <Share2 className="h-3.5 w-3.5" />,
          },
          {
            id: 'ticker',
            label: isAr ? 'شريط الإعلانات وإمكانية الوصول' : 'Ticker & Accessibility',
            icon: <Megaphone className="h-3.5 w-3.5" />,
          },
          {
            id: 'backup',
            label: isAr ? 'النسخ الاحتياطي والاستعادة' : 'JSON Backup & Reset',
            icon: <Database className="h-3.5 w-3.5" />,
          },
        ]}
      />

      {/* Tab 1: Org Identity & Offices */}
      {tab === 'identity' && (
        <section className="space-y-5 rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="st-name-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'اسم المؤسسة (عربي)' : 'Organization Name (AR)'}
              </label>
              <input
                id="st-name-ar"
                dir="rtl"
                value={draft.nameAr}
                onChange={(e) => setDraft((p) => ({ ...p, nameAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="st-name-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'اسم المؤسسة (إنجليزي)' : 'Organization Name (EN)'}
              </label>
              <input
                id="st-name-en"
                dir="ltr"
                value={draft.nameEn}
                onChange={(e) => setDraft((p) => ({ ...p, nameEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="st-tag-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الشعار اللفظي (عربي)' : 'Tagline (AR)'}
              </label>
              <input
                id="st-tag-ar"
                dir="rtl"
                value={draft.taglineAr}
                onChange={(e) => setDraft((p) => ({ ...p, taglineAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="st-tag-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الشعار اللفظي (إنجليزي)' : 'Tagline (EN)'}
              </label>
              <input
                id="st-tag-en"
                dir="ltr"
                value={draft.taglineEn}
                onChange={(e) => setDraft((p) => ({ ...p, taglineEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="st-email" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'البريد الرسمي' : 'Primary Email'}
              </label>
              <input
                id="st-email"
                dir="ltr"
                value={draft.email}
                onChange={(e) => setDraft((p) => ({ ...p, email: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="st-phone" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الهاتف' : 'Phone'}
              </label>
              <input
                id="st-phone"
                dir="ltr"
                value={draft.phone}
                onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="st-fax" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'تلفاكس' : 'Telefax'}
              </label>
              <input
                id="st-fax"
                dir="ltr"
                value={draft.telefax}
                onChange={(e) => setDraft((p) => ({ ...p, telefax: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="st-wa" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'واتساب' : 'WhatsApp'}
              </label>
              <input
                id="st-wa"
                dir="ltr"
                value={draft.whatsapp}
                onChange={(e) => setDraft((p) => ({ ...p, whatsapp: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-border-subtle pt-4">
            <h3 className="text-xs font-extrabold text-ink">
              {isAr ? 'المكاتب المعتمدة (رام الله وغزة)' : 'Official Office Locations (Ramallah & Gaza)'}
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {draft.offices.map((office, idx) => (
                <div
                  key={office.id}
                  className="space-y-2 rounded-xl border border-border-subtle bg-canvas/60 p-3.5"
                >
                  <p className="text-xs font-extrabold text-brand-text">
                    {isAr ? office.nameAr : office.nameEn}
                  </p>
                  <input
                    aria-label={`${office.nameAr} AR address`}
                    dir="rtl"
                    value={office.addressAr}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        offices: p.offices.map((o, i) =>
                          i === idx ? { ...o, addressAr: e.target.value } : o,
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs"
                  />
                  <input
                    aria-label={`${office.nameEn} EN address`}
                    dir="ltr"
                    value={office.addressEn}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        offices: p.offices.map((o, i) =>
                          i === idx ? { ...o, addressEn: e.target.value } : o,
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Tab 2: 9 Official Social Accounts */}
      {tab === 'social' && (
        <section className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {draft.socialAccounts.map((acc, idx) => (
            <div
              key={acc.platform}
              className="space-y-2 rounded-2xl border border-border-subtle bg-surface p-4 shadow-soft"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold text-ink">
                  {isAr ? acc.labelAr : acc.labelEn}
                </span>
                <Badge variant="neutral">
                  <bdi dir="ltr">{acc.handle}</bdi>
                </Badge>
              </div>
              <input
                aria-label={`${acc.labelEn} URL`}
                dir="ltr"
                value={acc.url}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    socialAccounts: p.socialAccounts.map((a, i) =>
                      i === idx ? { ...a, url: e.target.value } : a,
                    ),
                  }))
                }
                className="w-full rounded-xl border border-border-strong bg-canvas/50 px-3 py-2 text-xs"
              />
            </div>
          ))}
        </section>
      )}

      {/* Tab 3: Announcements Ticker & Accessibility Defaults */}
      {tab === 'ticker' && (
        <section className="space-y-5 rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
            <div>
              <h3 className="text-sm font-extrabold text-ink">
                {isAr ? 'شريط الإعلانات العلوي (Announcements Ticker)' : 'Public Announcements Ticker'}
              </h3>
              <p className="text-xs text-ink-muted">
                {isAr
                  ? 'يظهر أعلى الترويسة العامة للتنبيه حول العطاءات المفتوحة أو التقارير الجديدة.'
                  : 'Displays above the public header for open RFQs, new reports, or urgent notices.'}
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-ink">
              <input
                type="checkbox"
                checked={draft.ticker.enabled}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, ticker: { ...p.ticker, enabled: e.target.checked } }))
                }
                className="h-4 w-4 accent-brand"
              />
              <span>{draft.ticker.enabled ? (isAr ? 'مفعّل' : 'Enabled') : isAr ? 'متوقف' : 'Disabled'}</span>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="tk-tone" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'نمط الشريط' : 'Tone'}
              </label>
              <select
                id="tk-tone"
                value={draft.ticker.tone}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    ticker: {
                      ...p.ticker,
                      tone: e.target.value as 'brand' | 'gold' | 'urgent',
                    },
                  }))
                }
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs font-bold"
              >
                <option value="gold">{isAr ? 'ذهبي مؤسسي' : 'Institutional Gold'}</option>
                <option value="brand">{isAr ? 'فحمي هادئ' : 'Calm Charcoal'}</option>
                <option value="urgent">{isAr ? 'تنبيه عاجل' : 'Urgent Alert'}</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="tk-path" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'رابط زر الإجراء' : 'CTA Route / Path'}
              </label>
              <input
                id="tk-path"
                dir="ltr"
                value={draft.ticker.ctaPath ?? ''}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, ticker: { ...p.ticker, ctaPath: e.target.value } }))
                }
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="tk-msg-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'نص الإعلان (عربي)' : 'Ticker Message (AR)'}
              </label>
              <input
                id="tk-msg-ar"
                dir="rtl"
                value={draft.ticker.messageAr}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, ticker: { ...p.ticker, messageAr: e.target.value } }))
                }
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="tk-msg-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'نص الإعلان (إنجليزي)' : 'Ticker Message (EN)'}
              </label>
              <input
                id="tk-msg-en"
                dir="ltr"
                value={draft.ticker.messageEn}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, ticker: { ...p.ticker, messageEn: e.target.value } }))
                }
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-border-subtle pt-4">
            <h3 className="text-sm font-extrabold text-ink">
              {isAr ? 'إعدادات سهولة الوصول الافتراضية (WCAG 2.1 AA)' : 'Default Accessibility Preferences'}
            </h3>
            <div className="flex flex-wrap gap-5">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-ink">
                <input
                  type="checkbox"
                  checked={draft.accessibility.showFloatingToolbar}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      accessibility: {
                        ...p.accessibility,
                        showFloatingToolbar: e.target.checked,
                      },
                    }))
                  }
                  className="h-4 w-4 accent-brand"
                />
                <span>{isAr ? 'إظهار أدوات سهولة الوصول في الترويسة' : 'Show Accessibility Toolbar in header'}</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-ink">
                <input
                  type="checkbox"
                  checked={draft.accessibility.enableCookieNotice}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      accessibility: {
                        ...p.accessibility,
                        enableCookieNotice: e.target.checked,
                      },
                    }))
                  }
                  className="h-4 w-4 accent-brand"
                />
                <span>{isAr ? 'تفعيل إشعار الخصوصية والبيانات' : 'Enable Privacy / Cookie Notice'}</span>
              </label>
            </div>
          </div>
        </section>
      )}

      {/* Tab 4: JSON Backup & Safe Reset */}
      {tab === 'backup' && (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft">
            <h3 className="text-base font-extrabold text-ink">
              {isAr ? 'تصدير واستيراد النسخ الاحتياطية (JSON)' : 'JSON Snapshot Export & Import'}
            </h3>
            <p className="text-xs leading-relaxed text-ink-secondary">
              {isAr
                ? 'احتفظ بنسخة كاملة من القوائم والصفحات والمنشورات والفيديوهات والبرامج والإعدادات أو استعدها على أي متصفح آخر بأمان.'
                : 'Download the complete CMS store as a validated JSON snapshot or restore a previous backup atomically.'}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-brand px-4 text-xs font-bold text-white hover:bg-brand-deep"
              >
                <Download className="h-4 w-4" />
                <span>{dict.labels.exportJson}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-border-strong bg-surface px-4 text-xs font-bold text-ink hover:bg-surface-subtle"
              >
                <Upload className="h-4 w-4 text-brand-deep" />
                <span>{dict.labels.importJson}</span>
              </button>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-red-200 bg-red-50/40 p-5 shadow-soft">
            <h3 className="text-base font-extrabold text-red-900">
              {isAr ? 'استعادة البيانات الافتراضية الموثقة' : 'Safe Reset to Verified Defaults'}
            </h3>
            <p className="text-xs leading-relaxed text-red-900/80">
              {isAr
                ? 'تعيد هذه العملية البيانات الموثقة لمؤسسة REFORM مع الإبقاء على جلستك الحالية نشطة وتسجيل لقطة استرجاع مسبقة.'
                : 'Restores verified REFORM seed records while keeping your active session logged in and saving a pre-reset snapshot.'}
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'navigation', ar: 'القوائم فقط', en: 'Navigation Only' },
                  { id: 'heroSlides', ar: 'شرائح الرئيسية', en: 'Hero Slides' },
                  { id: 'posts', ar: 'المنشورات والإصدارات', en: 'Posts & PDFs' },
                  { id: 'videos', ar: 'الفيديوهات', en: 'Videos' },
                  { id: 'all', ar: 'إعادة ضبط كاملة للموقع', en: 'Full Factory Reset' },
                ] as Array<{ id: ResetScope; ar: string; en: string }>
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setResetScope(item.id)}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold ${
                    item.id === 'all'
                      ? 'bg-red-700 text-white hover:bg-red-800'
                      : 'border border-red-200 bg-surface text-red-800 hover:bg-red-50'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{isAr ? item.ar : item.en}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Import Confirm */}
      <ConfirmDialog
        open={Boolean(pendingImport)}
        onClose={() => setPendingImport(null)}
        onConfirm={confirmImport}
        variant="primary"
        title={isAr ? 'تأكيد استيراد النسخة الاحتياطية' : 'Confirm JSON Backup Restore'}
        description={pendingImport?.summary}
        confirmLabel={isAr ? 'استيراد واستبدال' : 'Import & Restore'}
        cancelLabel={dict.labels.cancel}
      />

      {/* Reset Confirm */}
      <ConfirmDialog
        open={Boolean(resetScope)}
        onClose={() => setResetScope(null)}
        onConfirm={confirmReset}
        variant="danger"
        title={isAr ? 'تأكيد الاستعادة إلى الافتراضي؟' : 'Confirm Reset to Verified Defaults?'}
        description={
          isAr
            ? 'سيتم حفظ نسخة استرجاع في سجل المراجعات ولن يتم تسجيل خروجك.'
            : 'A revision snapshot will be captured automatically and your session will remain active.'
        }
        confirmLabel={dict.labels.reset}
        cancelLabel={dict.labels.cancel}
      />
    </div>
  );
}
