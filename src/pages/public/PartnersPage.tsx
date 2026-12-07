import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Handshake,
  Search,
  Send,
  X,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { formatLocaleNumber } from '@/i18n/config';
import { usePlatform } from '@/context/PlatformContext';
import { Badge, EmptyState, Modal, useToast } from '@/components/ui';
import { ScrollReveal } from '@/components/motion/ScrollReveal';
import { ReformRingWatermark } from '@/components/brand/ReformLogo';
import { matchesSmartSearch } from '@/lib/smartSearch';
import { sanitizeExternalHref, sanitizeMediaUrl } from '@/lib/mediaSanitizer';
import { usePageMeta } from '@/lib/usePageMeta';
import type { PartnerCategory, PartnerItem, SubmissionItem } from '@/types/cms';

type PartnerFilter = 'all' | PartnerCategory;

const CATEGORY_ORDER: PartnerFilter[] = [
  'all',
  'un_agency',
  'international_donor',
  'ministry_public',
  'local_partner',
];

function getInitials(name: string): string {
  const words = name
    .replace(/[()–—-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'RF';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase();
}

function PartnerLogoThumb({
  partner,
  locale,
}: {
  partner: PartnerItem;
  locale: 'ar' | 'en';
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeLogo = sanitizeMediaUrl(partner.logoUrl);
  const displayName = locale === 'ar' ? partner.nameAr : partner.nameEn;

  if (safeLogo && !imgFailed) {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border-subtle bg-white p-1.5">
        <img
          src={safeLogo}
          alt={displayName}
          onError={() => setImgFailed(true)}
          className="max-h-full max-w-full object-contain"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-brand-border bg-brand-soft text-xs font-extrabold text-brand-text"
    >
      {getInitials(partner.nameEn)}
    </div>
  );
}

export function PartnersPage() {
  const { locale, dict, localizePath, tCategory } = useI18n();
  const { partners, pages, submitPublicForm } = usePlatform();
  const toast = useToast();

  const pageDoc = pages.partners;
  const [selectedCategory, setSelectedCategory] = useState<PartnerFilter>('all');
  const [query, setQuery] = useState('');

  // Propose a Partnership Modal state
  const [proposalOpen, setProposalOpen] = useState(false);
  const [formState, setFormState] = useState({
    name: '',
    organization: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubmissionItem | null>(null);

  usePageMeta({
    title:
      locale === 'ar'
        ? pageDoc?.seoTitleAr || dict.nav.partners
        : pageDoc?.seoTitleEn || dict.nav.partners,
    description:
      locale === 'ar' ? pageDoc?.seoDescriptionAr : pageDoc?.seoDescriptionEn,
    locale,
    path: '/partners',
  });

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: partners.length };
    for (const p of partners) {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    }
    return counts;
  }, [partners]);

  const filteredPartners = useMemo(() => {
    return partners.filter((partner) => {
      if (selectedCategory !== 'all' && partner.category !== selectedCategory) {
        return false;
      }
      if (!query.trim()) return true;
      return matchesSmartSearch(
        query,
        partner.nameAr,
        partner.nameEn,
        partner.focusAr,
        partner.focusEn,
        partner.countryOrType,
        tCategory(partner.category),
      );
    });
  }, [partners, selectedCategory, query, tCategory]);

  const hasActiveFilters = selectedCategory !== 'all' || query.trim().length > 0;

  const clearFilters = () => {
    setSelectedCategory('all');
    setQuery('');
  };

  const openProposalModal = () => {
    setFormError(null);
    setReceipt(null);
    setProposalOpen(true);
  };

  const handleSubmitProposal = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (
      !formState.name.trim() ||
      !formState.email.trim() ||
      !formState.subject.trim() ||
      !formState.message.trim()
    ) {
      setFormError(
        locale === 'ar'
          ? 'يرجى تعبئة جميع الحقول المطلوبة قبل الإرسال.'
          : 'Please complete all required fields before submitting.',
      );
      return;
    }

    const res = submitPublicForm({
      queue: 'partnership',
      name: formState.name.trim(),
      organization: formState.organization.trim() || undefined,
      email: formState.email.trim(),
      phone: formState.phone.trim() || undefined,
      subject: formState.subject.trim(),
      message: formState.message.trim(),
    });

    if (!res.ok || !res.data) {
      setFormError(
        (locale === 'ar' ? res.errorAr : res.errorEn) ||
          (locale === 'ar' ? 'تعذر إرسال الطلب.' : 'Could not submit proposal.'),
      );
      return;
    }

    setReceipt(res.data);
    setFormState({
      name: '',
      organization: '',
      email: '',
      phone: '',
      subject: '',
      message: '',
    });
    toast.success(
      locale === 'ar'
        ? 'تم استلام مقترح الشراكة بنجاح'
        : 'Partnership proposal submitted',
      `${dict.labels.trackingCode}: ${res.data.trackingCode}`,
    );
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(dict.labels.copied, code);
    } catch {
      toast.warning(locale === 'ar' ? 'تعذر النسخ التلقائي' : 'Copy unavailable');
    }
  };

  const eyebrow =
    locale === 'ar'
      ? pageDoc?.eyebrowAr || 'التحالفات والشراكات التنموية'
      : pageDoc?.eyebrowEn || 'Alliances & Development Partnerships';
  const heading =
    locale === 'ar'
      ? pageDoc?.titleAr || dict.nav.partners
      : pageDoc?.titleEn || dict.nav.partners;
  const subtitle =
    locale === 'ar'
      ? pageDoc?.subtitleAr || dict.sections.partnersSub
      : pageDoc?.subtitleEn || dict.sections.partnersSub;

  return (
    <div className="min-h-screen bg-canvas">
      {/* Header */}
      <section className="relative overflow-hidden border-b border-border-subtle bg-surface">
        <ReformRingWatermark
          size={360}
          opacity={0.07}
          className="pointer-events-none absolute -end-20 -top-14"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge variant="amber" size="md" dot>
                  {eyebrow}
                </Badge>
                <Badge variant="neutral" size="md">
                  <span className="tabular-nums">
                    {formatLocaleNumber(partners.length, locale)}
                  </span>{' '}
                  {locale === 'ar' ? 'شريكاً ومانحاً موثقاً' : 'verified partners & donors'}
                </Badge>
              </div>
              <div className="reform-accent-bar mt-5">
                <h1 className="text-3xl font-extrabold text-ink sm:text-4xl lg:text-[2.6rem]">
                  {heading}
                </h1>
                <p className="mt-3 text-base leading-relaxed text-ink-secondary sm:text-lg">
                  {subtitle}
                </p>
              </div>
            </div>

            <div className="shrink-0">
              <button
                type="button"
                onClick={openProposalModal}
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white shadow-soft transition-colors hover:bg-brand-deep"
              >
                <Handshake className="h-4 w-4" aria-hidden="true" />
                <span>
                  {locale === 'ar' ? 'اقترح شراكة مؤسسية' : 'Propose a Partnership'}
                </span>
              </button>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="mt-8 rounded-2xl border border-border-subtle bg-canvas/80 p-4 shadow-xs sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              {/* Category Chips with Live Counts */}
              <div
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label={locale === 'ar' ? 'تصنيف الشركاء' : 'Partner category filters'}
              >
                {CATEGORY_ORDER.map((cat) => {
                  const active = selectedCategory === cat;
                  const label = cat === 'all' ? dict.labels.all : tCategory(cat);
                  const count = categoryCounts[cat] ?? 0;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedCategory(cat)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-brand bg-brand-soft text-brand-text'
                          : 'border-border-subtle bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
                      }`}
                    >
                      <span>{label}</span>
                      <span
                        className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          active
                            ? 'bg-brand text-white'
                            : 'bg-surface-subtle text-ink-muted'
                        }`}
                      >
                        {formatLocaleNumber(count, locale)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Search Input */}
              <div className="relative w-full lg:max-w-xs">
                <label htmlFor="partners-smart-search" className="sr-only">
                  {dict.labels.searchPlaceholder}
                </label>
                <Search
                  className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  id="partners-smart-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    locale === 'ar'
                      ? 'ابحث عن شريك، مانح، أو وزارة...'
                      : 'Search partner, donor, or ministry...'
                  }
                  className="w-full rounded-xl border border-border-subtle bg-surface py-2.5 pe-9 ps-10 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-brand focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label={dict.labels.clearFilters}
                    className="absolute end-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle hover:text-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Partners Directory Grid */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-ink-muted">
            {locale === 'ar' ? 'عرض ' : 'Showing '}
            <span className="tabular-nums font-bold text-ink">
              {formatLocaleNumber(filteredPartners.length, locale)}
            </span>{' '}
            {dict.labels.resultsCount}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-deep hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.labels.clearFilters}</span>
            </button>
          )}
        </div>

        {filteredPartners.length === 0 ? (
          <EmptyState
            title={dict.labels.noResults}
            description={
              locale === 'ar'
                ? 'لا يوجد شركاء مطابقون لبحثك. جرّب مسح التصفية لاستعراض جميع الشركاء الـ 36.'
                : 'No matching partners found. Clear filters to view all 36 verified REFORM partners and donors.'
            }
            icon={<Building2 className="h-5 w-5" />}
            action={
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-2 rounded-xl bg-charcoal-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-charcoal-brand-mid"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>{dict.labels.clearFilters}</span>
              </button>
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPartners.map((partner, idx) => {
              const safeWebsite = sanitizeExternalHref(partner.websiteUrl);
              return (
                <ScrollReveal key={partner.id} delay={Math.min(idx * 0.02, 0.2)}>
                  <article className="flex h-full flex-col rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-border hover:shadow-card">
                    <div className="flex items-start gap-3.5">
                      <PartnerLogoThumb partner={partner} locale={locale} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="amber">
                            {tCategory(partner.category)}
                          </Badge>
                          <span className="text-[11px] font-medium text-ink-muted">
                            {partner.countryOrType}
                          </span>
                        </div>
                        <h2 className="mt-2 text-base font-extrabold leading-snug text-ink">
                          {locale === 'ar' ? partner.nameAr : partner.nameEn}
                        </h2>
                      </div>
                    </div>

                    <p className="mt-3.5 flex-1 text-xs leading-relaxed text-ink-secondary sm:text-sm">
                      {locale === 'ar' ? partner.focusAr : partner.focusEn}
                    </p>

                    {safeWebsite && (
                      <div className="mt-4 border-t border-border-subtle pt-3.5">
                        <a
                          href={safeWebsite}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-deep transition-colors hover:text-ink"
                        >
                          <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {locale === 'ar' ? 'الموقع الرسمي للشريك' : 'Official Website'}
                          </span>
                          <ExternalLink className="rtl-flip h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                    )}
                  </article>
                </ScrollReveal>
              );
            })}
          </div>
        )}
      </section>

      {/* Propose a Partnership Modal */}
      <Modal
        open={proposalOpen}
        onClose={() => setProposalOpen(false)}
        size="lg"
        title={
          locale === 'ar'
            ? 'تقديم مقترح شراكة مؤسسية'
            : 'Propose an Institutional Partnership'
        }
        subtitle={
          locale === 'ar'
            ? 'أرسل مقترحك مباشرة إلى وحدة البرامج والشراكات واحصل على رمز متابعة فوري.'
            : 'Submit your partnership inquiry directly to REFORM’s Programs & Partnerships team and receive an instant tracking code.'
        }
        closeLabel={dict.labels.close}
      >
        {receipt ? (
          <div className="space-y-5 py-2 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-olive-brand-border bg-olive-brand-soft text-olive-brand">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-ink">
                {locale === 'ar'
                  ? 'تم تسجيل مقترح الشراكة بنجاح'
                  : 'Partnership Proposal Received'}
              </h3>
              <p className="mt-1.5 text-sm text-ink-secondary">
                {locale === 'ar'
                  ? 'احتفظ برمز المتابعة التالي لمراجعة حالة طلبك في أي وقت.'
                  : 'Save your reference tracking code below to check your review status at any time.'}
              </p>
            </div>

            <div className="mx-auto flex max-w-sm items-center justify-between gap-3 rounded-2xl border border-brand-border bg-brand-tint px-4 py-3">
              <div className="text-start">
                <span className="block text-[11px] font-semibold text-ink-muted">
                  {dict.labels.trackingCode}
                </span>
                <span className="text-lg font-extrabold text-ink tabular-nums">
                  <bdi dir="ltr">{receipt.trackingCode}</bdi>
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleCopyCode(receipt.trackingCode)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-surface px-3 py-2 text-xs font-bold text-brand-text transition-colors hover:bg-brand-soft"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locale === 'ar' ? 'نسخ' : 'Copy'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to={localizePath(`/track?code=${encodeURIComponent(receipt.trackingCode)}`)}
                onClick={() => setProposalOpen(false)}
                className="inline-flex items-center gap-2 rounded-xl bg-charcoal-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-charcoal-brand-mid"
              >
                <span>
                  {locale === 'ar' ? 'تتبع حالة الطلب الآن' : 'Track Application Status'}
                </span>
                <ArrowUpRight className="rtl-flip h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => setProposalOpen(false)}
                className="rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-sm font-semibold text-ink-secondary hover:text-ink"
              >
                {dict.labels.close}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitProposal} className="space-y-4" noValidate>
            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
              >
                {formError}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="partner-prop-name"
                  className="mb-1.5 block text-xs font-bold text-ink"
                >
                  {dict.auth.fullName} *
                </label>
                <input
                  id="partner-prop-name"
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, name: e.target.value }))
                  }
                  className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="partner-prop-org"
                  className="mb-1.5 block text-xs font-bold text-ink"
                >
                  {dict.auth.organization}
                </label>
                <input
                  id="partner-prop-org"
                  type="text"
                  value={formState.organization}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, organization: e.target.value }))
                  }
                  className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="partner-prop-email"
                  className="mb-1.5 block text-xs font-bold text-ink"
                >
                  {dict.auth.email} *
                </label>
                <input
                  id="partner-prop-email"
                  type="email"
                  dir="ltr"
                  required
                  value={formState.email}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, email: e.target.value }))
                  }
                  className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="partner-prop-phone"
                  className="mb-1.5 block text-xs font-bold text-ink"
                >
                  {locale === 'ar' ? 'رقم الهاتف (اختياري)' : 'Phone Number (Optional)'}
                </label>
                <input
                  id="partner-prop-phone"
                  type="tel"
                  dir="ltr"
                  value={formState.phone}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, phone: e.target.value }))
                  }
                  className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="partner-prop-subject"
                className="mb-1.5 block text-xs font-bold text-ink"
              >
                {locale === 'ar' ? 'عنوان مقترح الشراكة' : 'Partnership Proposal Subject'} *
              </label>
              <input
                id="partner-prop-subject"
                type="text"
                required
                value={formState.subject}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, subject: e.target.value }))
                }
                className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="partner-prop-message"
                className="mb-1.5 block text-xs font-bold text-ink"
              >
                {locale === 'ar'
                  ? 'ملخص المقترح ونطاق التعاون'
                  : 'Proposal Summary & Scope of Collaboration'}{' '}
                *
              </label>
              <textarea
                id="partner-prop-message"
                rows={4}
                required
                value={formState.message}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, message: e.target.value }))
                }
                className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setProposalOpen(false)}
                className="rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-sm font-semibold text-ink-secondary hover:text-ink"
              >
                {dict.labels.cancel}
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-brand-deep"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>
                  {locale === 'ar' ? 'إرسال مقترح الشراكة' : 'Submit Proposal'}
                </span>
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
