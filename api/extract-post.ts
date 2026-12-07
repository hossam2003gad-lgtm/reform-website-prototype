/**
 * Vercel Serverless Function — POST /api/extract-post
 * Smart Social & Web Post Fetcher ported from SHAT's social-media-extractor pipeline.
 *
 * Security & Resilience:
 * - Strict SSRF protection (HTTP/HTTPS only, rejects credentials, localhost, .local, .internal,
 *   private/reserved IPv4 & IPv6 ranges including IPv4-mapped/compatible/NAT64, DNS lookup check,
 *   and re-validates every manual redirect hop up to MAX_EXTERNAL_REDIRECTS).
 * - Strict response byte limits (2MB HTML cap) & AbortController timeouts.
 * - Multi-strategy extraction:
 *     1) YouTube official oEmbed + video ID / high-res thumbnail / youtube-nocookie embed
 *     2) X/Twitter, TikTok, Vimeo official oEmbed endpoints
 *     3) OpenGraph, Twitter Card, JSON-LD, Meta, & clean <article>/<p> HTML extractor
 *        with dual User-Agent (crawler + browser) + Instagram embed fallback
 *     4) Optional Microlink public metadata fallback when social platforms return a bot/login wall
 * - Language detection (Arabic vs English), hashtag extraction, caption sanitization,
 *   and graceful partial-scrape warnings with zero secret leakage.
 */

import dns from 'node:dns';
import net from 'node:net';

interface IncomingReq {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface OutgoingRes {
  status: (code: number) => OutgoingRes;
  setHeader: (name: string, value: string) => void;
  json: (payload: unknown) => void;
  end: (body?: string) => void;
}

export type SupportedPlatform =
  | 'website'
  | 'facebook'
  | 'instagram'
  | 'linkedin'
  | 'youtube'
  | 'x'
  | 'tiktok';

export interface ExtractPostResponse {
  ok: boolean;
  platform: SupportedPlatform;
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
  extractionMethod:
    | 'youtube-oembed'
    | 'oembed'
    | 'html-metadata'
    | 'microlink-fallback'
    | 'url-fallback';
  partial: boolean;
  warningAr: string | null;
  warningEn: string | null;
  error?: string;
}

const CRAWLER_UA = 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)';
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const MAX_REMOTE_HTML_BYTES = 2 * 1024 * 1024;
const MAX_EXTERNAL_REDIRECTS = 3;
const DIRECT_FETCH_TIMEOUT_MS = 9_000;
const OEMBED_TIMEOUT_MS = 5_000;
const MICROLINK_TIMEOUT_MS = 5_000;

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID_REGEX = /^\d{5,14}$/;

const OUTER_QUOTE_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['"', '"'],
  ['“', '”'],
  ['«', '»'],
];

const LOGIN_WALL_PATTERNS = [
  /log\s*in\s*(?:or\s*sign\s*up|to\s*(?:continue|facebook|instagram|linkedin|x))/i,
  /sign\s*(?:in|up)\s*to\s*(?:linkedin|x|facebook|instagram|view|continue)/i,
  /join\s*linkedin/i,
  /you\s*must\s*log\s*in\s*to\s*continue/i,
  /see\s+(?:posts,?\s+photos\s+and\s+more|more\s+of\s+.+?)\s+on\s+(?:facebook|instagram)/i,
  /enjoy\s+the\s+videos\s+and\s+music\s+you\s+love,\s+upload\s+original\s+content/i,
  /تسجيل\s*الدخول\s*(?:إلى\s*(?:فيسبوك|إنستغرام|لينكدإن))?/i,
  /شاهد\s+(?:المزيد\s+من\s+)?(?:المنشورات|الصور).+?(?:فيسبوك|إنستغرام)/i,
  /page\s*not\s*found/i,
  /^instagram$/i,
  /^facebook$/i,
  /^linkedin$/i,
  /^x$/i,
  /^tiktok$/i,
];

// ============================================================================
// SURGICAL SOCIAL ENGAGEMENT & UI CHROME STRIPPING PIPELINE (AR + EN)
// Eliminates ALL likes, reactions, comments, shares, views, retweets, reposts,
// follower counts, user comment blocks, and platform login-wall / UI chrome.
// ============================================================================

const ENGAGEMENT_NUM_SRC =
  '(?:[\\d\\u0660-\\u0669]+(?:[.,\\u066B\\u066C][\\d\\u0660-\\u0669]+)*(?:\\s*(?:[KkMmBb](?![A-Za-z])|ألف|الف|آلاف|الاف|مليون|ملايين|مليار))?\\+?)';

const EN_METRIC_SRC =
  '(?:likes?|reactions?|comments?|shares?|views?|reposts?|retweets?|replies?|reply|saves?|bookmarks?|followers?|following|posts?|videos?|watching|subscribers?|upvotes?|downvotes?|impressions?|engagements?|talking\\s+about\\s+this|were\\s+here)';

const AR_TANWEEN = '(?:[\\u064B-\\u0652]*ا[\\u064B-\\u0652]*|[\\u064B-\\u0652]+)?';

const AR_METRIC_SRC =
  `(?:من\\s+الإعجابات|من\\s+الاعجابات|من\\s+التعليقات|من\\s+التفاعلات|من\\s+المشاهدات|من\\s+المشاركات` +
  `|تسجيلات?\\s+الإعجاب|تسجيلات?\\s+الاعجاب|تسجيل\\s+إعجاب|تسجيل\\s+اعجاب` +
  `|(?:إعجاب|اعجاب)(?:ات|ان|${AR_TANWEEN})` +
  `|لايك(?:ات)?` +
  `|تفاعل(?:ات|ان|${AR_TANWEEN})` +
  `|تعليق(?:ات|ان|${AR_TANWEEN})` +
  `|مشارك(?:ات|تان|ة)` +
  `|مشاهد(?:ات|ة)` +
  `|رد(?:ود)?` +
  `|(?:إعادة|اعادة)\\s+نشر` +
  `|متابع(?:ين|ون|ات)?` +
  `|يتابع(?:ون)?` +
  `|معجب(?:ين|ون)?` +
  `|منشور(?:ات)?` +
  `|يتحدث(?:ون)?\\s+عن\\s+هذا` +
  `|شخص(?:ا|اً|ًا)?\\s+يتحدث(?:ون)?\\s+عن\\s+هذا)`;

const ENGAGEMENT_ITEM_SRC =
  `(?:` +
  `(?:all\\s+|total\\s+|كل\\s+|إجمالي\\s+)?${ENGAGEMENT_NUM_SRC}\\s*${EN_METRIC_SRC}\\b` +
  `|(?:all\\s+|total\\s+)?\\b(?:likes?|reactions?|comments?|shares?|views?|reposts?|retweets?|replies?|saves?|bookmarks?|followers?|following|subscribers?)\\s*(?:[:：]\\s*${ENGAGEMENT_NUM_SRC}|\\(\\s*${ENGAGEMENT_NUM_SRC}\\s*\\))` +
  `|(?:كل\\s+|إجمالي\\s+)?${ENGAGEMENT_NUM_SRC}\\s*${AR_METRIC_SRC}(?!\\p{L})` +
  `|(?:كل\\s+|جميع\\s+)?(?:الإعجابات|الاعجابات|إعجابات|اعجابات|اللايكات|لايكات|التفاعلات|تفاعلات|التعليقات|تعليقات|المشاركات|مشاركات|المشاهدات|مشاهدات|الردود|ردود|المتابعون|المتابعين)\\s*(?:[:：]\\s*${ENGAGEMENT_NUM_SRC}|\\(\\s*${ENGAGEMENT_NUM_SRC}\\s*\\))` +
  `|(?:يتحدث|كان)\\s+${ENGAGEMENT_NUM_SRC}\\s+(?:(?:شخص(?:ا|اً|ًا)?\\s+)?عن\\s+هذا|هنا)` +
  `)`;

const ENGAGEMENT_SEP_SRC = '(?:\\s*[,،·•|/\\-&+]+\\s*|\\s+)';
const ENGAGEMENT_CLUSTER_SRC = `${ENGAGEMENT_ITEM_SRC}(?:${ENGAGEMENT_SEP_SRC}${ENGAGEMENT_ITEM_SRC})*`;
const PLATFORM_ON_SUFFIX_SRC =
  '(?:\\s+(?:on\\s+(?:Facebook|Instagram|LinkedIn|X|Twitter|TikTok|YouTube)|على\\s+(?:فيسبوك|إنستغرام|انستغرام|انستقرام|لينكدإن|لينكدان|تيك\\s*توك|إكس|تويتر|يوتيوب)))?';

// Instagram: "45 likes, 3 comments - reform.ps on December 3, 2026: \"...\"" (EN + AR)
const IG_PREFIX_RE = new RegExp(
  `^\\s*${ENGAGEMENT_CLUSTER_SRC}\\s*[-–—:|·•]\\s*[^\\n:]{1,90}?(?:(?:on\\s+[A-Za-z]+\\s+\\d{1,2},?\\s+\\d{4}|في\\s+[\\d\\u0660-\\u0669]{1,2}\\s+[\\u0600-\\u06FF]+\\s+[\\d\\u0660-\\u0669]{4})\\s*)?:\\s*`,
  'iu',
);

// TikTok: "1.5K likes, 42 comments. TikTok video from @reform.ps (...): \"...\""
const TIKTOK_PREFIX_RE = new RegExp(
  `^\\s*(?:${ENGAGEMENT_CLUSTER_SRC}\\s*[.,·•|\\-–—]?\\s*)?TikTok\\s+video\\s+from\\s+[^\\n:]{1,100}:\\s*`,
  'iu',
);

// Instagram / profile boilerplate: "12K Followers, 450 Following, 890 Posts - See Instagram photos and videos from ..."
const IG_PROFILE_BOILERPLATE_RE = new RegExp(
  `^\\s*${ENGAGEMENT_CLUSTER_SRC}\\s*[-–—]\\s*See\\s+Instagram\\s+photos\\s+and\\s+videos\\s+from\\s+[^\\n]+$`,
  'iu',
);

const LEADING_ENGAGEMENT_RE = new RegExp(
  `^\\s*${ENGAGEMENT_CLUSTER_SRC}${PLATFORM_ON_SUFFIX_SRC}(?:\\s*[-–—:|·•.,،]\\s*|\\s+$|$)`,
  'iu',
);

const TRAILING_ENGAGEMENT_RE = new RegExp(
  `(?:^|\\s*[-–—:|·•.,،]\\s*)${ENGAGEMENT_CLUSTER_SRC}${PLATFORM_ON_SUFFIX_SRC}\\s*$`,
  'iu',
);

const PAREN_ENGAGEMENT_RE = new RegExp(`\\(\\s*${ENGAGEMENT_CLUSTER_SRC}\\s*\\)`, 'giu');
const INLINE_ENGAGEMENT_RE = new RegExp(
  `${ENGAGEMENT_CLUSTER_SRC}${PLATFORM_ON_SUFFIX_SRC}`,
  'giu',
);

const SOCIAL_UI_CHROME_PATTERNS: ReadonlyArray<RegExp> = [
  /See\s+more\s+of\s+[^\n.]{1,90}\s+on\s+(?:Facebook|Instagram|LinkedIn|X|TikTok)\.?/gi,
  /See\s+posts,?\s+photos\s+and\s+more\s+on\s+(?:Facebook|Instagram)\.?/gi,
  /Log\s*in\s+or\s+sign\s+up(?:\s+for\s+(?:Facebook|Instagram|LinkedIn))?(?:\s+to\s+(?:view|connect|continue)[^\n.]*)?\.?/gi,
  /Log\s*in\s+to\s+(?:Facebook|Instagram|LinkedIn|X|TikTok|continue)[^\n.]*\.?/gi,
  /Sign\s*(?:in|up)\s+to\s+(?:view|see|continue|LinkedIn|Facebook|Instagram|X)[^\n.]*\.?/gi,
  /You\s+must\s+log\s*in\s+to\s+continue\.?/gi,
  /Enjoy\s+the\s+videos\s+and\s+music\s+you\s+love,\s+upload\s+original\s+content,\s+and\s+share\s+it\s+all\s+with\s+friends,\s+family,\s+and\s+the\s+world\s+on\s+YouTube\.?/gi,
  /View\s+(?:all\s+)?(?:[\d.,\u0660-\u0669]+\s*[KkMmBb]?\s+)?(?:more\s+|previous\s+)?(?:comments?|replies?|reactions?)\b(?:\s*\(\s*[\d.,\u0660-\u0669]+\s*\))?/gi,
  /(?:Show|Load)\s+(?:all\s+|more\s+)?(?:[\d.,\u0660-\u0669]+\s+)?(?:comments?|replies?)\b/gi,
  /\b(?:Most\s+relevant|Newest\s+comments?|All\s+comments?|Top\s+comments?)\b/gi,
  /\b(?:Write|Add|Leave|Post)\s+a\s+(?:public\s+)?(?:comment|reply)\b\.{0,3}/gi,
  /\bAll\s+reactions\s*:?/gi,
  /\bTop\s+fan\b/gi,
  /\b(?:Like|Love|Care|Haha|Wow|Sad|Angry|Celebrate|Support|Insightful|Funny|Comment|Reply|Share|Repost|Retweet|Send|Save|Bookmark)(?:\s*[·•|/,\-–—]?\s*(?:Like|Love|Care|Haha|Wow|Sad|Angry|Celebrate|Support|Insightful|Funny|Comment|Reply|Share|Repost|Retweet|Send|Save|Bookmark))+\b/gi,
  /عرض\s+(?:جميع|كل|المزيد\s+من|بقية)?\s*(?:التعليقات|الردود|التفاعلات)(?:\s*\(\s*[\d.,\u0660-\u0669]+\s*\))?/gu,
  /(?:إظهار|اظهار|تحميل)\s+(?:المزيد\s+من\s+)?(?:التعليقات|الردود)/gu,
  /تسجيل\s+الدخول\s+(?:إلى|الى|أو\s+إنشاء\s+حساب|للمتابعة)[^\n.]*\.?/gu,
  /سجّ?ل\s+الدخول[^\n.]*\.?/gu,
  /شاهد\s+(?:المزيد\s+من\s+)?(?:المنشورات|الصور|مقاطع\s+الفيديو)[^\n.]*(?:على\s+(?:فيسبوك|إنستغرام|انستغرام))?\.?/gu,
  /(?:اكتب|أضف|اضف|اترك)\s+(?:تعليق(?:اً|ًا|ا)?|رد(?:اً|ًا|ا)?)\.{0,3}/gu,
  /(?:الأكثر\s+ملاءمة|الاكثر\s+ملاءمة|الأحدث\s+أولاً|جميع\s+التعليقات|أبرز\s+التعليقات|كل\s+التفاعلات\s*:?|جميع\s+التفاعلات\s*:?|أبرز\s+المعجبين|معجب\s+نشط)/gu,
  /(?:أعجبني|اعجبني|أحببته|أدعمه|أضحكني|أدهشني|أحزنني|أغضبني|لايك|إعجاب|اعجاب|تفاعل|تعليق|مشاركة|رد|إرسال|حفظ|(?:إعادة|اعادة)\s+نشر)(?:\s*[·•|/،,\-–—]?\s*(?:أعجبني|اعجبني|أحببته|أدعمه|أضحكني|أدهشني|أحزنني|أغضبني|لايك|إعجاب|اعجاب|تفاعل|تعليق|مشاركة|رد|إرسال|حفظ|(?:إعادة|اعادة)\s+نشر))+/gu,
];

const STANDALONE_UI_LINE_RE =
  /^(?:Like|Comment|Share|Reply|Repost|Retweet|Send|Save|Bookmark|Author|Top\s+fan|Follow|Following|Subscribe|Subscribed|See\s+more|See\s+less|Read\s+more|Translate|See\s+translation|Most\s+relevant|All\s+reactions|Comments?|Reactions?|Likes?|Shares?|Views?|Replies?|أعجبني|اعجبني|لايك|لايكات|إعجاب|اعجاب|إعجابات|اعجابات|تفاعل|تفاعلات|تعليق|تعليقات|مشاركة|مشاركات|مشاهدة|مشاهدات|رد|ردود|إرسال|حفظ|متابعة|يتابع|اشتراك|المؤلف|الكاتب|عرض\s+المزيد|عرض\s+أقل|عرض\s+الترجمة|الأكثر\s+ملاءمة|كل\s+التفاعلات|أبرز\s+المعجبين)\s*[:：·•|]?\s*$/iu;

const COMMENT_SECTION_BOUNDARY_RE =
  /^(?:عرض\s+(?:جميع|كل|المزيد\s+من)\s+التعليقات|جميع\s+التعليقات|أبرز\s+التعليقات|الأكثر\s+ملاءمة|اترك\s+تعليق|أضف\s+تعليق|اكتب\s+تعليق|View\s+(?:all\s+)?(?:[\d.,\u0660-\u0669]+\s+)?(?:more\s+)?comments?|All\s+comments|Most\s+relevant|Top\s+comments|Comments?\s*\(\s*[\d.,\u0660-\u0669]+\s*\)|Leave\s+a\s+(?:comment|reply)|Write\s+a\s+comment)/iu;

const COMMENT_ROW_RE =
  /(?:[·•|]\s*(?:\d+\s*[smhdwy]|just\s+now|yesterday|منذ\s+[^\n·•|]{1,20})\s*[·•|]\s*(?:Like|Reply|أعجبني|رد)|(?:^|\s)(?:Like|أعجبني)\s*[·•|]\s*(?:Reply|رد)(?:\s*[·•|]\s*(?:Share|مشاركة))?\s*$)/iu;

const NOISE_TAG_RE =
  /^(?:likes?|reactions?|comments?|shares?|views?|reposts?|retweets?|replies?|followers?|following|subscribers?|bookmarks?|saves?|إعجاب|اعجاب|إعجابات|اعجابات|لايك|لايكات|تفاعل|تفاعلات|تعليق|تعليقات|مشاهدة|مشاهدات|متابعين|متابعون)$/i;

function stripInlineEngagementNoise(segment: string): string {
  let out = segment.trim();
  if (!out) return '';
  if (IG_PROFILE_BOILERPLATE_RE.test(out)) return '';
  if (STANDALONE_UI_LINE_RE.test(out)) return '';
  if (COMMENT_ROW_RE.test(out)) return '';

  // Remove parenthesized engagement counts first: "(38 likes, 7 comments)"
  out = out.replace(PAREN_ENGAGEMENT_RE, ' ');

  // Remove known UI chrome phrases (EN + AR)
  for (const re of SOCIAL_UI_CHROME_PATTERNS) {
    out = out.replace(re, ' ');
  }

  // Strip leading/trailing engagement clusters and inline clusters
  out = out
    .replace(LEADING_ENGAGEMENT_RE, ' ')
    .replace(TRAILING_ENGAGEMENT_RE, ' ')
    .replace(INLINE_ENGAGEMENT_RE, ' ');

  // Clean up orphaned separators/punctuation left behind by stripping
  out = out
    .replace(/^[\s·•|,\-–—:؛،/\\]+/, '')
    .replace(/[\s·•|,\-–—:؛،/\\]+$/, '')
    .replace(/\s*[·•|]\s*(?:[·•|]\s*)+/g, ' · ')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  if (!out || STANDALONE_UI_LINE_RE.test(out)) return '';
  return out;
}

function cleanSingleLine(line: string): string {
  let working = line.trim();
  if (!working) return '';
  if (IG_PROFILE_BOILERPLATE_RE.test(working)) return '';
  if (STANDALONE_UI_LINE_RE.test(working)) return '';
  if (COMMENT_ROW_RE.test(working)) return '';

  // Strip Instagram & TikTok scrape prefixes before splitting segments
  working = working
    .replace(IG_PREFIX_RE, '')
    .replace(TIKTOK_PREFIX_RE, '')
    .replace(/^[^\n:]{1,80}\s+on\s+(?:Instagram|Facebook|LinkedIn|X|Twitter|TikTok)\s*:\s*/i, '')
    .replace(/^[^\n:]{1,80}\s+على\s+(?:فيسبوك|إنستغرام|انستغرام|انستقرام|لينكدإن|لينكدان|تيك\s*توك|إكس|تويتر)\s*:\s*/u, '')
    .trim();

  if (!working) return '';

  // Filter pipe-delimited segments (e.g. "38 reactions · 7 comments | Real title | 1.2K views")
  if (working.includes('|')) {
    const keptSegments = working
      .split('|')
      .map((seg) => stripInlineEngagementNoise(seg))
      .filter((seg) => seg.length > 0 && !isLoginWallOrBoilerplate(seg));
    working = keptSegments.join(' | ').trim();
  } else {
    working = stripInlineEngagementNoise(working);
  }

  // Also strip dot/bullet sub-segments that contain ONLY engagement noise
  if (working.includes('·') || working.includes('•')) {
    const keptSub = working
      .split(/\s*[·•]\s*/)
      .map((sub) => stripInlineEngagementNoise(sub))
      .filter((sub) => sub.length > 0 && !isLoginWallOrBoilerplate(sub));
    working = keptSub.join(' · ').trim();
  }

  return working;
}

export function isEngagementOrCommentNoise(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (COMMENT_SECTION_BOUNDARY_RE.test(trimmed)) return true;
  if (COMMENT_ROW_RE.test(trimmed)) return true;
  if (STANDALONE_UI_LINE_RE.test(trimmed)) return true;
  if (IG_PROFILE_BOILERPLATE_RE.test(trimmed)) return true;
  const cleaned = cleanSingleLine(trimmed);
  return cleaned.length === 0;
}

function stripIpv6Brackets(hostname: string): string {
  const trimmed = hostname.trim();
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function isBlockedIpv4(ip: string): boolean {
  const parts = ip.split('.');
  if (parts.length !== 4) return true;
  const nums = parts.map((p) => (/^\d+$/.test(p) ? Number(p) : Number.NaN));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b, c] = nums;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15
  if (a >= 224) return true; // 224.0.0.0/4 multicast + 240.0.0.0/4 reserved
  return false;
}

function expandIpv6ToHextets(rawIp: string): number[] | null {
  let ip = stripIpv6Brackets(rawIp).toLowerCase();
  if (!ip || ip.includes('%')) return null;

  if (ip.includes('.')) {
    const lastColon = ip.lastIndexOf(':');
    if (lastColon === -1) return null;
    const v4Part = ip.slice(lastColon + 1);
    if (net.isIP(v4Part) !== 4) return null;
    const octets = v4Part.split('.').map(Number);
    const hi = ((octets[0] << 8) | octets[1]).toString(16);
    const lo = ((octets[2] << 8) | octets[3]).toString(16);
    ip = `${ip.slice(0, lastColon + 1)}${hi}:${lo}`;
  }

  const doubleColonParts = ip.split('::');
  if (doubleColonParts.length > 2) return null;

  let groups: string[];
  if (doubleColonParts.length === 2) {
    const left = doubleColonParts[0] ? doubleColonParts[0].split(':') : [];
    const right = doubleColonParts[1] ? doubleColonParts[1].split(':') : [];
    const missing = 8 - (left.length + right.length);
    if (missing < 1) return null;
    groups = [...left, ...Array<string>(missing).fill('0'), ...right];
  } else {
    groups = ip.split(':');
    if (groups.length !== 8) return null;
  }

  const hextets: number[] = [];
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    hextets.push(Number.parseInt(g, 16));
  }
  return hextets;
}

function extractEmbeddedIpv4(h6: number, h7: number): string {
  return `${(h6 >> 8) & 0xff}.${h6 & 0xff}.${(h7 >> 8) & 0xff}.${h7 & 0xff}`;
}

function isBlockedIpv6(rawIp: string): boolean {
  const ip = stripIpv6Brackets(rawIp).toLowerCase();
  if (!ip || ip.includes('%')) return true;
  const h = expandIpv6ToHextets(ip);
  if (!h) return true;

  const [h0, h1, h2, h3, h4, h5, h6, h7] = h;
  const allZeroPrefix6 = h0 === 0 && h1 === 0 && h2 === 0 && h3 === 0 && h4 === 0 && h5 === 0;
  if (allZeroPrefix6 && h6 === 0 && (h7 === 0 || h7 === 1)) return true;
  if ((h0 & 0xfe00) === 0xfc00) return true;
  if ((h0 & 0xffc0) === 0xfe80) return true;
  if ((h0 & 0xff00) === 0xff00) return true;

  if (h0 === 0 && h1 === 0 && h2 === 0 && h3 === 0 && h4 === 0 && h5 === 0xffff) {
    return isBlockedIpv4(extractEmbeddedIpv4(h6, h7));
  }
  if (allZeroPrefix6) {
    return isBlockedIpv4(extractEmbeddedIpv4(h6, h7));
  }
  if (h0 === 0 && h1 === 0 && h2 === 0 && h3 === 0 && h4 === 0xffff && h5 === 0) {
    return isBlockedIpv4(extractEmbeddedIpv4(h6, h7));
  }
  if (h0 === 0x0064 && h1 === 0xff9b && h2 === 0 && h3 === 0 && h4 === 0 && h5 === 0) {
    return isBlockedIpv4(extractEmbeddedIpv4(h6, h7));
  }
  return false;
}

export function isPrivateOrBlockedIp(rawIp: string): boolean {
  const unbracketed = stripIpv6Brackets(rawIp).toLowerCase();
  if (!unbracketed || unbracketed.includes('%')) return true;
  const ipVer = net.isIP(unbracketed);
  if (ipVer === 4) return isBlockedIpv4(unbracketed);
  if (ipVer === 6) return isBlockedIpv6(unbracketed);
  return true;
}

function isPrivateOrBlockedHost(hostname: string): boolean {
  const unbracketed = stripIpv6Brackets(hostname).toLowerCase();
  const normalized = unbracketed.replace(/\.+$/, '');
  if (!normalized) return true;
  if (
    normalized === 'localhost' ||
    normalized.endsWith('.localhost') ||
    normalized.endsWith('.local') ||
    normalized.endsWith('.internal') ||
    normalized === 'metadata.google.internal'
  ) {
    return true;
  }
  if (unbracketed.includes('%')) return true;
  const ipVer = net.isIP(unbracketed);
  if (ipVer === 4) return isBlockedIpv4(unbracketed);
  if (ipVer === 6) return isBlockedIpv6(unbracketed);
  return false;
}

export function isSafeExternalUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    if (isPrivateOrBlockedHost(parsed.hostname)) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function assertSafeExternalUrl(rawUrl: string): Promise<URL | null> {
  const parsed = isSafeExternalUrl(rawUrl);
  if (!parsed) return null;

  const host = stripIpv6Brackets(parsed.hostname);
  if (net.isIP(host) !== 0) {
    return isPrivateOrBlockedIp(host) ? null : parsed;
  }

  let resolved: Array<{ address: string; family: number }>;
  try {
    resolved = await dns.promises.lookup(host, { all: true });
  } catch {
    return null;
  }
  if (!Array.isArray(resolved) || resolved.length === 0) {
    return null;
  }
  for (const record of resolved) {
    if (!record?.address || isPrivateOrBlockedIp(record.address)) {
      return null;
    }
  }
  return parsed;
}

async function readResponseBufferWithLimit(
  res: globalThis.Response,
  maxBytes: number,
): Promise<Buffer | null> {
  const contentLengthHeader = res.headers.get('content-length');
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      await res.body?.cancel().catch(() => {});
      return null;
    }
  }
  if (!res.body) return Buffer.alloc(0);
  if (typeof res.body.getReader !== 'function') {
    const text = await res.text();
    const buf = Buffer.from(text, 'utf8');
    return buf.byteLength > maxBytes ? null : buf;
  }

  const reader = res.body.getReader();
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(Buffer.from(value.buffer, value.byteOffset, value.byteLength));
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // ignore
    }
  }
  return Buffer.concat(chunks, totalBytes);
}

async function readResponseTextWithLimit(
  res: globalThis.Response,
  maxBytes: number,
): Promise<string | null> {
  const buf = await readResponseBufferWithLimit(res, maxBytes);
  if (!buf) return null;
  return buf.toString('utf8');
}

async function safeFetchExternal(
  rawUrl: string,
  headers: Record<string, string>,
  timeoutMs: number,
): Promise<{ response: globalThis.Response; finalUrl: URL } | null> {
  let currentUrl = rawUrl;
  for (let hop = 0; hop <= MAX_EXTERNAL_REDIRECTS; hop++) {
    const validatedUrl = await assertSafeExternalUrl(currentUrl);
    if (!validatedUrl) return null;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let res: globalThis.Response;
    try {
      res = await fetch(validatedUrl.toString(), {
        headers,
        redirect: 'manual',
        signal: controller.signal,
      });
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }

    if (res.status >= 300 && res.status < 400) {
      await res.body?.cancel().catch(() => {});
      if (hop === MAX_EXTERNAL_REDIRECTS) return null;
      const location = res.headers.get('location');
      if (!location) return null;
      let nextUrl: URL;
      try {
        nextUrl = new URL(location, validatedUrl);
      } catch {
        return null;
      }
      currentUrl = nextUrl.toString();
      continue;
    }

    return { response: res, finalUrl: validatedUrl };
  }
  return null;
}

export function detectPlatform(parsedUrl: URL): SupportedPlatform {
  const host = parsedUrl.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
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

function extractYouTubeId(url: URL): string | null {
  const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
  const segments = url.pathname.split('/').filter(Boolean);
  if (host === 'youtu.be') {
    const candidate = segments[0] ?? '';
    return YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
  }
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (url.pathname === '/watch') {
      const v = url.searchParams.get('v') ?? '';
      return YOUTUBE_ID_REGEX.test(v) ? v : null;
    }
    if (
      segments.length >= 2 &&
      (segments[0] === 'embed' || segments[0] === 'shorts' || segments[0] === 'live')
    ) {
      const candidate = segments[1] ?? '';
      return YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
    }
  }
  return null;
}

function extractVimeoId(url: URL): string | null {
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const segments = url.pathname.split('/').filter(Boolean);
  if (host === 'vimeo.com') {
    const last = segments[segments.length - 1] ?? '';
    return VIMEO_ID_REGEX.test(last) ? last : null;
  }
  if (host === 'player.vimeo.com' && segments[0] === 'video') {
    const candidate = segments[1] ?? '';
    return VIMEO_ID_REGEX.test(candidate) ? candidate : null;
  }
  return null;
}

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#([0-9]+);/g, (_m, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    });
}

function stripHtmlTags(raw: string): string {
  return decodeHtmlEntities(
    raw
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

export function sanitizeSocialCaption(raw: string): string {
  if (typeof raw !== 'string') return '';
  let text = decodeHtmlEntities(raw)
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/\r\n?/g, '\n')
    .trim();
  if (!text) return '';

  const unwrapQuotes = (input: string, hadPrefix: boolean): string => {
    let t = input.trim();
    let unwrappedPair = false;
    for (const [open, close] of OUTER_QUOTE_PAIRS) {
      if (t.length >= 2 && t.startsWith(open) && t.endsWith(close)) {
        t = t.slice(open.length, t.length - close.length).trim();
        unwrappedPair = true;
        break;
      }
    }
    if (!unwrappedPair) {
      for (const [open, close] of OUTER_QUOTE_PAIRS) {
        if (t.startsWith(open) && (hadPrefix || !t.slice(open.length).includes(close))) {
          t = t.slice(open.length).trim();
          break;
        }
      }
      for (const [open, close] of OUTER_QUOTE_PAIRS) {
        if (hadPrefix && t.endsWith(close) && !t.slice(0, -close.length).includes(open)) {
          t = t.slice(0, -close.length).trim();
          break;
        }
      }
    }
    return t;
  };

  // Pass 1: Strip top-level Instagram / TikTok / platform prefixes before line splitting
  const beforePrefixStrip = text;
  text = text
    .replace(IG_PREFIX_RE, '')
    .replace(TIKTOK_PREFIX_RE, '')
    .replace(/^[^\n:]{1,80}\s+on\s+(?:Instagram|Facebook|LinkedIn|X|Twitter|TikTok)\s*:\s*/i, '')
    .replace(/^[^\n:]{1,80}\s+على\s+(?:فيسبوك|إنستغرام|انستغرام|انستقرام|لينكدإن|لينكدان|تيك\s*توك|إكس|تويتر)\s*:\s*/u, '')
    .trim();

  const hadScrapePrefix = text !== beforePrefixStrip;
  text = unwrapQuotes(text, hadScrapePrefix);

  // Pass 2: Line-by-line engagement, UI chrome, and comment-section stripping
  const rawLines = text.split('\n');
  const cleanLines: string[] = [];
  for (const rawLine of rawLines) {
    const trimmedLine = rawLine.trim();
    if (!trimmedLine) {
      if (cleanLines.length > 0 && cleanLines[cleanLines.length - 1] !== '') {
        cleanLines.push('');
      }
      continue;
    }
    // If we hit a comment-section boundary after real content, stop pulling comment section lines
    if (cleanLines.some((l) => l.length > 0) && COMMENT_SECTION_BOUNDARY_RE.test(trimmedLine)) {
      break;
    }
    const cleanedLine = cleanSingleLine(trimmedLine);
    if (!cleanedLine) continue;
    cleanLines.push(cleanedLine);
  }

  let result = cleanLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!result) return '';

  // Pass 3: Unwrap any quotes exposed after prefix/segment stripping & run one final safety pass
  const afterUnwrap = unwrapQuotes(result, true);
  if (afterUnwrap !== result) {
    result = afterUnwrap
      .split('\n')
      .map((l) => (l.trim() ? cleanSingleLine(l) : ''))
      .filter((l, idx, arr) => l.length > 0 || (idx > 0 && arr[idx - 1].length > 0))
      .join('\n')
      .trim();
  }

  return result;
}

function isLoginWallOrBoilerplate(text: string): boolean {
  const cleaned = text.trim();
  if (!cleaned) return true;
  return LOGIN_WALL_PATTERNS.some((re) => re.test(cleaned));
}

function extractMetaContent(html: string, keys: string[]): string | null {
  for (const key of keys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const reA = new RegExp(
      `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
      'i',
    );
    const reB = new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`,
      'i',
    );
    const match = reA.exec(html) || reB.exec(html);
    if (match?.[1]) {
      const decoded = decodeHtmlEntities(match[1]).trim();
      if (decoded) return decoded;
    }
  }
  return null;
}

function extractAllMetaContents(html: string, key: string): string[] {
  const out: string[] = [];
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(
    `<meta[^>]+(?:(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']|content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["'])`,
    'gi',
  );
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    const val = decodeHtmlEntities(match[1] || match[2] || '').trim();
    if (val) out.push(val);
  }
  return out;
}

function extractCanonicalHref(html: string, baseUrl: URL): string | null {
  const match =
    /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i.exec(html) ||
    /<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i.exec(html);
  if (!match?.[1]) return null;
  try {
    const resolved = new URL(decodeHtmlEntities(match[1]).trim(), baseUrl);
    return isSafeExternalUrl(resolved.toString()) ? resolved.toString() : null;
  } catch {
    return null;
  }
}

function extractHtmlTitle(html: string): string | null {
  const match = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  if (!match?.[1]) return null;
  const decoded = decodeHtmlEntities(match[1]).replace(/\s+/g, ' ').trim();
  return decoded || null;
}

function extractEmbedMediaUrl(html: string): string | null {
  const match =
    /<img[^>]+class=["'][^"']*EmbeddedMediaImage[^"']*["'][^>]+src=["']([^"']+)["']/i.exec(html) ||
    /<img[^>]+src=["']([^"']+)["'][^>]+class=["'][^"']*EmbeddedMediaImage[^"']*["']/i.exec(html);
  if (match?.[1]) {
    const decoded = decodeHtmlEntities(match[1]).trim();
    if (decoded) return decoded;
  }
  return null;
}

function extractTimeDatetime(html: string): string | null {
  const match = /<time[^>]+datetime=["']([^"']+)["']/i.exec(html);
  return match?.[1] ? match[1].trim() : null;
}

interface JsonLdExtracted {
  title?: string;
  description?: string;
  body?: string;
  imageUrl?: string;
  author?: string;
  publishedAt?: string;
  keywords?: string[];
}

function pickImageFromUnknown(val: unknown): string | undefined {
  if (typeof val === 'string' && val.trim()) return val.trim();
  if (Array.isArray(val)) {
    for (const item of val) {
      const picked = pickImageFromUnknown(item);
      if (picked) return picked;
    }
    return undefined;
  }
  if (val && typeof val === 'object') {
    const rec = val as Record<string, unknown>;
    if (typeof rec.url === 'string' && rec.url.trim()) return rec.url.trim();
    if (typeof rec.contentUrl === 'string' && rec.contentUrl.trim()) return rec.contentUrl.trim();
  }
  return undefined;
}

function pickAuthorFromUnknown(val: unknown): string | undefined {
  if (typeof val === 'string' && val.trim()) return val.trim();
  if (Array.isArray(val)) {
    for (const item of val) {
      const picked = pickAuthorFromUnknown(item);
      if (picked) return picked;
    }
    return undefined;
  }
  if (val && typeof val === 'object') {
    const rec = val as Record<string, unknown>;
    if (typeof rec.name === 'string' && rec.name.trim()) return rec.name.trim();
  }
  return undefined;
}

function extractJsonLd(html: string): JsonLdExtracted {
  const result: JsonLdExtracted = {};
  const scriptRe = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;

  const inspectNode = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) inspectNode(item);
      return;
    }
    const rec = node as Record<string, unknown>;
    if (Array.isArray(rec['@graph'])) {
      inspectNode(rec['@graph']);
    }

    if (!result.title) {
      const headline = typeof rec.headline === 'string' ? rec.headline : typeof rec.name === 'string' ? rec.name : '';
      if (headline.trim().length > 4) result.title = decodeHtmlEntities(headline.trim());
    }
    if (!result.description && typeof rec.description === 'string' && rec.description.trim().length > 8) {
      result.description = decodeHtmlEntities(rec.description.trim());
    }
    if (!result.body && typeof rec.articleBody === 'string' && rec.articleBody.trim().length > 30) {
      result.body = decodeHtmlEntities(rec.articleBody.trim());
    }
    if (!result.imageUrl) {
      const img = pickImageFromUnknown(rec.image ?? rec.thumbnailUrl);
      if (img) result.imageUrl = img;
    }
    if (!result.author) {
      const auth = pickAuthorFromUnknown(rec.author ?? rec.publisher);
      if (auth) result.author = decodeHtmlEntities(auth);
    }
    if (!result.publishedAt) {
      const dt =
        (typeof rec.datePublished === 'string' && rec.datePublished) ||
        (typeof rec.dateCreated === 'string' && rec.dateCreated) ||
        (typeof rec.uploadDate === 'string' && rec.uploadDate) ||
        '';
      if (dt.trim()) result.publishedAt = dt.trim();
    }
    if (!result.keywords && rec.keywords) {
      if (typeof rec.keywords === 'string') {
        result.keywords = rec.keywords
          .split(/[,،]+/)
          .map((k) => k.trim())
          .filter(Boolean)
          .slice(0, 8);
      } else if (Array.isArray(rec.keywords)) {
        result.keywords = rec.keywords
          .map((k) => String(k ?? '').trim())
          .filter(Boolean)
          .slice(0, 8);
      }
    }
  };

  while ((match = scriptRe.exec(html)) !== null) {
    const rawJson = match[1]?.trim();
    if (!rawJson) continue;
    try {
      const parsed = JSON.parse(rawJson) as unknown;
      inspectNode(parsed);
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }
  return result;
}

function extractArticleParagraphs(html: string): string {
  // Prefer <article> or <main> container if present; strip nav/header/footer/aside/script/style
  const strippedNoise = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<header[\s\S]*?<\/header>/gi, ' ')
    .replace(/<aside[\s\S]*?<\/aside>/gi, ' ');

  const articleMatch =
    /<article\b[^>]*>([\s\S]*?)<\/article>/i.exec(strippedNoise) ||
    /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(strippedNoise);
  const scope = articleMatch?.[1] ?? strippedNoise;

  const paragraphs: string[] = [];
  const seen = new Set<string>();
  const pRe = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  let m: RegExpExecArray | null;
  while ((m = pRe.exec(scope)) !== null) {
    const rawParagraph = stripHtmlTags(m[1]).replace(/\s+/g, ' ').trim();
    if (rawParagraph.length < 35) continue;
    if (/cookie|privacy policy|all rights reserved|جميع الحقوق محفوظة|سياسة الخصوصية/i.test(rawParagraph)) {
      continue;
    }
    if (isEngagementOrCommentNoise(rawParagraph)) {
      continue;
    }
    const text = sanitizeSocialCaption(rawParagraph).replace(/\s+/g, ' ').trim();
    if (text.length < 30 || isLoginWallOrBoilerplate(text)) continue;
    const key = text.slice(0, 80).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    paragraphs.push(text);
    if (paragraphs.length >= 10) break;
  }

  return paragraphs.join('\n\n').slice(0, 4_000);
}

function normalizeIsoDate(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const isoPrefix = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  if (isoPrefix?.[1]) return isoPrefix[1];
  const parsed = Date.parse(trimmed);
  if (!Number.isNaN(parsed)) {
    return new Date(parsed).toISOString().slice(0, 10);
  }
  return null;
}

function extractHashtags(texts: Array<string | null | undefined>, extraKeywords: string[] = []): string[] {
  const tags: string[] = [];
  const seen = new Set<string>();
  const addTag = (raw: string) => {
    const cleaned = raw.replace(/^#+/, '').trim();
    if (!cleaned || cleaned.length < 2 || cleaned.length > 40) return;
    if (NOISE_TAG_RE.test(cleaned)) return;
    if (isEngagementOrCommentNoise(cleaned)) return;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    tags.push(cleaned);
  };

  for (const text of texts) {
    if (!text) continue;
    const matches = text.matchAll(/#([\p{L}\p{N}_-]{2,36})/gu);
    for (const m of matches) {
      if (m[1]) addTag(m[1]);
    }
  }
  for (const kw of extraKeywords) {
    addTag(kw);
  }
  return tags.slice(0, 10);
}

function detectLanguage(text: string): 'ar' | 'en' {
  const arabicChars = (text.match(/[\u0600-\u06FF]/g) ?? []).length;
  const latinChars = (text.match(/[A-Za-z]/g) ?? []).length;
  if (arabicChars === 0 && latinChars === 0) return 'ar';
  return arabicChars >= latinChars * 0.45 ? 'ar' : 'en';
}

function buildFallbackTitleFromUrl(parsed: URL, platform: SupportedPlatform): { ar: string; en: string } {
  const segments = parsed.pathname.split('/').filter(Boolean);
  const lastSlug = segments[segments.length - 1] ?? '';
  const readableSlug = decodeURIComponent(lastSlug)
    .replace(/[-_]+/g, ' ')
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .trim();

  if (platform === 'website' && readableSlug.length > 4 && !/^\d+$/.test(readableSlug)) {
    const titled = readableSlug.charAt(0).toUpperCase() + readableSlug.slice(1);
    const lang = detectLanguage(titled);
    return lang === 'ar'
      ? { ar: titled, en: '' }
      : { ar: '', en: titled };
  }

  const labelMap: Record<SupportedPlatform, { ar: string; en: string }> = {
    facebook: { ar: 'منشور من فيسبوك — REFORM', en: 'Facebook Post — REFORM' },
    instagram: { ar: 'منشور من إنستغرام — REFORM', en: 'Instagram Post — REFORM' },
    linkedin: { ar: 'منشور من لينكدإن — REFORM', en: 'LinkedIn Post — REFORM' },
    youtube: { ar: 'فيديو من يوتيوب — REFORM', en: 'YouTube Video — REFORM' },
    x: { ar: 'منشور من منصة إكس — REFORM', en: 'X Post — REFORM' },
    tiktok: { ar: 'فيديو من تيك توك — REFORM', en: 'TikTok Video — REFORM' },
    website: { ar: `مقال من ${parsed.hostname.replace(/^www\./, '')}`, en: `Article from ${parsed.hostname.replace(/^www\./, '')}` },
  };
  return labelMap[platform];
}

function resolveSafeImageUrl(raw: string | null | undefined, baseUrl: URL): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = decodeHtmlEntities(raw).trim();
  if (!trimmed) return null;
  try {
    const abs = new URL(trimmed, baseUrl);
    if (!isSafeExternalUrl(abs.toString())) return null;
    if (abs.protocol === 'http:') abs.protocol = 'https:';
    return abs.toString();
  } catch {
    return null;
  }
}

function buildPlatformEmbedUrl(parsedUrl: URL, platform: SupportedPlatform): {
  embedUrl: string | null;
  videoUrl: string | null;
} {
  if (platform === 'youtube') {
    const ytId = extractYouTubeId(parsedUrl);
    if (ytId) {
      return {
        embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1`,
        videoUrl: `https://www.youtube.com/watch?v=${ytId}`,
      };
    }
  }
  const vimeoId = extractVimeoId(parsedUrl);
  if (vimeoId) {
    return {
      embedUrl: `https://player.vimeo.com/video/${vimeoId}?dnt=1`,
      videoUrl: `https://vimeo.com/${vimeoId}`,
    };
  }
  if (platform === 'instagram') {
    const match = /\/(p|reel|tv)\/([A-Za-z0-9_-]+)/i.exec(parsedUrl.pathname);
    if (match?.[1] && match[2]) {
      return {
        embedUrl: `https://www.instagram.com/${match[1]}/${match[2]}/embed/`,
        videoUrl: null,
      };
    }
  }
  if (platform === 'facebook') {
    return {
      embedUrl: `https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(parsedUrl.toString())}&show_text=true`,
      videoUrl: null,
    };
  }
  return { embedUrl: null, videoUrl: null };
}

function buildPartialWarning(platform: SupportedPlatform): { ar: string; en: string } {
  const names: Record<SupportedPlatform, { ar: string; en: string }> = {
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
    ar: `منصة ${label.ar} قيّدت الجلب الآلي الكامل (جدار تسجيل الدخول). تم حفظ المنصة والرابط الموثق وتجهيز التضمين تلقائياً — يمكنك لصق النص أو الصورة مباشرة وإتمام النشر.`,
    en: `${label.en} restricted automated scraping (login wall). The platform, normalized link, and embed URL have been pre-filled — paste the caption or image URL to finish publishing.`,
  };
}

interface RawExtractedFields {
  canonicalUrl?: string | null;
  title?: string | null;
  summary?: string | null;
  body?: string | null;
  imageUrl?: string | null;
  author?: string | null;
  publishedAt?: string | null;
  keywords?: string[];
  embedUrl?: string | null;
  videoUrl?: string | null;
  method: ExtractPostResponse['extractionMethod'];
}

async function tryYouTubeOembed(parsedUrl: URL): Promise<RawExtractedFields | null> {
  const ytId = extractYouTubeId(parsedUrl);
  const canonical = ytId ? `https://www.youtube.com/watch?v=${ytId}` : parsedUrl.toString();
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(canonical)}&format=json`;
  const fetched = await safeFetchExternal(
    oembedUrl,
    { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
    OEMBED_TIMEOUT_MS,
  );
  if (!fetched || !fetched.response.ok) {
    if (ytId) {
      return {
        canonicalUrl: canonical,
        imageUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
        embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1`,
        videoUrl: canonical,
        method: 'youtube-oembed',
      };
    }
    return null;
  }

  try {
    const data = (await fetched.response.json()) as {
      title?: string;
      author_name?: string;
      thumbnail_url?: string;
    };
    const title = typeof data.title === 'string' ? sanitizeSocialCaption(data.title) : '';
    const author = typeof data.author_name === 'string' ? data.author_name.trim() : null;
    const thumb =
      (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : null) ||
      (typeof data.thumbnail_url === 'string' ? resolveSafeImageUrl(data.thumbnail_url, parsedUrl) : null);

    // Quick best-effort fetch for YouTube description & publish date (4s cap)
    let description: string | null = null;
    let publishedAt: string | null = null;
    try {
      const pageRes = await safeFetchExternal(
        canonical,
        { 'User-Agent': BROWSER_UA, 'Accept-Language': 'ar,en;q=0.9', Accept: 'text/html' },
        4_000,
      );
      if (pageRes && pageRes.response.ok) {
        const html = await readResponseTextWithLimit(pageRes.response, MAX_REMOTE_HTML_BYTES);
        if (html) {
          description = extractMetaContent(html, ['og:description', 'description']);
          publishedAt =
            normalizeIsoDate(extractMetaContent(html, ['uploadDate', 'datePublished'])) ||
            normalizeIsoDate(/"publishDate":"(\d{4}-\d{2}-\d{2})/.exec(html)?.[1]);
        }
      }
    } catch {
      // Optional enrichment
    }

    const cleanDesc = description ? sanitizeSocialCaption(description) : '';
    const usableDesc = cleanDesc && !isLoginWallOrBoilerplate(cleanDesc) ? cleanDesc : '';
    const usableTitle = title && !isLoginWallOrBoilerplate(title) ? title : '';
    const cleanAuthor = author ? sanitizeSocialCaption(author) : '';

    return {
      canonicalUrl: canonical,
      title: usableTitle || null,
      summary: usableDesc || usableTitle || null,
      body: usableDesc || usableTitle || null,
      imageUrl: thumb,
      author: cleanAuthor && !isLoginWallOrBoilerplate(cleanAuthor) ? cleanAuthor : null,
      publishedAt,
      embedUrl: ytId ? `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1` : null,
      videoUrl: ytId ? canonical : null,
      method: 'youtube-oembed',
    };
  } catch {
    return null;
  }
}

async function tryOtherOembed(
  parsedUrl: URL,
  platform: SupportedPlatform,
): Promise<RawExtractedFields | null> {
  const vimeoId = extractVimeoId(parsedUrl);
  let endpoint: string | null = null;

  if (platform === 'x') {
    endpoint = `https://publish.twitter.com/oembed?url=${encodeURIComponent(parsedUrl.toString())}&omit_script=true`;
  } else if (platform === 'tiktok') {
    endpoint = `https://www.tiktok.com/oembed?url=${encodeURIComponent(parsedUrl.toString())}`;
  } else if (vimeoId) {
    endpoint = `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(parsedUrl.toString())}`;
  }

  if (!endpoint) return null;

  const fetched = await safeFetchExternal(
    endpoint,
    { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
    OEMBED_TIMEOUT_MS,
  );
  if (!fetched || !fetched.response.ok) return null;

  try {
    const data = (await fetched.response.json()) as {
      title?: string;
      author_name?: string;
      thumbnail_url?: string;
      html?: string;
      description?: string;
      upload_date?: string;
    };

    const htmlText = typeof data.html === 'string' ? sanitizeSocialCaption(stripHtmlTags(data.html)) : '';
    const rawTitle =
      (typeof data.title === 'string' && sanitizeSocialCaption(data.title)) ||
      (htmlText ? htmlText.split('\n')[0].slice(0, 140) : '');
    const title = rawTitle && !isLoginWallOrBoilerplate(rawTitle) ? rawTitle : '';
    const rawBody =
      (typeof data.description === 'string' && sanitizeSocialCaption(data.description)) ||
      htmlText ||
      title;
    const body = rawBody && !isLoginWallOrBoilerplate(rawBody) ? rawBody : '';
    const summary = body.slice(0, 260);
    const thumb =
      typeof data.thumbnail_url === 'string' ? resolveSafeImageUrl(data.thumbnail_url, parsedUrl) : null;

    if (!title && !body && !thumb) return null;

    return {
      canonicalUrl: parsedUrl.toString(),
      title: title || null,
      summary: summary || null,
      body: body || null,
      imageUrl: thumb,
      author: typeof data.author_name === 'string' ? data.author_name.trim() : null,
      publishedAt: normalizeIsoDate(data.upload_date),
      embedUrl: vimeoId ? `https://player.vimeo.com/video/${vimeoId}?dnt=1` : null,
      videoUrl: vimeoId ? `https://vimeo.com/${vimeoId}` : null,
      method: 'oembed',
    };
  } catch {
    return null;
  }
}

async function tryHtmlMetadataExtraction(
  parsedUrl: URL,
  platform: SupportedPlatform,
): Promise<RawExtractedFields | null> {
  const attempts: Array<{ url: string; ua: string }> = [
    { url: parsedUrl.toString(), ua: platform === 'website' ? BROWSER_UA : CRAWLER_UA },
    { url: parsedUrl.toString(), ua: platform === 'website' ? CRAWLER_UA : BROWSER_UA },
  ];

  if (platform === 'instagram' && /\/(p|reel|tv)\/[^/]+/i.test(parsedUrl.pathname)) {
    const cleanPath = parsedUrl.pathname.replace(/\/+$/, '');
    attempts.push({
      url: `${parsedUrl.origin}${cleanPath}/embed/captioned/`,
      ua: BROWSER_UA,
    });
  }

  let best: RawExtractedFields | null = null;

  for (const attempt of attempts) {
    const fetched = await safeFetchExternal(
      attempt.url,
      {
        'User-Agent': attempt.ua,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'ar,en;q=0.9',
      },
      DIRECT_FETCH_TIMEOUT_MS,
    );
    if (!fetched) continue;

    const { response: res, finalUrl } = fetched;
    if (!res.ok) {
      await res.body?.cancel().catch(() => {});
      continue;
    }

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (contentType.startsWith('image/')) {
      await res.body?.cancel().catch(() => {});
      return {
        canonicalUrl: finalUrl.toString(),
        imageUrl: finalUrl.toString(),
        method: 'html-metadata',
      };
    }

    const html = await readResponseTextWithLimit(res, MAX_REMOTE_HTML_BYTES);
    if (!html) continue;

    const jsonLd = extractJsonLd(html);
    const ogTitle = extractMetaContent(html, ['og:title', 'twitter:title']);
    const htmlTitle = extractHtmlTitle(html);
    const ogDesc = extractMetaContent(html, ['og:description', 'twitter:description', 'description']);
    const metaImg =
      extractMetaContent(html, ['og:image:secure_url', 'og:image', 'twitter:image:src', 'twitter:image']) ||
      jsonLd.imageUrl ||
      extractEmbedMediaUrl(html);
    const canonical =
      extractMetaContent(html, ['og:url']) ||
      extractCanonicalHref(html, finalUrl) ||
      finalUrl.toString();
    const publishedAt =
      normalizeIsoDate(
        extractMetaContent(html, [
          'article:published_time',
          'og:published_time',
          'pubdate',
          'publishdate',
          'date',
          'DC.date.issued',
          'article:modified_time',
        ]),
      ) ||
      normalizeIsoDate(jsonLd.publishedAt) ||
      normalizeIsoDate(extractTimeDatetime(html));
    const author =
      extractMetaContent(html, ['article:author', 'author', 'twitter:creator', 'og:site_name']) ||
      jsonLd.author ||
      null;
    const articleTags = extractAllMetaContents(html, 'article:tag');
    const articleParagraphs = platform === 'website' ? extractArticleParagraphs(html) : '';

    const pickFirstClean = (candidates: Array<string | null | undefined>): string => {
      for (const candidate of candidates) {
        if (!candidate) continue;
        const cleaned = sanitizeSocialCaption(candidate);
        if (cleaned && !isLoginWallOrBoilerplate(cleaned)) {
          return cleaned;
        }
      }
      return '';
    };

    const usableTitle = pickFirstClean([jsonLd.title, ogTitle, htmlTitle]);
    const usableDesc = pickFirstClean([ogDesc, jsonLd.description]);
    const usableBody = pickFirstClean([jsonLd.body, articleParagraphs, usableDesc]);
    const safeImg = resolveSafeImageUrl(metaImg, finalUrl);
    const cleanAuthor = author ? sanitizeSocialCaption(author) : '';

    const candidate: RawExtractedFields = {
      canonicalUrl: isSafeExternalUrl(canonical) ? canonical : finalUrl.toString(),
      title: usableTitle || (usableDesc ? usableDesc.split(/[.!؟?\n]/)[0].slice(0, 120) : null),
      summary: usableDesc || (usableBody ? usableBody.slice(0, 260) : null),
      body: usableBody || usableDesc || null,
      imageUrl: safeImg,
      author: cleanAuthor && !isLoginWallOrBoilerplate(cleanAuthor) ? cleanAuthor : null,
      publishedAt,
      keywords: [...(jsonLd.keywords ?? []), ...articleTags],
      method: 'html-metadata',
    };

    const score =
      (candidate.title ? 2 : 0) +
      (candidate.summary ? 2 : 0) +
      (candidate.body && candidate.body.length > 100 ? 2 : 0) +
      (candidate.imageUrl ? 2 : 0);

    const bestScore = best
      ? (best.title ? 2 : 0) +
        (best.summary ? 2 : 0) +
        (best.body && best.body.length > 100 ? 2 : 0) +
        (best.imageUrl ? 2 : 0)
      : -1;

    if (score > bestScore) {
      best = candidate;
    }
    if (score >= 6) {
      break;
    }
  }

  return best;
}

async function tryMicrolinkFallback(parsedUrl: URL): Promise<RawExtractedFields | null> {
  const apiUrl = `https://api.microlink.io/?url=${encodeURIComponent(parsedUrl.toString())}`;
  const fetched = await safeFetchExternal(
    apiUrl,
    { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
    MICROLINK_TIMEOUT_MS,
  );
  if (!fetched || !fetched.response.ok) return null;

  try {
    const payload = (await fetched.response.json()) as {
      status?: string;
      data?: {
        title?: string;
        description?: string;
        image?: { url?: string };
        logo?: { url?: string };
        author?: string;
        publisher?: string;
        date?: string;
        url?: string;
      };
    };
    const data = payload?.data;
    if (!data) return null;

    const cleanTitle = data.title ? sanitizeSocialCaption(data.title) : '';
    const cleanDesc = data.description ? sanitizeSocialCaption(data.description) : '';
    const usableTitle = cleanTitle && !isLoginWallOrBoilerplate(cleanTitle) ? cleanTitle : '';
    const usableDesc = cleanDesc && !isLoginWallOrBoilerplate(cleanDesc) ? cleanDesc : '';
    const safeImg = resolveSafeImageUrl(data.image?.url, parsedUrl);

    if (!usableTitle && !usableDesc && !safeImg) return null;

    const cleanAuthor = sanitizeSocialCaption(data.author || data.publisher || '');

    return {
      canonicalUrl:
        data.url && isSafeExternalUrl(data.url) ? data.url : parsedUrl.toString(),
      title: usableTitle || (usableDesc ? usableDesc.slice(0, 120) : null),
      summary: usableDesc || usableTitle || null,
      body: usableDesc || usableTitle || null,
      imageUrl: safeImg,
      author: cleanAuthor && !isLoginWallOrBoilerplate(cleanAuthor) ? cleanAuthor : null,
      publishedAt: normalizeIsoDate(data.date),
      method: 'microlink-fallback',
    };
  } catch {
    return null;
  }
}

function setCorsHeaders(res: OutgoingRes): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
}

export default async function handler(req: IncomingReq, res: OutgoingRes): Promise<void> {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method Not Allowed' });
    return;
  }

  let bodyPayload: { url?: unknown } = {};
  try {
    if (typeof req.body === 'string') {
      bodyPayload = JSON.parse(req.body) as { url?: unknown };
    } else if (req.body && typeof req.body === 'object') {
      bodyPayload = req.body as { url?: unknown };
    }
  } catch {
    res.status(400).json({ ok: false, error: 'Invalid JSON payload' });
    return;
  }

  const rawUrl = typeof bodyPayload.url === 'string' ? bodyPayload.url.trim() : '';
  if (!rawUrl || rawUrl.length > 2_048) {
    res.status(400).json({ ok: false, error: 'A valid http/https URL is required' });
    return;
  }

  const parsedUrl = isSafeExternalUrl(rawUrl);
  if (!parsedUrl) {
    res.status(400).json({
      ok: false,
      error: 'URL blocked or invalid (only public http/https URLs are permitted)',
    });
    return;
  }

  // Enforce DNS SSRF check before any outbound call
  const dnsSafeUrl = await assertSafeExternalUrl(parsedUrl.toString());
  if (!dnsSafeUrl) {
    res.status(400).json({
      ok: false,
      error: 'Host resolved to a private or blocked address',
    });
    return;
  }

  const platform = detectPlatform(dnsSafeUrl);
  const defaultEmbeds = buildPlatformEmbedUrl(dnsSafeUrl, platform);

  let extracted: RawExtractedFields | null = null;

  // Strategy 1: YouTube official oEmbed
  if (platform === 'youtube') {
    extracted = await tryYouTubeOembed(dnsSafeUrl);
  }

  // Strategy 2: X / TikTok / Vimeo official oEmbed
  if (!extracted && (platform === 'x' || platform === 'tiktok' || extractVimeoId(dnsSafeUrl))) {
    extracted = await tryOtherOembed(dnsSafeUrl, platform);
  }

  // Strategy 3: Direct OpenGraph / Twitter Card / JSON-LD / Article HTML extraction
  if (!extracted || (!extracted.title && !extracted.imageUrl)) {
    const htmlExtracted = await tryHtmlMetadataExtraction(dnsSafeUrl, platform);
    if (htmlExtracted) {
      extracted = {
        canonicalUrl: htmlExtracted.canonicalUrl || extracted?.canonicalUrl || dnsSafeUrl.toString(),
        title: extracted?.title || htmlExtracted.title,
        summary: extracted?.summary || htmlExtracted.summary,
        body: extracted?.body || htmlExtracted.body,
        imageUrl: extracted?.imageUrl || htmlExtracted.imageUrl,
        author: extracted?.author || htmlExtracted.author,
        publishedAt: extracted?.publishedAt || htmlExtracted.publishedAt,
        keywords: [...(extracted?.keywords ?? []), ...(htmlExtracted.keywords ?? [])],
        embedUrl: extracted?.embedUrl || htmlExtracted.embedUrl,
        videoUrl: extracted?.videoUrl || htmlExtracted.videoUrl,
        method: extracted?.title ? extracted.method : htmlExtracted.method,
      };
    }
  }

  // Strategy 4: Microlink public metadata fallback when direct scrape hit bot/login wall
  const needsFallback =
    !extracted ||
    (!extracted.title && !extracted.summary) ||
    (!extracted.imageUrl && (platform === 'facebook' || platform === 'instagram' || platform === 'linkedin'));

  if (needsFallback) {
    const microlink = await tryMicrolinkFallback(dnsSafeUrl);
    if (microlink) {
      extracted = {
        canonicalUrl: extracted?.canonicalUrl || microlink.canonicalUrl || dnsSafeUrl.toString(),
        title: extracted?.title || microlink.title,
        summary: extracted?.summary || microlink.summary,
        body: extracted?.body || microlink.body,
        imageUrl: extracted?.imageUrl || microlink.imageUrl,
        author: extracted?.author || microlink.author,
        publishedAt: extracted?.publishedAt || microlink.publishedAt,
        keywords: extracted?.keywords ?? [],
        embedUrl: extracted?.embedUrl || microlink.embedUrl,
        videoUrl: extracted?.videoUrl || microlink.videoUrl,
        method: extracted?.title ? extracted.method : 'microlink-fallback',
      };
    }
  }

  const fallbackTitles = buildFallbackTitleFromUrl(dnsSafeUrl, platform);
  const rawTitleClean = sanitizeSocialCaption(extracted?.title || '');
  const rawSummaryClean = sanitizeSocialCaption(extracted?.summary || '');
  const rawBodyClean = sanitizeSocialCaption(extracted?.body || rawSummaryClean || '');

  const rawTitle = rawTitleClean && !isLoginWallOrBoilerplate(rawTitleClean) ? rawTitleClean : '';
  const rawSummary = rawSummaryClean && !isLoginWallOrBoilerplate(rawSummaryClean) ? rawSummaryClean : '';
  const rawBody = rawBodyClean && !isLoginWallOrBoilerplate(rawBodyClean) ? rawBodyClean : rawSummary;

  const hasSubstantiveText = rawTitle.length >= 6 || rawSummary.length >= 15;
  const partial = !hasSubstantiveText || (platform !== 'website' && !extracted?.imageUrl && !rawSummary);

  const combinedSample = `${rawTitle} ${rawSummary} ${rawBody}`.trim();
  const primaryLang = combinedSample ? detectLanguage(combinedSample) : 'ar';

  const title = rawTitle || fallbackTitles.ar || fallbackTitles.en;
  const summary = rawSummary || (rawBody ? rawBody.slice(0, 240) : '');
  const body = rawBody || summary;

  const titleAr = primaryLang === 'ar' ? rawTitle || fallbackTitles.ar : '';
  const titleEn = primaryLang === 'en' ? rawTitle || fallbackTitles.en : '';
  const summaryAr = primaryLang === 'ar' ? summary : '';
  const summaryEn = primaryLang === 'en' ? summary : '';
  const bodyAr = primaryLang === 'ar' ? body : '';
  const bodyEn = primaryLang === 'en' ? body : '';

  const tags = extractHashtags([rawTitle, rawSummary, rawBody], extracted?.keywords ?? []);
  const warning = partial ? buildPartialWarning(platform) : null;

  const responsePayload: ExtractPostResponse = {
    ok: true,
    platform,
    url: dnsSafeUrl.toString(),
    canonicalUrl: extracted?.canonicalUrl || dnsSafeUrl.toString(),
    title,
    titleAr,
    titleEn,
    summary,
    summaryAr,
    summaryEn,
    body,
    bodyAr,
    bodyEn,
    imageUrl: extracted?.imageUrl || null,
    author: extracted?.author || null,
    publishedAt: extracted?.publishedAt || null,
    tags,
    embedUrl: extracted?.embedUrl || defaultEmbeds.embedUrl,
    videoUrl: extracted?.videoUrl || defaultEmbeds.videoUrl,
    extractionMethod: hasSubstantiveText ? extracted?.method || 'html-metadata' : 'url-fallback',
    partial,
    warningAr: warning?.ar ?? null,
    warningEn: warning?.en ?? null,
  };

  res.status(200).json(responsePayload);
}
