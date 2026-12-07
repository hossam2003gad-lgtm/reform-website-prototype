import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileSearch,
  MessageSquareText,
  Search,
  User,
  XCircle,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { formatLocaleDate } from '@/i18n/config';
import { usePlatform } from '@/context/PlatformContext';
import { Badge, EmptyState } from '@/components/ui';
import { ReformRingWatermark } from '@/components/brand/ReformLogo';
import { usePageMeta } from '@/lib/usePageMeta';
import type { SubmissionItem, SubmissionStatus } from '@/types/cms';

const SAMPLE_CODES = [
  'REF-2026-1041',
  'REF-2026-1042',
  'REF-2026-1043',
  'REF-2026-1044',
  'REF-2026-1045',
] as const;

function getStatusBadgeVariant(
  status: SubmissionStatus,
): 'info' | 'amber' | 'olive' | 'danger' {
  switch (status) {
    case 'new':
      return 'info';
    case 'in_review':
      return 'amber';
    case 'approved':
      return 'olive';
    case 'rejected':
      return 'danger';
  }
}

export function TrackApplicationPage() {
  const { locale, dict, localizePath, tStatus, tSubmissionType } = useI18n();
  const { lookupSubmissionByTrackingCode } = usePlatform();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCode = searchParams.get('code') ?? '';
  const [codeInput, setCodeInput] = useState(initialCode);
  const [searchedCode, setSearchedCode] = useState(initialCode.trim());
  const [result, setResult] = useState<SubmissionItem | null>(() =>
    initialCode.trim() ? lookupSubmissionByTrackingCode(initialCode) : null,
  );

  usePageMeta({
    title:
      locale === 'ar'
        ? 'تتبع حالة الطلبات'
        : 'Track Application Status',
    description:
      locale === 'ar'
        ? 'تابع حالة طلبات التطوع والوظائف والعطاءات ومقترحات الشراكة برمز المتابعة REF-2026.'
        : 'Track the live review status of your REFORM volunteer, vacancy, tender, contact, or partnership submission using your REF-2026 tracking code.',
    locale,
    path: '/track',
  });

  useEffect(() => {
    const param = searchParams.get('code');
    if (param && param.trim()) {
      const cleaned = param.trim();
      setCodeInput(cleaned);
      setSearchedCode(cleaned);
      setResult(lookupSubmissionByTrackingCode(cleaned));
    }
  }, [searchParams, lookupSubmissionByTrackingCode]);

  const executeLookup = (rawCode: string) => {
    const cleaned = rawCode.trim().toUpperCase();
    setCodeInput(cleaned);
    setSearchedCode(cleaned);
    if (!cleaned) {
      setResult(null);
      return;
    }
    const found = lookupSubmissionByTrackingCode(cleaned);
    setResult(found);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('code', cleaned);
    setSearchParams(nextParams, { replace: true });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    executeLookup(codeInput);
  };

  const isRejected = result?.status === 'rejected';
  const currentStepIndex = result
    ? result.status === 'new'
      ? 0
      : result.status === 'in_review'
        ? 1
        : 2
    : -1;

  const steps: Array<{
    key: string;
    label: string;
    desc: string;
    state: 'completed' | 'current' | 'upcoming' | 'rejected';
  }> = [
    {
      key: 'new',
      label: tStatus('new'),
      desc:
        locale === 'ar'
          ? 'تم استلام الطلب وتسجيله'
          : 'Submission logged & queued',
      state:
        currentStepIndex > 0
          ? 'completed'
          : currentStepIndex === 0
            ? 'current'
            : 'upcoming',
    },
    {
      key: 'in_review',
      label: tStatus('in_review'),
      desc:
        locale === 'ar'
          ? 'قيد الفحص من الوحدة المختصة'
          : 'Under review by REFORM unit',
      state:
        currentStepIndex > 1
          ? 'completed'
          : currentStepIndex === 1
            ? 'current'
            : 'upcoming',
    },
    {
      key: 'decision',
      label: isRejected ? tStatus('rejected') : tStatus('approved'),
      desc: isRejected
        ? locale === 'ar'
          ? 'تم إغلاق الطلب مع توضيح السبب'
          : 'Closed with reviewer feedback'
        : locale === 'ar'
          ? 'تم اعتماد الطلب والمتابعة'
          : 'Approved for next steps',
      state:
        currentStepIndex === 2
          ? isRejected
            ? 'rejected'
            : 'completed'
          : 'upcoming',
    },
  ];

  return (
    <div className="min-h-screen bg-canvas">
      {/* Header */}
      <section className="relative overflow-hidden border-b border-border-subtle bg-surface">
        <ReformRingWatermark
          size={340}
          opacity={0.07}
          className="pointer-events-none absolute -end-16 -top-12"
        />
        <div className="relative mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <Badge variant="amber" size="md" dot>
            {locale === 'ar' ? 'نظام متابعة الطلبات الفوري' : 'Live Application Tracker'}
          </Badge>
          <div className="reform-accent-bar mt-5">
            <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">
              {locale === 'ar' ? 'تتبع حالة طلبك' : 'Track Your Application'}
            </h1>
            <p className="mt-2.5 text-base leading-relaxed text-ink-secondary">
              {locale === 'ar'
                ? 'أدخل رمز المتابعة (مثل REF-2026-1041) للاطلاع الفوري على حالة مراجعة طلبك وملاحظات الفريق المختص.'
                : 'Enter your tracking code (e.g., REF-2026-1041) to check the real-time status and reviewer notes for your submission.'}
            </p>
          </div>

          {/* Search Form */}
          <form
            onSubmit={handleSubmit}
            className="mt-8 rounded-2xl border border-border-subtle bg-canvas p-4 shadow-xs sm:p-5"
          >
            <label
              htmlFor="tracking-code-input"
              className="mb-2 block text-xs font-bold text-ink"
            >
              {dict.labels.trackingCode}
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  id="tracking-code-input"
                  type="text"
                  dir="ltr"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="REF-2026-1041"
                  className="w-full rounded-xl border border-border-subtle bg-surface py-3 pe-4 ps-10 text-sm font-bold tracking-wider text-ink uppercase placeholder:font-normal placeholder:tracking-normal placeholder:text-ink-muted focus:border-brand focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-charcoal-brand px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-charcoal-brand-mid"
              >
                <FileSearch className="h-4 w-4" aria-hidden="true" />
                <span>{locale === 'ar' ? 'استعلام عن الحالة' : 'Check Status'}</span>
              </button>
            </div>

            {/* Sample Evaluator Chips */}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3.5">
              <span className="text-xs font-semibold text-ink-muted">
                {locale === 'ar' ? 'رموز تجريبية جاهزة:' : 'Try sample codes:'}
              </span>
              {SAMPLE_CODES.map((sample) => {
                const active = searchedCode.toUpperCase() === sample;
                return (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => executeLookup(sample)}
                    className={`rounded-full border px-3 py-1 text-xs font-bold tabular-nums transition-colors ${
                      active
                        ? 'border-brand bg-brand-soft text-brand-text'
                        : 'border-border-subtle bg-surface text-ink-secondary hover:border-brand-border hover:text-ink'
                    }`}
                  >
                    <bdi dir="ltr">{sample}</bdi>
                  </button>
                );
              })}
            </div>
          </form>
        </div>
      </section>

      {/* Tracker Result Area */}
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        {!searchedCode ? (
          <div className="rounded-2xl border border-border-subtle bg-surface p-8 text-center shadow-xs">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-brand-border bg-brand-soft text-brand-deep">
              <FileSearch className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-ink">
              {locale === 'ar'
                ? 'أدخل رمز المتابعة أو اختر رمزاً تجريبياً أعلاه'
                : 'Enter your tracking code or click a sample code above'}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
              {locale === 'ar'
                ? 'يُصدر النظام رمز متابعة فورياً عند إرسال أي طلب عبر صفحات الفرص أو الشراكات أو التواصل.'
                : 'A unique tracking code is generated whenever you submit an application, tender inquiry, partnership proposal, or contact form.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={localizePath('/opportunities')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-brand-deep"
              >
                <span>{dict.nav.opportunities}</span>
                <ArrowUpRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                to={localizePath('/partners')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-canvas px-4 py-2.5 text-xs font-bold text-ink hover:border-brand-border"
              >
                <span>{dict.nav.partners}</span>
              </Link>
            </div>
          </div>
        ) : !result ? (
          <EmptyState
            title={
              locale === 'ar'
                ? 'لم يتم العثور على طلب بهذا الرمز'
                : 'No submission found for this tracking code'
            }
            description={
              locale === 'ar'
                ? `تأكد من كتابة الرمز (${searchedCode}) بشكل صحيح أو جرّب أحد الرموز التجريبية أعلاه.`
                : `Please verify the code (${searchedCode}) and try again, or test with one of the sample codes above.`
            }
            icon={<AlertCircle className="h-5 w-5" />}
          />
        ) : (
          <div className="space-y-6">
            {/* Summary Header Card */}
            <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-card sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="amber" size="md">
                      {tSubmissionType(result.queue)}
                    </Badge>
                    <Badge
                      variant={getStatusBadgeVariant(result.status)}
                      size="md"
                      dot
                    >
                      {tStatus(result.status)}
                    </Badge>
                  </div>
                  <h2 className="mt-3 text-xl font-extrabold text-ink sm:text-2xl">
                    {result.subject}
                  </h2>
                </div>
                <div className="rounded-xl border border-border-subtle bg-canvas px-4 py-2.5 text-start">
                  <span className="block text-[11px] font-semibold text-ink-muted">
                    {dict.labels.trackingCode}
                  </span>
                  <span className="text-base font-extrabold text-ink tabular-nums">
                    <bdi dir="ltr">{result.trackingCode}</bdi>
                  </span>
                </div>
              </div>

              {/* Visual 3-Step Status Stepper */}
              <div className="py-7">
                <ol className="grid gap-4 sm:grid-cols-3">
                  {steps.map((step, idx) => {
                    const isDone = step.state === 'completed';
                    const isCurr = step.state === 'current';
                    const isRej = step.state === 'rejected';
                    return (
                      <li
                        key={step.key}
                        className={`relative rounded-2xl border p-4 transition-colors ${
                          isRej
                            ? 'border-red-200 bg-red-50/70'
                            : isDone
                              ? 'border-olive-brand-border bg-olive-brand-soft/60'
                              : isCurr
                                ? 'border-brand-border bg-brand-tint'
                                : 'border-border-subtle bg-canvas/60 opacity-65'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                              isRej
                                ? 'bg-red-600 text-white'
                                : isDone
                                  ? 'bg-olive-brand text-white'
                                  : isCurr
                                    ? 'bg-brand text-white'
                                    : 'bg-surface-subtle text-ink-muted'
                            }`}
                          >
                            {isRej ? (
                              <XCircle className="h-4 w-4" aria-hidden="true" />
                            ) : isDone ? (
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <span className="tabular-nums">{idx + 1}</span>
                            )}
                          </span>
                          <span className="text-sm font-extrabold text-ink">
                            {step.label}
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                          {step.desc}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              </div>

              {/* Submission Metadata */}
              <dl className="grid gap-4 border-t border-border-subtle pt-5 text-sm sm:grid-cols-2">
                <div className="flex items-start gap-2.5">
                  <User
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs font-semibold text-ink-muted">
                      {locale === 'ar' ? 'مقدّم الطلب' : 'Submitted By'}
                    </dt>
                    <dd className="mt-0.5 font-bold text-ink">{result.name}</dd>
                  </div>
                </div>

                {result.organization && (
                  <div className="flex items-start gap-2.5">
                    <Building2
                      className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-xs font-semibold text-ink-muted">
                        {dict.auth.organization}
                      </dt>
                      <dd className="mt-0.5 font-semibold text-ink">
                        {result.organization}
                      </dd>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2.5">
                  <Calendar
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs font-semibold text-ink-muted">
                      {locale === 'ar' ? 'تاريخ التقديم' : 'Submitted On'}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                      {formatLocaleDate(result.createdAt, locale)}
                    </dd>
                  </div>
                </div>

                {result.updatedAt && (
                  <div className="flex items-start gap-2.5">
                    <Clock
                      className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-xs font-semibold text-ink-muted">
                        {dict.labels.updatedOn}
                      </dt>
                      <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                        {formatLocaleDate(result.updatedAt, locale)}
                      </dd>
                    </div>
                  </div>
                )}
              </dl>

              {/* Reviewer Note or Rejection Reason */}
              {(result.reviewerNote || result.rejectionReason) && (
                <div
                  className={`mt-6 rounded-2xl border p-4 ${
                    result.status === 'rejected'
                      ? 'border-red-200 bg-red-50/70'
                      : 'border-brand-border bg-brand-tint'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-extrabold text-ink">
                    <MessageSquareText
                      className="h-4 w-4 text-brand-deep"
                      aria-hidden="true"
                    />
                    <span>
                      {locale === 'ar'
                        ? 'ملاحظة فريق المراجعة في ريفورم'
                        : 'REFORM Reviewer Update'}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    {result.rejectionReason || result.reviewerNote}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
