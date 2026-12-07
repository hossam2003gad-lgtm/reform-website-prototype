/**
 * SHAT-grade bilingual Arabic + English smart search normalization & matching.
 * Handles Arabic orthographic normalization (Alef, Teh Marbuta, Alef Maksura,
 * Hamza, Tashkeel, Tatweel, Arabic-Indic numerals) and multi-token matching.
 */

const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const ARABIC_TATWEEL_REGEX = /\u0640/g;
const LATIN_DIACRITICS_REGEX = /[\u0300-\u036f]/g;

const ARABIC_INDIC_MAP: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

export function normalizeArabicDigits(input: string): string {
  return input.replace(/[٠-٩۰-۹]/g, (digit) => ARABIC_INDIC_MAP[digit] ?? digit);
}

export function normalizeSearchText(input: string | null | undefined): string {
  if (!input) return '';

  return normalizeArabicDigits(input)
    .normalize('NFKD')
    .replace(ARABIC_DIACRITICS_REGEX, '')
    .replace(ARABIC_TATWEEL_REGEX, '')
    .replace(LATIN_DIACRITICS_REGEX, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s/-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeSearchQuery(query: string | null | undefined): string[] {
  const normalized = normalizeSearchText(query);
  if (!normalized) return [];
  return normalized.split(' ').filter(Boolean);
}

export function matchesSmartSearch(
  query: string | null | undefined,
  ...fields: Array<string | null | undefined>
): boolean {
  const tokens = tokenizeSearchQuery(query);
  if (tokens.length === 0) return true;

  const haystack = normalizeSearchText(fields.filter(Boolean).join(' '));
  if (!haystack) return false;

  return tokens.every((token) => haystack.includes(token));
}

export function scoreSmartSearch(
  query: string | null | undefined,
  primaryFields: Array<string | null | undefined>,
  secondaryFields: Array<string | null | undefined> = [],
): number {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return 1;

  const tokens = normalizedQuery.split(' ').filter(Boolean);
  const primaryText = normalizeSearchText(primaryFields.filter(Boolean).join(' '));
  const combinedText = normalizeSearchText(
    [...primaryFields, ...secondaryFields].filter(Boolean).join(' '),
  );

  if (!tokens.every((token) => combinedText.includes(token))) {
    return 0;
  }

  let score = 10;
  if (primaryText === normalizedQuery) score += 100;
  else if (primaryText.startsWith(normalizedQuery)) score += 60;
  else if (primaryText.includes(normalizedQuery)) score += 40;

  for (const token of tokens) {
    if (primaryText.includes(token)) score += 15;
    else score += 5;
  }

  return score;
}
