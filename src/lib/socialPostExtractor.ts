/**
 * Smart Social & Web Post Extractor (Client Orchestrator)
 * Ported from SHAT's social-media-extractor workflow with seamless local/preview fallbacks:
 *   Step 1: POST /api/extract-post (Vercel Serverless SSRF-hardened extractor)
 *   Step 2: Browser CORS fallback when /api/extract-post is unavailable (local vite preview):
 *           - YouTube / Vimeo ID parser + noembed.com oEmbed
 *           - Microlink public metadata API
 *           - Smart URL / slug / platform fallback (never returns a blank crash!)
 *   Step 3: Optional bilingual AR <-> EN auto-translation via /api/chat -> Pollinations (7s cap),
 *           gracefully non-blocking if translation times out.
 */

import { parseVideoUrl, sanitizeMediaUrl } from '@/lib/mediaSanitizer';
import type { AiChatbotSettings, ContentPlatform } from '@/types/cms';

export type ExtractionMethod =
  | 'youtube-oembed'
  | 'oembed'
  | 'html-metadata'
  | 'microlink-fallback'
  | 'browser-oembed'
  | 'browser-microlink'
  | 'url-fallback';

export interface ExtractedSocialPost {
  ok: boolean;
  platform: ContentPlatform;
  url: string;
  canonicalUrl: string;
  title: string;
  titleAr: string;
  titleEn: string;
  summary: string;
  summaryAr: string;
  summaryEn: string;
  body: string;
  bodyAr: string;
  bodyEn: string;
  imageUrl: string | null;
  author: string | null;
  publishedAt: string | null;
  tags: string[];
  embedUrl: string | null;
  videoUrl: string | null;
  extractionMethod: ExtractionMethod;
  partial: boolean;
  warningAr: string | null;
  warningEn: string | null;
  autoTranslated?: boolean;
  errorAr?: string;
  errorEn?: string;
}

export interface ExtractSocialPostOptions {
  autoTranslateBilingual?: boolean;
  aiSettings?: AiChatbotSettings | null;
  locale?: 'ar' | 'en';
}

const SERVER_EXTRACT_TIMEOUT_MS = 14_000;
const BROWSER_NOEMBED_TIMEOUT_MS = 5_000;
const BROWSER_MICROLINK_TIMEOUT_MS = 6_000;
const TRANSLATION_TIMEOUT_MS = 7_000;

const OUTER_QUOTE_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['"', '"'],
  ['“', '”'],
  ['«', '»'],
];

const LOGIN_WALL_PATTERNS = [
  /log\s*in\s*(?:or\s*sign\s*up|to\s*(?:continue|facebook|instagram|linkedin|x))/i,
  /sign\s*in\s*to\s*(?:linkedin|x|facebook|instagram)/i,
  /join\s*linkedin/i,
  /you\s*must\s*log\s*in\s*to\s*continue/i,
  /تسجيل\s*الدخول/i,
  /^instagram$/i,
  /^facebook$/i,
  /^linkedin$/i,
  /^x$/i,
  /^tiktok$/i,
];

export function normalizeExternalUrl(rawUrl: string): URL | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
    const lowerHost = parsed.hostname.toLowerCase();
    if (
      lowerHost === 'localhost' ||
      lowerHost.endsWith('.local') ||
      lowerHost.endsWith('.internal') ||
      /^127\.|^10\.|^192\.168\.|^169\.254\./.test(lowerHost)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function detectSocialPlatform(rawUrl: string): ContentPlatform {
  const parsed = normalizeExternalUrl(rawUrl);
  if (!parsed) return 'website';
  const host = parsed.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
  if (host === 'facebook.com' || host.endsWith('.facebook.com') || host === 'fb.watch' || host === 'fb.com') {
    return 'facebook';
  }
  if (host === 'instagram.com' || host.endsWith('.instagram.com') || host === 'instagr.am') {
    return 'instagram';
  }
  if (host === 'linkedin.com' || host.endsWith('.linkedin.com') || host === 'lnkd.in') {
    return 'linkedin';
  }
  if (
    host === 'youtube.com' ||
    host.endsWith('.youtube.com') ||
    host === 'youtu.be' ||
    host === 'youtube-nocookie.com'
  ) {
    return 'youtube';
  }
  if (host === 'x.com' || host.endsWith('.x.com') || host === 'twitter.com' || host.endsWith('.twitter.com')) {
    return 'x';
  }
  if (host === 'tiktok.com' || host.endsWith('.tiktok.com') || host === 'vm.tiktok.com') {
    return 'tiktok';
  }
  return 'website';
}

export function sanitizeSocialCaption(raw: string): string {
  if (typeof raw !== 'string') return '';
  let text = raw.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim();
  if (!text) return '';

  const beforePrefixStrip = text;
  text = text
    .replace(
      /^\d[\d,.]*\s+likes?,\s+\d[\d,.]*\s+comments?\s*[-–—]\s*[^\n:]+?\s+on\s+[A-Za-z]+\s+\d{1,2},\s+\d{4}\s*:?\s*/i,
      '',
    )
    .replace(/^[^\n:]{1,60}\s+on\s+(?:Instagram|Facebook|LinkedIn|X|TikTok)\s*:\s*/i, '')
    .trim();

  const hadScrapePrefix = text !== beforePrefixStrip;
  let unwrappedPair = false;
  for (const [open, close] of OUTER_QUOTE_PAIRS) {
    if (text.length >= 2 && text.startsWith(open) && text.endsWith(close)) {
      text = text.slice(open.length, text.length - close.length).trim();
      unwrappedPair = true;
      break;
    }
  }

  if (!unwrappedPair) {
    for (const [open, close] of OUTER_QUOTE_PAIRS) {
      if (text.startsWith(open) && (hadScrapePrefix || !text.slice(open.length).includes(close))) {
        text = text.slice(open.length).trim();
        break;
      }
    }
    for (const [open, close] of OUTER_QUOTE_PAIRS) {
      if (hadScrapePrefix && text.endsWith(close) && !text.slice(0, -close.length).includes(open)) {
        text = text.slice(0, -close.length).trim();
        break;
      }
    }
  }
  return text;
}

function isLoginWallText(text: string): boolean {
  const cleaned = text.trim();
  if (!cleaned) return true;
  return LOGIN_WALL_PATTERNS.some((re) => re.test(cleaned));
}

function detectLanguage(text: string): 'ar' | 'en' {
  const arabicChars = (text.match(/[\u0600-\u06FF]/g) ?? []).length;
  const latinChars = (text.match(/[A-Za-z]/g) ?? []).length;
  if (arabicChars === 0 && latinChars === 0) return 'ar';
  return arabicChars >= latinChars * 0.45 ? 'ar' : 'en';
}

function extractHashtags(texts: Array<string | null | undefined>): string[] {
  const tags: string[] = [];
  const seen = new Set<string>();
  for (const text of texts) {
    if (!text) continue;
    const matches = text.matchAll(/#([\p{L}\p{N}_-]{2,36})/gu);
    for (const m of matches) {
      const cleaned = (m[1] ?? '').trim();
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      tags.push(cleaned);
      if (tags.length >= 10) return tags;
    }
  }
  return tags;
}

function normalizeIsoDate(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const isoPrefix = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  if (isoPrefix?.[1]) return isoPrefix[1];
  const parsed = Date.parse(trimmed);
  if (!Number.isNaN(parsed)) return new Date(parsed).toISOString().slice(0, 10);
  return null;
}

function buildPartialWarning(platform: ContentPlatform): { ar: string; en: string } {
  const names: Record<ContentPlatform, { ar: string; en: string }> = {
    facebook: { ar: 'فيسبوك', en: 'Facebook' },
    instagram: { ar: 'إنستغرام', en: 'Instagram' },
    linkedin: { ar: 'لينكدإن', en: 'LinkedIn' },
    x: { ar: 'إكس (تويتر)', en: 'X (Twitter)' },
    tiktok: { ar: 'تيك توك', en: 'TikTok' },
    youtube: { ar: 'يوتيوب', en: 'YouTube' },
    website: { ar: 'الموقع المصدر', en: 'the source website' },
  };
  const label = names[platform];
  return {
    ar: `منصة ${label.ar} قيّدت الجلب الآلي الكامل (جدار تسجيل الدخول). تم تجهيز المنصة والرابط الموثق والتضمين — يمكنك إضافة النص أو رابط الصورة وإتمام النشر.`,
    en: `${label.en} restricted automated scraping (login wall). The platform, normalized URL, and embed link are pre-filled — paste the caption or image URL to finish publishing.`,
  };
}

function buildUrlFallbackTitle(parsed: URL, platform: ContentPlatform): { ar: string; en: string } {
  const segments = parsed.pathname.split('/').filter(Boolean);
  const lastSlug = segments[segments.length - 1] ?? '';
  let readableSlug = lastSlug;
  try {
    readableSlug = decodeURIComponent(lastSlug);
  } catch {
    // keep raw
  }
  readableSlug = readableSlug
    .replace(/[-_]+/g, ' ')
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .trim();

  if (platform === 'website' && readableSlug.length > 4 && !/^\d+$/.test(readableSlug)) {
    const titled = readableSlug.charAt(0).toUpperCase() + readableSlug.slice(1);
    return detectLanguage(titled) === 'ar' ? { ar: titled, en: '' } : { ar: '', en: titled };
  }

  const labelMap: Record<ContentPlatform, { ar: string; en: string }> = {
    facebook: { ar: 'منشور من فيسبوك — REFORM', en: 'Facebook Post — REFORM' },
    instagram: { ar: 'منشور من إنستغرام — REFORM', en: 'Instagram Post — REFORM' },
    linkedin: { ar: 'منشور من لينكدإن — REFORM', en: 'LinkedIn Post — REFORM' },
    youtube: { ar: 'فيديو من يوتيوب — REFORM', en: 'YouTube Video — REFORM' },
    x: { ar: 'منشور من منصة إكس — REFORM', en: 'X Post — REFORM' },
    tiktok: { ar: 'فيديو من تيك توك — REFORM', en: 'TikTok Video — REFORM' },
    website: {
      ar: `تحديث من ${parsed.hostname.replace(/^www\./, '')}`,
      en: `Update from ${parsed.hostname.replace(/^www\./, '')}`,
    },
  };
  return labelMap[platform];
}

function buildEmbedAndVideo(parsed: URL, platform: ContentPlatform): {
  embedUrl: string | null;
  videoUrl: string | null;
  thumbnailUrl: string | null;
} {
  const parsedVid = parseVideoUrl(parsed.toString());
  if (parsedVid) {
    return {
      embedUrl: parsedVid.embedUrl,
      videoUrl: parsedVid.originalUrl,
      thumbnailUrl: parsedVid.thumbnailUrl ?? null,
    };
  }
  if (platform === 'instagram') {
    const match = /\/(p|reel|tv)\/([A-Za-z0-9_-]+)/i.exec(parsed.pathname);
    if (match?.[1] && match[2]) {
      return {
        embedUrl: `https://www.instagram.com/${match[1]}/${match[2]}/embed/`,
        videoUrl: null,
        thumbnailUrl: null,
      };
    }
  }
  if (platform === 'facebook') {
    return {
      embedUrl: `https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(parsed.toString())}&show_text=true`,
      videoUrl: null,
      thumbnailUrl: null,
    };
  }
  return { embedUrl: null, videoUrl: null, thumbnailUrl: null };
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs: number, init?: RequestInit): Promise<T | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') ?? '').toLowerCase();
    // Reject HTML error/SPA fallback pages, but allow JSON served as text/javascript or text/plain (e.g. noembed.com)
    if (contentType.includes('text/html') || contentType.includes('application/xhtml')) {
      return null;
    }
    const text = (await res.text()).trim();
    if (!text || text.startsWith('<')) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

async function tryServerExtractApi(url: string): Promise<ExtractedSocialPost | null> {
  const data = await fetchJsonWithTimeout<Partial<ExtractedSocialPost>>('/api/extract-post', SERVER_EXTRACT_TIMEOUT_MS, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ url }),
  });

  if (!data || data.ok !== true || !data.platform) {
    return null;
  }

  return {
    ok: true,
    platform: data.platform,
    url: data.url || url,
    canonicalUrl: data.canonicalUrl || data.url || url,
    title: data.title || '',
    titleAr: data.titleAr || '',
    titleEn: data.titleEn || '',
    summary: data.summary || '',
    summaryAr: data.summaryAr || '',
    summaryEn: data.summaryEn || '',
    body: data.body || '',
    bodyAr: data.bodyAr || '',
    bodyEn: data.bodyEn || '',
    imageUrl: sanitizeMediaUrl(data.imageUrl, { allowRelative: false }),
    author: data.author || null,
    publishedAt: normalizeIsoDate(data.publishedAt),
    tags: Array.isArray(data.tags) ? data.tags.filter((t): t is string => typeof t === 'string') : [],
    embedUrl: data.embedUrl || null,
    videoUrl: data.videoUrl || null,
    extractionMethod: data.extractionMethod || 'html-metadata',
    partial: Boolean(data.partial),
    warningAr: data.warningAr || null,
    warningEn: data.warningEn || null,
  };
}

async function tryBrowserCorsFallback(parsedUrl: URL, platform: ContentPlatform): Promise<ExtractedSocialPost> {
  const normalizedUrl = parsedUrl.toString();
  const mediaHints = buildEmbedAndVideo(parsedUrl, platform);

  let title = '';
  let summary = '';
  let body = '';
  let imageUrl: string | null = mediaHints.thumbnailUrl;
  let author: string | null = null;
  let publishedAt: string | null = null;
  let canonicalUrl = normalizedUrl;
  let method: ExtractionMethod = 'url-fallback';

  // 1) CORS-friendly noembed.com for YouTube / Vimeo / X / TikTok
  if (platform === 'youtube' || platform === 'x' || platform === 'tiktok' || mediaHints.videoUrl) {
    const noembed = await fetchJsonWithTimeout<{
      title?: string;
      author_name?: string;
      thumbnail_url?: string;
      url?: string;
      error?: string;
    }>(
      `https://noembed.com/embed?url=${encodeURIComponent(mediaHints.videoUrl || normalizedUrl)}`,
      BROWSER_NOEMBED_TIMEOUT_MS,
      { headers: { Accept: 'application/json' } },
    );

    if (noembed && !noembed.error && noembed.title) {
      title = sanitizeSocialCaption(noembed.title);
      summary = title;
      body = title;
      author = noembed.author_name?.trim() || null;
      imageUrl =
        mediaHints.thumbnailUrl ||
        sanitizeMediaUrl(noembed.thumbnail_url, { allowRelative: false }) ||
        imageUrl;
      canonicalUrl = mediaHints.videoUrl || noembed.url || normalizedUrl;
      method = 'browser-oembed';
    }
  }

  // 2) CORS-friendly Microlink public metadata API (works for reform.ps, articles, and public social links)
  if (!title || (!imageUrl && platform !== 'youtube')) {
    const microlink = await fetchJsonWithTimeout<{
      status?: string;
      data?: {
        title?: string;
        description?: string;
        image?: { url?: string };
        author?: string;
        publisher?: string;
        date?: string;
        url?: string;
      };
    }>(
      `https://api.microlink.io/?url=${encodeURIComponent(normalizedUrl)}`,
      BROWSER_MICROLINK_TIMEOUT_MS,
      { headers: { Accept: 'application/json' } },
    );

    const d = microlink?.data;
    if (d) {
      const mTitle = d.title ? sanitizeSocialCaption(d.title) : '';
      const mDesc = d.description ? sanitizeSocialCaption(d.description) : '';
      if (!title && mTitle && !isLoginWallText(mTitle)) {
        title = mTitle;
        method = 'browser-microlink';
      }
      if (!summary && mDesc && !isLoginWallText(mDesc)) {
        summary = mDesc;
        body = mDesc;
        if (method === 'url-fallback') method = 'browser-microlink';
      }
      if (!imageUrl && d.image?.url) {
        imageUrl = sanitizeMediaUrl(d.image.url, { allowRelative: false });
      }
      if (!author && (d.author || d.publisher)) {
        author = (d.author || d.publisher || '').trim() || null;
      }
      if (!publishedAt && d.date) {
        publishedAt = normalizeIsoDate(d.date);
      }
      if (d.url && normalizeExternalUrl(d.url)) {
        canonicalUrl = d.url;
      }
    }
  }

  const fallbackTitles = buildUrlFallbackTitle(parsedUrl, platform);
  const hasRealContent = title.length >= 6 || summary.length >= 15;
  const partial = !hasRealContent;
  const sample = `${title} ${summary} ${body}`.trim();
  const primaryLang = sample ? detectLanguage(sample) : 'ar';

  const finalTitle = title || fallbackTitles.ar || fallbackTitles.en;
  const finalSummary = summary || (hasRealContent ? finalTitle : '');
  const finalBody = body || finalSummary;
  const warning = partial ? buildPartialWarning(platform) : null;

  return {
    ok: true,
    platform,
    url: normalizedUrl,
    canonicalUrl,
    title: finalTitle,
    titleAr: primaryLang === 'ar' ? title || fallbackTitles.ar : '',
    titleEn: primaryLang === 'en' ? title || fallbackTitles.en : '',
    summary: finalSummary,
    summaryAr: primaryLang === 'ar' ? finalSummary : '',
    summaryEn: primaryLang === 'en' ? finalSummary : '',
    body: finalBody,
    bodyAr: primaryLang === 'ar' ? finalBody : '',
    bodyEn: primaryLang === 'en' ? finalBody : '',
    imageUrl,
    author,
    publishedAt,
    tags: extractHashtags([title, summary, body]),
    embedUrl: mediaHints.embedUrl,
    videoUrl: mediaHints.videoUrl,
    extractionMethod: hasRealContent ? method : 'url-fallback',
    partial,
    warningAr: warning?.ar ?? null,
    warningEn: warning?.en ?? null,
  };
}

interface TranslatedFields {
  title: string;
  summary: string;
  body: string;
}

function parseTranslationJson(rawReply: string): TranslatedFields | null {
  const cleaned = rawReply
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end <= start) return null;

  try {
    const parsed = JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
    const title = typeof parsed.title === 'string' ? parsed.title.trim() : '';
    const summary = typeof parsed.summary === 'string' ? parsed.summary.trim() : '';
    const body = typeof parsed.body === 'string' ? parsed.body.trim() : '';
    if (!title && !summary) return null;
    return {
      title: title || summary.slice(0, 120),
      summary: summary || title,
      body: body || summary || title,
    };
  } catch {
    return null;
  }
}

async function tryAutoTranslateMissingLanguage(
  post: ExtractedSocialPost,
  aiSettings?: AiChatbotSettings | null,
): Promise<ExtractedSocialPost> {
  const hasAr = Boolean(post.titleAr.trim() || post.summaryAr.trim());
  const hasEn = Boolean(post.titleEn.trim() || post.summaryEn.trim());

  // Already bilingual or nothing substantive to translate
  if ((hasAr && hasEn) || (!hasAr && !hasEn)) {
    return post;
  }

  const targetLang: 'ar' | 'en' = hasAr ? 'en' : 'ar';
  const sourceTitle = (hasAr ? post.titleAr : post.titleEn).trim();
  const sourceSummary = (hasAr ? post.summaryAr : post.summaryEn).trim();
  const sourceBody = (hasAr ? post.bodyAr : post.bodyEn).trim().slice(0, 1_500);

  if (!sourceTitle && !sourceSummary) return post;

  const systemPrompt =
    targetLang === 'en'
      ? 'You are a professional institutional translator for REFORM Palestine. Translate the provided Arabic news/social post accurately into clear, natural English. Return ONLY valid JSON with exact keys: {"title":"...","summary":"...","body":"..."} with no extra commentary.'
      : 'أنت مترجم مؤسسي محترف لمؤسسة REFORM الفلسطينية. ترجم الخبر أو المنشور الإنجليزي التالي بدقة إلى لغة عربية مهنية واضحة وسلسة. أعد فقط كائن JSON صالحاً بالمفاتيح الدقيقة التالية دون أي نص إضافي: {"title":"...","summary":"...","body":"..."}';

  const userPayload = JSON.stringify({
    title: sourceTitle,
    summary: sourceSummary || sourceTitle,
    body: sourceBody || sourceSummary || sourceTitle,
  });

  // 1) Try /api/chat first (short 7s cap)
  let rawReply: string | null = null;
  const serverRes = await fetchJsonWithTimeout<{ ok?: boolean; reply?: string }>(
    '/api/chat',
    TRANSLATION_TIMEOUT_MS,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        locale: targetLang,
        providerMode: aiSettings?.providerMode === 'local_rag' ? 'auto_free' : (aiSettings?.providerMode ?? 'auto_free'),
        customApiKey: aiSettings?.customApiKey?.trim() || undefined,
        systemContext: systemPrompt,
        messages: [{ role: 'user', content: userPayload }],
      }),
    },
  );
  if (serverRes?.ok && typeof serverRes.reply === 'string' && serverRes.reply.trim()) {
    rawReply = serverRes.reply;
  }

  // 2) Fallback to keyless CORS Pollinations AI if /api/chat was unreachable
  if (!rawReply) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), TRANSLATION_TIMEOUT_MS);
    try {
      const res = await fetch('https://text.pollinations.ai/openai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: 'openai',
          temperature: 0.2,
          max_tokens: 700,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPayload },
          ],
        }),
      });
      if (res.ok) {
        const ct = res.headers.get('content-type') ?? '';
        if (ct.includes('application/json')) {
          const data = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          rawReply = data?.choices?.[0]?.message?.content ?? null;
        } else {
          rawReply = await res.text();
        }
      }
    } catch {
      // Non-blocking: return untranslated post gracefully
    } finally {
      window.clearTimeout(timer);
    }
  }

  if (!rawReply) return post;
  const translated = parseTranslationJson(rawReply);
  if (!translated) return post;

  if (targetLang === 'en') {
    return {
      ...post,
      titleEn: translated.title,
      summaryEn: translated.summary,
      bodyEn: translated.body,
      autoTranslated: true,
    };
  }
  return {
    ...post,
    titleAr: translated.title,
    summaryAr: translated.summary,
    bodyAr: translated.body,
    autoTranslated: true,
  };
}

export async function extractSocialPostFromUrl(
  rawUrl: string,
  options: ExtractSocialPostOptions = {},
): Promise<ExtractedSocialPost> {
  const parsed = normalizeExternalUrl(rawUrl);
  if (!parsed) {
    return {
      ok: false,
      platform: 'website',
      url: rawUrl.trim(),
      canonicalUrl: rawUrl.trim(),
      title: '',
      titleAr: '',
      titleEn: '',
      summary: '',
      summaryAr: '',
      summaryEn: '',
      body: '',
      bodyAr: '',
      bodyEn: '',
      imageUrl: null,
      author: null,
      publishedAt: null,
      tags: [],
      embedUrl: null,
      videoUrl: null,
      extractionMethod: 'url-fallback',
      partial: true,
      warningAr: null,
      warningEn: null,
      errorAr: 'يرجى إدخال رابط موقع أو منشور صالح يبدأ بـ https:// (روابط محلية غير مسموحة).',
      errorEn: 'Please enter a valid public https:// post or article URL (private/local hosts are blocked).',
    };
  }

  const normalizedUrl = parsed.toString();
  const platform = detectSocialPlatform(normalizedUrl);

  // Step 1: Try server /api/extract-post first
  let extracted = await tryServerExtractApi(normalizedUrl);

  // Step 2: Seamless browser CORS fallback (noembed + Microlink + smart URL parser)
  if (!extracted) {
    extracted = await tryBrowserCorsFallback(parsed, platform);
  }

  // Step 3: Optional non-blocking bilingual AI translation
  if (options.autoTranslateBilingual && extracted.ok && !extracted.partial) {
    try {
      extracted = await tryAutoTranslateMissingLanguage(extracted, options.aiSettings);
    } catch {
      // Never block or fail on translation timeout
    }
  }

  return extracted;
}
