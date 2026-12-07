/**
 * Strict media & URL sanitizer for REFORM CMS and public renderers.
 * Prevents XSS via javascript:/data: schemes and normalizes YouTube/Vimeo links
 * into privacy-enhanced HTTPS embed URLs.
 */

export interface SanitizeUrlOptions {
  allowRelative?: boolean;
  allowDataImage?: boolean;
}

const SAFE_DATA_IMAGE_REGEX =
  /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i;

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID_REGEX = /^\d{5,14}$/;
const VIDEO_FILE_EXT_REGEX = /\.(mp4|webm|ogg|m4v)(\?.*)?$/i;

const TRUSTED_IFRAME_HOSTS = new Set([
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
  'www.youtube.com',
  'youtube.com',
  'player.vimeo.com',
]);

export function sanitizeMediaUrl(
  rawUrl: string | null | undefined,
  options: SanitizeUrlOptions = {},
): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const { allowRelative = true, allowDataImage = false } = options;

  // Allow safe uploaded image data URIs when explicitly requested (never SVG or HTML)
  if (trimmed.toLowerCase().startsWith('data:')) {
    if (allowDataImage && SAFE_DATA_IMAGE_REGEX.test(trimmed)) {
      return trimmed;
    }
    return null;
  }

  // Allow single-leading-slash relative paths (reject protocol-relative `//evil.com`)
  if (trimmed.startsWith('/')) {
    if (!allowRelative || trimmed.startsWith('//')) return null;
    if (/[\u0000-\u001F\u007F]/.test(trimmed)) return null;
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    // Enforce HTTPS for external media assets
    if (parsed.protocol === 'http:') {
      parsed.protocol = 'https:';
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeExternalHref(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  if (trimmed.startsWith('#')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export interface ParsedVideoResult {
  kind: 'youtube' | 'vimeo' | 'mp4';
  embedUrl: string;
  videoId?: string;
  thumbnailUrl?: string;
  originalUrl: string;
  providerLabel: string;
}

function extractYouTubeId(url: URL): string | null {
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const segments = url.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be') {
    const candidate = segments[0] ?? '';
    return YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
  }

  if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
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
    // Handle /123456789 or /channels/staffpicks/123456789
    const last = segments[segments.length - 1] ?? '';
    return VIMEO_ID_REGEX.test(last) ? last : null;
  }

  if (host === 'player.vimeo.com' && segments[0] === 'video') {
    const candidate = segments[1] ?? '';
    return VIMEO_ID_REGEX.test(candidate) ? candidate : null;
  }

  return null;
}

export function parseVideoUrl(rawUrl: string | null | undefined): ParsedVideoResult | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Relative direct video asset
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && VIDEO_FILE_EXT_REGEX.test(trimmed)) {
    return {
      kind: 'mp4',
      embedUrl: trimmed,
      originalUrl: trimmed,
      providerLabel: 'MP4',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const ytId = extractYouTubeId(parsed);
  if (ytId) {
    return {
      kind: 'youtube',
      videoId: ytId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1`,
      thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
      originalUrl: `https://www.youtube.com/watch?v=${ytId}`,
      providerLabel: 'YouTube',
    };
  }

  const vimeoId = extractVimeoId(parsed);
  if (vimeoId) {
    return {
      kind: 'vimeo',
      videoId: vimeoId,
      embedUrl: `https://player.vimeo.com/video/${vimeoId}?dnt=1`,
      originalUrl: `https://vimeo.com/${vimeoId}`,
      providerLabel: 'Vimeo',
    };
  }

  if (VIDEO_FILE_EXT_REGEX.test(parsed.pathname)) {
    parsed.protocol = 'https:';
    const safeMp4 = parsed.toString();
    return {
      kind: 'mp4',
      embedUrl: safeMp4,
      originalUrl: safeMp4,
      providerLabel: 'MP4',
    };
  }

  return null;
}

export function isTrustedIframeUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' && TRUSTED_IFRAME_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}
