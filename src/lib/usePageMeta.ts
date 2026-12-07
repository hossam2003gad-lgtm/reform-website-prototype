import { useEffect } from 'react';
import { LOCALE_METADATA, stripLocalePrefix, type Locale } from '@/i18n/config';

const SITE_ORIGIN = 'https://reform.ps';
const ORG_JSONLD_ID = 'reform-org-jsonld';
const PAGE_JSONLD_ID = 'reform-page-jsonld';

const VERIFIED_ORG_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'NGO',
  name: 'The Palestinian Association for Empowerment and Local Development (REFORM)',
  alternateName: 'المؤسسة الفلسطينية للتمكين والتنمية المحلية (ريفورم)',
  url: SITE_ORIGIN,
  foundingDate: '2012',
  email: 'info@reform.ps',
  telephone: '+970-2-2966646',
  faxNumber: '+970-2-2966645',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Tirawi Building, 2nd Floor, Al-Masyoun, P.O. Box 4455',
    addressLocality: 'Ramallah',
    addressRegion: 'West Bank',
    addressCountry: 'PS',
  },
  sameAs: [
    'https://www.facebook.com/REFORM.Association',
    'https://www.instagram.com/reform.ps',
    'https://www.linkedin.com/company/reform-the-palestinian-association-for-empowerment-and-local-development',
    'https://x.com/reform_ps',
    'https://www.youtube.com/@REFORMAssociation',
  ],
};

export interface PageMetaOptions {
  title: string;
  description?: string;
  locale: Locale;
  /** Route path without locale prefix, e.g. `/about` or `/programs/governance`. */
  path?: string;
  ogType?: 'website' | 'article';
  ogImage?: string;
  noIndex?: boolean;
  /** Optional page-specific JSON-LD object (e.g., Article / ResearchReport). */
  jsonLd?: Record<string, unknown> | null;
}

function upsertMeta(selector: string, attrs: Record<string, string>): void {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
}

function upsertLink(selector: string, attrs: Record<string, string>): void {
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement('link');
    document.head.appendChild(el);
  }
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
}

function upsertJsonLd(id: string, payload: Record<string, unknown> | null): void {
  const existing = document.getElementById(id);
  if (!payload) {
    existing?.remove();
    return;
  }
  const script =
    existing instanceof HTMLScriptElement ? existing : document.createElement('script');
  script.id = id;
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(payload);
  if (!existing) {
    document.head.appendChild(script);
  }
}

export function usePageMeta({
  title,
  description,
  locale,
  path,
  ogType = 'website',
  ogImage,
  noIndex = false,
  jsonLd = null,
}: PageMetaOptions): void {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const brandSuffix =
      locale === 'ar'
        ? 'REFORM — المؤسسة الفلسطينية للتمكين والتنمية المحلية'
        : 'REFORM — Palestinian Association for Empowerment & Local Development';

    const fullTitle = title.includes('REFORM') ? title : `${title} | ${brandSuffix}`;
    document.title = fullTitle;

    const fallbackDesc =
      locale === 'ar'
        ? 'المؤسسة الفلسطينية للتمكين والتنمية المحلية (ريفورم) — مؤسسة أهلية فلسطينية تعمل في مجالات التمكين، التنمية المحلية، التحول الاجتماعي، والحوكمة.'
        : 'The Palestinian Association for Empowerment and Local Development (REFORM) — advancing empowerment, inclusive local development, social cohesion, and governance in Palestine.';

    const metaDesc = description?.trim() || fallbackDesc;
    const cleanPath = path
      ? stripLocalePrefix(path)
      : stripLocalePrefix(window.location.pathname);
    const suffix = cleanPath === '/' ? '' : cleanPath;

    const arUrl = `${SITE_ORIGIN}/ar${suffix}`;
    const enUrl = `${SITE_ORIGIN}/en${suffix}`;
    const canonicalUrl = locale === 'ar' ? arUrl : enUrl;

    upsertMeta('meta[name="description"]', { name: 'description', content: metaDesc });
    upsertMeta('meta[name="robots"]', {
      name: 'robots',
      content: noIndex ? 'noindex, nofollow' : 'index, follow',
    });

    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: fullTitle });
    upsertMeta('meta[property="og:description"]', {
      property: 'og:description',
      content: metaDesc,
    });
    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: ogType });
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl });
    upsertMeta('meta[property="og:locale"]', {
      property: 'og:locale',
      content: LOCALE_METADATA[locale].intlLocale.replace('-', '_'),
    });
    upsertMeta('meta[property="og:locale:alternate"]', {
      property: 'og:locale:alternate',
      content: locale === 'ar' ? 'en_US' : 'ar_PS',
    });

    if (ogImage) {
      upsertMeta('meta[property="og:image"]', { property: 'og:image', content: ogImage });
    }

    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: fullTitle });
    upsertMeta('meta[name="twitter:description"]', {
      name: 'twitter:description',
      content: metaDesc,
    });

    upsertLink('link[rel="canonical"]', { rel: 'canonical', href: canonicalUrl });
    upsertLink('link[rel="alternate"][hreflang="ar"]', {
      rel: 'alternate',
      hreflang: 'ar',
      href: arUrl,
    });
    upsertLink('link[rel="alternate"][hreflang="en"]', {
      rel: 'alternate',
      hreflang: 'en',
      href: enUrl,
    });
    upsertLink('link[rel="alternate"][hreflang="x-default"]', {
      rel: 'alternate',
      hreflang: 'x-default',
      href: arUrl,
    });

    upsertJsonLd(ORG_JSONLD_ID, VERIFIED_ORG_JSONLD);
    upsertJsonLd(PAGE_JSONLD_ID, jsonLd);
  }, [title, description, locale, path, ogType, ogImage, noIndex, jsonLd]);
}
