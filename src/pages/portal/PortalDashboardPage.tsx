import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FilePlus2,
  Film,
  Globe,
  LayoutDashboard,
  Lock,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { ROLE_LABELS, pickLocalized, type PortalRole, type PublicationItem } from '@/data/seedData';
import { usePlatform } from '@/context/PlatformContext';
import { SUPPORTED_LOCALES, useI18n } from '@/i18n';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { ReformLogo } from '@/components/layout/PublicLayout';

type PortalTab = 'overview' | 'cms' | 'videos' | 'impact' | 'access';

export function PortalDashboardPage() {
  const { locale, dict } = useI18n();
  const {
    currentUser,
    logout,
    switchSessionRole,
    publications,
    createPublication,
    updatePublication,
    deletePublication,
    videos,
    addVideo,
    deleteVideo,
    metrics,
    updateMetricValue,
    users,
    inquiries,
    resetDemoData,
  } = usePlatform();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<PortalTab>('cms');
  const [editingPost, setEditingPost] = useState<PublicationItem | null>(null);

  // New/Edit Post Form State
  const [postCat, setPostCat] = useState<PublicationItem['category']>('news');
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [excerptAr, setExcerptAr] = useState('');
  const [excerptEn, setExcerptEn] = useState('');
  const [bodyAr, setBodyAr] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [cmsNotice, setCmsNotice] = useState<string | null>(null);

  // Video Form State
  const [vidTitleAr, setVidTitleAr] = useState('');
  const [vidTitleEn, setVidTitleEn] = useState('');
  const [vidDescAr, setVidDescAr] = useState('');
  const [vidDescEn, setVidDescEn] = useState('');
  const [vidUrl, setVidUrl] = useState('https://www.youtube.com/embed/aqz-KE-bpKQ');
  const [vidType, setVidType] = useState<'embed' | 'upload_demo'>('embed');

  useEffect(() => {
    if (!currentUser) {
      navigate('/login', { replace: true });
    }
  }, [currentUser, navigate]);

  if (!currentUser) return null;

  const isAr = locale === 'ar';
  const roleMeta = ROLE_LABELS[currentUser.role];

  const startEdit = (pub: PublicationItem) => {
    setEditingPost(pub);
    setPostCat(pub.category);
    setTitleAr(pub.title.ar);
    setTitleEn(pub.title.en);
    setExcerptAr(pub.excerpt.ar);
    setExcerptEn(pub.excerpt.en);
    setBodyAr(pub.body.ar);
    setBodyEn(pub.body.en);
    setCmsNotice(null);
  };

  const resetPostForm = () => {
    setEditingPost(null);
    setPostCat('news');
    setTitleAr('');
    setTitleEn('');
    setExcerptAr('');
    setExcerptEn('');
    setBodyAr('');
    setBodyEn('');
  };

  const handleSavePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleAr.trim() || !titleEn.trim()) return;
    if (editingPost) {
      updatePublication(editingPost.id, {
        category: postCat,
        title: { ar: titleAr, en: titleEn },
        excerpt: { ar: excerptAr || titleAr, en: excerptEn || titleEn },
        body: { ar: bodyAr || excerptAr || titleAr, en: bodyEn || excerptEn || titleEn },
      });
      setCmsNotice(
        isAr
          ? `تم تحديث المنشور بنجاح مع الاحتفاظ بتاريخ النشر الأصلي (${editingPost.publishedAt}) دون تغيير!`
          : `Post updated while strictly retaining original publication date (${editingPost.publishedAt})!`,
      );
      resetPostForm();
    } else {
      createPublication({
        category: postCat,
        title: { ar: titleAr, en: titleEn },
        excerpt: { ar: excerptAr || titleAr, en: excerptEn || titleEn },
        body: { ar: bodyAr || excerptAr || titleAr, en: bodyEn || excerptEn || titleEn },
      });
      setCmsNotice(
        isAr
          ? 'تم نشر المنشور الجديد باللغتين وإضافته فوراً للموقع والبحث الشامل!'
          : 'New bilingual post published live to the website & global search!',
      );
      resetPostForm();
    }
  };

  const handleAddVideo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vidTitleAr.trim() || !vidTitleEn.trim() || !vidUrl.trim()) return;
    addVideo({
      category: 'documentary',
      title: { ar: vidTitleAr, en: vidTitleEn },
      description: { ar: vidDescAr || vidTitleAr, en: vidDescEn || vidTitleEn },
      sourceType: vidType,
      embedUrl: vidUrl,
      duration: '03:15',
    });
    setVidTitleAr('');
    setVidTitleEn('');
    setVidDescAr('');
    setVidDescEn('');
  };

  const tabs: Array<{ id: PortalTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: dict.portal.tabs.overview, icon: LayoutDashboard },
    { id: 'cms', label: dict.portal.tabs.cms, icon: FilePlus2 },
    { id: 'videos', label: dict.portal.tabs.videos, icon: Film },
    { id: 'impact', label: dict.portal.tabs.impact, icon: BarChart3 },
    { id: 'access', label: dict.portal.tabs.access, icon: Users },
  ];

  return (
    <div className="min-h-screen bg-canvas flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-72 shrink-0 bg-navy-brand-deep text-white flex flex-col justify-between p-5">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <ReformLogo />
            <div>
              <div className="text-sm font-black">REFORM Portals</div>
              <div className="text-[11px] text-amber-300 font-semibold">
                {isAr ? roleMeta.ar : roleMeta.en}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 text-xs space-y-2">
            <div className="font-extrabold text-white truncate">{currentUser.name}</div>
            <div className="text-slate-300 truncate">{currentUser.email}</div>
            {currentUser.isTrial && (
              <span className="inline-block rounded bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                {dict.auth.trialBadge}
              </span>
            )}
            <div className="pt-1">
              <label className="block text-[10px] text-slate-300 mb-1">{dict.portal.switchRole}</label>
              <select
                value={currentUser.role}
                onChange={(e) => switchSessionRole(e.target.value as PortalRole)}
                className="w-full rounded-xl border border-white/20 bg-navy-brand px-2.5 py-1.5 text-[11px] font-bold text-white outline-none"
              >
                {(Object.keys(ROLE_LABELS) as PortalRole[]).map((r) => (
                  <option key={r} value={r}>
                    {isAr ? ROLE_LABELS[r].ar : ROLE_LABELS[r].en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <nav className="space-y-1">
            {tabs.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition cursor-pointer ${
                    active ? 'bg-amber-brand text-navy-brand-deep' : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="text-start">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10 space-y-2">
          <Link
            to="/"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>{dict.auth.backToSite}</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 py-2 text-xs font-bold text-red-200 hover:bg-red-500/20 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{dict.portal.logout}</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 p-5 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-navy-brand">{dict.portal.title}</h1>
            <p className="text-xs text-ink-muted">{isAr ? roleMeta.descAr : roleMeta.descEn}</p>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 text-xs font-bold text-ink-secondary hover:bg-surface-subtle cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isAr ? 'استعادة الافتراضي' : 'Reset Demo'}</span>
            </button>
          </div>
        </div>

        {/* TAB 1: Overview & Kualo Readiness */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft">
                <div className="text-xs font-bold text-ink-muted">{isAr ? 'اللغات المدعومة' : 'Active Locales'}</div>
                <div className="mt-2 text-2xl font-black text-navy-brand">{SUPPORTED_LOCALES.length} / 7</div>
                <div className="mt-1 text-[11px] font-semibold text-olive-brand">AR RTL + 6 LTR</div>
              </div>
              <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft">
                <div className="text-xs font-bold text-ink-muted">{isAr ? 'المنشورات المحمية التاريخ' : 'Date-Locked Posts'}</div>
                <div className="mt-2 text-2xl font-black text-navy-brand">{publications.length}</div>
                <div className="mt-1 text-[11px] font-semibold text-amber-brand-deep">published_at locked</div>
              </div>
              <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft">
                <div className="text-xs font-bold text-ink-muted">{isAr ? 'الفيديوهات' : 'Media Videos'}</div>
                <div className="mt-2 text-2xl font-black text-navy-brand">{videos.length}</div>
                <div className="mt-1 text-[11px] font-semibold text-ink-muted">Embed &amp; MP4</div>
              </div>
              <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft">
                <div className="text-xs font-bold text-ink-muted">{isAr ? 'حسابات البوابة' : 'Portal Accounts'}</div>
                <div className="mt-2 text-2xl font-black text-navy-brand">{users.length}</div>
                <div className="mt-1 text-[11px] font-semibold text-olive-brand">4 RBAC Roles</div>
              </div>
            </div>

            <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-card space-y-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-navy-brand">
                <Globe className="h-4 w-4 text-amber-brand-deep" />
                <span>{isAr ? 'تغطية اللغات الـ 7 وخطة التسليم على Kualo (PHP/Laravel + MySQL)' : '7-Locale Matrix & Kualo Production Delivery Readiness'}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SUPPORTED_LOCALES.map((code) => (
                  <span key={code} className="inline-flex items-center gap-1.5 rounded-xl bg-olive-brand-soft px-3 py-1.5 text-xs font-bold text-olive-brand">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {code.toUpperCase()}
                  </span>
                ))}
              </div>
              <p className="text-xs text-ink-secondary leading-relaxed">
                {isAr
                  ? 'هذا النموذج يوضح تجربة المستخدم النهائية للموقع ثنائي/متعدد اللغات، وفي التنفيذ الفعلي لعطاء R/(S)/0026/2026 يتم بناء نفس البوابات والـ CMS على PHP 8.2+ / Laravel + MySQL متوافقاً 100% مع استضافة Kualo الخاصة بكم.'
                  : 'This interactive prototype demonstrates the UX & CMS workflows; final production delivery under RFQ R/(S)/0026/2026 runs on PHP 8.2+ / Laravel + MySQL fully compatible with your Kualo hosting.'}
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: Bilingual CMS & Date Guard */}
        {activeTab === 'cms' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form onSubmit={handleSavePost} className="lg:col-span-5 rounded-2xl border border-border-subtle bg-surface p-5 shadow-card space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-navy-brand">
                  {editingPost
                    ? isAr ? 'تعديل منشور مع حماية تاريخ النشر الأصلي' : 'Edit Post (Original Date Locked)'
                    : isAr ? 'إنشاء منشور جديد باللغتين' : 'Create Bilingual Post'}
                </h2>
                {editingPost && (
                  <button type="button" onClick={resetPostForm} className="text-xs font-bold text-ink-muted hover:underline cursor-pointer">
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                )}
              </div>

              {editingPost && (
                <div className="flex items-center gap-2 rounded-xl border border-olive-brand/30 bg-olive-brand-soft px-3 py-2 text-xs font-bold text-olive-brand">
                  <Lock className="h-4 w-4 shrink-0" />
                  <span>
                    {dict.labels.publishedOn}: <strong>{editingPost.publishedAt}</strong> ({dict.labels.originalDateProtected})
                  </span>
                </div>
              )}

              {cmsNotice && (
                <div className="rounded-xl bg-amber-brand-soft px-3 py-2 text-xs font-bold text-amber-brand-deep">
                  {cmsNotice}
                </div>
              )}

              <select
                value={postCat}
                onChange={(e) => setPostCat(e.target.value as PublicationItem['category'])}
                className="h-10 w-full rounded-xl border border-border-subtle px-3 text-xs font-bold"
              >
                <option value="news">News / أخبار</option>
                <option value="policy">Policy Paper / ورقة سياسات</option>
                <option value="research">Research / دراسة</option>
                <option value="factsheet">Factsheet / ورقة حقائق</option>
              </select>

              <input
                required
                value={titleAr}
                onChange={(e) => setTitleAr(e.target.value)}
                placeholder="العنوان بالعربية"
                className="h-10 w-full rounded-xl border border-border-subtle px-3 text-xs"
              />
              <input
                required
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="English Title"
                className="h-10 w-full rounded-xl border border-border-subtle px-3 text-xs"
              />
              <textarea
                rows={2}
                value={excerptAr}
                onChange={(e) => setExcerptAr(e.target.value)}
                placeholder="الملخص بالعربية"
                className="w-full rounded-xl border border-border-subtle p-2.5 text-xs"
              />
              <textarea
                rows={2}
                value={excerptEn}
                onChange={(e) => setExcerptEn(e.target.value)}
                placeholder="English Excerpt"
                className="w-full rounded-xl border border-border-subtle p-2.5 text-xs"
              />

              <button
                type="submit"
                className="w-full rounded-xl bg-navy-brand py-2.5 text-xs font-extrabold text-white hover:bg-navy-brand-mid cursor-pointer"
              >
                {editingPost
                  ? isAr ? 'حفظ التعديل (مع تثبيت التاريخ الأصلي)' : 'Save Edit (Keep Original Date)'
                  : isAr ? 'نشر مباشر في الموقع' : 'Publish Live'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {publications.map((pub) => (
                <div key={pub.id} className="rounded-2xl border border-border-subtle bg-surface p-4 shadow-soft flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded bg-navy-brand-soft px-2 py-0.5 text-[10px] font-bold uppercase text-navy-brand">
                      {pub.category}
                    </span>
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <span className="inline-flex items-center gap-1 text-olive-brand">
                        <Lock className="h-3 w-3" />
                        {pub.publishedAt}
                      </span>
                      {pub.updatedAt && (
                        <span className="rounded bg-amber-brand-soft px-2 py-0.5 text-amber-brand-deep">
                          Edited {pub.updatedAt} (×{pub.editCount})
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-sm font-extrabold text-navy-brand">{pickLocalized(pub.title, locale)}</div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => startEdit(pub)}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-brand-soft px-2.5 py-1 text-[11px] font-bold text-amber-brand-deep hover:bg-amber-brand/25 cursor-pointer"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>{isAr ? 'تعديل' : 'Edit'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePublication(pub.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: Video & Media Studio */}
        {activeTab === 'videos' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form onSubmit={handleAddVideo} className="lg:col-span-5 rounded-2xl border border-border-subtle bg-surface p-5 shadow-card space-y-3">
              <h2 className="text-sm font-black text-navy-brand">
                {isAr ? 'إضافة أو تضمين فيديو جديد' : 'Upload / Embed Video'}
              </h2>
              <select
                value={vidType}
                onChange={(e) => setVidType(e.target.value as 'embed' | 'upload_demo')}
                className="h-10 w-full rounded-xl border border-border-subtle px-3 text-xs font-bold"
              >
                <option value="embed">YouTube / Vimeo Embed URL</option>
                <option value="upload_demo">Direct MP4 Stream</option>
              </select>
              <input
                required
                value={vidTitleAr}
                onChange={(e) => setVidTitleAr(e.target.value)}
                placeholder="عنوان الفيديو بالعربية"
                className="h-10 w-full rounded-xl border border-border-subtle px-3 text-xs"
              />
              <input
                required
                value={vidTitleEn}
                onChange={(e) => setVidTitleEn(e.target.value)}
                placeholder="Video Title (English)"
                className="h-10 w-full rounded-xl border border-border-subtle px-3 text-xs"
              />
              <input
                required
                value={vidUrl}
                onChange={(e) => setVidUrl(e.target.value)}
                placeholder="https://www.youtube.com/embed/..."
                className="h-10 w-full rounded-xl border border-border-subtle px-3 text-xs"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-navy-brand py-2.5 text-xs font-extrabold text-white hover:bg-navy-brand-mid cursor-pointer"
              >
                {isAr ? 'إضافة لمركز الفيديو' : 'Add to Media Center'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {videos.map((v) => (
                <div key={v.id} className="rounded-2xl border border-border-subtle bg-surface p-4 shadow-soft flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-extrabold text-navy-brand">{pickLocalized(v.title, locale)}</div>
                    <div className="text-xs text-ink-muted">{v.sourceType} • {v.duration} • {v.publishedAt}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteVideo(v.id)}
                    className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 cursor-pointer"
                  >
                    {isAr ? 'حذف' : 'Remove'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: Impact Counters Live Editor */}
        {activeTab === 'impact' && (
          <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-card space-y-4">
            <h2 className="text-sm font-black text-navy-brand">
              {isAr ? 'تعديل عدادات الإحصائيات المتحركة (تتحدث مباشرة على الرئيسية)' : 'Live-Edit Homepage Animated Statistics Counters'}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {metrics.map((m) => (
                <div key={m.id} className="rounded-xl border border-border-subtle p-4 space-y-2">
                  <div className="text-xs font-bold text-ink-secondary">{pickLocalized(m.label, locale)}</div>
                  <input
                    type="number"
                    value={m.value}
                    onChange={(e) => updateMetricValue(m.id, Number(e.target.value) || 0)}
                    className="h-10 w-full rounded-xl border border-border-subtle px-3 text-sm font-extrabold text-navy-brand"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: Users, Trial Accounts & Inbox */}
        {activeTab === 'access' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-card space-y-3">
              <div className="flex items-center gap-2 text-sm font-black text-navy-brand">
                <ShieldCheck className="h-4 w-4 text-amber-brand-deep" />
                <span>{isAr ? 'الحسابات المسجلة والتجريبية' : 'Active & Trial Portal Accounts'}</span>
              </div>
              {users.map((u) => (
                <div key={u.id} className="rounded-xl border border-border-subtle p-3 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-navy-brand">{u.name}</div>
                    <div className="text-ink-muted">{u.email} • {u.organization}</div>
                  </div>
                  <span className="rounded-lg bg-amber-brand-soft px-2.5 py-1 font-bold text-amber-brand-deep">
                    {u.role}
                  </span>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-card space-y-3">
              <div className="text-sm font-black text-navy-brand">
                {isAr ? 'رسائل نموذج «تواصل معنا»' : 'Contact Form Inbox'}
              </div>
              {inquiries.length === 0 ? (
                <p className="text-xs text-ink-muted">
                  {isAr ? 'لا توجد رسائل بعد — أرسل رسالة من صفحة تواصل معنا لتظهر هنا.' : 'No inquiries yet — submit one from Contact page.'}
                </p>
              ) : (
                inquiries.map((inq) => (
                  <div key={inq.id} className="rounded-xl border border-border-subtle p-3 text-xs space-y-1">
                    <div className="font-bold text-navy-brand">{inq.name} ({inq.email})</div>
                    <div className="text-ink-secondary">{inq.message}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
