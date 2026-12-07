import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Eye,
  EyeOff,
  ExternalLink,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { usePlatform } from '@/context/PlatformContext';
import type { NavMenuItem } from '@/types/cms';
import {
  Badge,
  ConfirmDialog,
  Modal,
  PortalHero,
  Tabs,
  useToast,
  type TabItem,
} from '@/components/ui';

type NavTab = 'header' | 'explore' | 'footer';

const INTERNAL_ROUTE_SUGGESTIONS: Array<{ path: string; labelAr: string; labelEn: string }> = [
  { path: '/', labelAr: 'الرئيسية', labelEn: 'Home' },
  { path: '/about', labelAr: 'عن ريفورم', labelEn: 'About REFORM' },
  { path: '/about#governance', labelAr: 'مجلس الإدارة والحوكمة', labelEn: 'Governance & Board' },
  { path: '/programs', labelAr: 'البرامج والمشاريع', labelEn: 'Programmes' },
  { path: '/publications', labelAr: 'الإصدارات والأبحاث', labelEn: 'Publications' },
  { path: '/news', labelAr: 'الأخبار والبيانات', labelEn: 'News & Social' },
  { path: '/media', labelAr: 'مركز الفيديو والوسائط', labelEn: 'Video & Media' },
  { path: '/partners', labelAr: 'الشركاء والمانحون', labelEn: 'Partners & Donors' },
  { path: '/opportunities', labelAr: 'الفرص والعطاءات', labelEn: 'Opportunities' },
  { path: '/opportunities?type=tender', labelAr: 'العطاءات والمشتريات', labelEn: 'Tenders & RFQs' },
  { path: '/opportunities?type=vacancy', labelAr: 'الوظائف الشاغرة', labelEn: 'Vacancies' },
  { path: '/opportunities?type=volunteer', labelAr: 'التطوع والزمالة', labelEn: 'Volunteering' },
  { path: '/contact', labelAr: 'تواصل معنا', labelEn: 'Contact Us' },
  { path: '/track', labelAr: 'تتبع الطلبات', labelEn: 'Track Application' },
  { path: '/portals', labelAr: 'بوابات ريفورم', labelEn: 'Institutional Portals' },
];

interface EditorModalState {
  scope: 'header' | 'headerChild' | 'exploreItem' | 'footerLink';
  parentId?: string;
  editingId?: string;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  path: string;
  external: boolean;
  openInNewTab: boolean;
  badgeAr: string;
  badgeEn: string;
  visible: boolean;
}

const EMPTY_MODAL: EditorModalState = {
  scope: 'header',
  labelAr: '',
  labelEn: '',
  descAr: '',
  descEn: '',
  path: '/about',
  external: false,
  openInNewTab: false,
  badgeAr: '',
  badgeEn: '',
  visible: true,
};

export function NavigationBuilderModule() {
  const { locale, dict } = useI18n();
  const isAr = locale === 'ar';
  const toast = useToast();
  const {
    navigation,
    addHeaderNavItem,
    updateHeaderNavItem,
    deleteHeaderNavItem,
    reorderHeaderNavItem,
    toggleHeaderNavVisibility,
    updateNavigation,
    resetNavigation,
  } = usePlatform();

  const [tab, setTab] = useState<NavTab>('header');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<EditorModalState>(EMPTY_MODAL);
  const [deleteTarget, setDeleteTarget] = useState<{
    scope: 'header' | 'explore' | 'footer';
    id: string;
    parentId?: string;
    label: string;
  } | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const sortedHeader = useMemo(
    () => [...navigation.headerItems].sort((a, b) => a.order - b.order),
    [navigation.headerItems],
  );
  const sortedMore = useMemo(
    () => [...navigation.moreGroups].sort((a, b) => a.order - b.order),
    [navigation.moreGroups],
  );
  const sortedFooter = useMemo(
    () => [...navigation.footerColumns].sort((a, b) => a.order - b.order),
    [navigation.footerColumns],
  );

  const tabItems: TabItem<NavTab>[] = [
    {
      id: 'header',
      label: isAr ? 'القائمة الرئيسية والمنسدلة' : 'Header & Dropdowns',
      badge: sortedHeader.length,
    },
    {
      id: 'explore',
      label: isAr ? 'قائمة الاستكشاف (Mega-Menu)' : 'Explore Mega-Menu',
      badge: sortedMore.length,
    },
    {
      id: 'footer',
      label: isAr ? 'أعمدة التذييل' : 'Footer Columns',
      badge: sortedFooter.length,
    },
  ];

  const openAddModal = (
    scope: EditorModalState['scope'],
    parentId?: string,
  ) => {
    setForm({ ...EMPTY_MODAL, scope, parentId });
    setModalOpen(true);
  };

  const openEditModal = (
    scope: EditorModalState['scope'],
    item: NavMenuItem,
    parentId?: string,
  ) => {
    setForm({
      scope,
      parentId,
      editingId: item.id,
      labelAr: item.labelAr,
      labelEn: item.labelEn,
      descAr: item.descAr ?? '',
      descEn: item.descEn ?? '',
      path: item.path,
      external: Boolean(item.external),
      openInNewTab: Boolean(item.openInNewTab),
      badgeAr: item.badgeAr ?? '',
      badgeEn: item.badgeEn ?? '',
      visible: item.visible,
    });
    setModalOpen(true);
  };

  const handleSaveItem = () => {
    if (!form.labelAr.trim() || !form.labelEn.trim() || !form.path.trim()) {
      toast.warning(
        isAr
          ? 'يرجى تعبئة الاسم بالعربية والإنجليزية والرابط'
          : 'Please enter Arabic label, English label, and path/URL',
      );
      return;
    }

    const payload: Omit<NavMenuItem, 'id' | 'order'> = {
      labelAr: form.labelAr.trim(),
      labelEn: form.labelEn.trim(),
      descAr: form.descAr.trim() || undefined,
      descEn: form.descEn.trim() || undefined,
      path: form.path.trim(),
      external: form.external,
      openInNewTab: form.openInNewTab,
      badgeAr: form.badgeAr.trim() || undefined,
      badgeEn: form.badgeEn.trim() || undefined,
      visible: form.visible,
    };

    if (form.scope === 'header' || form.scope === 'headerChild') {
      const parentId = form.scope === 'headerChild' ? form.parentId : undefined;
      const res = form.editingId
        ? updateHeaderNavItem(form.editingId, payload, parentId)
        : addHeaderNavItem(payload, parentId);

      if (!res.ok) {
        toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
        return;
      }
      toast.success(
        isAr ? 'تم تحديث القائمة الرئيسية فوراً' : 'Header navigation updated live',
      );
      setModalOpen(false);
      return;
    }

    if (form.scope === 'exploreItem' && form.parentId) {
      const nextMore = navigation.moreGroups.map((grp) => {
        if (grp.id !== form.parentId) return grp;
        const nextItems = form.editingId
          ? grp.items.map((it) => (it.id === form.editingId ? { ...it, ...payload } : it))
          : [
              ...grp.items,
              {
                ...payload,
                id: `more-${Date.now()}`,
                order: grp.items.length + 1,
              },
            ];
        return { ...grp, items: nextItems };
      });
      const res = updateNavigation({ ...navigation, moreGroups: nextMore }, 'Explore mega-menu update');
      if (!res.ok) {
        toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
        return;
      }
      toast.success(isAr ? 'تم تحديث قائمة الاستكشاف' : 'Explore mega-menu updated');
      setModalOpen(false);
      return;
    }

    if (form.scope === 'footerLink' && form.parentId) {
      const nextCols = navigation.footerColumns.map((col) => {
        if (col.id !== form.parentId) return col;
        const nextLinks = form.editingId
          ? col.links.map((lk) => (lk.id === form.editingId ? { ...lk, ...payload } : lk))
          : [
              ...col.links,
              {
                ...payload,
                id: `f-${Date.now()}`,
                order: col.links.length + 1,
              },
            ];
        return { ...col, links: nextLinks };
      });
      const res = updateNavigation({ ...navigation, footerColumns: nextCols }, 'Footer column update');
      if (!res.ok) {
        toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
        return;
      }
      toast.success(isAr ? 'تم تحديث روابط التذييل' : 'Footer column links updated');
      setModalOpen(false);
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;

    if (deleteTarget.scope === 'header') {
      const res = deleteHeaderNavItem(deleteTarget.id, deleteTarget.parentId);
      if (!res.ok) {
        toast.error(isAr ? (res.errorAr ?? 'تعذر الحذف') : (res.errorEn ?? 'Delete failed'));
      } else {
        toast.success(isAr ? 'تم حذف العنصر من القائمة' : 'Navigation item removed');
      }
    } else if (deleteTarget.scope === 'explore' && deleteTarget.parentId) {
      const nextMore = navigation.moreGroups.map((g) =>
        g.id === deleteTarget.parentId
          ? {
              ...g,
              items: g.items
                .filter((i) => i.id !== deleteTarget.id)
                .map((i, idx) => ({ ...i, order: idx + 1 })),
            }
          : g,
      );
      const res = updateNavigation({ ...navigation, moreGroups: nextMore }, 'Delete Explore link');
      if (res.ok) toast.success(isAr ? 'تم الحذف' : 'Explore link deleted');
    } else if (deleteTarget.scope === 'footer' && deleteTarget.parentId) {
      const nextCols = navigation.footerColumns.map((c) =>
        c.id === deleteTarget.parentId
          ? {
              ...c,
              links: c.links
                .filter((i) => i.id !== deleteTarget.id)
                .map((i, idx) => ({ ...i, order: idx + 1 })),
            }
          : c,
      );
      const res = updateNavigation({ ...navigation, footerColumns: nextCols }, 'Delete Footer link');
      if (res.ok) toast.success(isAr ? 'تم حذف رابط التذييل' : 'Footer link deleted');
    }

    setDeleteTarget(null);
  };

  const toggleGroupOrColumnVisibility = (kind: 'explore' | 'footer', id: string) => {
    if (kind === 'explore') {
      const next = navigation.moreGroups.map((g) =>
        g.id === id ? { ...g, visible: !g.visible } : g,
      );
      const res = updateNavigation({ ...navigation, moreGroups: next }, 'Toggle Explore group visibility');
      if (res.ok) toast.info(isAr ? 'تم تحديث ظهور المجموعة' : 'Group visibility updated');
    } else {
      const next = navigation.footerColumns.map((c) =>
        c.id === id ? { ...c, visible: !c.visible } : c,
      );
      const res = updateNavigation({ ...navigation, footerColumns: next }, 'Toggle Footer column visibility');
      if (res.ok) toast.info(isAr ? 'تم تحديث ظهور العمود' : 'Footer column visibility updated');
    }
  };

  const reorderChildInList = (
    kind: 'explore' | 'footer',
    parentId: string,
    itemId: string,
    dir: 'up' | 'down',
  ) => {
    const swap = (list: NavMenuItem[]) => {
      const sorted = [...list].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((i) => i.id === itemId);
      const target = dir === 'up' ? idx - 1 : idx + 1;
      if (idx === -1 || target < 0 || target >= sorted.length) return list;
      const copy = [...sorted];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy.map((i, pos) => ({ ...i, order: pos + 1 }));
    };

    if (kind === 'explore') {
      const next = navigation.moreGroups.map((g) =>
        g.id === parentId ? { ...g, items: swap(g.items) } : g,
      );
      updateNavigation({ ...navigation, moreGroups: next }, 'Reorder Explore items');
    } else {
      const next = navigation.footerColumns.map((c) =>
        c.id === parentId ? { ...c, links: swap(c.links) } : c,
      );
      updateNavigation({ ...navigation, footerColumns: next }, 'Reorder Footer links');
    }
  };

  return (
    <div className="space-y-6">
      <PortalHero
        eyebrow={isAr ? 'بناء هيكل التنقل' : 'Navigation Architecture'}
        title={isAr ? 'محرر القوائم والتنقل المرئي' : 'Visual Menu & Footer Builder'}
        subtitle={
          isAr
            ? 'أضف أو عدّل أو أخفِ أو أعد ترتيب القوائم العلوية وقائمة الاستكشاف وأعمدة التذييل بدون أي تعديل برمجي.'
            : 'Add, edit, hide, or reorder header dropdowns, Explore mega-menu groups, and footer columns live without touching code.'
        }
        actions={
          <>
            {tab === 'header' && (
              <button
                type="button"
                onClick={() => openAddModal('header')}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-deep"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'إضافة قائمة رئيسية' : 'Add Top-Level Item'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-border-strong bg-surface px-4 text-sm font-bold text-ink hover:bg-surface-subtle"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'استعادة القوائم الافتراضية' : 'Reset Menu Defaults'}</span>
            </button>
          </>
        }
      />

      {/* Live Mini-Header Preview Strip */}
      <section className="rounded-2xl border border-dashed border-brand-border bg-brand-tint/60 p-4">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-xs font-extrabold text-brand-text">
            {isAr ? 'معاينة فورية لشريط التنقل العلوي' : 'Live Public Header Preview Strip'}
          </span>
          <Badge variant="olive" dot>
            {isAr ? 'يعكس التغييرات فوراً' : 'Live Sync'}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border-subtle bg-surface px-4 py-2.5 shadow-xs">
          <span className="me-3 text-sm font-extrabold text-ink" dir="ltr">
            REFORM
          </span>
          {sortedHeader
            .filter((item) => item.visible)
            .map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center gap-1 rounded-lg bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-ink"
              >
                <span>{isAr ? item.labelAr : item.labelEn}</span>
                {item.children && item.children.filter((c) => c.visible).length > 0 && (
                  <ChevronDown className="h-3 w-3 text-ink-muted" aria-hidden="true" />
                )}
              </span>
            ))}
          <span className="ms-auto rounded-lg bg-charcoal-brand px-2.5 py-1 text-[11px] font-bold text-white">
            {dict.nav.portals}
          </span>
        </div>
      </section>

      <Tabs
        items={tabItems}
        value={tab}
        onChange={setTab}
        ariaLabel={isAr ? 'أقسام محرر القوائم' : 'Navigation builder tabs'}
      />

      {/* Tab 1: Header & Dropdowns */}
      {tab === 'header' && (
        <div className="space-y-4">
          {sortedHeader.map((item, index) => {
            const children = [...(item.children ?? [])].sort((a, b) => a.order - b.order);
            return (
              <div
                key={item.id}
                className={`rounded-2xl border bg-surface p-4 shadow-soft transition-opacity sm:p-5 ${
                  item.visible
                    ? 'border-border-subtle'
                    : 'border-dashed border-border-strong opacity-65'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-extrabold text-ink">
                        {item.labelAr} / {item.labelEn}
                      </h3>
                      {item.locked && (
                        <Badge variant="charcoal" size="sm">
                          {isAr ? 'أساسي' : 'Core'}
                        </Badge>
                      )}
                      {!item.visible && (
                        <Badge variant="outline" size="sm">
                          {isAr ? 'مخفي' : 'Hidden'}
                        </Badge>
                      )}
                      {(item.badgeAr || item.badgeEn) && (
                        <Badge variant="amber" size="sm">
                          {isAr ? item.badgeAr : item.badgeEn}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      <bdi dir="ltr">{item.path}</bdi>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => reorderHeaderNavItem(item.id, 'up')}
                      aria-label={isAr ? 'تحريك لأعلى' : 'Move up'}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle text-ink-secondary hover:bg-surface-subtle disabled:opacity-35"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === sortedHeader.length - 1}
                      onClick={() => reorderHeaderNavItem(item.id, 'down')}
                      aria-label={isAr ? 'تحريك لأسفل' : 'Move down'}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle text-ink-secondary hover:bg-surface-subtle disabled:opacity-35"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = toggleHeaderNavVisibility(item.id);
                        if (res.ok) {
                          toast.info(
                            item.visible
                              ? isAr
                                ? 'تم إخفاء العنصر من القائمة العامة'
                                : 'Hidden from public header'
                              : isAr
                                ? 'تم إظهار العنصر في القائمة العامة'
                                : 'Shown in public header',
                          );
                        }
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-border-subtle px-2.5 text-xs font-semibold text-ink-secondary hover:bg-surface-subtle"
                    >
                      {item.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      <span>{item.visible ? (isAr ? 'ظاهر' : 'Visible') : isAr ? 'مخفي' : 'Hidden'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal('header', item)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-border-subtle px-2.5 text-xs font-semibold text-ink hover:bg-surface-subtle"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>{dict.labels.edit}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openAddModal('headerChild', item.id)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-brand-border bg-brand-soft px-2.5 text-xs font-bold text-brand-text hover:bg-brand-border/50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{isAr ? 'رابط فرعي' : 'Sub-item'}</span>
                    </button>
                    {!item.locked && (
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            scope: 'header',
                            id: item.id,
                            label: isAr ? item.labelAr : item.labelEn,
                          })
                        }
                        aria-label={dict.labels.delete}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Dropdown Children */}
                {children.length > 0 && (
                  <div className="mt-4 space-y-2 border-s-2 border-brand-border ps-4">
                    {children.map((child, childIdx) => (
                      <div
                        key={child.id}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${
                          child.visible
                            ? 'border-border-subtle bg-canvas/60'
                            : 'border-dashed border-border-strong bg-surface-subtle/60 opacity-65'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-ink">
                              {child.labelAr} • {child.labelEn}
                            </span>
                            {child.external && (
                              <ExternalLink className="h-3 w-3 text-ink-muted" aria-hidden="true" />
                            )}
                          </div>
                          <p className="text-[11px] text-ink-muted">
                            <bdi dir="ltr">{child.path}</bdi>
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={childIdx === 0}
                            onClick={() => reorderHeaderNavItem(child.id, 'up', item.id)}
                            aria-label={isAr ? 'لأعلى' : 'Up'}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-secondary hover:bg-surface-subtle disabled:opacity-35"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={childIdx === children.length - 1}
                            onClick={() => reorderHeaderNavItem(child.id, 'down', item.id)}
                            aria-label={isAr ? 'لأسفل' : 'Down'}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-secondary hover:bg-surface-subtle disabled:opacity-35"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleHeaderNavVisibility(child.id, item.id)}
                            aria-label={isAr ? 'إظهار/إخفاء' : 'Toggle visibility'}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-secondary hover:bg-surface-subtle"
                          >
                            {child.visible ? (
                              <Eye className="h-3 w-3" />
                            ) : (
                              <EyeOff className="h-3 w-3" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal('headerChild', child, item.id)}
                            aria-label={dict.labels.edit}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink hover:bg-surface-subtle"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                scope: 'header',
                                id: child.id,
                                parentId: item.id,
                                label: isAr ? child.labelAr : child.labelEn,
                              })
                            }
                            aria-label={dict.labels.delete}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-200 bg-surface text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 2: Explore Mega-Menu Groups */}
      {tab === 'explore' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {sortedMore.map((group) => {
            const items = [...group.items].sort((a, b) => a.order - b.order);
            return (
              <div
                key={group.id}
                className={`rounded-2xl border bg-surface p-4 shadow-soft ${
                  group.visible ? 'border-border-subtle' : 'border-dashed opacity-65'
                }`}
              >
                <div className="mb-3 flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-ink">
                      {isAr ? group.titleAr : group.titleEn}
                    </h3>
                    <p className="text-[11px] text-ink-muted">
                      {isAr ? group.titleEn : group.titleAr}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleGroupOrColumnVisibility('explore', group.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle text-ink-secondary hover:bg-surface-subtle"
                      aria-label={isAr ? 'إظهار/إخفاء المجموعة' : 'Toggle group visibility'}
                    >
                      {group.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => openAddModal('exploreItem', group.id)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-brand-border bg-brand-soft px-2.5 text-xs font-bold text-brand-text"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{isAr ? 'رابط' : 'Link'}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {items.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-canvas/60 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-ink">
                          {isAr ? item.labelAr : item.labelEn}
                        </p>
                        <p className="truncate text-[11px] text-ink-muted">
                          <bdi dir="ltr">{item.path}</bdi>
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => reorderChildInList('explore', group.id, item.id, 'up')}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle bg-surface disabled:opacity-35"
                          aria-label="Up"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === items.length - 1}
                          onClick={() => reorderChildInList('explore', group.id, item.id, 'down')}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle bg-surface disabled:opacity-35"
                          aria-label="Down"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal('exploreItem', item, group.id)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle bg-surface"
                          aria-label={dict.labels.edit}
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              scope: 'explore',
                              id: item.id,
                              parentId: group.id,
                              label: isAr ? item.labelAr : item.labelEn,
                            })
                          }
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-200 bg-surface text-red-700"
                          aria-label={dict.labels.delete}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 3: Footer Columns */}
      {tab === 'footer' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {sortedFooter.map((col) => {
            const links = [...col.links].sort((a, b) => a.order - b.order);
            return (
              <div
                key={col.id}
                className={`rounded-2xl border bg-surface p-4 shadow-soft ${
                  col.visible ? 'border-border-subtle' : 'border-dashed opacity-65'
                }`}
              >
                <div className="mb-3 flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-ink">
                      {isAr ? col.titleAr : col.titleEn}
                    </h3>
                    <p className="text-[11px] text-ink-muted">
                      {isAr ? col.titleEn : col.titleAr}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleGroupOrColumnVisibility('footer', col.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle text-ink-secondary hover:bg-surface-subtle"
                      aria-label={isAr ? 'إظهار/إخفاء العمود' : 'Toggle column visibility'}
                    >
                      {col.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => openAddModal('footerLink', col.id)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-brand-border bg-brand-soft px-2.5 text-xs font-bold text-brand-text"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{isAr ? 'رابط' : 'Link'}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {links.map((lk, idx) => (
                    <div
                      key={lk.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-canvas/60 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-ink">
                          {isAr ? lk.labelAr : lk.labelEn}
                        </p>
                        <p className="truncate text-[11px] text-ink-muted">
                          <bdi dir="ltr">{lk.path}</bdi>
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => reorderChildInList('footer', col.id, lk.id, 'up')}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle bg-surface disabled:opacity-35"
                          aria-label="Up"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === links.length - 1}
                          onClick={() => reorderChildInList('footer', col.id, lk.id, 'down')}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle bg-surface disabled:opacity-35"
                          aria-label="Down"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal('footerLink', lk, col.id)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle bg-surface"
                          aria-label={dict.labels.edit}
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              scope: 'footer',
                              id: lk.id,
                              parentId: col.id,
                              label: isAr ? lk.labelAr : lk.labelEn,
                            })
                          }
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-200 bg-surface text-red-700"
                          aria-label={dict.labels.delete}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Navigation Item Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          form.editingId
            ? isAr
              ? 'تعديل عنصر القائمة'
              : 'Edit Navigation Item'
            : isAr
              ? 'إضافة عنصر قائمة جديد'
              : 'Add Navigation Item'
        }
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[40px] rounded-xl border border-border-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-surface-subtle"
            >
              {dict.labels.cancel}
            </button>
            <button
              type="button"
              onClick={handleSaveItem}
              className="min-h-[40px] rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-deep"
            >
              {dict.labels.save}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="nav-label-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'العنوان بالعربية *' : 'Arabic Label *'}
              </label>
              <input
                id="nav-label-ar"
                dir="rtl"
                value={form.labelAr}
                onChange={(e) => setForm((p) => ({ ...p, labelAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="nav-label-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'العنوان بالإنجليزية *' : 'English Label *'}
              </label>
              <input
                id="nav-label-en"
                dir="ltr"
                value={form.labelEn}
                onChange={(e) => setForm((p) => ({ ...p, labelEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="nav-desc-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'وصف مختصر (عربي)' : 'Short Description (AR)'}
              </label>
              <input
                id="nav-desc-ar"
                dir="rtl"
                value={form.descAr}
                onChange={(e) => setForm((p) => ({ ...p, descAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="nav-desc-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'وصف مختصر (إنجليزي)' : 'Short Description (EN)'}
              </label>
              <input
                id="nav-desc-en"
                dir="ltr"
                value={form.descEn}
                onChange={(e) => setForm((p) => ({ ...p, descEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
              />
            </div>
          </div>

          <div>
            <label htmlFor="nav-route-picker" className="mb-1 block text-xs font-bold text-ink">
              {isAr ? 'اختيار صفحة داخلية سريعة' : 'Quick Internal Route Picker'}
            </label>
            <select
              id="nav-route-picker"
              value={INTERNAL_ROUTE_SUGGESTIONS.some((r) => r.path === form.path) ? form.path : ''}
              onChange={(e) => {
                if (e.target.value) {
                  setForm((p) => ({ ...p, path: e.target.value, external: false }));
                }
              }}
              className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
            >
              <option value="">
                {isAr ? '— اختر مساراً أو اكتب رابطاً مخصصاً أدناه —' : '— Select route or enter custom URL below —'}
              </option>
              {INTERNAL_ROUTE_SUGGESTIONS.map((r) => (
                <option key={r.path} value={r.path}>
                  {isAr ? r.labelAr : r.labelEn} ({r.path})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="nav-path-input" className="mb-1 block text-xs font-bold text-ink">
              {isAr ? 'المسار أو الرابط الخارجي *' : 'Path or External URL *'}
            </label>
            <input
              id="nav-path-input"
              dir="ltr"
              value={form.path}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  path: e.target.value,
                  external: e.target.value.startsWith('http'),
                }))
              }
              placeholder="/about or https://reform.ps/..."
              className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="nav-badge-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'شارة اختيارية (عربي)' : 'Optional Badge (AR)'}
              </label>
              <input
                id="nav-badge-ar"
                dir="rtl"
                value={form.badgeAr}
                onChange={(e) => setForm((p) => ({ ...p, badgeAr: e.target.value }))}
                placeholder="جديد / مفتوح"
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="nav-badge-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'شارة اختيارية (إنجليزي)' : 'Optional Badge (EN)'}
              </label>
              <input
                id="nav-badge-en"
                dir="ltr"
                value={form.badgeEn}
                onChange={(e) => setForm((p) => ({ ...p, badgeEn: e.target.value }))}
                placeholder="New / Open"
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
              <input
                type="checkbox"
                checked={form.visible}
                onChange={(e) => setForm((p) => ({ ...p, visible: e.target.checked }))}
                className="h-4 w-4 accent-brand"
              />
              <span>{isAr ? 'ظاهر في الموقع العام' : 'Visible on public website'}</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
              <input
                type="checkbox"
                checked={form.openInNewTab}
                onChange={(e) => setForm((p) => ({ ...p, openInNewTab: e.target.checked }))}
                className="h-4 w-4 accent-brand"
              />
              <span>{isAr ? 'فتح في تبويب جديد' : 'Open in new tab'}</span>
            </label>
          </div>
        </div>
      </Modal>

      {/* Delete Item Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        variant="danger"
        title={isAr ? 'تأكيد حذف عنصر القائمة' : 'Delete Navigation Item'}
        description={
          deleteTarget
            ? isAr
              ? `هل تريد حذف «${deleteTarget.label}» من هيكل التنقل؟ يمكنك استعادة الافتراضي لاحقاً.`
              : `Remove "${deleteTarget.label}" from live site navigation? You can reset defaults anytime.`
            : ''
        }
        confirmLabel={dict.labels.delete}
        cancelLabel={dict.labels.cancel}
      />

      {/* Reset Defaults Confirmation */}
      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          const res = resetNavigation();
          setResetConfirmOpen(false);
          if (res.ok) {
            toast.success(
              isAr ? 'تمت استعادة القوائم الافتراضية' : 'Navigation reset to verified defaults',
            );
          }
        }}
        variant="danger"
        title={isAr ? 'استعادة القوائم الافتراضية؟' : 'Reset Navigation to Defaults?'}
        description={
          isAr
            ? 'سيتم استرجاع القوائم العلوية وقائمة الاستكشاف وأعمدة التذييل الرسمية لمؤسسة REFORM وحفظ نسخة احتياطية في سجل المراجعات.'
            : 'Restores the official REFORM header dropdowns, Explore mega-menu, and footer columns. A revision snapshot is saved automatically.'
        }
        confirmLabel={dict.labels.reset}
        cancelLabel={dict.labels.cancel}
      />
    </div>
  );
}
