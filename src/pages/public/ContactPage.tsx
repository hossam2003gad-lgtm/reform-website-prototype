import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { ReformRingWatermark } from '@/components/brand/ReformLogo';
import { Badge, Modal, useToast } from '@/components/ui';
import { usePlatform } from '@/context/PlatformContext';
import { useI18n } from '@/i18n/I18nContext';
import { sanitizeExternalHref } from '@/lib/mediaSanitizer';
import { usePageMeta } from '@/lib/usePageMeta';
import { recordInteraction } from '@/lib/visitorAnalytics';
import type { SubmissionItem, SubmissionQueue } from '@/types/cms';

const CONTACT_QUEUES: Array<{
  id: SubmissionQueue;
  labelAr: string;
  labelEn: string;
}> = [
  { id: 'contact', labelAr: 'استفسار عام / تواصل إعلامي', labelEn: 'General & Media Inquiry' },
  { id: 'partnership', labelAr: 'مقترح شراكة أو تمويل', labelEn: 'Partnership / Donor Proposal' },
  { id: 'volunteer', labelAr: 'تطوع ومبادرات شبابية', labelEn: 'Volunteering & Youth Programs' },
  { id: 'tender', labelAr: 'استفسار عطاءات ومشتريات', labelEn: 'Procurement & Tenders Inquiry' },
];

function isValidQueue(value: string | null): value is SubmissionQueue {
  return (
    value === 'contact' ||
    value === 'partnership' ||
    value === 'volunteer' ||
    value === 'tender'
  );
}

export function ContactPage() {
  const { locale, dict, localizePath, tSubmissionType } = useI18n();
  const { siteSettings, pages, submitPublicForm } = usePlatform();
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const initialQueue = searchParams.get('queue');
  const [queue, setQueue] = useState<SubmissionQueue>(
    isValidQueue(initialQueue) ? initialQueue : 'contact',
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<SubmissionItem | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    const q = searchParams.get('queue');
    if (isValidQueue(q)) {
      setQueue(q);
    }
  }, [searchParams]);

  const contactCms = pages.contact;

  usePageMeta({
    title:
      (locale === 'ar' ? contactCms?.seoTitleAr : contactCms?.seoTitleEn) ||
      dict.nav.contact,
    description:
      (locale === 'ar' ? contactCms?.seoDescriptionAr : contactCms?.seoDescriptionEn) ||
      (locale === 'ar'
        ? 'تواصل مع مقر مؤسسة REFORM في رام الله ومكتب غزة.'
        : 'Contact REFORM headquarters in Ramallah and our Gaza office.'),
    locale,
    path: '/contact',
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    const res = submitPublicForm({
      queue,
      name,
      email,
      phone: phone || undefined,
      organization: organization || undefined,
      subject,
      message,
    });

    if (!res.ok || !res.data) {
      const msg =
        locale === 'ar'
          ? (res.errorAr ?? 'يرجى استكمال جميع الحقول المطلوبة.')
          : (res.errorEn ?? 'Please complete all required fields.');
      setErrorMessage(msg);
      toast.error(msg);
      return;
    }

    recordInteraction('form_submit', `contact:${queue}`);
    setSubmittedRecord(res.data);
    setCopiedCode(false);
    setName('');
    setEmail('');
    setPhone('');
    setOrganization('');
    setSubject('');
    setMessage('');
    toast.success(
      locale === 'ar'
        ? `تم استلام طلبك بنجاح — رمز المتابعة: ${res.data.trackingCode}`
        : `Submitted successfully — Tracking Code: ${res.data.trackingCode}`,
    );
  };

  const copyTrackingCode = async () => {
    if (!submittedRecord) return;
    try {
      await navigator.clipboard.writeText(submittedRecord.trackingCode);
      setCopiedCode(true);
      toast.success(dict.labels.copied);
    } catch {
      toast.info(submittedRecord.trackingCode);
    }
  };

  return (
    <div className="bg-canvas">
      {/* Header */}
      <section className="relative overflow-hidden border-b border-border-subtle bg-surface">
        <ReformRingWatermark
          size={360}
          opacity={0.07}
          className="pointer-events-none absolute -top-20 end-0"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="reform-accent-bar">
            <Badge variant="amber" size="md" dot>
              {locale === 'ar'
                ? contactCms?.eyebrowAr || 'مقر رام الله ومكتب غزة'
                : contactCms?.eyebrowEn || 'Ramallah HQ & Gaza Office'}
            </Badge>
            <h1 className="mt-3 text-3xl font-extrabold text-ink sm:text-4xl">
              {locale === 'ar'
                ? contactCms?.titleAr || dict.nav.contact
                : contactCms?.titleEn || dict.nav.contact}
            </h1>
            <p className="mt-2.5 max-w-2xl text-base leading-relaxed text-ink-secondary">
              {locale === 'ar'
                ? contactCms?.subtitleAr
                : contactCms?.subtitleEn}
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Start Column: Offices, Direct Channels & 9 Official Social Accounts */}
            <div className="space-y-6 lg:col-span-5">
              {/* Ramallah HQ & Gaza Office */}
              <div className="space-y-4">
                {siteSettings.offices.map((office) => (
                  <div
                    key={office.id}
                    className="rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-organic"
                  >
                    <div className="flex items-center gap-2.5">
                      <Building2 className="h-5 w-5 text-brand-deep" aria-hidden="true" />
                      <h2 className="text-base font-bold text-ink">
                        {locale === 'ar' ? office.nameAr : office.nameEn}
                      </h2>
                    </div>
                    <p className="mt-2.5 flex items-start gap-2 text-sm text-ink-secondary">
                      <MapPin
                        className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted"
                        aria-hidden="true"
                      />
                      <span>{locale === 'ar' ? office.addressAr : office.addressEn}</span>
                    </p>
                  </div>
                ))}
              </div>

              {/* Official Contact Channels */}
              <div className="rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-organic">
                <h2 className="reform-accent-bar text-base font-bold text-ink">
                  {locale === 'ar' ? 'قنوات الاتصال الرسمية' : 'Official Contact Channels'}
                </h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
                    <dt className="inline-flex items-center gap-2 text-ink-muted">
                      <Phone className="h-4 w-4 text-brand-deep" aria-hidden="true" />
                      {locale === 'ar' ? 'الهاتف' : 'Telephone'}
                    </dt>
                    <dd className="font-bold text-ink">
                      <a
                        href={`tel:${siteSettings.phone.replace(/\s+/g, '')}`}
                        className="hover:text-brand-text"
                      >
                        <bdi dir="ltr">{siteSettings.phone}</bdi>
                      </a>
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
                    <dt className="inline-flex items-center gap-2 text-ink-muted">
                      <Phone className="h-4 w-4 text-brand-deep" aria-hidden="true" />
                      {locale === 'ar' ? 'التليفاكس' : 'Telefax'}
                    </dt>
                    <dd className="font-bold text-ink">
                      <bdi dir="ltr">{siteSettings.telefax}</bdi>
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
                    <dt className="inline-flex items-center gap-2 text-ink-muted">
                      <MessageCircle className="h-4 w-4 text-brand-deep" aria-hidden="true" />
                      {locale === 'ar' ? 'واتساب الرسمي' : 'WhatsApp'}
                    </dt>
                    <dd className="font-bold text-ink">
                      <a
                        href={sanitizeExternalHref(siteSettings.whatsappUrl) ?? '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-brand-text"
                      >
                        <bdi dir="ltr">{siteSettings.whatsapp}</bdi>
                      </a>
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
                    <dt className="inline-flex items-center gap-2 text-ink-muted">
                      <Mail className="h-4 w-4 text-brand-deep" aria-hidden="true" />
                      {locale === 'ar' ? 'البريد العام' : 'General Email'}
                    </dt>
                    <dd className="font-bold text-ink">
                      <a
                        href={`mailto:${siteSettings.email}`}
                        className="hover:text-brand-text"
                      >
                        <bdi dir="ltr">{siteSettings.email}</bdi>
                      </a>
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
                    <dt className="inline-flex items-center gap-2 text-ink-muted">
                      <Mail className="h-4 w-4 text-brand-deep" aria-hidden="true" />
                      {locale === 'ar' ? 'العطاءات والمشتريات' : 'Procurement'}
                    </dt>
                    <dd className="font-bold text-ink">
                      <a
                        href={`mailto:${siteSettings.procurementEmail}`}
                        className="hover:text-brand-text"
                      >
                        <bdi dir="ltr">{siteSettings.procurementEmail}</bdi>
                      </a>
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-ink-muted">
                      {locale === 'ar' ? 'صندوق البريد' : 'P.O. Box'}
                    </dt>
                    <dd className="font-semibold text-ink">
                      {locale === 'ar' ? siteSettings.poBoxAr : siteSettings.poBoxEn}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* All 9 Verified Social Accounts */}
              <div className="rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-organic">
                <h2 className="reform-accent-bar text-base font-bold text-ink">
                  {locale === 'ar'
                    ? `القنوات الرقمية الرسمية (${siteSettings.socialAccounts.length})`
                    : `Verified Social Channels (${siteSettings.socialAccounts.length})`}
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {siteSettings.socialAccounts.map((acc) => {
                    const safeUrl = sanitizeExternalHref(acc.url);
                    if (!safeUrl) return null;
                    return (
                      <a
                        key={acc.platform}
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-canvas/70 px-3 py-2.5 text-xs transition-colors hover:border-brand-border hover:bg-brand-tint"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-ink">
                            {locale === 'ar' ? acc.labelAr : acc.labelEn}
                          </p>
                          <p className="truncate text-[11px] text-ink-muted">
                            <bdi dir="ltr">{acc.handle}</bdi>
                          </p>
                        </div>
                        <ExternalLink className="rtl-flip h-3.5 w-3.5 shrink-0 text-brand-deep" aria-hidden="true" />
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* End Column: Accessible Inquiry Form */}
            <div className="lg:col-span-7">
              <div className="rounded-[2rem] border border-border-subtle bg-surface p-6 shadow-organic sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-5">
                  <div className="reform-accent-bar">
                    <h2 className="text-xl font-extrabold text-ink">
                      {locale === 'ar' ? 'أرسل رسالة أو طلباً رسمياً' : 'Send an Official Inquiry'}
                    </h2>
                    <p className="mt-1 text-xs text-ink-muted">
                      {locale === 'ar'
                        ? 'يُصدر النظام رمز متابعة فوري (REF-2026-XXXX) لتتبع حالة طلبك.'
                        : 'Generates an instant REF-2026-XXXX tracking code for real-time status follow-up.'}
                    </p>
                  </div>
                  <Link
                    to={localizePath('/track')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand-text hover:text-brand-deep"
                  >
                    <span>{locale === 'ar' ? 'تتبع طلباً سابقاً' : 'Track Existing Request'}</span>
                    <ArrowRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
                  {errorMessage && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
                    >
                      {errorMessage}
                    </div>
                  )}

                  {/* Department / Queue Selector */}
                  <div>
                    <label
                      htmlFor="contact-queue"
                      className="mb-1.5 block text-xs font-bold text-ink"
                    >
                      {locale === 'ar' ? 'القسم / نوع الطلب' : 'Department / Inquiry Type'}{' '}
                      <span className="text-red-600">*</span>
                    </label>
                    <select
                      id="contact-queue"
                      value={queue}
                      onChange={(e) => setQueue(e.target.value as SubmissionQueue)}
                      className="h-11 w-full rounded-xl border border-border-strong bg-canvas px-3.5 text-sm font-medium text-ink focus:border-brand focus:bg-surface focus:outline-none"
                    >
                      {CONTACT_QUEUES.map((q) => (
                        <option key={q.id} value={q.id}>
                          {locale === 'ar' ? q.labelAr : q.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="mb-1.5 block text-xs font-bold text-ink"
                      >
                        {dict.auth.fullName} <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={
                          locale === 'ar' ? 'الاسم الكامل' : 'Your full name'
                        }
                        className="h-11 w-full rounded-xl border border-border-strong bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="mb-1.5 block text-xs font-bold text-ink"
                      >
                        {dict.auth.email} <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        dir="ltr"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@organization.org"
                        className="h-11 w-full rounded-xl border border-border-strong bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="mb-1.5 block text-xs font-bold text-ink"
                      >
                        {locale === 'ar' ? 'رقم الهاتف (اختياري)' : 'Phone Number (Optional)'}
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        dir="ltr"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+970 59..."
                        className="h-11 w-full rounded-xl border border-border-strong bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-org"
                        className="mb-1.5 block text-xs font-bold text-ink"
                      >
                        {dict.auth.organization}
                      </label>
                      <input
                        id="contact-org"
                        type="text"
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder={
                          locale === 'ar'
                            ? 'البلدية / المؤسسة / الجامعة'
                            : 'Municipality, NGO, or University'
                        }
                        className="h-11 w-full rounded-xl border border-border-strong bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-subject"
                      className="mb-1.5 block text-xs font-bold text-ink"
                    >
                      {locale === 'ar' ? 'موضوع الرسالة' : 'Subject'}{' '}
                      <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder={
                        locale === 'ar'
                          ? 'عنوان موجز لموضوع التواصل'
                          : 'Brief subject of your inquiry'
                      }
                      className="h-11 w-full rounded-xl border border-border-strong bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="mb-1.5 block text-xs font-bold text-ink"
                    >
                      {locale === 'ar' ? 'تفاصيل الرسالة' : 'Message Details'}{' '}
                      <span className="text-red-600">*</span>
                    </label>
                    <textarea
                      id="contact-message"
                      required
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={
                        locale === 'ar'
                          ? 'يرجى كتابة تفاصيل الاستفسار أو المقترح بشكل واضح...'
                          : 'Please share full details of your inquiry or proposal...'
                      }
                      className="w-full rounded-xl border border-border-strong bg-canvas p-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <p className="text-xs text-ink-muted">
                      {locale === 'ar'
                        ? 'تُحوَّل الرسالة مباشرة إلى صندوق المتابعة المؤسسي في بوابة ريفورم.'
                        : 'Routed directly to REFORM’s institutional submissions inbox.'}
                    </p>
                    <button
                      type="submit"
                      className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-charcoal-brand px-7 text-sm font-bold text-white shadow-soft transition-colors hover:bg-brand"
                    >
                      <Send className="rtl-flip h-4 w-4" aria-hidden="true" />
                      <span>{locale === 'ar' ? 'إرسال الطلب' : 'Submit Inquiry'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Confirmation Modal with Copyable Tracking Code */}
      <Modal
        open={Boolean(submittedRecord)}
        onClose={() => setSubmittedRecord(null)}
        size="md"
        title={
          locale === 'ar' ? 'تم استلام طلبك بنجاح' : 'Submission Received Successfully'
        }
        closeLabel={dict.labels.close}
        footer={
          submittedRecord && (
            <>
              <button
                type="button"
                onClick={() => setSubmittedRecord(null)}
                className="min-h-[40px] rounded-full border border-border-strong bg-surface px-4 py-2 text-xs font-bold text-ink hover:bg-canvas"
              >
                {dict.labels.close}
              </button>
              <Link
                to={localizePath(`/track?code=${encodeURIComponent(submittedRecord.trackingCode)}`)}
                onClick={() => setSubmittedRecord(null)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-charcoal-brand px-5 py-2 text-xs font-bold text-white hover:bg-brand"
              >
                <span>{locale === 'ar' ? 'تتبع حالة الطلب الآن' : 'Track Request Status'}</span>
                <ArrowRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </>
          )
        }
      >
        {submittedRecord && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-2xl border border-olive-brand-border bg-olive-brand-soft/60 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-olive-brand" aria-hidden="true" />
              <p className="text-sm leading-relaxed text-ink">
                {locale === 'ar'
                  ? 'شكراً لتواصلك مع مؤسسة REFORM. تم تسجيل طلبك وإحالته إلى الوحدة المختصة.'
                  : 'Thank you for contacting REFORM. Your inquiry has been logged and routed to the relevant team.'}
              </p>
            </div>

            <div className="rounded-2xl border border-brand-border bg-brand-tint/70 p-4 text-center">
              <p className="text-xs font-bold text-ink-muted">{dict.labels.trackingCode}</p>
              <p className="tabular-nums mt-1 text-2xl font-extrabold text-charcoal-brand">
                <bdi dir="ltr">{submittedRecord.trackingCode}</bdi>
              </p>
              <button
                type="button"
                onClick={copyTrackingCode}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-surface px-3.5 py-1.5 text-xs font-bold text-brand-text hover:bg-brand-soft"
              >
                {copiedCode ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{copiedCode ? dict.labels.copied : locale === 'ar' ? 'نسخ رمز المتابعة' : 'Copy Tracking Code'}</span>
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-canvas px-4 py-3 text-xs">
              <span className="text-ink-muted">{dict.labels.category}</span>
              <Badge variant="amber" size="sm">
                {tSubmissionType(submittedRecord.queue)}
              </Badge>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
