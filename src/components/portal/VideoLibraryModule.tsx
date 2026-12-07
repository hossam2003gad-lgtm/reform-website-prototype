import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Film,
  Pencil,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { usePlatform } from '@/context/PlatformContext';
import { parseVideoUrl } from '@/lib/mediaSanitizer';
import type { VideoCategory, VideoItem } from '@/types/cms';
import { Badge, ConfirmDialog, EmptyState, PortalHero, useToast } from '@/components/ui';

const VIDEO_CATEGORIES: VideoCategory[] = [
  'governance',
  'social_cohesion',
  'women_rights',
  'youth',
  'humanitarian',
  'resilience',
  'documentary',
];

const EMPTY_VIDEO_FORM = {
  titleAr: '',
  titleEn: '',
  descriptionAr: '',
  descriptionEn: '',
  category: 'governance' as VideoCategory,
  url: '',
  duration: '04:00',
  posterUrl: '',
  captionsAr: '',
  captionsEn: '',
  home: true,
  mediaCenter: true,
  programIds: [] as string[],
  postIds: [] as string[],
};

export function VideoLibraryModule() {
  const { locale, dict, tCategory } = useI18n();
  const isAr = locale === 'ar';
  const toast = useToast();
  const { videos, programs, posts, createVideo, updateVideo, deleteVideo } = usePlatform();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_VIDEO_FORM);
  const [deleteTarget, setDeleteTarget] = useState<VideoItem | null>(null);

  const parsedPreview = useMemo(() => parseVideoUrl(form.url), [form.url]);

  const loadForEdit = (v: VideoItem) => {
    setEditingId(v.id);
    setForm({
      titleAr: v.titleAr,
      titleEn: v.titleEn,
      descriptionAr: v.descriptionAr,
      descriptionEn: v.descriptionEn,
      category: v.category,
      url: v.url,
      duration: v.duration,
      posterUrl: v.posterUrl ?? '',
      captionsAr: v.captionsAr ?? '',
      captionsEn: v.captionsEn ?? '',
      home: Boolean(v.placements.home),
      mediaCenter: v.placements.mediaCenter !== false,
      programIds: v.placements.programIds ?? [],
      postIds: v.placements.postIds ?? [],
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_VIDEO_FORM);
  };

  const toggleSelection = (field: 'programIds' | 'postIds', id: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(id)
        ? prev[field].filter((item) => item !== id)
        : [...prev[field], id],
    }));
  };

  const handleSave = () => {
    if (!form.titleAr.trim() || !form.titleEn.trim() || !form.url.trim()) {
      toast.warning(
        isAr
          ? 'يرجى إدخال عنوان الفيديو باللغتين ورابط يوتيوب/فيميو/MP4 صالح'
          : 'Enter AR & EN titles and a valid YouTube, Vimeo, or MP4 URL',
      );
      return;
    }
    if (!parsedPreview) {
      toast.error(
        isAr
          ? 'الرابط غير مدعوم أو غير آمن — استخدم رابط YouTube أو Vimeo أو MP4 عبر HTTPS.'
          : 'Unsupported or unsafe URL. Use HTTPS YouTube, Vimeo, or direct MP4.',
      );
      return;
    }

    const payload = {
      titleAr: form.titleAr.trim(),
      titleEn: form.titleEn.trim(),
      descriptionAr: form.descriptionAr.trim(),
      descriptionEn: form.descriptionEn.trim(),
      category: form.category,
      url: form.url.trim(),
      sourceType: parsedPreview.kind,
      duration: form.duration.trim() || '03:30',
      posterUrl: form.posterUrl.trim() || parsedPreview.thumbnailUrl || undefined,
      captionsAr: form.captionsAr.trim() || undefined,
      captionsEn: form.captionsEn.trim() || undefined,
      placements: {
        home: form.home,
        mediaCenter: form.mediaCenter,
        programIds: form.programIds,
        postIds: form.postIds,
      },
    };

    const res = editingId ? updateVideo(editingId, payload) : createVideo(payload);
    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
      return;
    }
    toast.success(
      editingId
        ? isAr
          ? 'تم تحديث الفيديو ومواقع عرضه'
          : 'Video and cross-site placements updated'
        : isAr
          ? 'تمت إضافة الفيديو وتوزيعه على الصفحات المحددة'
          : 'Video added and placed across selected pages',
    );
    resetForm();
  };

  return (
    <div className="space-y-6">
      <PortalHero
        eyebrow={isAr ? 'مكتبة الوسائط الآمنة' : 'Cross-Site Video Library'}
        title={isAr ? 'إدارة الفيديوهات وتوزيعها عبر الموقع' : 'Cross-Site Video & Media Library'}
        subtitle={
          isAr
            ? 'أضف وعدّل فيديوهات يوتيوب (watch / shorts / youtu.be) أو فيميو أو MP4 مع التحقق الأمني وتوزيعها مباشرة على الرئيسية والبرامج والمقالات.'
            : 'Create, sanitize, and place YouTube, Vimeo, and MP4 videos across Homepage, Media Center, specific Programmes, and individual Posts.'
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Start 5 cols: Create / Edit Video Form */}
        <section className="space-y-4 rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft lg:col-span-5">
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <h2 className="text-sm font-extrabold text-ink">
              {editingId
                ? isAr
                  ? 'تعديل فيديو قائم'
                  : 'Edit Video'
                : isAr
                  ? 'إضافة فيديو جديد'
                  : 'Add New Video'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 rounded-lg border border-border-strong px-2.5 py-1 text-xs font-bold"
              >
                <X className="h-3.5 w-3.5" />
                <span>{dict.labels.cancel}</span>
              </button>
            )}
          </div>

          <div>
            <label htmlFor="vid-url" className="mb-1 block text-xs font-bold text-ink">
              {isAr ? 'رابط الفيديو (YouTube / Vimeo / MP4) *' : 'Video URL (YouTube / Vimeo / MP4) *'}
            </label>
            <input
              id="vid-url"
              dir="ltr"
              value={form.url}
              onChange={(e) => setForm((p) => ({ ...p, url: e.target.value }))}
              placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
              className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs text-ink"
            />
            {form.url.trim() && (
              <div className="mt-2">
                {parsedPreview ? (
                  <div className="overflow-hidden rounded-xl border border-olive-brand-border bg-olive-brand-soft/40 p-2.5">
                    <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-olive-brand-deep">
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isAr ? 'تم التحقق والتطبيع بنجاح' : 'Sanitized & Ready'}: {parsedPreview.providerLabel}
                      </span>
                    </div>
                    {parsedPreview.thumbnailUrl && (
                      <img
                        src={parsedPreview.thumbnailUrl}
                        alt={form.titleEn || 'Video thumbnail'}
                        className="aspect-video w-full rounded-lg object-cover"
                      />
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] font-semibold text-red-700">
                    {isAr
                      ? 'الرابط غير صالح. استخدم رابط YouTube أو Vimeo أو ملف MP4 مباشر.'
                      : 'Invalid URL. Provide an HTTPS YouTube, Vimeo, or direct MP4 URL.'}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="vid-t-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'العنوان (عربي) *' : 'Title (AR) *'}
              </label>
              <input
                id="vid-t-ar"
                dir="rtl"
                value={form.titleAr}
                onChange={(e) => setForm((p) => ({ ...p, titleAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="vid-t-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'العنوان (إنجليزي) *' : 'Title (EN) *'}
              </label>
              <input
                id="vid-t-en"
                dir="ltr"
                value={form.titleEn}
                onChange={(e) => setForm((p) => ({ ...p, titleEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="vid-d-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الوصف الكامل (عربي)' : 'Description (AR)'}
              </label>
              <textarea
                id="vid-d-ar"
                dir="rtl"
                rows={3}
                value={form.descriptionAr}
                onChange={(e) => setForm((p) => ({ ...p, descriptionAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="vid-d-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الوصف الكامل (إنجليزي)' : 'Description (EN)'}
              </label>
              <textarea
                id="vid-d-en"
                dir="ltr"
                rows={3}
                value={form.descriptionEn}
                onChange={(e) => setForm((p) => ({ ...p, descriptionEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="vid-cat" className="mb-1 block text-xs font-bold text-ink">
                {dict.labels.category}
              </label>
              <select
                id="vid-cat"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value as VideoCategory }))}
                className="w-full rounded-xl border border-border-strong bg-surface px-2.5 py-2 text-xs"
              >
                {VIDEO_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {tCategory(c)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="vid-dur" className="mb-1 block text-xs font-bold text-ink">
                {dict.labels.duration}
              </label>
              <input
                id="vid-dur"
                dir="ltr"
                value={form.duration}
                onChange={(e) => setForm((p) => ({ ...p, duration: e.target.value }))}
                placeholder="04:15"
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="vid-poster" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'صورة الغلاف (اختياري)' : 'Poster URL'}
              </label>
              <input
                id="vid-poster"
                dir="ltr"
                value={form.posterUrl}
                onChange={(e) => setForm((p) => ({ ...p, posterUrl: e.target.value }))}
                placeholder="Auto YouTube"
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* Captions / Transcript */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="vid-cap-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'النص البديل / التفريغ (عربي)' : 'Captions / Transcript (AR)'}
              </label>
              <textarea
                id="vid-cap-ar"
                dir="rtl"
                rows={2}
                value={form.captionsAr}
                onChange={(e) => setForm((p) => ({ ...p, captionsAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="vid-cap-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'النص البديل / التفريغ (إنجليزي)' : 'Captions / Transcript (EN)'}
              </label>
              <textarea
                id="vid-cap-en"
                dir="ltr"
                rows={2}
                value={form.captionsEn}
                onChange={(e) => setForm((p) => ({ ...p, captionsEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* Cross-Site Placement Targets */}
          <div className="space-y-3 rounded-xl border border-brand-border bg-brand-tint/60 p-3.5">
            <h3 className="text-xs font-extrabold text-brand-text">
              {isAr ? 'مواقع عرض الفيديو عبر الموقع (Cross-Site Placement)' : 'Cross-Site Placement Targets'}
            </h3>
            <div className="flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-ink">
                <input
                  type="checkbox"
                  checked={form.home}
                  onChange={(e) => setForm((p) => ({ ...p, home: e.target.checked }))}
                  className="h-4 w-4 accent-brand"
                />
                <span>{isAr ? 'الصفحة الرئيسية' : 'Homepage Showcase'}</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-ink">
                <input
                  type="checkbox"
                  checked={form.mediaCenter}
                  onChange={(e) => setForm((p) => ({ ...p, mediaCenter: e.target.checked }))}
                  className="h-4 w-4 accent-brand"
                />
                <span>{isAr ? 'مركز الفيديو والإعلام' : 'Media Center'}</span>
              </label>
            </div>

            <div>
              <span className="mb-1 block text-[11px] font-bold text-ink">
                {isAr ? 'تضمين داخل صفحات البرامج:' : 'Embed on Programme Pages:'} ({form.programIds.length})
              </span>
              <div className="portal-scroll max-h-24 space-y-1 overflow-y-auto rounded-lg border border-border-subtle bg-surface p-2">
                {programs.map((prog) => (
                  <label key={prog.id} className="flex items-center gap-2 text-xs text-ink-secondary">
                    <input
                      type="checkbox"
                      checked={form.programIds.includes(prog.id)}
                      onChange={() => toggleSelection('programIds', prog.id)}
                      className="h-3.5 w-3.5 accent-brand"
                    />
                    <span className="truncate">{isAr ? prog.titleAr : prog.titleEn}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1 block text-[11px] font-bold text-ink">
                {isAr ? 'تضمين داخل أخبار/إصدارات محددة:' : 'Embed on Specific Posts:'} ({form.postIds.length})
              </span>
              <div className="portal-scroll max-h-24 space-y-1 overflow-y-auto rounded-lg border border-border-subtle bg-surface p-2">
                {posts.slice(0, 16).map((post) => (
                  <label key={post.id} className="flex items-center gap-2 text-xs text-ink-secondary">
                    <input
                      type="checkbox"
                      checked={form.postIds.includes(post.id)}
                      onChange={() => toggleSelection('postIds', post.id)}
                      className="h-3.5 w-3.5 accent-brand"
                    />
                    <span className="truncate">{isAr ? post.titleAr : post.titleEn}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-deep"
          >
            <Plus className="h-4 w-4" />
            <span>
              {editingId
                ? isAr
                  ? 'حفظ تعديلات الفيديو'
                  : 'Save Video Changes'
                : isAr
                  ? 'إضافة الفيديو إلى المكتبة'
                  : 'Add Video to Library'}
            </span>
          </button>
        </section>

        {/* End 7 cols: Video Library Grid */}
        <section className="space-y-4 lg:col-span-7">
          {videos.length === 0 ? (
            <EmptyState
              title={isAr ? 'لا توجد فيديوهات بعد' : 'No Videos Yet'}
              icon={<Film className="h-5 w-5" />}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {videos.map((v) => (
                <article
                  key={v.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-soft"
                >
                  <div className="relative aspect-video bg-charcoal-brand">
                    {v.posterUrl ? (
                      <img
                        src={v.posterUrl}
                        alt={isAr ? v.titleAr : v.titleEn}
                        loading="lazy"
                        className="h-full w-full object-cover opacity-90"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-white/40">
                        <Play className="h-10 w-10" />
                      </div>
                    )}
                    <span className="tabular-nums absolute bottom-2 end-2 rounded-md bg-charcoal-brand-deep/85 px-2 py-0.5 text-[11px] font-bold text-white">
                      {v.duration}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="amber">{tCategory(v.sourceType)}</Badge>
                        <Badge variant="neutral">{tCategory(v.category)}</Badge>
                      </div>
                      <h3 className="mt-2 line-clamp-2 text-sm font-extrabold text-ink">
                        {isAr ? v.titleAr : v.titleEn}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-ink-secondary">
                        {isAr ? v.descriptionAr : v.descriptionEn}
                      </p>

                      {/* Placement Badges */}
                      <div className="mt-3 flex flex-wrap gap-1">
                        {v.placements.home && (
                          <Badge variant="olive" size="sm">
                            {isAr ? 'الرئيسية' : 'Home'}
                          </Badge>
                        )}
                        {v.placements.mediaCenter !== false && (
                          <Badge variant="info" size="sm">
                            {isAr ? 'مركز الفيديو' : 'Media'}
                          </Badge>
                        )}
                        {(v.placements.programIds?.length ?? 0) > 0 && (
                          <Badge variant="neutral" size="sm">
                            {v.placements.programIds?.length} {isAr ? 'برامج' : 'Programs'}
                          </Badge>
                        )}
                        {(v.placements.postIds?.length ?? 0) > 0 && (
                          <Badge variant="neutral" size="sm">
                            {v.placements.postIds?.length} {isAr ? 'منشورات' : 'Posts'}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3">
                      <button
                        type="button"
                        onClick={() => loadForEdit(v)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-subtle px-3 text-xs font-bold text-ink hover:bg-surface-subtle"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>{dict.labels.edit}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(v)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 px-2.5 text-xs font-bold text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{dict.labels.delete}</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = deleteVideo(deleteTarget.id);
          setDeleteTarget(null);
          if (res.ok) toast.success(isAr ? 'تم حذف الفيديو من المكتبة' : 'Video deleted');
        }}
        variant="danger"
        title={isAr ? 'حذف الفيديو؟' : 'Delete Video?'}
        description={
          deleteTarget
            ? isAr
              ? `سيتم إزالة «${deleteTarget.titleAr}» من كافة الصفحات المرتبطة به.`
              : `Remove "${deleteTarget.titleEn}" from the library and all linked pages.`
            : ''
        }
        confirmLabel={dict.labels.delete}
        cancelLabel={dict.labels.cancel}
      />
    </div>
  );
}
