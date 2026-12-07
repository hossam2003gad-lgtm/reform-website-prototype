import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Cpu,
  FileDown,
  FileText,
  FolderOpen,
  Paperclip,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ReformEmblem } from '@/components/brand/ReformLogo';
import { useI18n } from '@/i18n/I18nContext';
import {
  formatProviderBadgeLabel,
  sendReformChatMessage,
  type AiAssistantSettings,
  type ChatTurnMessage,
} from '@/lib/aiChatClient';
import { sanitizeExternalHref } from '@/lib/mediaSanitizer';
import {
  mergeKnowledgeDocs,
  type ChatCitation,
  type KnowledgeDocItem,
} from '@/lib/reformKnowledgeBase';
import { recordInteraction } from '@/lib/visitorAnalytics';
import type {
  OpportunityItem,
  PartnerItem,
  ProgramItem,
  PublishingItem,
  SiteSettingsConfig,
} from '@/types/cms';

export interface ReformChatbotWidgetProps {
  knowledgeDocs?: KnowledgeDocItem[];
  programs?: ProgramItem[];
  posts?: PublishingItem[];
  partners?: PartnerItem[];
  opportunities?: OpportunityItem[];
  siteSettings?: Partial<SiteSettingsConfig> | null;
  aiSettings?: AiAssistantSettings | null;
  onNavigate?: (path: string) => void;
}

interface UiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  citations?: ChatCitation[];
  providerLabel?: string;
  usedLocalRag?: boolean;
}

const MAX_UPLOAD_BYTES = 40_000;

const STARTER_CHIPS = {
  ar: [
    'ما هي برامج ريفورم؟',
    'كيف أقدم على عطاء أو تطوع؟',
    'أعطني أحدث التقارير والإصدارات',
    'معلومات التواصل ومقر رام الله وغزة',
  ],
  en: [
    "What are REFORM's core programs?",
    'How can I apply for a tender or volunteer?',
    'Show me the latest reports & publications',
    'Contact info & Ramallah / Gaza offices',
  ],
} as const;

function createMessageId(): string {
  return `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function ReformChatbotWidget({
  knowledgeDocs = [],
  programs = [],
  posts = [],
  partners = [],
  opportunities = [],
  siteSettings = null,
  aiSettings = null,
  onNavigate,
}: ReformChatbotWidgetProps) {
  const { locale, isRtl, dir, localizePath } = useI18n();
  const routerNavigate = useNavigate();
  const location = useLocation();
  const prefersReduced = useReducedMotion();

  const [isOpen, setIsOpen] = useState(false);
  const [filesDrawerOpen, setFilesDrawerOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [sessionNotes, setSessionNotes] = useState<KnowledgeDocItem[]>([]);
  const [activeEngineLabel, setActiveEngineLabel] = useState<string>(() =>
    formatProviderBadgeLabel(
      aiSettings?.providerMode === 'local_rag' ? 'local_rag' : 'pollinations',
      undefined,
      locale,
    ),
  );

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isAr = locale === 'ar';

  const welcomeMessage = useMemo<UiChatMessage>(() => {
    const customAr = (aiSettings?.greetingAr || aiSettings?.welcomeMessageAr)?.trim();
    const customEn = (aiSettings?.greetingEn || aiSettings?.welcomeMessageEn)?.trim();
    return {
      id: 'welcome',
      role: 'assistant',
      content: isAr
        ? customAr ||
          'أهلاً بك في مساعد مؤسسة ريفورم الذكي. يمكنني مساعدتك بالاستفسار عن برامجنا ومشاريعنا، الـ 17 إصداراً وتقريراً بصيغة PDF، فرص العطاءات والتطوع، أو مقرات رام الله وقطاع غزة — كما يمكنك إرفاق ملف نصي وسؤالي عنه.'
        : customEn ||
          "Welcome to REFORM's AI Assistant. Ask me about our programmes, our 17 verified PDF reports, open tenders & volunteering, or our Ramallah & Gaza offices — you can also attach a local .txt/.md note to discuss.",
      timestamp: new Date().toISOString(),
      providerLabel: formatProviderBadgeLabel(
        aiSettings?.providerMode === 'local_rag' ? 'local_rag' : 'pollinations',
        aiSettings?.modelName,
        locale,
      ),
    };
  }, [
    isAr,
    locale,
    aiSettings?.greetingAr,
    aiSettings?.greetingEn,
    aiSettings?.welcomeMessageAr,
    aiSettings?.welcomeMessageEn,
    aiSettings?.providerMode,
    aiSettings?.modelName,
  ]);

  const [messages, setMessages] = useState<UiChatMessage[]>([welcomeMessage]);

  // Keep welcome message aligned with active locale when conversation hasn't started
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome') {
        return [welcomeMessage];
      }
      return prev;
    });
    setActiveEngineLabel(
      formatProviderBadgeLabel(
        aiSettings?.providerMode === 'local_rag' ? 'local_rag' : 'pollinations',
        undefined,
        locale,
      ),
    );
  }, [welcomeMessage, aiSettings?.providerMode, locale]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
    }
  }, [messages, isSending, isOpen, prefersReduced]);

  // Focus input when opening chat
  useEffect(() => {
    if (!isOpen) return;
    const id = window.setTimeout(() => inputRef.current?.focus(), 140);
    return () => window.clearTimeout(id);
  }, [isOpen]);

  // Close panel on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const combinedKnowledgeDocs = useMemo<KnowledgeDocItem[]>(() => {
    const baseDocs = mergeKnowledgeDocs(knowledgeDocs);
    return [...sessionNotes, ...baseDocs];
  }, [knowledgeDocs, sessionNotes]);

  const handleNavigateInternal = useCallback(
    (rawPath: string) => {
      const target = localizePath(rawPath);
      if (onNavigate) {
        onNavigate(target);
      } else {
        routerNavigate(target);
      }
      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setIsOpen(false);
      }
    },
    [localizePath, onNavigate, routerNavigate],
  );

  const sendQuery = useCallback(
    async (rawQuery: string) => {
      const query = rawQuery.trim();
      if (!query || isSending) return;

      const userMsg: UiChatMessage = {
        id: createMessageId(),
        role: 'user',
        content: query,
        timestamp: new Date().toISOString(),
      };

      const historyForApi: ChatTurnMessage[] = [
        ...messages
          .filter((m) => m.id !== 'welcome')
          .map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: query },
      ];

      setMessages((prev) => [...prev, userMsg]);
      setInputValue('');
      setIsSending(true);
      setFilesDrawerOpen(false);

      recordInteraction('chatbot_ask', query.slice(0, 90), location.pathname);

      try {
        const result = await sendReformChatMessage({
          messages: historyForApi,
          query,
          data: {
            knowledgeDocs: combinedKnowledgeDocs,
            programs,
            posts,
            partners,
            opportunities,
            siteSettings,
          },
          aiSettings,
          locale,
        });

        setActiveEngineLabel(result.providerLabel);
        setMessages((prev) => [
          ...prev,
          {
            id: createMessageId(),
            role: 'assistant',
            content: result.reply,
            timestamp: new Date().toISOString(),
            citations: result.citations,
            providerLabel: result.providerLabel,
            usedLocalRag: result.usedLocalRag,
          },
        ]);
      } finally {
        setIsSending(false);
      }
    },
    [
      isSending,
      messages,
      location.pathname,
      combinedKnowledgeDocs,
      programs,
      posts,
      partners,
      opportunities,
      siteSettings,
      aiSettings,
      locale,
    ],
  );

  const handleFormSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void sendQuery(inputValue);
  };

  const handleResetChat = () => {
    setMessages([welcomeMessage]);
    setUploadError(null);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const allowed =
      lowerName.endsWith('.txt') ||
      lowerName.endsWith('.md') ||
      lowerName.endsWith('.markdown') ||
      lowerName.endsWith('.csv');

    if (!allowed) {
      setUploadError(
        isAr
          ? 'يرجى اختيار ملف نصي بصيغة .txt أو .md فقط.'
          : 'Please select a plain text (.txt or .md) file only.',
      );
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError(
        isAr
          ? 'الحد الأقصى لحجم الملف النصي هو 40 كيلوبايت.'
          : 'Maximum text note size is 40 KB.',
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result.trim() : '';
      if (!content) {
        setUploadError(isAr ? 'الملف فارغ.' : 'The selected file is empty.');
        return;
      }

      const newNote: KnowledgeDocItem = {
        id: `session_doc_${Date.now().toString(36)}`,
        titleAr: file.name,
        titleEn: file.name,
        fileName: file.name,
        category: 'session',
        contentAr: content.slice(0, 6000),
        contentEn: content.slice(0, 6000),
        updatedAt: new Date().toISOString().slice(0, 10),
        enabled: true,
        isSessionUpload: true,
      };
      setSessionNotes((prev) => [newNote, ...prev].slice(0, 3));
    };
    reader.onerror = () => {
      setUploadError(
        isAr ? 'تعذّرت قراءة الملف المحلي.' : 'Could not read the selected file.',
      );
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleRemoveSessionNote = (id: string) => {
    setSessionNotes((prev) => prev.filter((item) => item.id !== id));
  };

  if (aiSettings?.enabled === false) {
    return null;
  }

  const assistantTitle = isAr
    ? aiSettings?.assistantNameAr?.trim() || 'مساعد ريفورم الذكي'
    : aiSettings?.assistantNameEn?.trim() || 'REFORM AI Assistant';

  const isReducedMotion =
    Boolean(prefersReduced) ||
    (typeof document !== 'undefined' &&
      document.documentElement.getAttribute('data-motion') === 'reduced');

  const showFilesFeature = aiSettings?.showAttachedFiles !== false;
  const allowVisitorUpload = aiSettings?.allowVisitorFileUpload !== false;
  const starterChips = STARTER_CHIPS[locale];

  return (
    <div dir={dir} data-no-print="true" className="no-print">
      <AnimatePresence mode="wait">
        {!isOpen ? (
          <motion.button
            key="reform-chat-launcher"
            type="button"
            onClick={() => setIsOpen(true)}
            aria-label={
              isAr
                ? 'فتح مساعد مؤسسة ريفورم الذكي'
                : 'Open REFORM AI Assistant'
            }
            aria-expanded={false}
            initial={isReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 10 }}
            animate={isReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={isReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 8 }}
            whileHover={isReducedMotion ? undefined : { y: -2, scale: 1.02 }}
            whileTap={isReducedMotion ? undefined : { scale: 0.97 }}
            transition={{ duration: isReducedMotion ? 0.1 : 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-24 md:bottom-6 end-4 sm:end-6 z-40 group inline-flex items-center gap-2.5 rounded-full border border-amber-brand-border/80 bg-charcoal-brand px-3.5 py-2.5 text-white shadow-floating transition-colors hover:bg-charcoal-brand-mid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-brand"
          >
            <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/10 ring-2 ring-amber-brand-light/70">
              <ReformEmblem size={26} inverted />
              <span
                className="absolute -top-0.5 -end-0.5 flex h-2.5 w-2.5"
                aria-hidden="true"
              >
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-brand-light opacity-70" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-brand-light ring-2 ring-charcoal-brand" />
              </span>
            </span>

            <span className="hidden sm:flex flex-col items-start pe-1 text-start leading-tight">
              <span className="text-xs font-bold text-white">
                {isAr ? 'مساعد ريفورم الذكي' : 'REFORM AI Assistant'}
              </span>
              <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-amber-brand-light">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {isAr ? 'اسأل عن البرامج والإصدارات' : 'Ask about programmes & PDFs'}
              </span>
            </span>
          </motion.button>
        ) : (
          <motion.section
            key="reform-chat-panel"
            role="dialog"
            aria-label={assistantTitle}
            initial={isReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }}
            animate={isReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={isReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.97 }}
            transition={{ duration: isReducedMotion ? 0.1 : 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-20 md:bottom-6 end-3 sm:end-6 z-40 flex w-[min(410px,calc(100vw-1.5rem))] h-[min(600px,calc(100dvh-7rem))] flex-col overflow-hidden rounded-[1.75rem] border border-border-subtle bg-surface text-ink shadow-floating"
          >
            {/* Header */}
            <header className="relative shrink-0 border-b border-white/10 bg-charcoal-brand px-4 py-3.5 text-white">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-amber-brand-light/45">
                    <ReformEmblem size={28} inverted />
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold text-white sm:text-[15px]">
                      {assistantTitle}
                    </h2>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-brand/20 px-2 py-0.5 text-[10px] font-semibold text-amber-brand-light ring-1 ring-amber-brand-light/30">
                        <Cpu className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                        <span className="truncate max-w-[180px]">{activeEngineLabel}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={handleResetChat}
                    title={isAr ? 'محادثة جديدة' : 'New conversation'}
                    aria-label={isAr ? 'محادثة جديدة' : 'New conversation'}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-white/75 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    title={isAr ? 'إغلاق المساعد' : 'Close assistant'}
                    aria-label={isAr ? 'إغلاق المساعد' : 'Close assistant'}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-white/75 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Attached Org Files Toggle Bar */}
              {showFilesFeature && (
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setFilesDrawerOpen((prev) => !prev)}
                    aria-expanded={filesDrawerOpen}
                    className="inline-flex w-full items-center justify-between gap-2 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-medium text-white/90 transition-colors hover:bg-white/15"
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <FolderOpen className="h-3.5 w-3.5 shrink-0 text-amber-brand-light" aria-hidden="true" />
                      <span className="truncate">
                        {isAr ? 'ملفات المؤسسة المرفقة' : 'Attached Org Files'}
                      </span>
                      <span className="rounded-full bg-amber-brand px-1.5 py-0.5 text-[10px] font-bold text-charcoal-brand-deep tabular-nums">
                        {combinedKnowledgeDocs.length}
                      </span>
                    </span>
                    {filesDrawerOpen ? (
                      <ChevronUp className="h-3.5 w-3.5 shrink-0 text-white/70" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-white/70" aria-hidden="true" />
                    )}
                  </button>
                </div>
              )}
            </header>

            {/* Toggleable Attached Org Files & Visitor Upload Drawer */}
            <AnimatePresence initial={false}>
              {showFilesFeature && filesDrawerOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: isReducedMotion ? 0.08 : 0.2 }}
                  className="shrink-0 overflow-hidden border-b border-border-subtle bg-canvas-warm"
                >
                  <div className="portal-scroll max-h-52 overflow-y-auto px-3.5 py-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold text-ink-secondary">
                        {isAr
                          ? 'ملفات المعرفة الموثّقة التي يستند إليها المساعد:'
                          : 'Verified REFORM knowledge files grounding this assistant:'}
                      </p>

                      {allowVisitorUpload && (
                        <>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept=".txt,.md,.markdown,.csv"
                            onChange={handleFileUpload}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-brand-border bg-amber-brand-soft px-2 py-1 text-[11px] font-bold text-brand-text transition-colors hover:bg-amber-brand-border/50"
                          >
                            <Paperclip className="h-3 w-3" aria-hidden="true" />
                            <span>{isAr ? 'إرفاق .txt / .md' : 'Attach .txt/.md'}</span>
                          </button>
                        </>
                      )}
                    </div>

                    {uploadError && (
                      <p className="rounded-lg bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-700">
                        {uploadError}
                      </p>
                    )}

                    <ul className="space-y-1.5">
                      {combinedKnowledgeDocs.map((doc) => {
                        const docTitle = isAr ? doc.titleAr : doc.titleEn || doc.titleAr;
                        return (
                          <li
                            key={doc.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface px-2.5 py-2 text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <FileText
                                className={`h-3.5 w-3.5 shrink-0 ${
                                  doc.isSessionUpload ? 'text-olive-brand' : 'text-amber-brand-deep'
                                }`}
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-ink">{docTitle}</p>
                                <p className="truncate text-[10px] text-ink-muted">
                                  {doc.isSessionUpload
                                    ? isAr
                                      ? 'مرفق من جهازك (لهذه الجلسة فقط)'
                                      : 'Attached by you (session-only)'
                                    : doc.fileName ||
                                      (isAr ? doc.summaryAr : doc.summaryEn) ||
                                      (isAr ? 'ملف مؤسسي موثّق' : 'Verified org file')}
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  void sendQuery(
                                    isAr
                                      ? `لخّص لي أبرز ما ورد في ملف: ${docTitle}`
                                      : `Summarize the key highlights from: ${docTitle}`,
                                  )
                                }
                                className="rounded-lg bg-surface-subtle px-2 py-1 text-[10px] font-bold text-ink-secondary transition-colors hover:bg-amber-brand-soft hover:text-brand-text"
                              >
                                {isAr ? 'اسأل عنه' : 'Ask'}
                              </button>
                              {doc.isSessionUpload && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSessionNote(doc.id)}
                                  aria-label={isAr ? 'إزالة الملف المرفق' : 'Remove attached note'}
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-ink-muted hover:bg-red-50 hover:text-red-700"
                                >
                                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Messages Feed */}
            <div
              className="portal-scroll flex-1 overflow-y-auto bg-canvas/55 px-3.5 py-4 space-y-3.5"
              aria-live="polite"
            >
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-line ${
                        isUser
                          ? 'rounded-be-md bg-charcoal-brand text-white shadow-xs'
                          : 'rounded-bs-md border border-border-subtle bg-surface text-ink shadow-xs'
                      }`}
                    >
                      {msg.content}
                    </div>

                    {/* Clickable Internal Route & PDF Download Citations */}
                    {!isUser && msg.citations && msg.citations.length > 0 && (
                      <div className="mt-2 flex max-w-[95%] flex-wrap gap-1.5">
                        {msg.citations.map((citation) => {
                          const safeExternal = citation.externalUrl
                            ? sanitizeExternalHref(citation.externalUrl)
                            : null;

                          return (
                            <React.Fragment key={citation.id}>
                              {citation.path && (
                                <button
                                  type="button"
                                  onClick={() => handleNavigateInternal(citation.path!)}
                                  className="inline-flex items-center gap-1 rounded-full border border-amber-brand-border bg-amber-brand-tint px-2.5 py-1 text-[11px] font-semibold text-brand-text transition-colors hover:bg-amber-brand-soft"
                                >
                                  <span className="max-w-[200px] truncate">{citation.title}</span>
                                  <ArrowUpRight
                                    className={`h-3 w-3 shrink-0 ${isRtl ? 'rtl-flip' : ''}`}
                                    aria-hidden="true"
                                  />
                                </button>
                              )}
                              {safeExternal && (
                                <a
                                  href={safeExternal}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() =>
                                    recordInteraction(
                                      'pdf_download',
                                      citation.title.slice(0, 90),
                                      location.pathname,
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-full border border-olive-brand-border bg-olive-brand-soft px-2.5 py-1 text-[11px] font-semibold text-olive-brand-deep transition-colors hover:bg-olive-brand-border/50"
                                >
                                  <FileDown className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  <span className="max-w-[190px] truncate">
                                    {isAr ? `PDF: ${citation.title}` : `PDF: ${citation.title}`}
                                  </span>
                                </a>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </div>
                    )}

                    {!isUser && msg.providerLabel && msg.id !== 'welcome' && (
                      <span className="mt-1 px-1 text-[10px] font-medium text-ink-muted">
                        {msg.providerLabel}
                      </span>
                    )}
                  </div>
                );
              })}

              {/* Quick Bilingual Starter Chips (shown when chat is fresh) */}
              {messages.length <= 1 && !isSending && (
                <div className="pt-1">
                  <p className="mb-2 text-[11px] font-semibold text-ink-muted">
                    {isAr ? 'أسئلة سريعة مقترحة:' : 'Suggested quick questions:'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {starterChips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => void sendQuery(chip)}
                        className="rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary shadow-xs transition-all hover:border-amber-brand-border hover:bg-amber-brand-tint hover:text-brand-text"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Typing indicator */}
              {isSending && (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bs-md border border-border-subtle bg-surface px-3.5 py-2.5 shadow-xs">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-amber-brand [animation-delay:-0.25s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-amber-brand [animation-delay:-0.12s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-amber-brand" />
                    <span className="ms-1 text-[11px] font-medium text-ink-muted">
                      {isAr ? 'جاري البحث في ملفات ريفورم...' : 'Searching REFORM knowledge...'}
                    </span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={handleFormSubmit}
              className="shrink-0 border-t border-border-subtle bg-surface px-3 py-2.5"
            >
              <div className="flex items-center gap-2 rounded-2xl border border-border-subtle bg-canvas px-2.5 py-1.5 focus-within:border-amber-brand focus-within:ring-2 focus-within:ring-amber-brand/20">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  disabled={isSending}
                  placeholder={
                    isAr
                      ? 'اكتب سؤالك عن برامج أو إصدارات ريفورم...'
                      : 'Ask about REFORM programmes, reports, or offices...'
                  }
                  aria-label={isAr ? 'رسالتك للمساعد الذكي' : 'Your message to the AI assistant'}
                  className="min-w-0 flex-1 bg-transparent px-1.5 py-1.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isSending || !inputValue.trim()}
                  aria-label={isAr ? 'إرسال الرسالة' : 'Send message'}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-brand text-white shadow-xs transition-colors hover:bg-amber-brand-deep disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Send className={`h-4 w-4 ${isRtl ? 'rtl-flip' : ''}`} aria-hidden="true" />
                </button>
              </div>
              <p className="mt-1.5 text-center text-[10px] text-ink-muted">
                {isAr
                  ? 'مستند إلى بيانات وملفات مؤسسة REFORM الموثّقة — مجاني ومتاح بالعربية والإنجليزية'
                  : 'Grounded in verified REFORM institutional files — Bilingual Arabic & English'}
              </p>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
