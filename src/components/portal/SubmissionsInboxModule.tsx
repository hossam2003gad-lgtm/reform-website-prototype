import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Inbox,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { formatLocaleDate } from '@/i18n/config';
import { usePlatform } from '@/context/PlatformContext';
import { matchesSmartSearch } from '@/lib/smartSearch';
import type { SubmissionItem, SubmissionQueue, SubmissionStatus } from '@/types/cms';
import {
  Badge,
  ConfirmDialog,
  Drawer,
  EmptyState,
  PortalHero,
  Tabs,
  useToast,
  type TabItem,
} from '@/components/ui';
import {
  downloadTextFile,
  escapeCsvCell,
  submissionStatusVariant,
} from './portalTypes';

const QUEUES: SubmissionQueue[] = ['contact', 'volunteer', 'vacancy', 'tender', 'partnership'];

export function SubmissionsInboxModule() {
  const { locale, dict, tStatus, tSubmissionType } = useI18n();
  const isAr = locale === 'ar';
  const toast = useToast();
  const { submissions, hasCapability, triageSubmission, deleteSubmission } = usePlatform();

  const canTriage = hasCapability('inbox.triage');
  const [queueTab, setQueueTab] = useState<'all' | SubmissionQueue>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | SubmissionStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selected, setSelected] = useState<SubmissionItem | null>(null);
  const [reviewerNote, setReviewerNote] = useState('');
  const [rejectOpen, setRejectOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SubmissionItem | null>(null);

  const unreadByQueue = useMemo(() => {
    const map: Record<string, number> = { all: 0 };
    for (const q of QUEUES) map[q] = 0;
    for (const s of submissions) {
      if (s.status === 'new') {
        map.all += 1;
        map[s.queue] = (map[s.queue] ?? 0) + 1;
      }
    }
    return map;
  }, [submissions]);

  const tabItems: TabItem<'all' | SubmissionQueue>[] = [
    {
      id: 'all',
      label: dict.labels.all,
      badge: unreadByQueue.all > 0 ? unreadByQueue.all : submissions.length,
    },
    ...QUEUES.map((q) => ({
      id: q,
      label: tSubmissionType(q),
      badge: unreadByQueue[q] > 0 ? unreadByQueue[q] : undefined,
    })),
  ];

  const filtered = useMemo(() => {
    return submissions.filter((item) => {
      if (queueTab !== 'all' && item.queue !== queueTab) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      return matchesSmartSearch(
        searchQuery,
        item.trackingCode,
        item.name,
        item.email,
        item.organization,
        item.subject,
        item.message,
      );
    });
  }, [submissions, queueTab, statusFilter, searchQuery]);

  const openInspect = (item: SubmissionItem) => {
    setSelected(item);
    setReviewerNote(item.reviewerNote ?? '');
  };

  const applyTriage = (nextStatus: SubmissionStatus, reason?: string) => {
    if (!selected) return;
    const res = triageSubmission(selected.id, {
      status: nextStatus,
      reviewerNote: reviewerNote.trim() || undefined,
      rejectionReason: reason,
    });
    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
      return;
    }
    if (res.data) setSelected(res.data);
    toast.success(
      isAr ? `تم تحديث حالة الطلب إلى: ${tStatus(nextStatus)}` : `Submission marked as ${tStatus(nextStatus)}`,
    );
  };

  const handleExportCsv = () => {
    const headers = [
      'Tracking Code',
      'Queue',
      'Status',
      'Name',
      'Email',
      'Organization',
      'Subject',
      'Created At',
      'Reviewer Note',
    ];
    const rows = filtered.map((s) =>
      [
        s.trackingCode,
        s.queue,
        s.status,
        s.name,
        s.email,
        s.organization ?? '',
        s.subject,
        s.createdAt,
        s.reviewerNote ?? '',
      ]
        .map(escapeCsvCell)
        .join(','),
    );
    const csv = `\uFEFF${[headers.join(','), ...rows].join('\n')}`;
    downloadTextFile(
      `reform-submissions-${queueTab}-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv;charset=utf-8;',
    );
    toast.success(
      isAr ? `تم تصدير ${filtered.length} طلباً بصيغة CSV` : `Exported ${filtered.length} submissions to CSV`,
    );
  };

  return (
    <div className="space-y-6">
      <PortalHero
        eyebrow={isAr ? 'مكتب الفرز والمتابعة الموحد' : 'Unified 5-Queue Triage Desk'}
        title={isAr ? 'صندوق الطلبات والمشتريات والشراكات' : '5-Queue Submissions & Procurement Inbox'}
        subtitle={
          isAr
            ? 'جميع النماذج المرسلة من الموقع العام تصل هنا فوراً مع رمز متابعة فريد (REF-2026-XXXX) لتسهيل المراجعة والتوثيق.'
            : 'Every public form submission lands here live with a unique REF-2026-XXXX tracking code for transparent triage and CSV reporting.'
        }
        actions={
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-border-strong bg-surface px-4 text-sm font-bold text-ink hover:bg-surface-subtle disabled:opacity-45"
          >
            <Download className="h-4 w-4 text-brand-deep" aria-hidden="true" />
            <span>{isAr ? 'تصدير CSV' : 'Export CSV'}</span>
          </button>
        }
      />

      <Tabs items={tabItems} value={queueTab} onChange={setQueueTab} />

      {/* Search & Status Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border-subtle bg-surface p-4 shadow-soft sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label={dict.nav.search}
            placeholder={
              isAr
                ? 'ابحث برمز المتابعة (REF-2026-...) أو الاسم أو البريد أو الموضوع...'
                : 'Search by tracking code, sender, organization, or subject...'
            }
            className="w-full rounded-xl border border-border-strong bg-canvas/50 py-2 pe-3 ps-9 text-sm text-ink"
          />
        </div>
        <select
          aria-label={dict.labels.status}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | SubmissionStatus)}
          className="rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs font-bold text-ink"
        >
          <option value="all">{dict.labels.all}</option>
          <option value="new">{tStatus('new')}</option>
          <option value="in_review">{tStatus('in_review')}</option>
          <option value="approved">{tStatus('approved')}</option>
          <option value="rejected">{tStatus('rejected')}</option>
        </select>
      </div>

      {/* Responsive Stacked Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title={isAr ? 'لا توجد طلبات مطابقة حالياً' : 'No Matching Submissions'}
          icon={<Inbox className="h-5 w-5" />}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-soft">
          <div className="table-scroll overflow-x-auto">
            <table className="shat-table-stacked w-full text-start text-sm">
              <thead className="border-b border-border-subtle bg-canvas/80 text-xs font-bold text-ink-muted">
                <tr>
                  <th className="px-4 py-3 text-start">{dict.labels.trackingCode}</th>
                  <th className="px-4 py-3 text-start">{isAr ? 'الطابور' : 'Queue'}</th>
                  <th className="px-4 py-3 text-start">{isAr ? 'المرسل' : 'Sender'}</th>
                  <th className="px-4 py-3 text-start">{isAr ? 'الموضوع' : 'Subject'}</th>
                  <th className="px-4 py-3 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                  <th className="px-4 py-3 text-start">{dict.labels.status}</th>
                  <th className="px-4 py-3 text-end">{dict.labels.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filtered.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-canvas/50">
                    <td
                      data-label={dict.labels.trackingCode}
                      className="tabular-nums px-4 py-3 text-xs font-extrabold text-brand-text"
                    >
                      <bdi dir="ltr">{item.trackingCode}</bdi>
                    </td>
                    <td data-label={isAr ? 'الطابور' : 'Queue'} className="px-4 py-3">
                      <Badge variant="neutral">{tSubmissionType(item.queue)}</Badge>
                    </td>
                    <td data-label={isAr ? 'المرسل' : 'Sender'} className="px-4 py-3">
                      <div className="text-xs font-bold text-ink">{item.name}</div>
                      <div className="text-[11px] text-ink-muted">
                        <bdi dir="ltr">{item.email}</bdi>
                      </div>
                    </td>
                    <td
                      data-label={isAr ? 'الموضوع' : 'Subject'}
                      className="max-w-xs truncate px-4 py-3 text-xs font-semibold text-ink-secondary"
                    >
                      {item.subject}
                    </td>
                    <td
                      data-label={isAr ? 'التاريخ' : 'Date'}
                      className="tabular-nums px-4 py-3 text-xs text-ink-muted"
                    >
                      {formatLocaleDate(item.createdAt, locale)}
                    </td>
                    <td data-label={dict.labels.status} className="px-4 py-3">
                      <Badge variant={submissionStatusVariant(item.status)} dot>
                        {tStatus(item.status)}
                      </Badge>
                    </td>
                    <td data-label={dict.labels.actions} className="px-4 py-3 text-end">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openInspect(item)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-brand-border bg-brand-soft px-2.5 text-xs font-bold text-brand-text hover:bg-brand-border/50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>{isAr ? 'عرض' : 'Inspect'}</span>
                        </button>
                        {canTriage && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            aria-label={dict.labels.delete}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Slide-Over Detail Drawer */}
      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        side="end"
        title={selected ? `${selected.trackingCode} — ${tSubmissionType(selected.queue)}` : undefined}
        widthClassName="w-[min(480px,calc(100vw-1rem))]"
      >
        {selected && (
          <div className="space-y-5 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={submissionStatusVariant(selected.status)} size="md" dot>
                {tStatus(selected.status)}
              </Badge>
              <Badge variant="neutral" size="md">
                <bdi dir="ltr">{selected.trackingCode}</bdi>
              </Badge>
              <span className="tabular-nums text-xs text-ink-muted">
                {formatLocaleDate(selected.createdAt, locale)}
              </span>
            </div>

            <div className="space-y-2 rounded-2xl border border-border-subtle bg-canvas/70 p-4 text-xs">
              <p className="font-extrabold text-ink">{selected.name}</p>
              <p className="text-ink-secondary">
                <bdi dir="ltr">{selected.email}</bdi>
                {selected.phone && (
                  <>
                    {' • '}
                    <bdi dir="ltr">{selected.phone}</bdi>
                  </>
                )}
              </p>
              {selected.organization && (
                <p className="font-semibold text-ink-secondary">{selected.organization}</p>
              )}
            </div>

            <div>
              <h3 className="text-xs font-extrabold uppercase text-ink-muted">
                {isAr ? 'الموضوع والرسالة' : 'Subject & Message'}
              </h3>
              <p className="mt-1.5 text-sm font-bold text-ink">{selected.subject}</p>
              <p className="mt-2 whitespace-pre-line rounded-xl border border-border-subtle bg-surface p-3.5 text-sm leading-relaxed text-ink-secondary">
                {selected.message}
              </p>
            </div>

            {selected.rejectionReason && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <strong>{isAr ? 'سبب الرفض المسجل:' : 'Recorded Rejection Reason:'}</strong>{' '}
                {selected.rejectionReason}
              </div>
            )}

            {canTriage && (
              <div className="space-y-3 border-t border-border-subtle pt-4">
                <div>
                  <label
                    htmlFor="inbox-reviewer-note"
                    className="mb-1 block text-xs font-bold text-ink"
                  >
                    {isAr ? 'ملاحظات المراجع الداخلي' : 'Internal Reviewer Notes'}
                  </label>
                  <textarea
                    id="inbox-reviewer-note"
                    rows={3}
                    value={reviewerNote}
                    onChange={(e) => setReviewerNote(e.target.value)}
                    placeholder={
                      isAr
                        ? 'أضف ملاحظة متابعة تظهر أيضاً في صفحة تتبع الطلب...'
                        : 'Add triage notes (also surfaced on the application tracker)...'
                    }
                    className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => applyTriage('in_review')}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 text-xs font-bold text-blue-800 hover:bg-blue-100"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span>{tStatus('in_review')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTriage('approved')}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-olive-brand px-4 text-xs font-bold text-white hover:bg-olive-brand-deep"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{isAr ? 'اعتماد الطلب' : 'Approve'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRejectOpen(true)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 text-xs font-bold text-red-800 hover:bg-red-100"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>{isAr ? 'رفض مع سبب' : 'Reject'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Reject Submission ConfirmDialog with mandatory reason */}
      <ConfirmDialog
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        onConfirm={(reason) => {
          setRejectOpen(false);
          applyTriage('rejected', reason);
        }}
        variant="danger"
        requireReason
        title={isAr ? 'تأكيد رفض الطلب' : 'Reject Submission'}
        description={
          isAr
            ? 'يرجى توضيح سبب الرفض ليُوثّق في سجل التدقيق وتحديث حالة المتابعة.'
            : 'Please state a clear rejection reason for institutional accountability and audit logging.'
        }
        reasonLabel={dict.labels.reasonLabel}
        reasonPlaceholder={dict.labels.reasonPlaceholder}
        confirmLabel={isAr ? 'تأكيد الرفض' : 'Confirm Rejection'}
        cancelLabel={dict.labels.cancel}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = deleteSubmission(deleteTarget.id);
          if (selected?.id === deleteTarget.id) setSelected(null);
          setDeleteTarget(null);
          if (res.ok) toast.success(isAr ? 'تم حذف الطلب' : 'Submission deleted');
        }}
        variant="danger"
        title={isAr ? 'حذف الطلب نهائياً؟' : 'Delete Submission?'}
        description={deleteTarget?.trackingCode}
        confirmLabel={dict.labels.delete}
        cancelLabel={dict.labels.cancel}
      />
    </div>
  );
}
