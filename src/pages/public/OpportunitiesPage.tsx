import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  HeartHandshake,
  Mail,
  MapPin,
  Search,
  Send,
  X,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { formatLocaleDate, formatLocaleNumber } from '@/i18n/config';
import { usePlatform } from '@/context/PlatformContext';
import { Badge, EmptyState, Modal, Tabs, useToast, type TabItem } from '@/components/ui';
import { ScrollReveal } from '@/components/motion/ScrollReveal';
import { ReformRingWatermark } from '@/components/brand/ReformLogo';
import { matchesSmartSearch } from '@/lib/smartSearch';
import { sanitizeExternalHref } from '@/lib/mediaSanitizer';
import { usePageMeta } from '@/lib/usePageMeta';
import type { OpportunityItem, OpportunityType, SubmissionItem } from '@/types/cms';

function parseOpportunityTab(raw: string | null): OpportunityType {
  if (raw === 'tender' || raw === 'vacancy' || raw === 'volunteer') {
    return raw;
  }
  return 'tender';
}

export function OpportunitiesPage() {
  const { locale, dict, localizePath, tStatus } = useI18n();
  const { opportunities, pages, submitPublicForm } = usePlatform();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const pageDoc = pages.opportunities;

  const [activeTab, setActiveTab] = useState<OpportunityType>(() =>
    parseOpportunityTab(searchParams.get('type')),
  );
  const [query, setQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  // Application Modal state
  const [applyingOpp, setApplyingOpp] = useState<OpportunityItem | null>(null);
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

  useEffect(() => {
    const paramType = searchParams.get('type');
    if (
      paramType === 'tender' ||
      paramType === 'vacancy' ||
      paramType === 'volunteer'
    ) {
      setActiveTab(paramType);
    }
  }, [searchParams]);

  usePageMeta({
    title:
      locale === 'ar'
        ? pageDoc?.seoTitleAr || dict.nav.opportunities
        : pageDoc?.seoTitleEn || dict.nav.opportunities,
    description:
      locale === 'ar' ? pageDoc?.seoDescriptionAr : pageDoc?.seoDescriptionEn,
    locale,
    path: '/opportunities',
  });

  const handleTabChange = (next: OpportunityType) => {
    setActiveTab(next);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('type', next);
    setSearchParams(nextParams, { replace: true });
  };

  const openCounts = useMemo(() => {
    const counts: Record<OpportunityType, number> = {
      tender: 0,
      vacancy: 0,
      volunteer: 0,
    };
    for (const opp of opportunities) {
      if (opp.status === 'open') {
        counts[opp.type] += 1;
      }
    }
    return counts;
  }, [opportunities]);

  const tabItems = useMemo<TabItem<OpportunityType>[]>(
    () => [
      {
        id: 'tender',
        label: locale === 'ar' ? 'العطاءات وطلبات العروض' : 'Tenders & RFQs',
        icon: <FileSpreadsheet className="h-4 w-4" />,
        badge: formatLocaleNumber(openCounts.tender, locale),
      },
      {
        id: 'vacancy',
        label: locale === 'ar' ? 'الوظائف الشاغرة' : 'Job Vacancies',
        icon: <Briefcase className="h-4 w-4" />,
        badge: formatLocaleNumber(openCounts.vacancy, locale),
      },
      {
        id: 'volunteer',
        label:
          locale === 'ar'
            ? 'التطوع والزمالات الشبابية'
            : 'Volunteering & Youth Fellowships',
        icon: <HeartHandshake className="h-4 w-4" />,
        badge: formatLocaleNumber(openCounts.volunteer, locale),
      },
    ],
    [locale, openCounts],
  );

  const filteredOpportunities = useMemo(() => {
    return opportunities
      .filter((opp) => opp.type === activeTab)
      .filter((opp) => {
        if (!query.trim()) return true;
        return matchesSmartSearch(
          query,
          opp.refCode,
          opp.titleAr,
          opp.titleEn,
          opp.summaryAr,
          opp.summaryEn,
          opp.locationAr,
          opp.locationEn,
          ...opp.requirementsAr,
          ...opp.requirementsEn,
        );
      })
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
        return a.deadline.localeCompare(b.deadline);
      });
  }, [opportunities, activeTab, query]);

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openApplyModal = (opp: OpportunityItem) => {
    const oppTitle = locale === 'ar' ? opp.titleAr : opp.titleEn;
    setApplyingOpp(opp);
    setFormError(null);
    setReceipt(null);
    setFormState({
      name: '',
      organization: '',
      email: '',
      phone: '',
      subject: `${opp.refCode} — ${oppTitle}`,
      message: '',
    });
  };

  const handleSubmitApplication = (event: React.FormEvent) => {
    event.preventDefault();
    if (!applyingOpp) return;
    setFormError(null);

    if (
      !formState.name.trim() ||
      !formState.email.trim() ||
      !formState.subject.trim() ||
      !formState.message.trim()
    ) {
      setFormError(
        locale === 'ar'
          ? 'يرجى تعبئة الحقول المطلوبة قبل الإرسال.'
          : 'Please fill in all required fields before submitting.',
      );
      return;
    }

    const res = submitPublicForm({
      queue: applyingOpp.type,
      opportunityId: applyingOpp.id,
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
          (locale === 'ar' ? 'تعذر إرسال الطلب.' : 'Submission failed.'),
      );
      return;
    }

    setReceipt(res.data);
    toast.success(
      locale === 'ar' ? 'تم استلام طلبك بنجاح' : 'Application received',
      `${dict.labels.trackingCode}: ${res.data.trackingCode}`,
    );
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(dict.labels.copied, code);
    } catch {
      toast.warning(locale === 'ar' ? 'تعذر النسخ التلقائي' : 'Could not copy');
    }
  };

  const eyebrow =
    locale === 'ar'
      ? pageDoc?.eyebrowAr || 'العطاءات والوظائف والتطوع'
      : pageDoc?.eyebrowEn || 'Tenders, Vacancies & Volunteering';
  const heading =
    locale === 'ar'
      ? pageDoc?.titleAr || dict.nav.opportunities
      : pageDoc?.titleEn || dict.nav.opportunities;
  const subtitle =
    locale === 'ar'
      ? pageDoc?.subtitleAr || dict.sections.opportunitiesSub
      : pageDoc?.subtitleEn || dict.sections.opportunitiesSub;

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
                <Badge variant="olive" size="md">
                  <span className="tabular-nums">
                    {formatLocaleNumber(
                      openCounts.tender + openCounts.vacancy + openCounts.volunteer,
                      locale,
                    )}
                  </span>{' '}
                  {locale === 'ar' ? 'فرص مفتوحة حالياً' : 'open opportunities'}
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

            <Link
              to={localizePath('/track')}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-border-subtle bg-canvas px-4 py-3 text-sm font-bold text-ink transition-colors hover:border-brand-border hover:bg-brand-tint"
            >
              <span>
                {locale === 'ar'
                  ? 'تتبع حالة طلب سابق (REF-2026)'
                  : 'Track Existing Application'}
              </span>
              <ArrowUpRight className="rtl-flip h-4 w-4 text-brand-deep" aria-hidden="true" />
            </Link>
          </div>

          {/* Segmented Tabs + Search */}
          <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <Tabs
              items={tabItems}
              value={activeTab}
              onChange={handleTabChange}
              variant="pill"
              ariaLabel={
                locale === 'ar' ? 'أنواع الفرص المفتوحة' : 'Opportunity categories'
              }
            />

            <div className="relative w-full lg:max-w-xs">
              <label htmlFor="opportunities-search" className="sr-only">
                {dict.labels.searchPlaceholder}
              </label>
              <Search
                className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                id="opportunities-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  locale === 'ar'
                    ? 'ابحث بالرقم المرجعي أو العنوان...'
                    : 'Search by ref code or title...'
                }
                className="w-full rounded-xl border border-border-subtle bg-surface py-2.5 pe-9 ps-10 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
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
      </section>

      {/* Opportunity Cards */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        {filteredOpportunities.length === 0 ? (
          <EmptyState
            title={dict.labels.noResults}
            description={
              locale === 'ar'
                ? 'لا توجد فرص مطابقة في هذا التصنيف حالياً.'
                : 'No opportunities match your filter in this category right now.'
            }
            action={
              query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="inline-flex items-center gap-2 rounded-xl bg-charcoal-brand px-4 py-2.5 text-sm font-semibold text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span>{dict.labels.clearFilters}</span>
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-5">
            {filteredOpportunities.map((opp, idx) => {
              const title = locale === 'ar' ? opp.titleAr : opp.titleEn;
              const summary = locale === 'ar' ? opp.summaryAr : opp.summaryEn;
              const location = locale === 'ar' ? opp.locationAr : opp.locationEn;
              const requirements =
                locale === 'ar' ? opp.requirementsAr : opp.requirementsEn;
              const expanded = Boolean(expandedIds[opp.id]);
              const safeDocUrl = sanitizeExternalHref(opp.documentUrl);
              const isOpen = opp.status === 'open';

              return (
                <ScrollReveal key={opp.id} delay={Math.min(idx * 0.04, 0.2)}>
                  <article className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-card transition-all hover:border-brand-border hover:shadow-card-hover sm:p-7">
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={isOpen ? 'olive' : 'neutral'} size="md" dot>
                            {tStatus(opp.status)}
                          </Badge>
                          <Badge variant="outline" size="md">
                            <bdi dir="ltr" className="tabular-nums">
                              {opp.refCode}
                            </bdi>
                          </Badge>
                        </div>

                        <h2 className="mt-3.5 text-xl font-extrabold leading-snug text-ink sm:text-2xl">
                          {title}
                        </h2>

                        <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary sm:text-base">
                          {summary}
                        </p>

                        {/* Meta Row */}
                        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-muted">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin
                              className="h-3.5 w-3.5 text-brand-deep"
                              aria-hidden="true"
                            />
                            <span className="font-medium text-ink-secondary">
                              {location}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                            <Calendar
                              className="h-3.5 w-3.5 text-brand-deep"
                              aria-hidden="true"
                            />
                            <span className="font-semibold text-ink">
                              {locale === 'ar' ? 'آخر موعد:' : 'Deadline:'}
                            </span>
                            <time dateTime={opp.deadline}>
                              {formatLocaleDate(opp.deadline, locale, {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                              })}
                            </time>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Mail
                              className="h-3.5 w-3.5 text-brand-deep"
                              aria-hidden="true"
                            />
                            <bdi dir="ltr">{opp.contactEmail}</bdi>
                          </span>
                        </div>
                      </div>

                      {/* Right Actions */}
                      <div className="flex shrink-0 flex-wrap items-center gap-2.5 lg:flex-col lg:items-stretch">
                        <button
                          type="button"
                          disabled={!isOpen}
                          onClick={() => openApplyModal(opp)}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Send className="h-4 w-4" aria-hidden="true" />
                          <span>
                            {locale === 'ar'
                              ? 'تقديم طلب / استفسار'
                              : 'Apply / Submit Inquiry'}
                          </span>
                        </button>

                        {safeDocUrl && (
                          <a
                            href={safeDocUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-canvas px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-brand-border hover:bg-brand-tint"
                          >
                            <span>
                              {locale === 'ar' ? 'وثيقة الشروط / المرفق' : 'Terms & Document'}
                            </span>
                            <ExternalLink className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Expandable Requirements */}
                    {requirements.length > 0 && (
                      <div className="mt-5 border-t border-border-subtle pt-4">
                        <button
                          type="button"
                          onClick={() => toggleExpanded(opp.id)}
                          aria-expanded={expanded}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-deep transition-colors hover:text-ink"
                        >
                          <span>
                            {expanded
                              ? locale === 'ar'
                                ? 'إخفاء الشروط والمتطلبات'
                                : 'Hide Requirements & Criteria'
                              : locale === 'ar'
                                ? `عرض الشروط والمتطلبات (${formatLocaleNumber(requirements.length, locale)})`
                                : `View Requirements & Criteria (${requirements.length})`}
                          </span>
                          {expanded ? (
                            <ChevronUp className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>

                        {expanded && (
                          <ul className="mt-3 space-y-2 rounded-xl border border-border-subtle bg-canvas p-4 text-sm text-ink-secondary">
                            {requirements.map((req, rIdx) => (
                              <li key={rIdx} className="flex items-start gap-2.5">
                                <span
                                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
                                  aria-hidden="true"
                                />
                                <span>{req}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </article>
                </ScrollReveal>
              );
            })}
          </div>
        )}
      </section>

      {/* Application Modal */}
      <Modal
        open={Boolean(applyingOpp)}
        onClose={() => setApplyingOpp(null)}
        size="lg"
        title={
          applyingOpp
            ? locale === 'ar'
              ? applyingOpp.titleAr
              : applyingOpp.titleEn
            : ''
        }
        subtitle={
          applyingOpp
            ? `${applyingOpp.refCode} • ${
                locale === 'ar' ? applyingOpp.locationAr : applyingOpp.locationEn
              }`
            : undefined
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
                  ? 'تم استلام طلبك وتوليد رمز المتابعة'
                  : 'Application Submitted Successfully'}
              </h3>
              <p className="mt-1.5 text-sm text-ink-secondary">
                {locale === 'ar'
                  ? 'يمكنك استخدام رمز المتابعة أدناه لمعرفة حالة مراجعة طلبك لحظياً.'
                  : 'Use the tracking code below to follow your application status in real time.'}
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
                className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-surface px-3 py-2 text-xs font-bold text-brand-text hover:bg-brand-soft"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locale === 'ar' ? 'نسخ' : 'Copy'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to={localizePath(`/track?code=${encodeURIComponent(receipt.trackingCode)}`)}
                onClick={() => setApplyingOpp(null)}
                className="inline-flex items-center gap-2 rounded-xl bg-charcoal-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-charcoal-brand-mid"
              >
                <span>
                  {locale === 'ar' ? 'تتبع حالة الطلب الآن' : 'Track Application Status'}
                </span>
                <ArrowUpRight className="rtl-flip h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => setApplyingOpp(null)}
                className="rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-sm font-semibold text-ink-secondary hover:text-ink"
              >
                {dict.labels.close}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitApplication} className="space-y-4" noValidate>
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
                  htmlFor="opp-apply-name"
                  className="mb-1.5 block text-xs font-bold text-ink"
                >
                  {dict.auth.fullName} *
                </label>
                <input
                  id="opp-apply-name"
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
                  htmlFor="opp-apply-org"
                  className="mb-1.5 block text-xs font-bold text-ink"
                >
                  {applyingOpp?.type === 'tender'
                    ? locale === 'ar'
                      ? 'اسم الشركة / المكتب الاستشاري'
                      : 'Company / Consultancy Name'
                    : dict.auth.organization}
                </label>
                <input
                  id="opp-apply-org"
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
                  htmlFor="opp-apply-email"
                  className="mb-1.5 block text-xs font-bold text-ink"
                >
                  {dict.auth.email} *
                </label>
                <input
                  id="opp-apply-email"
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
                  htmlFor="opp-apply-phone"
                  className="mb-1.5 block text-xs font-bold text-ink"
                >
                  {locale === 'ar' ? 'رقم الهاتف' : 'Phone Number'}
                </label>
                <input
                  id="opp-apply-phone"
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
                htmlFor="opp-apply-subject"
                className="mb-1.5 block text-xs font-bold text-ink"
              >
                {locale === 'ar' ? 'موضوع الطلب' : 'Application Subject'} *
              </label>
              <input
                id="opp-apply-subject"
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
                htmlFor="opp-apply-message"
                className="mb-1.5 block text-xs font-bold text-ink"
              >
                {applyingOpp?.type === 'tender'
                  ? locale === 'ar'
                    ? 'ملخص العرض الفني / الاستفسار'
                    : 'Technical Proposal Summary / Clarification'
                  : locale === 'ar'
                    ? 'نبذة عن الخبرة والدافع للتقديم'
                    : 'Brief Cover Note & Relevant Experience'}{' '}
                *
              </label>
              <textarea
                id="opp-apply-message"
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
                onClick={() => setApplyingOpp(null)}
                className="rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-sm font-semibold text-ink-secondary hover:text-ink"
              >
                {dict.labels.cancel}
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-brand-deep"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{locale === 'ar' ? 'إرسال الطلب' : 'Submit Application'}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
