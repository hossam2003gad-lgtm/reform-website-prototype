import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Briefcase,
  CheckCircle2,
  Download,
  ExternalLink,
  Handshake,
  Send,
  Sparkles,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { formatLocaleDate } from '@/i18n/config';
import { usePlatform } from '@/context/PlatformContext';
import { sanitizeExternalHref } from '@/lib/mediaSanitizer';
import type { OpportunityItem } from '@/types/cms';
import {
  Badge,
  EmptyState,
  KpiStatCard,
  Modal,
  PortalHero,
  useToast,
} from '@/components/ui';
import { submissionStatusVariant } from './portalTypes';

export interface StakeholderPortalModuleProps {
  mode: 'partner' | 'youth';
}

export function StakeholderPortalModule({ mode }: StakeholderPortalModuleProps) {
  const { locale, dict, localizePath, tCategory, tStatus, tSubmissionType } = useI18n();
  const isAr = locale === 'ar';
  const toast = useToast();
  const {
    currentUser,
    programs,
    publishedPosts,
    metrics,
    opportunities,
    submissions,
    submitPublicForm,
    incrementPostDownload,
    toggleBookmarkPost,
  } = usePlatform();

  // Partner proposal modal
  const [proposalOpen, setProposalOpen] = useState(false);
  const [proposalForm, setProposalForm] = useState({
    organization: currentUser
      ? isAr
        ? currentUser.organizationAr
        : currentUser.organizationEn
      : '',
    subject: '',
    message: '',
  });

  // Youth 1-click apply modal
  const [applyingOpp, setApplyingOpp] = useState<OpportunityItem | null>(null);
  const [applyForm, setApplyForm] = useState({
    phone: '',
    message: '',
  });

  const reportPack = useMemo(
    () =>
      publishedPosts.filter(
        (p) => p.type === 'publication' && (p.pdfUrl || p.category === 'annual_report'),
      ),
    [publishedPosts],
  );

  const youthOpportunities = useMemo(
    () => opportunities.filter((o) => o.status === 'open'),
    [opportunities],
  );

  const bookmarkedPosts = useMemo(() => {
    const ids = new Set(currentUser?.bookmarkedPostIds ?? []);
    return publishedPosts.filter((p) => ids.has(p.id));
  }, [currentUser?.bookmarkedPostIds, publishedPosts]);

  const handleSubmitPartnership = () => {
    if (!currentUser || !proposalForm.subject.trim() || !proposalForm.message.trim()) {
      toast.warning(
        isAr ? 'يرجى تعبئة عنوان المقترح وتفاصيل الشراكة' : 'Enter proposal subject and details',
      );
      return;
    }
    const res = submitPublicForm({
      queue: 'partnership',
      name: isAr ? currentUser.nameAr : currentUser.nameEn,
      email: currentUser.email,
      organization: proposalForm.organization.trim() || currentUser.organizationEn,
      subject: proposalForm.subject.trim(),
      message: proposalForm.message.trim(),
    });
    if (!res.ok || !res.data) {
      toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
      return;
    }
    toast.success(
      isAr
        ? `تم استلام مقترح الشراكة بنجاح — رمز المتابعة: ${res.data.trackingCode}`
        : `Partnership proposal received — Tracking Code: ${res.data.trackingCode}`,
    );
    setProposalOpen(false);
    setProposalForm((p) => ({ ...p, subject: '', message: '' }));
  };

  const handleApplyOpportunity = () => {
    if (!currentUser || !applyingOpp || !applyForm.message.trim()) {
      toast.warning(
        isAr ? 'يرجى كتابة نبذة مختصرة عن اهتمامك وخبرتك' : 'Please add a short motivation note',
      );
      return;
    }
    const res = submitPublicForm({
      queue: applyingOpp.type,
      opportunityId: applyingOpp.id,
      name: isAr ? currentUser.nameAr : currentUser.nameEn,
      email: currentUser.email,
      phone: applyForm.phone.trim() || undefined,
      organization: isAr ? currentUser.organizationAr : currentUser.organizationEn,
      subject: `${applyingOpp.refCode}: ${isAr ? applyingOpp.titleAr : applyingOpp.titleEn}`,
      message: applyForm.message.trim(),
    });
    if (!res.ok || !res.data) {
      toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
      return;
    }
    toast.success(
      isAr
        ? `تم تقديم طلبك بنجاح! رمز المتابعة: ${res.data.trackingCode}`
        : `Application submitted! Tracking Code: ${res.data.trackingCode}`,
    );
    setApplyingOpp(null);
    setApplyForm({ phone: '', message: '' });
  };

  if (mode === 'partner') {
    return (
      <div className="space-y-6">
        <PortalHero
          eyebrow={isAr ? 'بوابة الشركاء والمانحين (صلاحية قراءة + شراكات)' : 'Partners & Donors Portal (Scoped Access)'}
          statusBadge={
            <Badge variant="olive" dot>
              {isAr ? 'وصول آمن مخصص للشركاء' : 'Partner Scoped View'}
            </Badge>
          }
          title={isAr ? 'ملخصات الأثر، التقارير المدققة، ومقترحات الشراكة' : 'Executive Impact Briefs, Audited Reports & Proposals'}
          subtitle={
            isAr
              ? 'استعرض مؤشرات الأثر الموثقة وتقدم البرامج الممولة وحمّل حزمة التقارير السنوية والمالية، وقدّم مقترحات الشراكة مباشرة لفريق ريفورم.'
              : 'Access verified impact metrics, co-funded programme coverage, downloadable annual & policy packs, and track your partnership proposals.'
          }
          actions={
            <button
              type="button"
              onClick={() => setProposalOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-deep"
            >
              <Handshake className="h-4 w-4" />
              <span>{isAr ? 'تقديم مقترح شراكة' : 'Submit Partnership Proposal'}</span>
            </button>
          }
        />

        {/* Verified Impact Briefs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.slice(0, 4).map((m) => (
            <KpiStatCard
              key={m.id}
              label={isAr ? m.labelAr : m.labelEn}
              value={m.value}
              suffix={m.suffix}
              sublabel={isAr ? m.sourceNoteAr : m.sourceNoteEn}
              accent="olive"
              locale={locale}
            />
          ))}
        </div>

        {/* Co-funded Programs Progress */}
        <section className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft sm:p-6">
          <h2 className="mb-4 text-base font-extrabold text-ink">
            {isAr ? 'البرامج والمشاريع الممولة مع الشركاء' : 'Co-Funded Programmes & Coverage'}
          </h2>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {programs.slice(0, 6).map((prog) => (
              <div
                key={prog.id}
                className="rounded-2xl border border-border-subtle bg-canvas/50 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="amber">{tCategory(prog.pillar)}</Badge>
                  <Badge variant="olive" dot>
                    {tStatus(prog.status)}
                  </Badge>
                </div>
                <h3 className="mt-2 text-sm font-extrabold text-ink">
                  {isAr ? prog.titleAr : prog.titleEn}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-ink-secondary">
                  {isAr ? prog.summaryAr : prog.summaryEn}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
                  <span>{isAr ? prog.locationsAr : prog.locationsEn}</span>
                  <Link
                    to={localizePath(`/programs/${prog.slug}`)}
                    className="inline-flex items-center gap-1 font-bold text-brand-deep hover:underline"
                  >
                    <span>{isAr ? 'ملف البرنامج' : 'Programme Brief'}</span>
                    <ExternalLink className="rtl-flip h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Downloadable Annual & Policy Report Pack */}
        <section className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft sm:p-6">
          <h2 className="mb-4 text-base font-extrabold text-ink">
            {isAr ? 'حزمة التقارير السنوية والمالية وأوراق السياسات (PDF)' : 'Audited Annual & Policy Report Pack (PDF)'}
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {reportPack.slice(0, 6).map((pub) => {
              const safePdf = sanitizeExternalHref(pub.pdfUrl);
              return (
                <div
                  key={pub.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-canvas/60 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-ink">
                      {isAr ? pub.titleAr : pub.titleEn}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      {tCategory(pub.category)} • <bdi dir="ltr">{pub.publishedAt}</bdi>
                    </p>
                  </div>
                  {safePdf && (
                    <a
                      href={safePdf}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => incrementPostDownload(pub.id)}
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-brand-border bg-brand-soft px-3 text-xs font-bold text-brand-text hover:bg-brand-border/50"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>PDF</span>
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Own Submitted Proposals */}
        <section className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft sm:p-6">
          <h2 className="mb-4 text-base font-extrabold text-ink">
            {isAr ? 'مقترحات الشراكة المقدمة من حسابك' : 'Your Submitted Partnership Proposals'}
          </h2>
          {submissions.length === 0 ? (
            <EmptyState
              title={isAr ? 'لم تقدم مقترحات شراكة بعد' : 'No Proposals Submitted Yet'}
              description={
                isAr
                  ? 'اضغط على «تقديم مقترح شراكة» أعلاه للتواصل المباشر مع إدارة البرامج.'
                  : 'Click "Submit Partnership Proposal" above to initiate a formal collaboration inquiry.'
              }
            />
          ) : (
            <div className="space-y-2.5">
              {submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-canvas/50 px-4 py-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tabular-nums text-xs font-extrabold text-brand-text">
                        <bdi dir="ltr">{sub.trackingCode}</bdi>
                      </span>
                      <Badge variant={submissionStatusVariant(sub.status)} dot>
                        {tStatus(sub.status)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm font-bold text-ink">{sub.subject}</p>
                    {sub.reviewerNote && (
                      <p className="mt-1 text-xs text-olive-brand-deep">{sub.reviewerNote}</p>
                    )}
                  </div>
                  <span className="tabular-nums text-xs text-ink-muted">
                    {formatLocaleDate(sub.createdAt, locale)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Submit Partnership Proposal Modal */}
        <Modal
          open={proposalOpen}
          onClose={() => setProposalOpen(false)}
          title={isAr ? 'تقديم مقترح شراكة مؤسسية' : 'Submit Institutional Partnership Proposal'}
          size="md"
          footer={
            <>
              <button
                type="button"
                onClick={() => setProposalOpen(false)}
                className="min-h-[40px] rounded-xl border border-border-strong px-4 text-sm font-semibold"
              >
                {dict.labels.cancel}
              </button>
              <button
                type="button"
                onClick={handleSubmitPartnership}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-bold text-white"
              >
                <Send className="h-4 w-4" />
                <span>{isAr ? 'إرسال المقترح' : 'Submit Proposal'}</span>
              </button>
            </>
          }
        >
          <div className="space-y-3.5">
            <div>
              <label htmlFor="pp-org" className="mb-1 block text-xs font-bold text-ink">
                {dict.auth.organization}
              </label>
              <input
                id="pp-org"
                value={proposalForm.organization}
                onChange={(e) => setProposalForm((p) => ({ ...p, organization: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pp-subj" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'عنوان المقترح *' : 'Proposal Title *'}
              </label>
              <input
                id="pp-subj"
                value={proposalForm.subject}
                onChange={(e) => setProposalForm((p) => ({ ...p, subject: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pp-msg" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'تفاصيل التعاون المقترح *' : 'Collaboration Scope & Details *'}
              </label>
              <textarea
                id="pp-msg"
                rows={4}
                value={proposalForm.message}
                onChange={(e) => setProposalForm((p) => ({ ...p, message: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  // YOUTH & VOLUNTEERS PORTAL
  return (
    <div className="space-y-6">
      <PortalHero
        eyebrow={isAr ? 'بوابة الشباب والمتطوعين والمجتمع' : 'Youth, Volunteers & Community Portal'}
        statusBadge={
          <Badge variant="amber" dot>
            <Sparkles className="h-3 w-3" />
            <span>{isAr ? 'متابعة فورية للطلبات' : 'Live REF-2026 Tracking'}</span>
          </Badge>
        }
        title={isAr ? 'فرص التطوع والزمالة، متابعة طلباتك، ومكتبتك المحفوظة' : 'Fellowships, Tracked Applications & Personal Bookmarks'}
        subtitle={
          isAr
            ? 'تقدّم بنقرة واحدة لفرص التطوع والزمالة الشبابية، وتابع حالة طلباتك المسجلة برمز REF-2026 لحظياً، وارجع إلى الأوراق البحثية التي حفظتها.'
            : 'Apply to open REFORM youth fellowships and volunteering calls, monitor your REF-2026 application status live, and manage bookmarked resources.'
        }
      />

      {/* Open Opportunities */}
      <section className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-ink">
            {isAr ? 'فرص التطوع والزمالة والعمل المفتوحة الآن' : 'Open Fellowships, Volunteering & Calls'}
          </h2>
          <Badge variant="olive">{youthOpportunities.length}</Badge>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {youthOpportunities.map((opp) => (
            <div
              key={opp.id}
              className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-canvas/50 p-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="amber">{tSubmissionType(opp.type)}</Badge>
                  <span className="tabular-nums text-[11px] font-bold text-ink-muted">
                    <bdi dir="ltr">{opp.refCode}</bdi>
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-extrabold text-ink">
                  {isAr ? opp.titleAr : opp.titleEn}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-ink-secondary">
                  {isAr ? opp.summaryAr : opp.summaryEn}
                </p>
                <p className="mt-2 text-[11px] text-ink-muted">
                  {isAr ? opp.locationAr : opp.locationEn} • {isAr ? 'آخر موعد:' : 'Deadline:'}{' '}
                  <bdi dir="ltr">{opp.deadline}</bdi>
                </p>
              </div>
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => setApplyingOpp(opp)}
                  className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-xs font-bold text-white hover:bg-brand-deep"
                >
                  <Briefcase className="h-3.5 w-3.5" />
                  <span>{isAr ? 'تقديم سريع الآن' : '1-Click Apply Now'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* My Live Applications */}
      <section className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-ink">
            {isAr ? 'تتبع طلباتي المسجلة (REF-2026)' : 'My Tracked Applications (REF-2026)'}
          </h2>
          <Link
            to={localizePath('/track')}
            className="text-xs font-bold text-brand-deep hover:underline"
          >
            {isAr ? 'البحث برمز متابعة آخر' : 'Track Any Code'}
          </Link>
        </div>

        {submissions.length === 0 ? (
          <EmptyState
            title={isAr ? 'لا توجد طلبات مقدمة من حسابك بعد' : 'No Applications Yet'}
            description={
              isAr
                ? 'عند تقديمك لأي فرصة أعلاه سيظهر طلبك هنا فوراً مع رمز المتابعة وحالته.'
                : 'Applications you submit appear here immediately with live triage status.'
            }
          />
        ) : (
          <div className="space-y-3">
            {submissions.map((sub) => (
              <div
                key={sub.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-canvas/50 px-4 py-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="tabular-nums text-xs font-extrabold text-brand-text">
                      <bdi dir="ltr">{sub.trackingCode}</bdi>
                    </span>
                    <Badge variant={submissionStatusVariant(sub.status)} dot>
                      {tStatus(sub.status)}
                    </Badge>
                    <Badge variant="neutral">{tSubmissionType(sub.queue)}</Badge>
                  </div>
                  <p className="mt-1 text-sm font-bold text-ink">{sub.subject}</p>
                  {sub.reviewerNote && (
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-olive-brand-deep">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{sub.reviewerNote}</span>
                    </p>
                  )}
                </div>
                <span className="tabular-nums text-xs text-ink-muted">
                  {formatLocaleDate(sub.createdAt, locale)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bookmarked Publications & News */}
      <section className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft sm:p-6">
        <h2 className="mb-4 text-base font-extrabold text-ink">
          {isAr ? 'الإصدارات والأخبار المحفوظة في مكتبتي' : 'Bookmarked Publications & News'}
        </h2>
        {bookmarkedPosts.length === 0 ? (
          <EmptyState
            title={isAr ? 'لا توجد عناصر محفوظة حالياً' : 'No Bookmarks Yet'}
            icon={<Bookmark className="h-5 w-5" />}
            description={
              isAr
                ? 'احفظ أوراق السياسات والأخبار أثناء تصفح الموقع العام للعودة إليها هنا.'
                : 'Bookmark policy briefs and articles on the public site to access them quickly here.'
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {bookmarkedPosts.map((post) => (
              <div
                key={post.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-canvas/60 px-4 py-3"
              >
                <div className="min-w-0">
                  <Link
                    to={localizePath(
                      post.type === 'publication'
                        ? `/publications/${post.slug}`
                        : `/news/${post.slug}`,
                    )}
                    className="block truncate text-xs font-extrabold text-ink hover:text-brand-deep"
                  >
                    {isAr ? post.titleAr : post.titleEn}
                  </Link>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    {tCategory(post.category)} • <bdi dir="ltr">{post.publishedAt}</bdi>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    toggleBookmarkPost(post.id);
                    toast.info(isAr ? 'تمت إزالة العنصر من المحفوظات' : 'Removed from bookmarks');
                  }}
                  className="shrink-0 rounded-lg border border-border-strong px-2.5 py-1 text-[11px] font-bold text-ink-secondary hover:bg-surface-subtle"
                >
                  {isAr ? 'إزالة' : 'Remove'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 1-Click Youth Apply Modal */}
      <Modal
        open={Boolean(applyingOpp)}
        onClose={() => setApplyingOpp(null)}
        title={isAr ? 'التقديم السريع للفرصة' : 'Quick Opportunity Application'}
        subtitle={applyingOpp ? (isAr ? applyingOpp.titleAr : applyingOpp.titleEn) : undefined}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setApplyingOpp(null)}
              className="min-h-[40px] rounded-xl border border-border-strong px-4 text-sm font-semibold"
            >
              {dict.labels.cancel}
            </button>
            <button
              type="button"
              onClick={handleApplyOpportunity}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-bold text-white"
            >
              <Send className="h-4 w-4" />
              <span>{isAr ? 'إرسال الطلب' : 'Submit Application'}</span>
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div>
            <label htmlFor="ya-phone" className="mb-1 block text-xs font-bold text-ink">
              {isAr ? 'رقم الهاتف / واتساب' : 'Phone / WhatsApp'}
            </label>
            <input
              id="ya-phone"
              dir="ltr"
              value={applyForm.phone}
              onChange={(e) => setApplyForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+970 59..."
              className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="ya-note" className="mb-1 block text-xs font-bold text-ink">
              {isAr ? 'رسالة الدافع والخبرة *' : 'Motivation & Background *'}
            </label>
            <textarea
              id="ya-note"
              rows={4}
              value={applyForm.message}
              onChange={(e) => setApplyForm((p) => ({ ...p, message: e.target.value }))}
              className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
