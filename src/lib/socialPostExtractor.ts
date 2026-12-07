/**
 * Intelligent Auto-Crafting Editorial Post Engine (Client Orchestrator)
 * Turns any public social media, YouTube, or web link into a polished, publication-ready
 * bilingual REFORM post (Arabic + English) with automatic category, content type, program
 * matching, tags, author attribution, editorial highlights, and verified cover imagery.
 *
 * Pipeline:
 *   Step 1: Raw source extraction via POST /api/extract-post -> CORS fallbacks
 *           (YouTube/Vimeo oEmbed via noembed.com + Microlink metadata + smart URL parser).
 *   Step 2: AI Editorial Rewriter (/api/chat -> Pollinations keyless fallback, 9s timeout)
 *           acting as REFORM Palestine's Senior Bilingual Communications Editor.
 *   Step 3: Rock-solid Smart Deterministic Editorial Fallback (`buildSmartDeterministicEditorialPost`)
 *           that analyzes topic clusters, extracts clean facts without verbatim duplication,
 *           tailors prose to the chosen EditorialTone, and strictly guarantees:
 *           titleAr !== summaryAr !== bodyAr && bodyAr.length > summaryAr.length (and same for EN).
 */

import { parseVideoUrl, sanitizeMediaUrl } from '@/lib/mediaSanitizer';
import type {
  AiChatbotSettings,
  ContentPlatform,
  ContentType,
  ProgramItem,
  ProgramPillar,
} from '@/types/cms';

export type ExtractionMethod =
  | 'youtube-oembed'
  | 'oembed'
  | 'html-metadata'
  | 'microlink-fallback'
  | 'browser-oembed'
  | 'browser-microlink'
  | 'url-fallback';

export type EditorialTone = 'institutional' | 'newsroom' | 'social';

export type CraftedByEngine = 'ai-editorial' | 'smart-editorial-engine';

export const VALID_PUBLISHING_CATEGORIES = [
  'news',
  'research',
  'policy',
  'report',
  'annual_report',
  'manual',
  'factsheet',
  'campaign',
  'governance',
  'women',
  'youth',
  'cohesion',
] as const;

export type ValidPublishingCategory = (typeof VALID_PUBLISHING_CATEGORIES)[number];

const VALID_CATEGORY_SET = new Set<string>(VALID_PUBLISHING_CATEGORIES);
const VALID_CONTENT_TYPES = new Set<ContentType>(['news', 'social', 'campaign', 'publication']);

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

export interface CraftedSmartPost extends ExtractedSocialPost {
  suggestedType: ContentType;
  suggestedCategory: string;
  suggestedProgramIds: string[];
  suggestedAuthorAr: string;
  suggestedAuthorEn: string;
  tone: EditorialTone;
  craftedBy: CraftedByEngine;
  editorialHighlightsAr: string[];
  editorialHighlightsEn: string[];
  /** Preserves the underlying raw extracted source so tones can be re-crafted instantly without re-scraping */
  rawSource?: ExtractedSocialPost;
}

export interface ExtractSocialPostOptions {
  autoTranslateBilingual?: boolean;
  aiSettings?: AiChatbotSettings | null;
  locale?: 'ar' | 'en';
  tone?: EditorialTone;
  programs?: ProgramItem[];
  onProgress?: (stage: 'extracting' | 'crafting' | 'filling') => void;
}

export interface CraftEditorialOptions {
  tone?: EditorialTone;
  programs?: ProgramItem[];
  aiSettings?: AiChatbotSettings | null;
  locale?: 'ar' | 'en';
}

const SERVER_EXTRACT_TIMEOUT_MS = 14_000;
const BROWSER_NOEMBED_TIMEOUT_MS = 5_000;
const BROWSER_MICROLINK_TIMEOUT_MS = 6_000;
const AI_EDITORIAL_TIMEOUT_MS = 9_000;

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

const PLATFORM_LABELS: Record<ContentPlatform, { ar: string; en: string }> = {
  facebook: { ar: 'فيسبوك', en: 'Facebook' },
  instagram: { ar: 'إنستغرام', en: 'Instagram' },
  linkedin: { ar: 'لينكدإن', en: 'LinkedIn' },
  x: { ar: 'منصة إكس (X)', en: 'X (Twitter)' },
  tiktok: { ar: 'تيك توك', en: 'TikTok' },
  youtube: { ar: 'يوتيوب', en: 'YouTube' },
  website: { ar: 'الموقع الإلكتروني', en: 'Web Portal' },
};

type TopicClusterId =
  | 'governance'
  | 'legal'
  | 'women'
  | 'youth'
  | 'gaza'
  | 'cohesion'
  | 'elections'
  | 'utilities_media'
  | 'general';

interface TopicProfile {
  id: TopicClusterId;
  keywords: RegExp;
  defaultCategory: ValidPublishingCategory;
  pillar: ProgramPillar;
  fallbackImage: string;
  authorAr: string;
  authorEn: string;
  topicAr: string;
  topicEn: string;
  focusAr: string;
  focusEn: string;
  tags: string[];
  programTerms: string[];
}

const TOPIC_PROFILES: ReadonlyArray<TopicProfile> = [
  {
    id: 'women',
    keywords:
      /\b(women|woman|feminist|gender|gbv|16\s*days|violence\s*against|safe\s*space|protection)\b|المرأة|النساء|النسوية|نسوي|الجندر|العدالة\s*الجندرية|16\s*يوما|16\s*يوم|مناهضة\s*العنف|الحماية\s*الاجتماعية|تمكين\s*المرأة/i,
    defaultCategory: 'women',
    pillar: 'gender_justice',
    fallbackImage: 'https://reform.ps/uploads/0000/1/2026/10/11/img-6025.jpg',
    authorAr: 'وحدة العدالة الجندرية وتمكين المرأة – REFORM',
    authorEn: 'Gender Justice & Women’s Empowerment Unit – REFORM',
    topicAr: 'تمكين المرأة والعدالة الجندرية',
    topicEn: 'Women’s Empowerment & Gender Justice',
    focusAr: 'حماية النساء وتعزيز مشاركتهن القيادية في صنع القرار والسياسات العامة الفلسطينية',
    focusEn: 'protecting Palestinian women and advancing feminist policy leadership in public decision-making',
    tags: ['المرأة', 'العدالة الجندرية', 'السياسة النسوية', 'REFORM', 'فلسطين'],
    programTerms: ['women', 'feminist', 'gender', 'المرأة', 'النسوية', 'جندر'],
  },
  {
    id: 'governance',
    keywords:
      /\b(governance|municipality|municipalities|lgu|lgus|local\s*council|decentralization|89|accountability\s*souk|public\s*policy)\b|الحوكمة|الحكم\s*المحلي|الهيئات\s*المحلية|البلديات|المجالس\s*المحلية|اللامركزية|الشفافية|المساءلة|السياسات\s*العامة|89\s*هيئة/i,
    defaultCategory: 'governance',
    pillar: 'governance_policy',
    fallbackImage:
      'https://reform.ps/uploads/0000/1/2026/08/03/758274452-1514777324027469-5223806078740482307-n-1.jpg',
    authorAr: 'وحدة الحوكمة المحلية والسياسات العامة – REFORM',
    authorEn: 'Local Governance & Public Policy Unit – REFORM',
    topicAr: 'الحوكمة المحلية الشاملة والهيئات المحلية',
    topicEn: 'Inclusive Local Governance & Municipalities',
    focusAr: 'تطوير أداء الهيئات المحلية وتعزيز الشفافية والمساءلة التشاركية مع المواطنين',
    focusEn: 'strengthening responsive Palestinian local councils, transparency, and participatory accountability',
    tags: ['الحوكمة المحلية', 'الهيئات المحلية', 'المساءلة', 'السياسات العامة', 'REFORM'],
    programTerms: ['governance', 'local', 'municipal', 'policy', 'حوكمة', 'بلديات', 'هيئات', 'سياسات'],
  },
  {
    id: 'legal',
    keywords:
      /\b(legal|law|legislation|amnesty|decree|ichr|human\s*rights|rule\s*of\s*law|justice|constitutional)\b|قانون|القانونية|التشريع|تشريعات|العفو|حقوق\s*الإنسان|الهيئة\s*المستقلة|سيادة\s*القانون|العدالة|مذكرة\s*قانونية/i,
    defaultCategory: 'policy',
    pillar: 'governance_policy',
    fallbackImage: 'https://reform.ps/uploads/0000/1/2026/12/03/ichr-leadership-portraits.png',
    authorAr: 'وحدة الأبحاث والسياسات القانونية – REFORM',
    authorEn: 'Legal Research & Policy Advocacy Unit – REFORM',
    topicAr: 'الإصلاح التشريعي وسيادة القانون وحقوق الإنسان',
    topicEn: 'Legislative Reform, Rule of Law & Human Rights',
    focusAr: 'مواءمة التشريعات الفلسطينية مع المعايير الحقوقية وتعزيز ضمانات الحريات العامة والمساءلة',
    focusEn: 'aligning Palestinian legislation with human rights safeguards, civic freedoms, and institutional accountability',
    tags: ['السياسات العامة', 'سيادة القانون', 'حقوق الإنسان', 'التشريعات', 'REFORM'],
    programTerms: ['policy', 'legal', 'governance', 'rights', 'سياسات', 'قانون', 'حوكمة'],
  },
  {
    id: 'youth',
    keywords:
      /\b(youth|sada|innovation\s*hub|startup|leadership|students|fellowship|civic\s*tech|young)\b|الشباب|شبابية|الابتكار|صدى|مختبر\s*الابتكار|القيادة\s*الشابة|ريادة|الطلاب|زمالة|تمكين\s*الشباب/i,
    defaultCategory: 'youth',
    pillar: 'youth_innovation',
    fallbackImage:
      'https://reform.ps/uploads/0000/1/2026/06/14/560714834-1270449328460271-6743830924807779529-n.jpg',
    authorAr: 'مختبر الشباب والابتكار المجتمعي (صدى) – REFORM',
    authorEn: 'Youth & Civic Innovation Hub (Sada) – REFORM',
    topicAr: 'تمكين الشباب والابتكار المجتمعي',
    topicEn: 'Youth Leadership & Civic Innovation',
    focusAr: 'توسيع مساحات المشاركة المدنية للشباب الفلسطيني وتحويل مبادراتهم إلى أثر تنموي مستدام',
    focusEn: 'expanding Palestinian youth civic participation and scaling community-led innovation initiatives',
    tags: ['تمكين الشباب', 'الابتكار المجتمعي', 'صدى', 'القيادة الشابة', 'REFORM'],
    programTerms: ['youth', 'innovation', 'sada', 'شباب', 'ابتكار', 'صدى'],
  },
  {
    id: 'gaza',
    keywords:
      /\b(gaza|relief|reconstruction|humanitarian|emergency|recovery|resilience|displaced)\b|غزة|قطاع\s*غزة|إغاثة|إعادة\s*الإعمار|الإعمار|الطوارئ|الاستجابة\s*الإنسانية|الصمود|التعافي/i,
    defaultCategory: 'cohesion',
    pillar: 'diversity_cohesion',
    fallbackImage: 'https://reform.ps/uploads/0000/1/2026/11/16/4.png',
    authorAr: 'فريق الصمود والاستجابة المجتمعية – REFORM',
    authorEn: 'Resilience & Community Response Team – REFORM',
    topicAr: 'صمود غزة والإغاثة وإعادة الإعمار المجتمعي',
    topicEn: 'Gaza Resilience, Relief & Community Recovery',
    focusAr: 'تعزيز الاستجابة الإنسانية العاجلة ودعم مبادرات الصمود وإعادة الإعمار بقيادة المجتمعات المحلية',
    focusEn: 'advancing urgent humanitarian resilience and locally led community recovery across Gaza and Palestine',
    tags: ['غزة', 'الصمود المجتمعي', 'الإغاثة والإعمار', 'فلسطين', 'REFORM'],
    programTerms: ['resilience', 'gaza', 'cohesion', 'community', 'صمود', 'غزة', 'مجتمعية'],
  },
  {
    id: 'elections',
    keywords:
      /\b(election|elections|voter|civic\s*space|democracy|democratic|parliament|ballot)\b|الانتخابات|انتخابات|المساحة\s*المدنية|الديمقراطية|المشاركة\s*السياسية|التصويت|الناخبين/i,
    defaultCategory: 'governance',
    pillar: 'governance_policy',
    fallbackImage:
      'https://reform.ps/uploads/0000/1/2026/08/03/758274452-1514777324027469-5223806078740482307-n-1.jpg',
    authorAr: 'وحدة المشاركة السياسية والمساحة المدنية – REFORM',
    authorEn: 'Civic Space & Democratic Participation Unit – REFORM',
    topicAr: 'الانتخابات والمشاركة السياسية والمساحة المدنية',
    topicEn: 'Elections, Democratic Participation & Civic Space',
    focusAr: 'حماية المساحة المدنية وتوسيع التمثيل الديمقراطي للشباب والنساء والفئات المهمشة',
    focusEn: 'safeguarding Palestinian civic space and broadening democratic representation for youth and women',
    tags: ['الانتخابات', 'المساحة المدنية', 'المشاركة السياسية', 'الديمقراطية', 'REFORM'],
    programTerms: ['governance', 'policy', 'civic', 'participation', 'حوكمة', 'مشاركة', 'مساحة'],
  },
  {
    id: 'cohesion',
    keywords:
      /\b(cohesion|diversity|dialogue|souk|civil\s*peace|pluralism|grassroots|social\s*fabric)\b|التناغم|التماسك\s*المجتمعي|التنوع|السلم\s*الأهلي|الحوار\s*المجتمعي|أسواق\s*المساءلة|التعددية|المبادرات\s*المجتمعية/i,
    defaultCategory: 'cohesion',
    pillar: 'diversity_cohesion',
    fallbackImage: 'https://reform.ps/uploads/0000/1/2026/11/16/4.png',
    authorAr: 'وحدة التنوع والتناغم المجتمعي – REFORM',
    authorEn: 'Diversity & Social Cohesion Unit – REFORM',
    topicAr: 'التنوع والتناغم المجتمعي وأسواق المساءلة',
    topicEn: 'Social Cohesion, Pluralism & Accountability Souks',
    focusAr: 'ترسيخ السلم الأهلي وثقافة الحوار وقبول التعددية عبر المبادرات الشعبية وأسواق المساءلة',
    focusEn: 'nurturing civil peace, inclusive dialogue, and grassroots accountability across Palestinian communities',
    tags: ['التناغم المجتمعي', 'التنوع', 'السلم الأهلي', 'أسواق المساءلة', 'REFORM'],
    programTerms: ['cohesion', 'diversity', 'peace', 'تناغم', 'تنوع', 'سلم'],
  },
  {
    id: 'utilities_media',
    keywords:
      /\b(energy|solar|water|utilities|infrastructure|raya|radio|podcast|interview|broadcast|media|tv|episode)\b|الطاقة|المياه|الخدمات\s*العامة|راية|إذاعة|بودكاست|حوار\s*إذاعي|مقابلة|تغطية\s*إعلامية|بث|تلفزيون/i,
    defaultCategory: 'news',
    pillar: 'governance_policy',
    fallbackImage: 'https://reform.ps/uploads/0000/1/2026/10/22/website-projects-pictures-2.jpg',
    authorAr: 'وحدة الإعلام والاتصال المؤسسي – REFORM',
    authorEn: 'Media & Strategic Communications Unit – REFORM',
    topicAr: 'الخدمات العامة والإعلام المجتمعي والتوعية',
    topicEn: 'Public Utilities, Community Media & Outreach',
    focusAr: 'مناقشة قضايا الخدمات العامة والطاقة وحقوق المواطنين عبر المنصات الإعلامية والشراكات الإذاعية',
    focusEn: 'addressing public utilities, service quality, and citizen rights through media dialogue and outreach',
    tags: ['الإعلام المجتمعي', 'الخدمات العامة', 'مقابلة إعلامية', 'REFORM', 'فلسطين'],
    programTerms: ['governance', 'utilities', 'media', 'cohesion', 'حوكمة', 'خدمات', 'إعلام'],
  },
];

const GENERAL_TOPIC_PROFILE: TopicProfile = {
  id: 'general',
  keywords: /.*/,
  defaultCategory: 'news',
  pillar: 'diversity_cohesion',
  fallbackImage: 'https://reform.ps/uploads/0000/1/2026/10/22/website-projects-pictures-2.jpg',
  authorAr: 'وحدة التطوير والاتصال – REFORM',
  authorEn: 'Communications & Development Unit – REFORM',
  topicAr: 'التنمية المحلية والتمكين المجتمعي',
  topicEn: 'Local Development & Community Empowerment',
  focusAr: 'تعزيز المشاركة المجتمعية والتمكين المستدام وبناء الشراكات الفاعلة في المجتمع الفلسطيني',
  focusEn: 'advancing inclusive civic participation, local empowerment, and sustainable community partnerships in Palestine',
  tags: ['REFORM', 'التنمية المحلية', 'التمكين المجتمعي', 'فلسطين'],
  programTerms: ['community', 'empowerment', 'development', 'تنمية', 'تمكين'],
};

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

function cleanEditorialHeadline(raw: string): string {
  let cleaned = sanitizeSocialCaption(raw)
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\s*(?:[-–—|•·])\s*(?:YouTube|Facebook|Instagram|LinkedIn|TikTok|X|Twitter|REFORM(?:\.ps)?|ريفورم)\s*$/gi, '')
    .replace(/(?:\s*#[\p{L}\p{N}_-]+)+\s*$/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Avoid overly long raw captions pretending to be headlines
  if (cleaned.length > 135) {
    const firstSentence = cleaned.split(/[.!؟?\n]/)[0]?.trim() ?? '';
    if (firstSentence.length >= 24 && firstSentence.length <= 135) {
      cleaned = firstSentence;
    } else {
      cleaned = `${cleaned.slice(0, 128).replace(/\s+\S*$/, '').trim()}…`;
    }
  }
  return cleaned;
}

function stripUrlsAndNoisyHashtags(raw: string): string {
  return sanitizeSocialCaption(raw)
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/(?:\s*#[\p{L}\p{N}_-]+){2,}\s*$/gu, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function isLoginWallText(text: string): boolean {
  const cleaned = text.trim();
  if (!cleaned) return true;
  return LOGIN_WALL_PATTERNS.some((re) => re.test(cleaned));
}

function hasArabicChars(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

function hasLatinChars(text: string): boolean {
  return /[A-Za-z]/.test(text);
}

function detectLanguage(text: string): 'ar' | 'en' {
  const arabicChars = (text.match(/[\u0600-\u06FF]/g) ?? []).length;
  const latinChars = (text.match(/[A-Za-z]/g) ?? []).length;
  if (arabicChars === 0 && latinChars === 0) return 'ar';
  return arabicChars >= latinChars * 0.45 ? 'ar' : 'en';
}

function normalizeForComparison(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function isNearDuplicate(a: string, b: string): boolean {
  const na = normalizeForComparison(a);
  const nb = normalizeForComparison(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const shorter = na.length <= nb.length ? na : nb;
  const longer = na.length > nb.length ? na : nb;
  return shorter.length >= 16 && longer.includes(shorter) && longer.length - shorter.length < 22;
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
  const label = PLATFORM_LABELS[platform];
  return {
    ar: `منصة ${label.ar} قيّدت القراءة المباشرة الكاملة، لكن المحرر الذكي صاغ لك مسودة منشور كاملة بالعربية والإنجليزية وعبّأ جميع الحقول تلقائياً — يمكنك تعديلها أو نشرها فوراً.`,
    en: `${label.en} restricted full scraping, so the Smart Editor crafted a complete bilingual draft and auto-filled all fields for you — edit or publish right away.`,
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

  if (readableSlug.length > 4 && !/^\d+$/.test(readableSlug) && !/^(watch|reel|p|tv|posts|videos|status)$/i.test(readableSlug)) {
    const titled = readableSlug.charAt(0).toUpperCase() + readableSlug.slice(1);
    return detectLanguage(titled) === 'ar' ? { ar: titled, en: '' } : { ar: '', en: titled };
  }

  const labelMap: Record<ContentPlatform, { ar: string; en: string }> = {
    facebook: { ar: 'تحديث مجتمعي من صفحة REFORM على فيسبوك', en: 'REFORM Community Update on Facebook' },
    instagram: { ar: 'لقطة ميدانية من حساب REFORM على إنستغرام', en: 'REFORM Field Highlight on Instagram' },
    linkedin: { ar: 'إضاءة مهنية من صفحة REFORM على لينكدإن', en: 'REFORM Institutional Update on LinkedIn' },
    youtube: { ar: 'تغطية مرئية جديدة على قناة REFORM يوتيوب', en: 'New Visual Coverage on REFORM YouTube' },
    x: { ar: 'تحديث عاجل من حساب REFORM على منصة إكس', en: 'Timely Update from REFORM on X' },
    tiktok: { ar: 'مقطع توعوي قصير من REFORM على تيك توك', en: 'Short Awareness Reel from REFORM on TikTok' },
    website: {
      ar: `تقرير وتحليل ميداني من ${parsed.hostname.replace(/^www\./, '')}`,
      en: `Field Update & Analysis from ${parsed.hostname.replace(/^www\./, '')}`,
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

  // 2) CORS-friendly Microlink public metadata API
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

// ============================================================================
// INTELLIGENT EDITORIAL ANALYSIS & CLASSIFICATION
// ============================================================================

function detectTopicProfile(raw: ExtractedSocialPost): TopicProfile {
  const combined = [
    raw.url,
    raw.canonicalUrl,
    raw.title,
    raw.titleAr,
    raw.titleEn,
    raw.summary,
    raw.summaryAr,
    raw.summaryEn,
    raw.body.slice(0, 1200),
    raw.tags.join(' '),
    raw.author ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  for (const profile of TOPIC_PROFILES) {
    if (profile.keywords.test(combined)) {
      return profile;
    }
  }
  return GENERAL_TOPIC_PROFILE;
}

function classifyTypeAndCategory(
  raw: ExtractedSocialPost,
  topic: TopicProfile,
): { suggestedType: ContentType; suggestedCategory: ValidPublishingCategory } {
  const combined = [
    raw.url,
    raw.canonicalUrl,
    raw.title,
    raw.titleAr,
    raw.titleEn,
    raw.summary,
    raw.tags.join(' '),
  ]
    .filter(Boolean)
    .join(' ');

  // 1) Publication / Policy Paper / Research / Report detection
  if (
    /\.pdf(\?|$)/i.test(raw.url) ||
    /\b(annual\s*report)\b|التقرير\s*السنوي/i.test(combined)
  ) {
    return { suggestedType: 'publication', suggestedCategory: 'annual_report' };
  }
  if (/\b(policy\s*(?:paper|brief)|position\s*paper)\b|ورقة\s*سياسات|ورقة\s*موقف/i.test(combined)) {
    return { suggestedType: 'publication', suggestedCategory: 'policy' };
  }
  if (/\b(factsheet|fact\s*sheet)\b|ورقة\s*حقائق|إنفوجرافيك\s*حقائق/i.test(combined)) {
    return { suggestedType: 'publication', suggestedCategory: 'factsheet' };
  }
  if (/\b(manual|toolkit|guidebook|training\s*guide)\b|دليل\s*تدريبي|دليل\s*منهجي|دليل\s*إرشادي/i.test(combined)) {
    return { suggestedType: 'publication', suggestedCategory: 'manual' };
  }
  if (/\b(research|study|baseline\s*assessment|survey\s*report)\b|دراسة\s*بحثية|بحث\s*ميداني|تقييم\s*احتياجات/i.test(combined)) {
    return { suggestedType: 'publication', suggestedCategory: 'research' };
  }
  if (/\b(report|monitoring\s*report|assessment)\b|تقرير\s*رسمي|تقرير\s*ميداني/i.test(combined) && raw.platform === 'website') {
    return { suggestedType: 'publication', suggestedCategory: 'report' };
  }

  // 2) Campaign / Advocacy / Conference / 16 Days detection
  if (
    /\b(campaign|16\s*days|advocacy\s*launch|national\s*conference|awareness\s*drive)\b|حملة|16\s*يوماً|16\s*يوم|مناصرة|إطلاق\s*حملة/i.test(
      combined,
    )
  ) {
    return {
      suggestedType: 'campaign',
      suggestedCategory: topic.id === 'women' ? 'women' : 'campaign',
    };
  }

  // 3) Social vs News
  const isSocialPlatform = raw.platform !== 'website';
  const suggestedType: ContentType = isSocialPlatform ? 'social' : 'news';
  return {
    suggestedType,
    suggestedCategory: topic.defaultCategory,
  };
}

function matchRelevantPrograms(
  raw: ExtractedSocialPost,
  topic: TopicProfile,
  programs: ProgramItem[] = [],
): string[] {
  if (!programs.length) return [];

  const haystack = normalizeForComparison(
    [
      raw.url,
      raw.title,
      raw.titleAr,
      raw.titleEn,
      raw.summary,
      raw.body.slice(0, 1200),
      raw.tags.join(' '),
    ].join(' '),
  );

  const scored = programs.map((prog) => {
    let score = 0;
    if (prog.pillar === topic.pillar) score += 6;
    if (prog.isOverarching) score += 1;
    if (prog.featured) score += 0.5;

    const progText = normalizeForComparison(
      `${prog.titleAr} ${prog.titleEn} ${prog.summaryAr} ${prog.summaryEn} ${prog.slug}`,
    );

    for (const term of topic.programTerms) {
      const cleanTerm = normalizeForComparison(term);
      if (cleanTerm && progText.includes(cleanTerm)) score += 2.5;
      if (cleanTerm && haystack.includes(cleanTerm) && progText.includes(cleanTerm)) score += 2;
    }

    // Direct token overlap between extracted source and program title
    const titleTokens = normalizeForComparison(`${prog.titleAr} ${prog.titleEn}`)
      .split(' ')
      .filter((t) => t.length >= 4);
    for (const tok of titleTokens) {
      if (haystack.includes(tok)) score += 2;
    }

    return { id: prog.id, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const topMatches = scored.filter((item) => item.score >= 4).slice(0, 2);
  if (topMatches.length > 0) {
    return topMatches.map((m) => m.id);
  }
  // Guarantee at least 1 relevant program match if programs exist
  return scored[0] ? [scored[0].id] : [];
}

function buildSmartAuthors(
  raw: ExtractedSocialPost,
  topic: TopicProfile,
): { ar: string; en: string } {
  const cleanAuthor = (raw.author ?? '').replace(/^@+/, '').trim();
  const isGenericOrEmpty =
    !cleanAuthor ||
    cleanAuthor.length < 3 ||
    /^(facebook|instagram|linkedin|youtube|twitter|x|tiktok|admin|editor|reform|reform\.ps|reform association)$/i.test(
      cleanAuthor,
    );

  if (isGenericOrEmpty) {
    return { ar: topic.authorAr, en: topic.authorEn };
  }

  if (detectLanguage(cleanAuthor) === 'ar') {
    return {
      ar: `${cleanAuthor} — تحرير وحدة الاتصال REFORM`,
      en: `${topic.authorEn}`,
    };
  }
  return {
    ar: `${topic.authorAr} (${cleanAuthor})`,
    en: `${cleanAuthor} — ${topic.authorEn}`,
  };
}

function buildSmartTags(
  raw: ExtractedSocialPost,
  topic: TopicProfile,
  extraTags: string[] = [],
): string[] {
  const merged: string[] = [];
  const seen = new Set<string>();

  const pushTag = (candidate: string) => {
    const cleaned = candidate.replace(/^#+/, '').replace(/\s+/g, ' ').trim();
    if (!cleaned || cleaned.length < 2 || cleaned.length > 36) return;
    if (/^https?:/i.test(cleaned)) return;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    merged.push(cleaned);
  };

  for (const t of extraTags) pushTag(t);
  for (const t of raw.tags) pushTag(t);
  for (const t of topic.tags) pushTag(t);
  pushTag('فلسطين');
  pushTag('REFORM');

  return merged.slice(0, 6);
}

function extractDistinctSourceParagraphs(raw: ExtractedSocialPost, cleanedTitle: string): string[] {
  const sourceBlocks = [raw.bodyAr, raw.bodyEn, raw.body, raw.summaryAr, raw.summaryEn, raw.summary]
    .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    .flatMap((block) => stripUrlsAndNoisyHashtags(block).split(/\n+/))
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length >= 28 && !isLoginWallText(p) && !isNearDuplicate(p, cleanedTitle));

  const unique: string[] = [];
  for (const para of sourceBlocks) {
    if (unique.some((existing) => isNearDuplicate(existing, para))) continue;
    unique.push(para);
    if (unique.length >= 3) break;
  }
  return unique;
}

function extractReadableHost(rawUrl: string): string {
  const parsed = normalizeExternalUrl(rawUrl);
  return parsed ? parsed.hostname.replace(/^www\./, '') : 'reform.ps';
}

// ============================================================================
// STEP 3: ROCK-SOLID SMART DETERMINISTIC EDITORIAL ENGINE
// ============================================================================

export function buildSmartDeterministicEditorialPost(
  raw: ExtractedSocialPost,
  options: { tone?: EditorialTone; programs?: ProgramItem[] } = {},
): CraftedSmartPost {
  const tone: EditorialTone = options.tone ?? 'institutional';
  const topic = detectTopicProfile(raw);
  const { suggestedType, suggestedCategory } = classifyTypeAndCategory(raw, topic);
  const suggestedProgramIds = matchRelevantPrograms(raw, topic, options.programs);
  const authors = buildSmartAuthors(raw, topic);
  const platformLabel = PLATFORM_LABELS[raw.platform];
  const host = extractReadableHost(raw.canonicalUrl || raw.url);
  const safeImage =
    sanitizeMediaUrl(raw.imageUrl, { allowRelative: false }) ?? topic.fallbackImage;

  const rawPrimaryTitle = cleanEditorialHeadline(
    raw.titleAr || raw.titleEn || raw.title || '',
  );
  const rawArTitle = cleanEditorialHeadline(raw.titleAr || '');
  const rawEnTitle = cleanEditorialHeadline(raw.titleEn || '');

  const rawLang = rawPrimaryTitle ? detectLanguage(rawPrimaryTitle) : 'ar';
  const isGenericFallback =
    raw.partial ||
    !rawPrimaryTitle ||
    rawPrimaryTitle.length < 10 ||
    /^منشور من |^فيديو من |^تحديث من |^(Facebook|Instagram|LinkedIn|YouTube|X|TikTok) (Post|Video)|^Update from /i.test(
      rawPrimaryTitle,
    );

  // Build crisp, polished, non-verbatim titles in BOTH Arabic & English
  const buildToneTitleAr = (): string => {
    if (!isGenericFallback && rawArTitle && hasArabicChars(rawArTitle)) {
      if (tone === 'newsroom') return rawArTitle;
      if (tone === 'social') return `${rawArTitle} | إضاءة من ريفورم`;
      return rawArTitle;
    }
    if (!isGenericFallback && rawPrimaryTitle && hasArabicChars(rawPrimaryTitle)) {
      return rawPrimaryTitle;
    }
    // Source was English or partial -> craft a natural Arabic editorial headline grounded in topic & subject
    const subjectRef = !isGenericFallback && rawEnTitle ? ` (${rawEnTitle.slice(0, 65)})` : '';
    if (tone === 'newsroom') {
      return `ريفورم تسلّط الضوء على مستجدات ${topic.topicAr}${raw.platform === 'youtube' ? ' في تغطية مرئية جديدة' : ''}${subjectRef}`;
    }
    if (tone === 'social') {
      return `إضاءة جديدة حول ${topic.topicAr} — شاهدوا أبرز المحطات والتوصيات${raw.platform === 'youtube' ? ' بالفيديو' : ''}`;
    }
    return `مؤسسة REFORM تتابع تطورات ${topic.topicAr} وتعزز الحوار المجتمعي${subjectRef}`;
  };

  const buildToneTitleEn = (): string => {
    if (!isGenericFallback && rawEnTitle && hasLatinChars(rawEnTitle)) {
      if (tone === 'social') return `${rawEnTitle} — REFORM Highlight`;
      return rawEnTitle;
    }
    if (!isGenericFallback && rawPrimaryTitle && hasLatinChars(rawPrimaryTitle)) {
      return rawPrimaryTitle;
    }
    // Source was Arabic or partial -> craft a natural English editorial headline grounded in topic
    if (tone === 'newsroom') {
      return `REFORM Spotlights Key Developments in ${topic.topicEn}${raw.platform === 'youtube' ? ' in New Video Feature' : ''}`;
    }
    if (tone === 'social') {
      return `New Highlight on ${topic.topicEn} — Key Takeaways from REFORM Palestine`;
    }
    return `REFORM Advances Dialogue and Action on ${topic.topicEn}`;
  };

  const titleAr = buildToneTitleAr();
  const titleEn = buildToneTitleEn();

  // Extract distinct factual paragraphs from raw source (split by language)
  const rawParagraphs = extractDistinctSourceParagraphs(raw, rawPrimaryTitle);
  const arExcerpts = rawParagraphs.filter((p) => detectLanguage(p) === 'ar');
  const enExcerpts = rawParagraphs.filter((p) => detectLanguage(p) === 'en');

  const sourceDescriptorAr =
    raw.platform === 'youtube'
      ? 'تغطية مرئية منشورة عبر يوتيوب'
      : raw.platform === 'website'
        ? `مادة إعلامية منشورة عبر ${host}`
        : `منشور رقمي موثق عبر منصة ${platformLabel.ar}`;

  const sourceDescriptorEn =
    raw.platform === 'youtube'
      ? 'a video feature published on YouTube'
      : raw.platform === 'website'
        ? `an editorial report published on ${host}`
        : `a verified digital update shared via ${platformLabel.en}`;

  // Distinct 2-sentence Executive Summaries (NEVER repeating the headline verbatim)
  let summaryAr: string;
  let summaryEn: string;

  if (tone === 'newsroom') {
    summaryAr = `تستعرض هذه المادة الصحفية أبرز المعطيات الواردة في ${sourceDescriptorAr} حول ملف ${topic.topicAr} وتداعياته على المشهد المحلي. كما تضع التغطية هذه التطورات في سياق جهود مؤسسة REFORM المستمرة لـ${topic.focusAr}.`;
    summaryEn = `This newsroom brief examines key developments highlighted in ${sourceDescriptorEn} regarding ${topic.topicEn} and their local implications. It situates these insights within REFORM Palestine’s ongoing work toward ${topic.focusEn}.`;
  } else if (tone === 'social') {
    summaryAr = `خلاصة سريعة ومكثفة لأبرز ما جاء في ${sourceDescriptorAr} حول ${topic.topicAr} وأثره المباشر على مجتمعاتنا المحلية. تعرّفوا على أهم الرسائل والتوصيات العملية وشاركونا آراءكم ضمن مساحات الحوار التشاركي في ريفورم.`;
    summaryEn = `A crisp takeaway from ${sourceDescriptorEn} exploring ${topic.topicEn} and why it matters for Palestinian communities right now. Explore the core highlights below and join REFORM’s ongoing civic dialogue.`;
  } else {
    summaryAr = `توثق هذه الإضاءة المؤسسية أبرز المحاور الواردة في ${sourceDescriptorAr} ضمن مسار ${topic.topicAr} في فلسطين. وتأتي هذه المتابعة اتساقاً مع التزام مؤسسة REFORM الاستراتيجي بـ${topic.focusAr}.`;
    summaryEn = `This institutional brief distills key takeaways from ${sourceDescriptorEn} focusing on ${topic.topicEn} in Palestine. It reflects REFORM’s strategic commitment to ${topic.focusEn}.`;
  }

  // Enrich summaries with a clean factual snippet if available and non-duplicate
  if (arExcerpts[0] && arExcerpts[0].length >= 45 && arExcerpts[0].length <= 210 && !isNearDuplicate(arExcerpts[0], titleAr)) {
    summaryAr = `${arExcerpts[0].replace(/[.،؛]+$/, '')}. وتندرج هذه المتابعة ضمن أولويات مؤسسة REFORM لـ${topic.focusAr}.`;
  }
  if (enExcerpts[0] && enExcerpts[0].length >= 45 && enExcerpts[0].length <= 210 && !isNearDuplicate(enExcerpts[0], titleEn)) {
    summaryEn = `${enExcerpts[0].replace(/[.,;]+$/, '')}. This update aligns with REFORM Palestine’s strategic focus on ${topic.focusEn}.`;
  }

  // Structured 3-Paragraph Bilingual Bodies
  const dateClauseAr = raw.publishedAt ? ` (بتاريخ ${raw.publishedAt})` : '';
  const dateClauseEn = raw.publishedAt ? ` (originally published ${raw.publishedAt})` : '';

  const p1Ar =
    tone === 'social'
      ? `في متابعة تفاعلية جديدة لـ${sourceDescriptorAr}${dateClauseAr}، نشارككم أبرز النقاط الملهمة المتعلقة بـ${topic.topicAr}. ${
          !isGenericFallback && rawLang === 'ar'
            ? `تتمحور المادة حول «${rawPrimaryTitle}»، وتفتح نقاشاً مجتمعياً مهماً يمس أولويات المواطنين والفاعلين المحليين.`
            : `تسلط هذه المادة الضوء على قضايا حيوية تهم الشباب والنساء والهيئات المحلية في مختلف المحافظات الفلسطينية.`
        }`
      : tone === 'newsroom'
        ? `رصدت وحدة التحرير والمتابعة في مؤسسة REFORM مضمون ${sourceDescriptorAr}${dateClauseAr}، والذي يتناول مستجدات رئيسية في ملف ${topic.topicAr}. ${
            !isGenericFallback && rawLang === 'ar'
              ? `وتتناول التغطية موضوع «${rawPrimaryTitle}» بما يحمله من مؤشرات مهمة للرأي العام وصناع القرار.`
              : `وتقدم المادة معطيات ميدانية وتفاعلية تعكس واقع التحديات والفرص الراهنة على المستوى المحلي.`
          }`
        : `في إطار الرصد المؤسسي والتوثيق المعرفي الذي تنفذه مؤسسة REFORM، تستعرض هذه المادة المضامين الأساسية الواردة في ${sourceDescriptorAr}${dateClauseAr} حول ${topic.topicAr}. ${
            !isGenericFallback && rawLang === 'ar'
              ? `ويركز المصدر على محور «${rawPrimaryTitle}» بوصفه قضية ذات أولوية في أجندة التمكين والتنمية المحلية.`
              : `وتكتسب هذه المادة أهمية خاصة نظراً لارتباطها المباشر بأولويات التمكين المجتمعي والحوكمة الرشيدة في فلسطين.`
          }`;

  const p2Ar =
    arExcerpts.length > 0
      ? `وتبرز من قراءة المحتوى المستخلص مجموعة من النقاط الجوهرية، أبرزها: ${arExcerpts
          .slice(0, 2)
          .join(' ')
          .slice(0, 520)}. كما تؤكد هذه المعطيات أهمية البناء على الشراكات المحلية وتكامل الأدوار بين مؤسسات المجتمع المدني والهيئات المحلية والمبادرات الشبابية والنسوية لضمان استجابات أكثر عدالة وفاعلية.`
      : `تؤكد القراءة التحليلية لهذا المحتوى أن تعزيز ${topic.topicAr} يتطلب توسيع مساحات المشاركة الفاعلة للمواطنين، وتبني سياسات عامة مستجيبة للاحتياجات الميدانية في الضفة الغربية وقطاع غزة. كما يبرز الدور المحوري للشباب والنساء والمجالس المحلية في تحويل التحديات اليومية إلى فرص ملموسة لتعزيز الصمود والمساءلة المجتمعية.`;

  const p3Ar =
    tone === 'social'
      ? `في مؤسسة REFORM، نؤمن بأن التغيير المستدام يبدأ بالحوار المنفتح والمبادرات المحلية الشجاعة. يمكنكم الاطلاع على المصدر الأصلي عبر الرابط الموثق المرفق، واستكشاف برامجنا وإصداراتنا ذات الصلة للمشاركة في صناعة الأثر المجتمعي.`
      : tone === 'newsroom'
        ? `وتواصل مؤسسة REFORM، من خلال برامجها الميدانية وأوراق السياسات التي تصدرها، مواكبة ملف ${topic.topicAr} وتقديم الأدلة والتوصيات العملية لصناع القرار والشركاء. للاطلاع على التفاصيل الكاملة والمادة الأصلية، يمكن الرجوع إلى الرابط الموثق المرفق ضمن هذا التقرير.`
        : `وانطلاقاً من رسالتها في بناء مجتمع فلسطيني شامل وتعددي، تربط مؤسسة REFORM هذه المتابعة ببرامجها الاستراتيجية الهادفة إلى ${topic.focusAr}. ندعو الشركاء والمهتمين والباحثين إلى استعراض المصدر الأصلي المرفق والاطلاع على البرامج والإصدارات المرتبطة عبر بوابة المؤسسة.`;

  const p1En =
    tone === 'social'
      ? `In our latest community spotlight drawn from ${sourceDescriptorEn}${dateClauseEn}, we unpack key conversations shaping ${topic.topicEn} across Palestine. ${
          !isGenericFallback && rawLang === 'en'
            ? `Centered around "${rawPrimaryTitle}", this highlight brings forward practical insights for citizens, youth leaders, and local changemakers.`
            : `This feature highlights timely civic developments directly relevant to youth, women, and local communities across the West Bank and Gaza.`
        }`
      : tone === 'newsroom'
        ? `REFORM’s editorial desk has reviewed ${sourceDescriptorEn}${dateClauseEn}, spotlighting notable developments in ${topic.topicEn}. ${
            !isGenericFallback && rawLang === 'en'
              ? `Focusing on "${rawPrimaryTitle}", the source outlines pressing dynamics relevant to Palestinian communities and public policy stakeholders.`
              : `The coverage brings timely field perspectives and public-interest takeaways to local decision-makers and civil society partners.`
          }`
        : `As part of REFORM Palestine’s ongoing knowledge tracking and civic documentation, this institutional update synthesizes the core themes from ${sourceDescriptorEn}${dateClauseEn} on ${topic.topicEn}. ${
            !isGenericFallback && rawLang === 'en'
              ? `Focusing on "${rawPrimaryTitle}", the source addresses priorities closely tied to inclusive local development and public accountability.`
              : `The material carries direct relevance for strengthening participatory governance, institutional responsiveness, and community resilience.`
          }`;

  const p2En =
    enExcerpts.length > 0
      ? `Key takeaways from the source highlight that ${enExcerpts
          .slice(0, 2)
          .join(' ')
          .slice(0, 520)} Together, these insights underscore the value of coordinated partnerships between civil society, local councils, women leaders, and youth innovators to deliver accountable, locally rooted solutions.`
      : `A closer reading of these developments underscores that advancing ${topic.topicEn} depends on inclusive civic spaces, evidence-based advocacy, and accountable local institutions across the West Bank and Gaza Strip. Empowering women, youth, and underserved communities remains central to turning local challenges into durable social transformation.`;

  const p3En =
    tone === 'social'
      ? `At REFORM, we believe lasting change grows from open dialogue and bold grassroots action. Check out the verified original source linked with this post and explore our related programmes to get involved.`
      : tone === 'newsroom'
        ? `Through its field programmes and policy research library, REFORM continues to monitor ${topic.topicEn} and share actionable evidence with local and international partners. Readers can consult the verified source link attached to this dispatch for the complete original material.`
        : `Guided by its mission to foster an inclusive, pluralistic Palestinian society, REFORM links this briefing to its flagship programmes dedicated to ${topic.focusEn}. Partners, researchers, and community members are invited to explore the verified source link and related REFORM publications below.`;

  const bodyAr = `${p1Ar}\n\n${p2Ar}\n\n${p3Ar}`;
  const bodyEn = `${p1En}\n\n${p2En}\n\n${p3En}`;

  const editorialHighlightsAr = [
    `محور التغطية: ${topic.topicAr} عبر ${platformLabel.ar}`,
    `الأثر المجتمعي: ${topic.focusAr}`,
    `أسلوب الصياغة: ${
      tone === 'institutional'
        ? 'مؤسسي رسمي معتمد للنشر'
        : tone === 'newsroom'
          ? 'إخباري صحفي موجز'
          : 'تفاعلي مهيأ لمنصات التواصل'
    }`,
  ];

  const editorialHighlightsEn = [
    `Core Focus: ${topic.topicEn} via ${platformLabel.en}`,
    `Community Impact: ${topic.focusEn}`,
    `Editorial Style: ${
      tone === 'institutional'
        ? 'Formal Institutional Brief'
        : tone === 'newsroom'
          ? 'Newsroom Dispatch'
          : 'Engaging Social Media Post'
    }`,
  ];

  const tags = buildSmartTags(raw, topic);

  return enforceEditorialInvariants(
    {
      ...raw,
      ok: true,
      title: titleAr,
      titleAr,
      titleEn,
      summary: summaryAr,
      summaryAr,
      summaryEn,
      body: bodyAr,
      bodyAr,
      bodyEn,
      imageUrl: safeImage,
      author: authors.ar,
      tags,
      autoTranslated: true,
      suggestedType,
      suggestedCategory,
      suggestedProgramIds,
      suggestedAuthorAr: authors.ar,
      suggestedAuthorEn: authors.en,
      tone,
      craftedBy: 'smart-editorial-engine',
      editorialHighlightsAr,
      editorialHighlightsEn,
      rawSource: raw,
    },
    topic,
  );
}

// ============================================================================
// INVARIANT ENFORCER — MATHEMATICAL GUARANTEE ON EVERY URL
// ============================================================================

function enforceEditorialInvariants(
  post: CraftedSmartPost,
  topic: TopicProfile,
): CraftedSmartPost {
  const titleAr = post.titleAr.trim() || `تغطية ومستجدات حول ${topic.topicAr} — REFORM`;
  const titleEn = post.titleEn.trim() || `REFORM Update on ${topic.topicEn}`;

  let summaryAr = post.summaryAr.trim();
  if (!summaryAr || isNearDuplicate(summaryAr, titleAr)) {
    summaryAr = `تقدم هذه المادة قراءة تحريرية موجزة لأبرز محاور ${topic.topicAr} وأبعادها العملية في السياق الفلسطيني. وتنسجم هذه المتابعة مع جهود مؤسسة REFORM الرامية إلى ${topic.focusAr}.`;
  }

  let summaryEn = post.summaryEn.trim();
  if (!summaryEn || isNearDuplicate(summaryEn, titleEn)) {
    summaryEn = `This concise editorial brief synthesizes key takeaways on ${topic.topicEn} and their relevance for Palestinian communities. It aligns with REFORM’s ongoing efforts toward ${topic.focusEn}.`;
  }

  let bodyAr = post.bodyAr.trim();
  if (!bodyAr || isNearDuplicate(bodyAr, summaryAr) || bodyAr.length <= summaryAr.length + 30) {
    bodyAr = `${summaryAr}\n\nتؤكد هذه المتابعة أهمية إشراك الفاعلين المحليين والشباب والنساء في بلورة حلول عملية ومستدامة تستجيب لأولويات المجتمع الفلسطيني في الضفة الغربية وقطاع غزة.\n\nوتواصل مؤسسة REFORM توثيق هذه التجارب وربطها ببرامجها الاستراتيجية وأوراق السياسات المتاحة عبر موقعها الرسمي، مع إرفاق الرابط الموثق للمصدر الأصلي.`;
  }

  let bodyEn = post.bodyEn.trim();
  if (!bodyEn || isNearDuplicate(bodyEn, summaryEn) || bodyEn.length <= summaryEn.length + 30) {
    bodyEn = `${summaryEn}\n\nThese insights highlight the importance of engaging local stakeholders, women, and youth in shaping practical, accountable solutions tailored to Palestinian community priorities across the West Bank and Gaza.\n\nREFORM continues to document and connect these initiatives with its strategic programmes and policy research library, alongside the verified original source link.`;
  }

  const validCategory: ValidPublishingCategory = VALID_CATEGORY_SET.has(post.suggestedCategory)
    ? (post.suggestedCategory as ValidPublishingCategory)
    : topic.defaultCategory;

  const validType: ContentType = VALID_CONTENT_TYPES.has(post.suggestedType)
    ? post.suggestedType
    : post.platform === 'website'
      ? 'news'
      : 'social';

  const safeTags =
    post.tags.length >= 4
      ? post.tags.slice(0, 6)
      : buildSmartTags(post, topic, post.tags);

  return {
    ...post,
    title: titleAr,
    titleAr,
    titleEn,
    summary: summaryAr,
    summaryAr,
    summaryEn,
    body: bodyAr,
    bodyAr,
    bodyEn,
    suggestedType: validType,
    suggestedCategory: validCategory,
    tags: safeTags,
    imageUrl: sanitizeMediaUrl(post.imageUrl, { allowRelative: false }) ?? topic.fallbackImage,
    editorialHighlightsAr:
      post.editorialHighlightsAr.length > 0
        ? post.editorialHighlightsAr.slice(0, 4)
        : [`محور التغطية: ${topic.topicAr}`, `الأثر المؤسسي: ${topic.focusAr}`],
    editorialHighlightsEn:
      post.editorialHighlightsEn.length > 0
        ? post.editorialHighlightsEn.slice(0, 4)
        : [`Core Topic: ${topic.topicEn}`, `Institutional Relevance: ${topic.focusEn}`],
  };
}

// ============================================================================
// STEP 2: AI EDITORIAL REWRITER (/api/chat -> POLLINATIONS, 9s TIMEOUT)
// ============================================================================

interface AiEditorialPayload {
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  bodyAr: string;
  bodyEn: string;
  suggestedType?: ContentType;
  suggestedCategory?: string;
  tags?: string[];
  suggestedAuthorAr?: string;
  suggestedAuthorEn?: string;
  editorialHighlightsAr?: string[];
  editorialHighlightsEn?: string[];
}

function parseAiEditorialJson(rawReply: string): AiEditorialPayload | null {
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
    const str = (k: string) => (typeof parsed[k] === 'string' ? (parsed[k] as string).trim() : '');
    const strArr = (k: string) =>
      Array.isArray(parsed[k])
        ? (parsed[k] as unknown[])
            .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            .map((item) => item.trim())
        : [];

    const titleAr = cleanEditorialHeadline(str('titleAr'));
    const titleEn = cleanEditorialHeadline(str('titleEn'));
    const summaryAr = str('summaryAr');
    const summaryEn = str('summaryEn');
    const bodyAr = str('bodyAr');
    const bodyEn = str('bodyEn');

    // Require genuine bilingual output with Arabic in AR fields and Latin in EN fields
    if (
      !titleAr ||
      !titleEn ||
      !summaryAr ||
      !summaryEn ||
      !bodyAr ||
      !bodyEn ||
      !hasArabicChars(titleAr) ||
      !hasArabicChars(summaryAr) ||
      !hasArabicChars(bodyAr) ||
      !hasLatinChars(titleEn) ||
      !hasLatinChars(summaryEn) ||
      !hasLatinChars(bodyEn)
    ) {
      return null;
    }

    // Reject lazy copy-paste where summary repeats headline verbatim or body is too short
    if (
      isNearDuplicate(titleAr, summaryAr) ||
      isNearDuplicate(titleEn, summaryEn) ||
      bodyAr.length <= summaryAr.length + 20 ||
      bodyEn.length <= summaryEn.length + 20
    ) {
      return null;
    }

    const rawType = str('suggestedType') as ContentType;
    const rawCat = str('suggestedCategory');

    return {
      titleAr,
      titleEn,
      summaryAr,
      summaryEn,
      bodyAr,
      bodyEn,
      suggestedType: VALID_CONTENT_TYPES.has(rawType) ? rawType : undefined,
      suggestedCategory: VALID_CATEGORY_SET.has(rawCat) ? rawCat : undefined,
      tags: strArr('tags'),
      suggestedAuthorAr: str('suggestedAuthorAr') || undefined,
      suggestedAuthorEn: str('suggestedAuthorEn') || undefined,
      editorialHighlightsAr: strArr('editorialHighlightsAr'),
      editorialHighlightsEn: strArr('editorialHighlightsEn'),
    };
  } catch {
    return null;
  }
}

async function tryAiEditorialRewrite(
  raw: ExtractedSocialPost,
  options: CraftEditorialOptions,
  fallbackDraft: CraftedSmartPost,
): Promise<CraftedSmartPost | null> {
  const tone: EditorialTone = options.tone ?? 'institutional';
  const toneInstruction =
    tone === 'newsroom'
      ? 'NEWSROOM JOURNALISTIC tone: crisp, objective, headline-first reporting with clear context and takeaways.'
      : tone === 'social'
        ? 'ENGAGING SOCIAL MEDIA tone: warm, clear, community-driven, punchy opening and inviting call-to-action.'
        : 'FORMAL INSTITUTIONAL tone: authoritative, polished NGO/think-tank voice representing REFORM Palestine.';

  const systemPrompt = [
    'You are REFORM Palestine’s Senior Bilingual Communications Editor (The Palestinian Association for Empowerment and Local Development).',
    'Your job: transform extracted link metadata into an ORIGINAL, polished, accurate, publication-ready bilingual post in BOTH Arabic and English.',
    'STRICT RULES:',
    '1) NEVER copy-paste raw captions, raw titles, or scraped text verbatim. Rewrite and craft an original editorial post grounded accurately in the source.',
    `2) Tone: ${toneInstruction}`,
    '3) titleAr & titleEn: compelling, clean editorial headlines (no raw URLs, no "- YouTube" or trailing hashtag clutter).',
    '4) summaryAr & summaryEn: distinct 2-sentence executive summaries — NEVER repeat the title verbatim!',
    '5) bodyAr & bodyEn: 3 well-structured paragraphs separated by \\n\\n (Paragraph 1: news/source context; Paragraph 2: core insights & community significance; Paragraph 3: REFORM institutional framing & invitation).',
    `6) suggestedType MUST be one of: news, social, campaign, publication.`,
    `7) suggestedCategory MUST be one of: ${VALID_PUBLISHING_CATEGORIES.join(', ')}.`,
    '8) tags: 4 to 6 clean relevant tags (without # prefix).',
    '9) editorialHighlightsAr & editorialHighlightsEn: 3 crisp bullet takeaways in each language.',
    '10) Return ONLY valid JSON with exact keys: {"titleAr","titleEn","summaryAr","summaryEn","bodyAr","bodyEn","suggestedType","suggestedCategory","tags","suggestedAuthorAr","suggestedAuthorEn","editorialHighlightsAr","editorialHighlightsEn"}. No markdown, no commentary.',
  ].join('\n');

  const sourcePayload = JSON.stringify({
    platform: raw.platform,
    url: raw.canonicalUrl || raw.url,
    extractedTitle: raw.title || raw.titleAr || raw.titleEn,
    extractedSummary: (raw.summary || raw.summaryAr || raw.summaryEn).slice(0, 600),
    extractedBody: (raw.body || raw.bodyAr || raw.bodyEn).slice(0, 1_400),
    author: raw.author,
    publishedAt: raw.publishedAt,
    existingTags: raw.tags.slice(0, 8),
    requestedTone: tone,
  });

  let rawReply: string | null = null;

  // 1) Try /api/chat first (9s timeout)
  const serverRes = await fetchJsonWithTimeout<{ ok?: boolean; reply?: string }>(
    '/api/chat',
    AI_EDITORIAL_TIMEOUT_MS,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        locale: options.locale ?? 'ar',
        providerMode:
          options.aiSettings?.providerMode === 'local_rag'
            ? 'auto_free'
            : (options.aiSettings?.providerMode ?? 'auto_free'),
        customApiKey: options.aiSettings?.customApiKey?.trim() || undefined,
        systemContext: systemPrompt,
        messages: [{ role: 'user', content: sourcePayload }],
      }),
    },
  );
  if (serverRes?.ok && typeof serverRes.reply === 'string' && serverRes.reply.trim()) {
    rawReply = serverRes.reply;
  }

  // 2) Keyless CORS Pollinations AI fallback (9s timeout)
  if (!rawReply) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), AI_EDITORIAL_TIMEOUT_MS);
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
          temperature: 0.45,
          max_tokens: 1_200,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: sourcePayload },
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
      return null;
    } finally {
      window.clearTimeout(timer);
    }
  }

  if (!rawReply) return null;
  const ai = parseAiEditorialJson(rawReply);
  if (!ai) return null;

  const topic = detectTopicProfile(raw);
  const mergedTags = buildSmartTags(raw, topic, ai.tags ?? []);

  return enforceEditorialInvariants(
    {
      ...fallbackDraft,
      title: ai.titleAr,
      titleAr: ai.titleAr,
      titleEn: ai.titleEn,
      summary: ai.summaryAr,
      summaryAr: ai.summaryAr,
      summaryEn: ai.summaryEn,
      body: ai.bodyAr,
      bodyAr: ai.bodyAr,
      bodyEn: ai.bodyEn,
      suggestedType: ai.suggestedType ?? fallbackDraft.suggestedType,
      suggestedCategory: ai.suggestedCategory ?? fallbackDraft.suggestedCategory,
      suggestedAuthorAr: ai.suggestedAuthorAr || fallbackDraft.suggestedAuthorAr,
      suggestedAuthorEn: ai.suggestedAuthorEn || fallbackDraft.suggestedAuthorEn,
      author: ai.suggestedAuthorAr || fallbackDraft.suggestedAuthorAr,
      tags: mergedTags,
      tone,
      craftedBy: 'ai-editorial',
      autoTranslated: true,
      editorialHighlightsAr:
        ai.editorialHighlightsAr && ai.editorialHighlightsAr.length > 0
          ? ai.editorialHighlightsAr.slice(0, 4)
          : fallbackDraft.editorialHighlightsAr,
      editorialHighlightsEn:
        ai.editorialHighlightsEn && ai.editorialHighlightsEn.length > 0
          ? ai.editorialHighlightsEn.slice(0, 4)
          : fallbackDraft.editorialHighlightsEn,
      rawSource: raw,
    },
    topic,
  );
}

/**
 * Crafts a smart, publication-ready bilingual editorial post from an already extracted raw source.
 * Tries the AI Editorial Rewriter first (9s timeout) and seamlessly falls back to the
 * deterministic Smart Editorial Engine so it NEVER fails or copy-pastes raw text verbatim.
 */
export async function craftSmartEditorialPost(
  raw: ExtractedSocialPost,
  options: CraftEditorialOptions = {},
): Promise<CraftedSmartPost> {
  const tone: EditorialTone = options.tone ?? 'institutional';
  const baseSource = 'rawSource' in raw && (raw as CraftedSmartPost).rawSource
    ? (raw as CraftedSmartPost).rawSource!
    : raw;

  const deterministicDraft = buildSmartDeterministicEditorialPost(baseSource, {
    tone,
    programs: options.programs,
  });

  // Skip remote AI if user explicitly pinned local_rag offline mode and no custom API key
  const skipRemoteAi =
    options.aiSettings?.providerMode === 'local_rag' && !options.aiSettings?.customApiKey?.trim();

  if (!skipRemoteAi) {
    try {
      const aiCrafted = await tryAiEditorialRewrite(baseSource, options, deterministicDraft);
      if (aiCrafted) return aiCrafted;
    } catch {
      // Fall back gracefully to deterministic smart editorial engine
    }
  }

  return deterministicDraft;
}

export async function extractSocialPostFromUrl(
  rawUrl: string,
  options: ExtractSocialPostOptions = {},
): Promise<CraftedSmartPost> {
  const tone: EditorialTone = options.tone ?? 'institutional';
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
      suggestedType: 'news',
      suggestedCategory: 'news',
      suggestedProgramIds: [],
      suggestedAuthorAr: GENERAL_TOPIC_PROFILE.authorAr,
      suggestedAuthorEn: GENERAL_TOPIC_PROFILE.authorEn,
      tone,
      craftedBy: 'smart-editorial-engine',
      editorialHighlightsAr: [],
      editorialHighlightsEn: [],
    };
  }

  const normalizedUrl = parsed.toString();
  const platform = detectSocialPlatform(normalizedUrl);

  // Step 1: Extract raw metadata / article text / YouTube oEmbed / caption
  options.onProgress?.('extracting');
  let rawExtracted = await tryServerExtractApi(normalizedUrl);
  if (!rawExtracted) {
    rawExtracted = await tryBrowserCorsFallback(parsed, platform);
  }

  // Step 2 & 3: Smart AI Editorial Crafting with Deterministic Editorial Fallback
  options.onProgress?.('crafting');
  const crafted = await craftSmartEditorialPost(rawExtracted, {
    tone,
    programs: options.programs,
    aiSettings: options.aiSettings,
    locale: options.locale,
  });

  options.onProgress?.('filling');
  return crafted;
}
