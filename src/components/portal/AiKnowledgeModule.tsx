import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FileUp,
  FlaskConical,
  KeyRound,
  Pencil,
  Plus,
  Save,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { formatLocaleDate } from '@/i18n/config';
import { usePlatform } from '@/context/PlatformContext';
import {
  formatProviderBadgeLabel,
  sendReformChatMessage,
  type SendReformChatResult,
} from '@/lib/aiChatClient';
import { sanitizeExternalHref } from '@/lib/mediaSanitizer';
import type {
  AiProviderMode,
  KnowledgeDocument,
  KnowledgeDocumentCategory,
} from '@/types/cms';
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  Modal,
  PortalHero,
  useToast,
} from '@/components/ui';

const CATEGORIES: Array<{ id: KnowledgeDocumentCategory; ar: string; en: string }> = [
  { id: 'profile', ar: 'ملف المؤسسة والرسالة', en: 'Org Profile & Mandate' },
  { id: 'annual_report', ar: 'التقرير السنوي والأثر', en: 'Annual Report & Impact' },
  { id: 'programs', ar: 'البرامج والمشاريع', en: 'Programs & Projects' },
  { id: 'publications', ar: 'الإصدارات والأوراق', en: 'Publications & Policy' },
  { id: 'policies', ar: 'السياسات والحوكمة', en: 'Policies & Governance' },
  { id: 'faq', ar: 'الأسئلة الشائعة والتواصل', en: 'FAQ & Contact Guide' },
  { id: 'custom', ar: 'ملف مرفق مخصص', en: 'Custom Attached File' },
];

const PROVIDER_MODES: Array<{
  id: AiProviderMode;
  ar: string;
  en: string;
  hintAr: string;
  hintEn: string;
}> = [
  {
    id: 'auto_free',
    ar: 'تلقائي مجاني (DeepSeek و Qwen الصيني + Pollinations + LLM7)',
    en: 'Auto Free Chinese/Global Cascade (DeepSeek & Qwen via Pollinations + LLM7)',
    hintAr: 'موصى به — يعمل بدون مفتاح API مع تسلسل احتياطي ذكي ومحرك RAG محلي.',
    hintEn: 'Recommended — zero API key required with automatic multi-provider + local RAG fallback.',
  },
  {
    id: 'deepseek',
    ar: 'DeepSeek (نموذج صيني متقدم)',
    en: 'DeepSeek (Chinese Flagship LLM)',
    hintAr: 'يدعم مفتاح DeepSeek اختياري أو التوجيه المجاني تلقائياً.',
    hintEn: 'Supports optional DeepSeek API key or falls back to free cascade.',
  },
  {
    id: 'qwen',
    ar: 'Qwen / Alibaba Cloud (نموذج صيني ثنائي اللغة)',
    en: 'Qwen / DashScope (Bilingual Chinese LLM)',
    hintAr: 'ممتاز للعربية والإنجليزية مع دعم مفتاح DashScope الاختياري.',
    hintEn: 'Strong Arabic & English support with optional DashScope key.',
  },
  {
    id: 'openrouter',
    ar: 'OpenRouter (بوابة النماذج المجانية والمتعددة)',
    en: 'OpenRouter (Multi-Model Gateway)',
    hintAr: 'يتيح استخدام نماذج OpenRouter عبر مفتاح مخصص اختياري.',
    hintEn: 'Routes through OpenRouter using an optional custom API key.',
  },
  {
    id: 'groq',
    ar: 'Groq (استجابة فائقة السرعة)',
    en: 'Groq (Ultra-Fast Inference)',
    hintAr: 'يتطلب مفتاح Groq اختيارياً للاستجابة الفورية أو يتحول للتسلسل المجاني.',
    hintEn: 'Uses optional Groq key for low-latency replies with free fallback.',
  },
  {
    id: 'local_rag',
    ar: 'محرك معرفة REFORM المحلي فقط (بدون إنترنت خارجي)',
    en: 'Local REFORM RAG Engine Only (Offline Grounded)',
    hintAr: 'يجيب حصرياً وفوراً من ملفات المؤسسة المرفقة بدون استدعاء أي مزود خارجي.',
    hintEn: 'Answers instantaneously & strictly from attached REFORM docs with zero external API calls.',
  },
];

export function AiKnowledgeModule() {
  const { locale, dict } = useI18n();
  const isAr = locale === 'ar';
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const {
    knowledgeDocs,
    aiSettings,
    programs,
    posts,
    partners,
    opportunities,
    siteSettings,
    createKnowledgeDoc,
    updateKnowledgeDoc,
    deleteKnowledgeDoc,
    toggleKnowledgeDoc,
    updateAiSettings,
  } = usePlatform();

  // Knowledge Doc Add/Edit Modal State
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [docForm, setDocForm] = useState({
    titleAr: '',
    titleEn: '',
    category: 'custom' as KnowledgeDocumentCategory,
    summaryAr: '',
    summaryEn: '',
    content: '',
    sourceUrl: '',
    enabled: true,
  });
  const [deleteDocTarget, setDeleteDocTarget] = useState<KnowledgeDocument | null>(null);

  // Router Settings Local Form State
  const [settingsForm, setSettingsForm] = useState({
    enabled: aiSettings.enabled,
    providerMode: aiSettings.providerMode,
    modelName: aiSettings.modelName,
    greetingAr: aiSettings.greetingAr,
    greetingEn: aiSettings.greetingEn,
    customInstructions: aiSettings.customInstructions,
    showAttachedFiles: aiSettings.showAttachedFiles,
    customApiKey: aiSettings.customApiKey ?? '',
  });
  const [showApiKey, setShowApiKey] = useState(false);

  useEffect(() => {
    setSettingsForm({
      enabled: aiSettings.enabled,
      providerMode: aiSettings.providerMode,
      modelName: aiSettings.modelName,
      greetingAr: aiSettings.greetingAr,
      greetingEn: aiSettings.greetingEn,
      customInstructions: aiSettings.customInstructions,
      showAttachedFiles: aiSettings.showAttachedFiles,
      customApiKey: aiSettings.customApiKey ?? '',
    });
  }, [aiSettings]);

  // Live Chatbot Test Sandbox State
  const [testPrompt, setTestPrompt] = useState('');
  const [testLoading, setTestLoading] = useState(false);
  const [testResult, setTestResult] = useState<SendReformChatResult | null>(null);

  const enabledDocsCount = useMemo(
    () => knowledgeDocs.filter((d) => d.enabled).length,
    [knowledgeDocs],
  );
  const totalKb = useMemo(
    () => knowledgeDocs.reduce((sum, d) => sum + (d.sizeKb || 0), 0),
    [knowledgeDocs],
  );

  const categoryLabel = (cat: KnowledgeDocumentCategory) => {
    const found = CATEGORIES.find((c) => c.id === cat);
    return found ? (isAr ? found.ar : found.en) : cat;
  };

  const openAddDoc = () => {
    setEditingDocId(null);
    setDocForm({
      titleAr: '',
      titleEn: '',
      category: 'custom',
      summaryAr: '',
      summaryEn: '',
      content: '',
      sourceUrl: '',
      enabled: true,
    });
    setDocModalOpen(true);
  };

  const openEditDoc = (doc: KnowledgeDocument) => {
    setEditingDocId(doc.id);
    setDocForm({
      titleAr: doc.titleAr,
      titleEn: doc.titleEn,
      category: doc.category,
      summaryAr: doc.summaryAr,
      summaryEn: doc.summaryEn,
      content: doc.content,
      sourceUrl: doc.sourceUrl ?? '',
      enabled: doc.enabled,
    });
    setDocModalOpen(true);
  };

  const handleSaveDoc = () => {
    const titleAr = docForm.titleAr.trim() || docForm.titleEn.trim();
    const titleEn = docForm.titleEn.trim() || docForm.titleAr.trim();
    if (!titleAr || !docForm.content.trim()) {
      toast.warning(
        isAr
          ? 'أدخل عنوان الملف ومحتواه النصي أولاً.'
          : 'Please enter both a document title and text content.',
      );
      return;
    }

    const sizeKb = Math.max(1, Math.round((new Blob([docForm.content]).size / 1024) * 10) / 10);
    const payload = {
      titleAr,
      titleEn,
      category: docForm.category,
      summaryAr: docForm.summaryAr.trim() || docForm.content.slice(0, 140),
      summaryEn: docForm.summaryEn.trim() || docForm.content.slice(0, 140),
      content: docForm.content.trim(),
      sourceUrl: docForm.sourceUrl.trim() || undefined,
      enabled: docForm.enabled,
      sizeKb,
    };

    const res = editingDocId
      ? updateKnowledgeDoc(editingDocId, payload)
      : createKnowledgeDoc(payload);

    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'تعذر الحفظ') : (res.errorEn ?? 'Save failed'));
      return;
    }
    setDocModalOpen(false);
    toast.success(
      editingDocId
        ? isAr
          ? 'تم تحديث ملف المعرفة بنجاح'
          : 'Knowledge document updated'
        : isAr
          ? 'تم إرفاق ملف المعرفة للمساعد الذكي'
          : 'Knowledge document attached to AI Assistant',
    );
  };

  // Real File Upload via FileReader (.txt / .md / .json / .csv)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 250_000) {
      toast.warning(
        isAr
          ? 'الحد الأقصى لحجم الملف النصي المرفق هو 250 كيلوبايت.'
          : 'Maximum uploaded knowledge file size is 250 KB.',
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const rawText = typeof reader.result === 'string' ? reader.result.trim() : '';
      if (!rawText) {
        toast.error(isAr ? 'الملف فارغ أو تعذر قراءته.' : 'File is empty or unreadable.');
        return;
      }

      const cleanBaseName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || file.name;
      const sizeKb = Math.max(1, Math.round((file.size / 1024) * 10) / 10);
      const firstLine = rawText.split(/\r?\n/).find((l) => l.trim().length > 0)?.slice(0, 140) ?? cleanBaseName;

      const res = createKnowledgeDoc({
        titleAr: `ملف مرفق: ${cleanBaseName}`,
        titleEn: `Attached File: ${cleanBaseName}`,
        category: 'custom',
        summaryAr: firstLine,
        summaryEn: firstLine,
        content: rawText.slice(0, 60_000),
        enabled: true,
        sizeKb,
      });

      if (res.ok) {
        toast.success(
          isAr ? 'تم رفع وإرفاق الملف بنجاح!' : 'File Uploaded & Attached!',
          `${file.name} (${sizeKb} KB)`,
        );
      } else {
        toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
      }
    };
    reader.onerror = () => {
      toast.error(isAr ? 'تعذر قراءة الملف من جهازك.' : 'Could not read the selected file.');
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleSaveSettings = () => {
    const res = updateAiSettings({
      enabled: settingsForm.enabled,
      providerMode: settingsForm.providerMode,
      modelName: settingsForm.modelName.trim() || 'deepseek-r1 / qwen-2.5',
      greetingAr: settingsForm.greetingAr.trim(),
      greetingEn: settingsForm.greetingEn.trim(),
      customInstructions: settingsForm.customInstructions.trim(),
      showAttachedFiles: settingsForm.showAttachedFiles,
      customApiKey: settingsForm.customApiKey.trim() || undefined,
    });
    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'تعذر الحفظ') : (res.errorEn ?? 'Save failed'));
      return;
    }
    toast.success(
      isAr ? 'تم حفظ إعدادات المساعد الذكي وموجّه النماذج' : 'AI Assistant & LLM Router settings saved',
    );
  };

  const handleRunTest = async () => {
    const prompt = testPrompt.trim();
    if (!prompt) {
      toast.warning(isAr ? 'اكتب سؤالاً لاختبار الشات بوت.' : 'Enter a test question first.');
      return;
    }
    setTestLoading(true);
    try {
      const result = await sendReformChatMessage({
        messages: [{ role: 'user', content: prompt }],
        query: prompt,
        data: {
          knowledgeDocs,
          programs,
          posts,
          partners,
          opportunities,
          siteSettings,
        },
        aiSettings: {
          ...aiSettings,
          ...settingsForm,
        },
        locale,
      });
      setTestResult(result);
    } catch {
      toast.error(isAr ? 'تعذر تشغيل الاختبار' : 'Test reply failed');
    } finally {
      setTestLoading(false);
    }
  };

  const selectedProviderMeta =
    PROVIDER_MODES.find((p) => p.id === settingsForm.providerMode) ?? PROVIDER_MODES[0];

  return (
    <div className="space-y-6">
      <PortalHero
        variant="charcoal"
        eyebrow={
          <span className="inline-flex items-center gap-1.5">
            <Bot className="h-3.5 w-3.5 text-amber-brand-light" />
            {isAr ? 'استوديو الشات بوت الذكي وملفات المؤسسة' : 'AI Chatbot & Organization Knowledge Studio'}
          </span>
        }
        title={
          isAr
            ? 'إدارة ملفات المعرفة وموجّه النماذج المجانية والصينية'
            : 'AI Knowledge Files & Free / Chinese LLM Router'
        }
        subtitle={
          isAr
            ? 'ارفع ملفات المؤسسة والتقارير (.txt / .md / .json)، تحكم بمزود الذكاء الاصطناعي (DeepSeek / Qwen / Pollinations / Local RAG)، واختبر ردود الشات بوت مباشرة.'
            : 'Attach organization documents (.txt / .md / .json), configure the Free/Chinese LLM cascade (DeepSeek / Qwen / Pollinations / Local RAG), and test live grounded replies.'
        }
        statusBadge={
          <Badge variant={aiSettings.enabled ? 'olive' : 'amber'} dot>
            {aiSettings.enabled
              ? isAr
                ? `الشات بوت نشط • ${enabledDocsCount} ملفات`
                : `Chatbot Live • ${enabledDocsCount} Files`
              : isAr
                ? 'الشات بوت متوقف مؤقتاً'
                : 'Chatbot Paused'}
          </Badge>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.json,.csv"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-2xl bg-amber-brand-emblem px-4 text-xs font-extrabold text-charcoal-brand-deep hover:brightness-105"
            >
              <FileUp className="h-4 w-4" />
              <span>{isAr ? 'رفع ملف من جهازك (.txt / .md / .json)' : 'Upload File (.txt / .md / .json)'}</span>
            </button>
            <button
              type="button"
              onClick={openAddDoc}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 text-xs font-bold text-white hover:bg-white/15"
            >
              <Plus className="h-4 w-4" />
              <span>{isAr ? '+ إضافة ملف معرفة يدوياً' : '+ Add Knowledge Document'}</span>
            </button>
          </div>
        }
      />

      {/* PANEL 1: ATTACHED KNOWLEDGE FILES */}
      <section className="rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
          <div>
            <h2 className="text-base font-extrabold text-ink">
              {isAr ? 'ملفات معرفة المؤسسة المرفقة للشات بوت' : 'Attached Organization Knowledge Files'}
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              {isAr
                ? 'يسترجع المساعد الذكي الفقرات الموثّقة من الملفات المفعّلة تلقائياً عند الإجابة على الزوار.'
                : 'Enabled files are automatically indexed and cited by the REFORM AI Assistant during visitor chats.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="olive" dot>
              {enabledDocsCount} / {knowledgeDocs.length} {isAr ? 'مفعّل' : 'Enabled'}
            </Badge>
            <Badge variant="neutral">
              <span className="tabular-nums">{totalKb.toFixed(1)} KB</span>
            </Badge>
          </div>
        </div>

        {knowledgeDocs.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title={isAr ? 'لا توجد ملفات معرفة مرفقة بعد' : 'No Knowledge Documents Yet'}
              description={
                isAr
                  ? 'ارفع ملفاً نصياً (.txt/.md/.json) أو أضف مستنداً جديداً لتغذية المساعد الذكي.'
                  : 'Upload a .txt/.md/.json file or create a knowledge document to ground the AI Assistant.'
              }
              icon={<FileText className="h-6 w-6" />}
            />
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {knowledgeDocs.map((doc) => {
              const safeSrc = sanitizeExternalHref(doc.sourceUrl);
              return (
                <article
                  key={doc.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                    doc.enabled
                      ? 'border-border-subtle bg-canvas/50'
                      : 'border-border-subtle bg-surface-subtle/50 opacity-65'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="amber">{categoryLabel(doc.category)}</Badge>
                        <Badge variant="neutral">
                          <span className="tabular-nums">{doc.sizeKb} KB</span>
                        </Badge>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={doc.enabled}
                        aria-label={isAr ? 'تفعيل أو تعطيل الملف' : 'Toggle document enabled'}
                        onClick={() => {
                          const res = toggleKnowledgeDoc(doc.id);
                          if (res.ok) {
                            toast.info(
                              doc.enabled
                                ? isAr
                                  ? 'تم إيقاف استخدام الملف في الشات بوت'
                                  : 'Document excluded from AI'
                                : isAr
                                  ? 'تم تفعيل الملف في الشات بوت'
                                  : 'Document enabled for AI',
                            );
                          }
                        }}
                        className={`relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors ${
                          doc.enabled ? 'bg-olive-brand' : 'bg-border-strong'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                            doc.enabled
                              ? 'translate-x-5 rtl:-translate-x-5'
                              : 'translate-x-1 rtl:-translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    <h3 className="mt-2.5 text-sm font-extrabold text-ink">
                      {isAr ? doc.titleAr : doc.titleEn}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                      {isAr ? doc.summaryAr : doc.summaryEn}
                    </p>
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-2.5 text-[11px] text-ink-muted">
                    <span className="tabular-nums">
                      {formatLocaleDate(doc.updatedAt, locale)}
                    </span>
                    <div className="inline-flex items-center gap-1.5">
                      {safeSrc && (
                        <a
                          href={safeSrc}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-7 items-center gap-1 rounded-lg border border-border-subtle bg-surface px-2 text-[11px] font-bold text-ink-secondary hover:text-ink"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditDoc(doc)}
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-border-subtle bg-surface px-2.5 text-[11px] font-bold text-ink hover:bg-surface-subtle"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>{dict.labels.edit}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteDocTarget(doc)}
                        aria-label={dict.labels.delete}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-200 bg-surface text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* PANEL 2 & PANEL 3: LLM ROUTER SETTINGS + LIVE TEST SANDBOX */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Free / Chinese LLM Router Settings Panel */}
        <section className="rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-soft xl:col-span-7">
          <div className="flex items-center justify-between border-b border-border-subtle pb-3.5">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-brand-deep" />
              <h2 className="text-sm font-extrabold text-ink">
                {isAr
                  ? 'إعدادات موجّه الذكاء الاصطناعي المجاني والصيني'
                  : 'Free / Chinese LLM Router Settings'}
              </h2>
            </div>
            <Badge variant="amber">{settingsForm.providerMode}</Badge>
          </div>

          <div className="mt-4 space-y-4">
            {/* Master Toggles */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-border-subtle bg-canvas/60 px-4 py-3">
                <span className="text-xs font-extrabold text-ink">
                  {isAr ? 'تفعيل الشات بوت على الموقع' : 'Enable Public AI Chatbot'}
                </span>
                <input
                  type="checkbox"
                  checked={settingsForm.enabled}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, enabled: e.target.checked }))}
                  className="h-4 w-4 accent-olive-brand"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-border-subtle bg-canvas/60 px-4 py-3">
                <span className="text-xs font-extrabold text-ink">
                  {isAr ? 'إظهار قائمة الملفات المرفقة للزوار' : 'Show Attached Org Files to Visitors'}
                </span>
                <input
                  type="checkbox"
                  checked={settingsForm.showAttachedFiles}
                  onChange={(e) =>
                    setSettingsForm((p) => ({ ...p, showAttachedFiles: e.target.checked }))
                  }
                  className="h-4 w-4 accent-brand"
                />
              </label>
            </div>

            {/* Provider Mode & Model Name */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ai-provider" className="mb-1 block text-xs font-bold text-ink">
                  {isAr ? 'وضع التوجيه والمزود (Provider Mode)' : 'LLM Provider Mode'}
                </label>
                <select
                  id="ai-provider"
                  value={settingsForm.providerMode}
                  onChange={(e) =>
                    setSettingsForm((p) => ({
                      ...p,
                      providerMode: e.target.value as AiProviderMode,
                    }))
                  }
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs font-bold"
                >
                  {PROVIDER_MODES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {isAr ? m.ar : m.en}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-ink-muted">
                  {isAr ? selectedProviderMeta.hintAr : selectedProviderMeta.hintEn}
                </p>
              </div>
              <div>
                <label htmlFor="ai-model" className="mb-1 block text-xs font-bold text-ink">
                  {isAr ? 'اسم النموذج المفضّل' : 'Preferred Model Name'}
                </label>
                <input
                  id="ai-model"
                  dir="ltr"
                  value={settingsForm.modelName}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, modelName: e.target.value }))}
                  placeholder="deepseek-r1 / qwen-2.5"
                  className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs font-semibold"
                />
              </div>
            </div>

            {/* Optional Masked API Key Input with Secret Hygiene Notice */}
            <div className="rounded-2xl border border-brand-border/70 bg-brand-tint/40 p-3.5">
              <label htmlFor="ai-key" className="mb-1 flex items-center gap-1.5 text-xs font-extrabold text-ink">
                <KeyRound className="h-3.5 w-3.5 text-brand-deep" />
                <span>
                  {isAr ? 'مفتاح API اختياري (مخفي وآمن)' : 'Optional Custom API Key (Masked)'}
                </span>
              </label>
              <div className="relative mt-1.5">
                <input
                  id="ai-key"
                  type={showApiKey ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete="off"
                  value={settingsForm.customApiKey}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, customApiKey: e.target.value }))}
                  placeholder="sk-..."
                  className="w-full rounded-xl border border-border-strong bg-surface py-2 pe-10 ps-3 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey((v) => !v)}
                  aria-label={showApiKey ? 'Hide key' : 'Show key'}
                  className="absolute end-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-muted hover:text-ink"
                >
                  {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-ink-secondary">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-deep" />
                <span>
                  {isAr
                    ? 'حماية الأسرار: هذا المفتاح اختياري بالكامل ولا يتم تضمينه أو تصديره أبداً في ملفات النسخ الاحتياطي JSON.'
                    : 'Secret Hygiene: This key is optional and is automatically redacted/excluded from all JSON backups and exports.'}
                </span>
              </p>
            </div>

            {/* Custom Bilingual Greetings */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ai-gr-ar" className="mb-1 block text-xs font-bold text-ink">
                  {isAr ? 'رسالة الترحيب (عربي)' : 'Chatbot Greeting (AR)'}
                </label>
                <textarea
                  id="ai-gr-ar"
                  dir="rtl"
                  rows={2}
                  value={settingsForm.greetingAr}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, greetingAr: e.target.value }))}
                  className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="ai-gr-en" className="mb-1 block text-xs font-bold text-ink">
                  {isAr ? 'رسالة الترحيب (إنجليزي)' : 'Chatbot Greeting (EN)'}
                </label>
                <textarea
                  id="ai-gr-en"
                  dir="ltr"
                  rows={2}
                  value={settingsForm.greetingEn}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, greetingEn: e.target.value }))}
                  className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
                />
              </div>
            </div>

            {/* Custom System Instructions */}
            <div>
              <label htmlFor="ai-sys" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'تعليمات النظام والضوابط المؤسسية' : 'Custom System Instructions'}
              </label>
              <textarea
                id="ai-sys"
                rows={3}
                value={settingsForm.customInstructions}
                onChange={(e) =>
                  setSettingsForm((p) => ({ ...p, customInstructions: e.target.value }))
                }
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSaveSettings}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl bg-brand px-5 text-sm font-extrabold text-white hover:bg-brand-deep"
              >
                <Save className="h-4 w-4" />
                <span>{isAr ? 'حفظ إعدادات المساعد الذكي' : 'Save AI Settings'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Live Chatbot Test Sandbox */}
        <section className="flex flex-col justify-between rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-soft xl:col-span-5">
          <div>
            <div className="flex items-center justify-between border-b border-border-subtle pb-3.5">
              <div className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-olive-brand-deep" />
                <h2 className="text-sm font-extrabold text-ink">
                  {isAr ? 'مختبر اختبار ردود الشات بوت المباشر' : 'Live Chatbot Test Sandbox'}
                </h2>
              </div>
              <Badge variant="olive">RAG + Cascade</Badge>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-ink-muted">
              {isAr
                ? 'جرّب سؤالاً كما يطرحه الزائر للتحقق من دقة الاستشهاد بالملفات المرفقة والمزود الفعّال.'
                : 'Send a live test question to verify grounded citations from your attached files and active LLM provider.'}
            </p>

            {/* Quick sample test chips */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(isAr
                ? [
                    'ما أبرز إنجازات REFORM في التقرير السنوي 2024؟',
                    'كيف أتواصل مع مكتب رام الله أو غزة؟',
                    'اذكر أحدث الأوراق السياساتية المتاحة PDF',
                  ]
                : [
                    'What are REFORM 2024 annual impact figures?',
                    'How can I contact the Ramallah or Gaza office?',
                    'List available REFORM PDF policy papers',
                  ]
              ).map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setTestPrompt(sample)}
                  className="rounded-full border border-border-subtle bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ink-secondary hover:border-brand-border hover:text-ink"
                >
                  {sample}
                </button>
              ))}
            </div>

            <div className="mt-4 flex gap-2">
              <input
                value={testPrompt}
                onChange={(e) => setTestPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !testLoading) {
                    void handleRunTest();
                  }
                }}
                placeholder={
                  isAr ? 'اكتب سؤالاً للاختبار...' : 'Type a test question for the chatbot...'
                }
                className="min-w-0 flex-1 rounded-2xl border border-border-strong bg-canvas/50 px-3.5 py-2.5 text-xs"
              />
              <button
                type="button"
                disabled={testLoading}
                onClick={() => void handleRunTest()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-charcoal-brand px-4 text-xs font-extrabold text-amber-brand-light hover:bg-charcoal-brand-mid disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>
                  {testLoading
                    ? isAr
                      ? 'جارٍ الاختبار...'
                      : 'Testing...'
                    : isAr
                      ? 'اختبار الرد'
                      : 'Test Reply'}
                </span>
              </button>
            </div>

            {/* Test Result Box */}
            {testResult && (
              <div className="mt-4 space-y-3 rounded-2xl border border-brand-border/60 bg-canvas/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant={testResult.usedLocalRag ? 'olive' : 'amber'} dot>
                    <Sparkles className="h-3 w-3" />
                    <span>
                      {testResult.providerLabel ||
                        formatProviderBadgeLabel(testResult.providerId, testResult.model, locale)}
                    </span>
                  </Badge>
                  {testResult.model && (
                    <span className="font-mono text-[10px] text-ink-muted" dir="ltr">
                      {testResult.model}
                    </span>
                  )}
                </div>

                <div className="max-h-60 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-ink">
                  {testResult.reply}
                </div>

                {testResult.citations.length > 0 && (
                  <div className="border-t border-border-subtle pt-2.5">
                    <p className="mb-1.5 text-[11px] font-extrabold text-ink-muted">
                      {isAr ? 'المصادر والملفات المستشهد بها:' : 'Matched Citations:'}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {testResult.citations.map((c) => (
                        <Badge key={c.id} variant="neutral" size="sm">
                          {c.title}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Add / Edit Knowledge Document Modal */}
      <Modal
        open={docModalOpen}
        onClose={() => setDocModalOpen(false)}
        size="lg"
        title={
          editingDocId
            ? isAr
              ? 'تعديل ملف المعرفة المرفق'
              : 'Edit Attached Knowledge Document'
            : isAr
              ? 'إضافة ملف معرفة جديد للشات بوت'
              : 'Add New Knowledge Document'
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setDocModalOpen(false)}
              className="min-h-[40px] rounded-2xl border border-border-strong px-4 text-sm font-semibold"
            >
              {dict.labels.cancel}
            </button>
            <button
              type="button"
              onClick={handleSaveDoc}
              className="min-h-[40px] rounded-2xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-deep"
            >
              {dict.labels.save}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="doc-tar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'عنوان الملف (عربي) *' : 'Document Title (AR) *'}
              </label>
              <input
                id="doc-tar"
                dir="rtl"
                value={docForm.titleAr}
                onChange={(e) => setDocForm((p) => ({ ...p, titleAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="doc-ten" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'عنوان الملف (إنجليزي) *' : 'Document Title (EN) *'}
              </label>
              <input
                id="doc-ten"
                dir="ltr"
                value={docForm.titleEn}
                onChange={(e) => setDocForm((p) => ({ ...p, titleEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="doc-cat" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'التصنيف' : 'Category'}
              </label>
              <select
                id="doc-cat"
                value={docForm.category}
                onChange={(e) =>
                  setDocForm((p) => ({
                    ...p,
                    category: e.target.value as KnowledgeDocumentCategory,
                  }))
                }
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs font-bold"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isAr ? c.ar : c.en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="doc-url" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'رابط المصدر أو PDF (اختياري)' : 'Source / PDF URL (Optional)'}
              </label>
              <input
                id="doc-url"
                dir="ltr"
                value={docForm.sourceUrl}
                onChange={(e) => setDocForm((p) => ({ ...p, sourceUrl: e.target.value }))}
                placeholder="https://reform.ps/..."
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="doc-sar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'ملخص قصير (عربي)' : 'Short Summary (AR)'}
              </label>
              <input
                id="doc-sar"
                dir="rtl"
                value={docForm.summaryAr}
                onChange={(e) => setDocForm((p) => ({ ...p, summaryAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="doc-sen" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'ملخص قصير (إنجليزي)' : 'Short Summary (EN)'}
              </label>
              <input
                id="doc-sen"
                dir="ltr"
                value={docForm.summaryEn}
                onChange={(e) => setDocForm((p) => ({ ...p, summaryEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label htmlFor="doc-content" className="mb-1 block text-xs font-bold text-ink">
              {isAr ? 'محتوى المعرفة الكامل (يقرؤه الشات بوت) *' : 'Full Knowledge Content *'}
            </label>
            <textarea
              id="doc-content"
              rows={8}
              value={docForm.content}
              onChange={(e) => setDocForm((p) => ({ ...p, content: e.target.value }))}
              placeholder={
                isAr
                  ? 'الصق نص التقرير أو دليل الإجراءات أو الأسئلة الشائعة هنا...'
                  : 'Paste institutional facts, annual report summaries, policies, or FAQs here...'
              }
              className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs leading-relaxed"
            />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteDocTarget)}
        onClose={() => setDeleteDocTarget(null)}
        onConfirm={() => {
          if (!deleteDocTarget) return;
          const res = deleteKnowledgeDoc(deleteDocTarget.id);
          setDeleteDocTarget(null);
          if (res.ok) toast.success(isAr ? 'تم حذف ملف المعرفة' : 'Knowledge document deleted');
          else toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
        }}
        variant="danger"
        title={isAr ? 'حذف ملف المعرفة من الشات بوت؟' : 'Delete Knowledge Document?'}
        description={
          deleteDocTarget ? (isAr ? deleteDocTarget.titleAr : deleteDocTarget.titleEn) : undefined
        }
        confirmLabel={dict.labels.delete}
        cancelLabel={dict.labels.cancel}
      />
    </div>
  );
}
