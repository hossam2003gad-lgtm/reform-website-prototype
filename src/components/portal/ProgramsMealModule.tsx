import { useState } from 'react';
import {
  Briefcase,
  Check,
  Handshake,
  Layers,
  Pencil,
  Plus,
  Star,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { usePlatform } from '@/context/PlatformContext';
import type {
  ImpactMetric,
  OpportunityItem,
  OpportunityStatus,
  OpportunityType,
  PartnerCategory,
  PartnerItem,
  ProgramItem,
  ProgramPillar,
  ProgramStatus,
} from '@/types/cms';
import {
  Badge,
  ConfirmDialog,
  Modal,
  PortalHero,
  Tabs,
  useToast,
  type TabItem,
} from '@/components/ui';

type MealTab = 'programs' | 'metrics' | 'opportunities' | 'partners';

export function ProgramsMealModule() {
  const { locale, dict, tCategory, tStatus } = useI18n();
  const isAr = locale === 'ar';
  const toast = useToast();
  const {
    programs,
    metrics,
    opportunities,
    partners,
    hasCapability,
    createProgram,
    updateProgram,
    deleteProgram,
    updateMetric,
    createOpportunity,
    updateOpportunity,
    deleteOpportunity,
    createPartner,
    updatePartner,
    deletePartner,
  } = usePlatform();

  const canPrograms = hasCapability('programs.manage');
  const canMetrics = hasCapability('metrics.manage');
  const canOpps = hasCapability('opportunities.manage');

  const [tab, setTab] = useState<MealTab>('programs');

  // Inline metric draft map
  const [metricDrafts, setMetricDrafts] = useState<
    Record<string, { value: string; suffix: string; labelAr: string; labelEn: string }>
  >({});

  // Program modal
  const [progModal, setProgModal] = useState(false);
  const [editingProgId, setEditingProgId] = useState<string | null>(null);
  const [progForm, setProgForm] = useState({
    slug: '',
    pillar: 'diversity_cohesion' as ProgramPillar,
    titleAr: '',
    titleEn: '',
    summaryAr: '',
    summaryEn: '',
    bodyAr: '',
    bodyEn: '',
    locationsAr: 'الضفة الغربية وقطاع غزة',
    locationsEn: 'West Bank & Gaza Strip',
    status: 'active' as ProgramStatus,
    beneficiariesCount: '500',
    featured: true,
  });

  // Opportunity modal
  const [oppModal, setOppModal] = useState(false);
  const [editingOppId, setEditingOppId] = useState<string | null>(null);
  const [oppForm, setOppForm] = useState({
    type: 'tender' as OpportunityType,
    refCode: 'REF-2026-RFQ-01',
    titleAr: '',
    titleEn: '',
    summaryAr: '',
    summaryEn: '',
    locationAr: 'رام الله / فلسطين',
    locationEn: 'Ramallah, Palestine',
    deadline: '2026-12-30',
    status: 'open' as OpportunityStatus,
    contactEmail: 'info@reform.ps',
  });

  // Partner modal
  const [partnerModal, setPartnerModal] = useState(false);
  const [editingPartnerId, setEditingPartnerId] = useState<string | null>(null);
  const [partnerForm, setPartnerForm] = useState({
    nameAr: '',
    nameEn: '',
    category: 'international_donor' as PartnerCategory,
    countryOrType: 'International',
    focusAr: '',
    focusEn: '',
    websiteUrl: '',
  });

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'program' | 'opportunity' | 'partner';
    id: string;
    label: string;
  } | null>(null);

  const tabItems: TabItem<MealTab>[] = [
    {
      id: 'programs',
      label: isAr ? 'البرامج والمشاريع' : 'Programs & Projects',
      icon: <Layers className="h-3.5 w-3.5" />,
      badge: programs.length,
    },
    {
      id: 'metrics',
      label: isAr ? 'عدادات الأثر الحية' : 'Live Impact Counters',
      icon: <TrendingUp className="h-3.5 w-3.5" />,
      badge: metrics.length,
    },
    {
      id: 'opportunities',
      label: isAr ? 'العطاءات والفرص' : 'Opportunities & RFQs',
      icon: <Briefcase className="h-3.5 w-3.5" />,
      badge: opportunities.filter((o) => o.status === 'open').length,
    },
    {
      id: 'partners',
      label: isAr ? 'الشركاء والمانحون' : 'Partners & Donors',
      icon: <Handshake className="h-3.5 w-3.5" />,
      badge: partners.length,
    },
  ];

  const getMetricDraft = (m: ImpactMetric) =>
    metricDrafts[m.id] ?? {
      value: String(m.value),
      suffix: m.suffix,
      labelAr: m.labelAr,
      labelEn: m.labelEn,
    };

  const saveMetricRow = (m: ImpactMetric) => {
    const draft = getMetricDraft(m);
    const num = Number(draft.value);
    if (!Number.isFinite(num) || num < 0) {
      toast.warning(isAr ? 'أدخل رقماً صحيحاً للمؤشر' : 'Enter a valid numeric value');
      return;
    }
    const res = updateMetric(m.id, {
      value: num,
      suffix: draft.suffix,
      labelAr: draft.labelAr.trim() || m.labelAr,
      labelEn: draft.labelEn.trim() || m.labelEn,
    });
    if (res.ok) {
      toast.success(
        isAr
          ? 'تم تحديث عداد الأثر — ينعكس فوراً على الصفحة الرئيسية'
          : 'Impact counter updated live on public homepage',
      );
    } else {
      toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
    }
  };

  const openEditProgram = (p: ProgramItem) => {
    setEditingProgId(p.id);
    setProgForm({
      slug: p.slug,
      pillar: p.pillar,
      titleAr: p.titleAr,
      titleEn: p.titleEn,
      summaryAr: p.summaryAr,
      summaryEn: p.summaryEn,
      bodyAr: p.bodyAr,
      bodyEn: p.bodyEn,
      locationsAr: p.locationsAr,
      locationsEn: p.locationsEn,
      status: p.status,
      beneficiariesCount: String(p.beneficiariesCount),
      featured: p.featured,
    });
    setProgModal(true);
  };

  const handleSaveProgram = () => {
    if (!progForm.titleAr.trim() || !progForm.titleEn.trim()) {
      toast.warning(isAr ? 'أدخل اسم البرنامج باللغتين' : 'Enter programme title in AR & EN');
      return;
    }
    const payload = {
      slug:
        progForm.slug.trim() ||
        progForm.titleEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      pillar: progForm.pillar,
      titleAr: progForm.titleAr.trim(),
      titleEn: progForm.titleEn.trim(),
      summaryAr: progForm.summaryAr.trim(),
      summaryEn: progForm.summaryEn.trim(),
      bodyAr: progForm.bodyAr.trim() || progForm.summaryAr.trim(),
      bodyEn: progForm.bodyEn.trim() || progForm.summaryEn.trim(),
      objectivesAr: [],
      objectivesEn: [],
      targetGroupsAr: ['الشباب والنساء والمجتمعات المحلية'],
      targetGroupsEn: ['Youth, women, and local communities'],
      locationsAr: progForm.locationsAr.trim(),
      locationsEn: progForm.locationsEn.trim(),
      status: progForm.status,
      beneficiariesCount: Number.parseInt(progForm.beneficiariesCount, 10) || 0,
      partnerNames: [],
      featured: progForm.featured,
    };

    const res = editingProgId
      ? updateProgram(editingProgId, payload)
      : createProgram(payload);
    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
      return;
    }
    toast.success(isAr ? 'تم حفظ بيانات البرنامج' : 'Programme saved live');
    setProgModal(false);
    setEditingProgId(null);
  };

  const openEditOpportunity = (o: OpportunityItem) => {
    setEditingOppId(o.id);
    setOppForm({
      type: o.type,
      refCode: o.refCode,
      titleAr: o.titleAr,
      titleEn: o.titleEn,
      summaryAr: o.summaryAr,
      summaryEn: o.summaryEn,
      locationAr: o.locationAr,
      locationEn: o.locationEn,
      deadline: o.deadline,
      status: o.status,
      contactEmail: o.contactEmail,
    });
    setOppModal(true);
  };

  const handleSaveOpportunity = () => {
    if (!oppForm.titleAr.trim() || !oppForm.titleEn.trim()) {
      toast.warning(isAr ? 'أدخل عنوان الفرصة باللغتين' : 'Enter title in AR & EN');
      return;
    }
    const payload = {
      slug: oppForm.titleEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      type: oppForm.type,
      refCode: oppForm.refCode.trim() || `REF-2026-${Date.now().toString().slice(-3)}`,
      titleAr: oppForm.titleAr.trim(),
      titleEn: oppForm.titleEn.trim(),
      summaryAr: oppForm.summaryAr.trim(),
      summaryEn: oppForm.summaryEn.trim(),
      requirementsAr: [],
      requirementsEn: [],
      locationAr: oppForm.locationAr.trim(),
      locationEn: oppForm.locationEn.trim(),
      deadline: oppForm.deadline,
      status: oppForm.status,
      contactEmail: oppForm.contactEmail.trim() || 'info@reform.ps',
    };
    const res = editingOppId
      ? updateOpportunity(editingOppId, payload)
      : createOpportunity(payload);
    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
      return;
    }
    toast.success(isAr ? 'تم حفظ الفرصة بنجاح' : 'Opportunity saved');
    setOppModal(false);
    setEditingOppId(null);
  };

  const openEditPartner = (pt: PartnerItem) => {
    setEditingPartnerId(pt.id);
    setPartnerForm({
      nameAr: pt.nameAr,
      nameEn: pt.nameEn,
      category: pt.category,
      countryOrType: pt.countryOrType,
      focusAr: pt.focusAr,
      focusEn: pt.focusEn,
      websiteUrl: pt.websiteUrl ?? '',
    });
    setPartnerModal(true);
  };

  const handleSavePartner = () => {
    if (!partnerForm.nameAr.trim() || !partnerForm.nameEn.trim()) {
      toast.warning(isAr ? 'أدخل اسم الشريك باللغتين' : 'Enter partner name in AR & EN');
      return;
    }
    const payload = {
      nameAr: partnerForm.nameAr.trim(),
      nameEn: partnerForm.nameEn.trim(),
      category: partnerForm.category,
      countryOrType: partnerForm.countryOrType.trim() || 'International',
      focusAr: partnerForm.focusAr.trim(),
      focusEn: partnerForm.focusEn.trim(),
      websiteUrl: partnerForm.websiteUrl.trim() || undefined,
    };
    const res = editingPartnerId
      ? updatePartner(editingPartnerId, payload)
      : createPartner(payload);
    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
      return;
    }
    toast.success(isAr ? 'تم حفظ بيانات الشريك' : 'Partner saved');
    setPartnerModal(false);
    setEditingPartnerId(null);
  };

  return (
    <div className="space-y-6">
      <PortalHero
        eyebrow={isAr ? 'وحدة البرامج والمتابعة والتقييم (MEAL)' : 'Programs & MEAL Hub'}
        title={isAr ? 'البرامج، عدادات الأثر، الفرص، والشركاء' : 'Programs, Impact Counters, Calls & Partners'}
        subtitle={
          isAr
            ? 'حدّث مؤشرات الأثر لتنعكس فوراً في العدادات المتحركة على الصفحة الرئيسية، وأدر البرامج والعطاءات ودليل المانحين.'
            : 'Edit live impact counters for immediate public homepage updates, and manage programmes, tenders, vacancies, and donors.'
        }
      />

      <Tabs items={tabItems} value={tab} onChange={setTab} />

      {/* Tab 1: Programs & Projects */}
      {tab === 'programs' && (
        <section className="space-y-4">
          {canPrograms && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setEditingProgId(null);
                  setProgForm({
                    slug: '',
                    pillar: 'diversity_cohesion',
                    titleAr: '',
                    titleEn: '',
                    summaryAr: '',
                    summaryEn: '',
                    bodyAr: '',
                    bodyEn: '',
                    locationsAr: 'الضفة الغربية وقطاع غزة',
                    locationsEn: 'West Bank & Gaza Strip',
                    status: 'active',
                    beneficiariesCount: '500',
                    featured: true,
                  });
                  setProgModal(true);
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-bold text-white hover:bg-brand-deep"
              >
                <Plus className="h-4 w-4" />
                <span>{isAr ? 'إضافة برنامج / مشروع' : 'Add Programme / Project'}</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {programs.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface p-4 shadow-soft"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="amber">{tCategory(p.pillar)}</Badge>
                    <Badge variant={p.status === 'active' ? 'olive' : 'neutral'}>
                      {tStatus(p.status)}
                    </Badge>
                    {p.featured && <Badge variant="charcoal">{dict.labels.featured}</Badge>}
                  </div>
                  <h3 className="mt-2 text-sm font-extrabold text-ink">
                    {isAr ? p.titleAr : p.titleEn}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-ink-secondary">
                    {isAr ? p.summaryAr : p.summaryEn}
                  </p>
                  <p className="tabular-nums mt-2 text-[11px] font-semibold text-ink-muted">
                    {isAr ? 'المستفيدون:' : 'Beneficiaries:'} {p.beneficiariesCount.toLocaleString()} •{' '}
                    {isAr ? p.locationsAr : p.locationsEn}
                  </p>
                </div>

                {canPrograms && (
                  <div className="mt-3 flex items-center gap-2 border-t border-border-subtle pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        const res = updateProgram(p.id, { featured: !p.featured });
                        if (res.ok) toast.info(isAr ? 'تم تحديث التمييز' : 'Featured toggled');
                      }}
                      className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-bold ${
                        p.featured
                          ? 'border-brand-border bg-brand-soft text-brand-text'
                          : 'border-border-subtle text-ink-muted'
                      }`}
                    >
                      <Star className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditProgram(p)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-border-subtle px-2.5 text-xs font-bold text-ink hover:bg-surface-subtle"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>{dict.labels.edit}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          kind: 'program',
                          id: p.id,
                          label: isAr ? p.titleAr : p.titleEn,
                        })
                      }
                      className="ms-auto inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                      aria-label={dict.labels.delete}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tab 2: Live Impact Counters */}
      {tab === 'metrics' && (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {metrics.map((m) => {
            const draft = getMetricDraft(m);
            return (
              <div
                key={m.id}
                className="space-y-3 rounded-2xl border border-border-subtle bg-surface p-4 shadow-soft"
              >
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="col-span-2">
                    <label
                      htmlFor={`met-val-${m.id}`}
                      className="mb-1 block text-[11px] font-bold text-ink"
                    >
                      {isAr ? 'القيمة الرقمية' : 'Numeric Value'}
                    </label>
                    <input
                      id={`met-val-${m.id}`}
                      type="number"
                      disabled={!canMetrics}
                      value={draft.value}
                      onChange={(e) =>
                        setMetricDrafts((p) => ({
                          ...p,
                          [m.id]: { ...draft, value: e.target.value },
                        }))
                      }
                      className="tabular-nums w-full rounded-xl border border-border-strong px-3 py-2 text-base font-extrabold text-ink"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`met-suf-${m.id}`}
                      className="mb-1 block text-[11px] font-bold text-ink"
                    >
                      {isAr ? 'اللاحقة' : 'Suffix'}
                    </label>
                    <input
                      id={`met-suf-${m.id}`}
                      dir="ltr"
                      disabled={!canMetrics}
                      value={draft.suffix}
                      onChange={(e) =>
                        setMetricDrafts((p) => ({
                          ...p,
                          [m.id]: { ...draft, suffix: e.target.value },
                        }))
                      }
                      className="w-full rounded-xl border border-border-strong px-3 py-2 text-base font-bold text-ink"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`met-lar-${m.id}`}
                      className="mb-1 block text-[11px] font-semibold text-ink-muted"
                    >
                      {isAr ? 'التسمية (عربي)' : 'Label (AR)'}
                    </label>
                    <input
                      id={`met-lar-${m.id}`}
                      dir="rtl"
                      disabled={!canMetrics}
                      value={draft.labelAr}
                      onChange={(e) =>
                        setMetricDrafts((p) => ({
                          ...p,
                          [m.id]: { ...draft, labelAr: e.target.value },
                        }))
                      }
                      className="w-full rounded-xl border border-border-subtle bg-canvas/50 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`met-len-${m.id}`}
                      className="mb-1 block text-[11px] font-semibold text-ink-muted"
                    >
                      {isAr ? 'التسمية (إنجليزي)' : 'Label (EN)'}
                    </label>
                    <input
                      id={`met-len-${m.id}`}
                      dir="ltr"
                      disabled={!canMetrics}
                      value={draft.labelEn}
                      onChange={(e) =>
                        setMetricDrafts((p) => ({
                          ...p,
                          [m.id]: { ...draft, labelEn: e.target.value },
                        }))
                      }
                      className="w-full rounded-xl border border-border-subtle bg-canvas/50 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="truncate text-[11px] text-ink-muted">
                    {isAr ? m.sourceNoteAr : m.sourceNoteEn}
                  </span>
                  {canMetrics && (
                    <button
                      type="button"
                      onClick={() => saveMetricRow(m)}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-brand px-3 text-xs font-bold text-white hover:bg-brand-deep"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{dict.labels.save}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Tab 3: Opportunities */}
      {tab === 'opportunities' && (
        <section className="space-y-4">
          {canOpps && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setEditingOppId(null);
                  setOppForm({
                    type: 'tender',
                    refCode: `REF-2026-RFQ-${opportunities.length + 1}`,
                    titleAr: '',
                    titleEn: '',
                    summaryAr: '',
                    summaryEn: '',
                    locationAr: 'رام الله / فلسطين',
                    locationEn: 'Ramallah, Palestine',
                    deadline: '2026-12-30',
                    status: 'open',
                    contactEmail: 'info@reform.ps',
                  });
                  setOppModal(true);
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-bold text-white hover:bg-brand-deep"
              >
                <Plus className="h-4 w-4" />
                <span>{isAr ? 'إضافة عطاء / وظيفة / تطوع' : 'Add Opportunity'}</span>
              </button>
            </div>
          )}

          <div className="space-y-3">
            {opportunities.map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface p-4 shadow-soft"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={o.status === 'open' ? 'olive' : 'neutral'} dot>
                      {tStatus(o.status)}
                    </Badge>
                    <Badge variant="amber">{o.type.toUpperCase()}</Badge>
                    <span className="tabular-nums text-xs font-bold text-ink-muted">
                      <bdi dir="ltr">{o.refCode}</bdi>
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-extrabold text-ink">
                    {isAr ? o.titleAr : o.titleEn}
                  </h3>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {isAr ? o.locationAr : o.locationEn} • {isAr ? 'آخر موعد:' : 'Deadline:'}{' '}
                    <bdi dir="ltr">{o.deadline}</bdi>
                  </p>
                </div>

                {canOpps && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const nextStatus: OpportunityStatus =
                          o.status === 'open' ? 'closed' : 'open';
                        const res = updateOpportunity(o.id, { status: nextStatus });
                        if (res.ok) {
                          toast.info(
                            nextStatus === 'open'
                              ? isAr
                                ? 'تم فتح التقديم للفرصة'
                                : 'Opportunity reopened'
                              : isAr
                                ? 'تم إغلاق الفرصة'
                                : 'Opportunity closed',
                          );
                        }
                      }}
                      className="rounded-lg border border-border-strong px-2.5 py-1.5 text-xs font-bold text-ink hover:bg-surface-subtle"
                    >
                      {o.status === 'open'
                        ? isAr
                          ? 'إغلاق'
                          : 'Close'
                        : isAr
                          ? 'إعادة فتح'
                          : 'Reopen'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditOpportunity(o)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle text-ink hover:bg-surface-subtle"
                      aria-label={dict.labels.edit}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          kind: 'opportunity',
                          id: o.id,
                          label: isAr ? o.titleAr : o.titleEn,
                        })
                      }
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                      aria-label={dict.labels.delete}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tab 4: Partners & Donors */}
      {tab === 'partners' && (
        <section className="space-y-4">
          {canPrograms && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setEditingPartnerId(null);
                  setPartnerForm({
                    nameAr: '',
                    nameEn: '',
                    category: 'international_donor',
                    countryOrType: 'International',
                    focusAr: '',
                    focusEn: '',
                    websiteUrl: '',
                  });
                  setPartnerModal(true);
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-bold text-white hover:bg-brand-deep"
              >
                <Plus className="h-4 w-4" />
                <span>{isAr ? 'إضافة شريك / مانح' : 'Add Partner / Donor'}</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {partners.map((pt) => (
              <div
                key={pt.id}
                className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface p-4 shadow-soft"
              >
                <div>
                  <Badge variant="neutral">{tCategory(pt.category)}</Badge>
                  <h3 className="mt-2 text-sm font-extrabold text-ink">
                    {isAr ? pt.nameAr : pt.nameEn}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-ink-muted">
                    {isAr ? pt.focusAr : pt.focusEn}
                  </p>
                </div>
                {canPrograms && (
                  <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-border-subtle pt-2.5">
                    <button
                      type="button"
                      onClick={() => openEditPartner(pt)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle hover:bg-surface-subtle"
                      aria-label={dict.labels.edit}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          kind: 'partner',
                          id: pt.id,
                          label: isAr ? pt.nameAr : pt.nameEn,
                        })
                      }
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                      aria-label={dict.labels.delete}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Program Modal */}
      <Modal
        open={progModal}
        onClose={() => setProgModal(false)}
        title={editingProgId ? (isAr ? 'تعديل البرنامج' : 'Edit Programme') : isAr ? 'إضافة برنامج جديد' : 'Add Programme'}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setProgModal(false)}
              className="min-h-[40px] rounded-xl border border-border-strong px-4 text-sm font-semibold"
            >
              {dict.labels.cancel}
            </button>
            <button
              type="button"
              onClick={handleSaveProgram}
              className="min-h-[40px] rounded-xl bg-brand px-4 text-sm font-bold text-white"
            >
              {dict.labels.save}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pr-t-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'اسم البرنامج (عربي) *' : 'Title (AR) *'}
              </label>
              <input
                id="pr-t-ar"
                dir="rtl"
                value={progForm.titleAr}
                onChange={(e) => setProgForm((p) => ({ ...p, titleAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pr-t-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'اسم البرنامج (إنجليزي) *' : 'Title (EN) *'}
              </label>
              <input
                id="pr-t-en"
                dir="ltr"
                value={progForm.titleEn}
                onChange={(e) => setProgForm((p) => ({ ...p, titleEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pr-s-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'ملخص (عربي)' : 'Summary (AR)'}
              </label>
              <textarea
                id="pr-s-ar"
                dir="rtl"
                rows={2}
                value={progForm.summaryAr}
                onChange={(e) => setProgForm((p) => ({ ...p, summaryAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pr-s-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'ملخص (إنجليزي)' : 'Summary (EN)'}
              </label>
              <textarea
                id="pr-s-en"
                dir="ltr"
                rows={2}
                value={progForm.summaryEn}
                onChange={(e) => setProgForm((p) => ({ ...p, summaryEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="pr-pillar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'المحور' : 'Pillar'}
              </label>
              <select
                id="pr-pillar"
                value={progForm.pillar}
                onChange={(e) => setProgForm((p) => ({ ...p, pillar: e.target.value as ProgramPillar }))}
                className="w-full rounded-xl border border-border-strong bg-surface px-2.5 py-2 text-xs"
              >
                <option value="diversity_cohesion">{tCategory('diversity_cohesion')}</option>
                <option value="governance_policy">{tCategory('governance_policy')}</option>
                <option value="youth_innovation">{tCategory('youth_innovation')}</option>
                <option value="gender_justice">{tCategory('gender_justice')}</option>
              </select>
            </div>
            <div>
              <label htmlFor="pr-status" className="mb-1 block text-xs font-bold text-ink">
                {dict.labels.status}
              </label>
              <select
                id="pr-status"
                value={progForm.status}
                onChange={(e) => setProgForm((p) => ({ ...p, status: e.target.value as ProgramStatus }))}
                className="w-full rounded-xl border border-border-strong bg-surface px-2.5 py-2 text-xs"
              >
                <option value="active">{tStatus('active')}</option>
                <option value="ongoing">{isAr ? 'جارٍ' : 'Ongoing'}</option>
                <option value="completed">{tStatus('completed')}</option>
              </select>
            </div>
            <div>
              <label htmlFor="pr-ben" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'عدد المستفيدين' : 'Beneficiaries'}
              </label>
              <input
                id="pr-ben"
                type="number"
                min={0}
                value={progForm.beneficiariesCount}
                onChange={(e) => setProgForm((p) => ({ ...p, beneficiariesCount: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>
      </Modal>

      {/* Opportunity Modal */}
      <Modal
        open={oppModal}
        onClose={() => setOppModal(false)}
        title={editingOppId ? (isAr ? 'تعديل الفرصة' : 'Edit Opportunity') : isAr ? 'إضافة فرصة جديدة' : 'Add Opportunity'}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setOppModal(false)}
              className="min-h-[40px] rounded-xl border border-border-strong px-4 text-sm font-semibold"
            >
              {dict.labels.cancel}
            </button>
            <button
              type="button"
              onClick={handleSaveOpportunity}
              className="min-h-[40px] rounded-xl bg-brand px-4 text-sm font-bold text-white"
            >
              {dict.labels.save}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="op-type" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'النوع' : 'Type'}
              </label>
              <select
                id="op-type"
                value={oppForm.type}
                onChange={(e) => setOppForm((p) => ({ ...p, type: e.target.value as OpportunityType }))}
                className="w-full rounded-xl border border-border-strong bg-surface px-2.5 py-2 text-xs"
              >
                <option value="tender">{isAr ? 'عطاء / RFQ' : 'Tender / RFQ'}</option>
                <option value="vacancy">{isAr ? 'وظيفة شاغرة' : 'Vacancy'}</option>
                <option value="volunteer">{isAr ? 'تطوع / زمالة' : 'Volunteering'}</option>
              </select>
            </div>
            <div>
              <label htmlFor="op-ref" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الرقم المرجعي' : 'Ref Code'}
              </label>
              <input
                id="op-ref"
                dir="ltr"
                value={oppForm.refCode}
                onChange={(e) => setOppForm((p) => ({ ...p, refCode: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="op-dead" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الموعد النهائي' : 'Deadline'}
              </label>
              <input
                id="op-dead"
                type="date"
                value={oppForm.deadline}
                onChange={(e) => setOppForm((p) => ({ ...p, deadline: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="op-t-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'العنوان (عربي) *' : 'Title (AR) *'}
              </label>
              <input
                id="op-t-ar"
                dir="rtl"
                value={oppForm.titleAr}
                onChange={(e) => setOppForm((p) => ({ ...p, titleAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="op-t-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'العنوان (إنجليزي) *' : 'Title (EN) *'}
              </label>
              <input
                id="op-t-en"
                dir="ltr"
                value={oppForm.titleEn}
                onChange={(e) => setOppForm((p) => ({ ...p, titleEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="op-s-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الملخص (عربي)' : 'Summary (AR)'}
              </label>
              <textarea
                id="op-s-ar"
                dir="rtl"
                rows={2}
                value={oppForm.summaryAr}
                onChange={(e) => setOppForm((p) => ({ ...p, summaryAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="op-s-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الملخص (إنجليزي)' : 'Summary (EN)'}
              </label>
              <textarea
                id="op-s-en"
                dir="ltr"
                rows={2}
                value={oppForm.summaryEn}
                onChange={(e) => setOppForm((p) => ({ ...p, summaryEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      </Modal>

      {/* Partner Modal */}
      <Modal
        open={partnerModal}
        onClose={() => setPartnerModal(false)}
        title={editingPartnerId ? (isAr ? 'تعديل الشريك' : 'Edit Partner') : isAr ? 'إضافة شريك / مانح' : 'Add Partner / Donor'}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPartnerModal(false)}
              className="min-h-[40px] rounded-xl border border-border-strong px-4 text-sm font-semibold"
            >
              {dict.labels.cancel}
            </button>
            <button
              type="button"
              onClick={handleSavePartner}
              className="min-h-[40px] rounded-xl bg-brand px-4 text-sm font-bold text-white"
            >
              {dict.labels.save}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pt-n-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الاسم (عربي) *' : 'Name (AR) *'}
              </label>
              <input
                id="pt-n-ar"
                dir="rtl"
                value={partnerForm.nameAr}
                onChange={(e) => setPartnerForm((p) => ({ ...p, nameAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pt-n-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الاسم (إنجليزي) *' : 'Name (EN) *'}
              </label>
              <input
                id="pt-n-en"
                dir="ltr"
                value={partnerForm.nameEn}
                onChange={(e) => setPartnerForm((p) => ({ ...p, nameEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="pt-cat" className="mb-1 block text-xs font-bold text-ink">
              {dict.labels.category}
            </label>
            <select
              id="pt-cat"
              value={partnerForm.category}
              onChange={(e) => setPartnerForm((p) => ({ ...p, category: e.target.value as PartnerCategory }))}
              className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs"
            >
              <option value="un_agency">{tCategory('un_agency')}</option>
              <option value="international_donor">{tCategory('international_donor')}</option>
              <option value="ministry_public">{tCategory('ministry_public')}</option>
              <option value="local_partner">{tCategory('local_partner')}</option>
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pt-f-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'مجال التعاون (عربي)' : 'Focus Area (AR)'}
              </label>
              <input
                id="pt-f-ar"
                dir="rtl"
                value={partnerForm.focusAr}
                onChange={(e) => setPartnerForm((p) => ({ ...p, focusAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pt-f-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'مجال التعاون (إنجليزي)' : 'Focus Area (EN)'}
              </label>
              <input
                id="pt-f-en"
                dir="ltr"
                value={partnerForm.focusEn}
                onChange={(e) => setPartnerForm((p) => ({ ...p, focusEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res =
            deleteTarget.kind === 'program'
              ? deleteProgram(deleteTarget.id)
              : deleteTarget.kind === 'opportunity'
                ? deleteOpportunity(deleteTarget.id)
                : deletePartner(deleteTarget.id);
          setDeleteTarget(null);
          if (res.ok) toast.success(isAr ? 'تم الحذف بنجاح' : 'Record deleted');
        }}
        variant="danger"
        title={isAr ? 'تأكيد الحذف' : 'Confirm Deletion'}
        description={deleteTarget?.label}
        confirmLabel={dict.labels.delete}
        cancelLabel={dict.labels.cancel}
      />
    </div>
  );
}
