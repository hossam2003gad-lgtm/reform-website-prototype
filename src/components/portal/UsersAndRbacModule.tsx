import { useMemo, useState } from 'react';
import {
  CheckSquare,
  History,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { formatLocaleDate } from '@/i18n/config';
import { usePlatform } from '@/context/PlatformContext';
import { matchesSmartSearch } from '@/lib/smartSearch';
import {
  CAPABILITY_GROUPS,
  ROLE_DEFAULT_CAPABILITIES,
  type Capability,
  type ManagedPortalUser,
  type PortalRole,
} from '@/types/cms';
import {
  Badge,
  ConfirmDialog,
  Modal,
  PortalHero,
  Tabs,
  useToast,
} from '@/components/ui';

const ALL_ROLES: PortalRole[] = [
  'super_admin',
  'comms_editor',
  'programs_meal',
  'partner',
  'youth',
];

export function UsersAndRbacModule() {
  const { locale, dict, tRole } = useI18n();
  const isAr = locale === 'ar';
  const toast = useToast();
  const {
    users,
    currentUser,
    auditLog,
    hasCapability,
    createUser,
    updateUser,
    deleteUser,
  } = usePlatform();

  const canManageUsers = hasCapability('users.manage');
  const [activeTab, setActiveTab] = useState<'users' | 'audit'>(
    canManageUsers ? 'users' : 'audit',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | PortalRole>('all');

  // Add/Edit User Modal + Categorized PermissionsPicker state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [permSearch, setPermSearch] = useState('');
  const [form, setForm] = useState({
    nameAr: '',
    nameEn: '',
    email: '',
    role: 'comms_editor' as PortalRole,
    departmentAr: '',
    departmentEn: '',
    organizationAr: 'مؤسسة REFORM',
    organizationEn: 'REFORM Association',
    status: 'active' as 'active' | 'suspended',
    capabilities: [...ROLE_DEFAULT_CAPABILITIES.comms_editor] as Capability[],
  });

  const [deleteTarget, setDeleteTarget] = useState<ManagedPortalUser | null>(null);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      return matchesSmartSearch(
        searchQuery,
        u.nameAr,
        u.nameEn,
        u.email,
        u.departmentAr,
        u.departmentEn,
        u.organizationAr,
        u.organizationEn,
      );
    });
  }, [users, searchQuery, roleFilter]);

  const openAddUser = () => {
    setEditingId(null);
    setPermSearch('');
    setForm({
      nameAr: '',
      nameEn: '',
      email: '',
      role: 'comms_editor',
      departmentAr: 'وحدة التطوير والاتصال',
      departmentEn: 'Communications & Development Unit',
      organizationAr: 'مؤسسة REFORM',
      organizationEn: 'REFORM Association',
      status: 'active',
      capabilities: [...ROLE_DEFAULT_CAPABILITIES.comms_editor],
    });
    setModalOpen(true);
  };

  const openEditUser = (u: ManagedPortalUser) => {
    setEditingId(u.id);
    setPermSearch('');
    setForm({
      nameAr: u.nameAr,
      nameEn: u.nameEn,
      email: u.email,
      role: u.role,
      departmentAr: u.departmentAr,
      departmentEn: u.departmentEn,
      organizationAr: u.organizationAr,
      organizationEn: u.organizationEn,
      status: u.status,
      capabilities: [...u.capabilities],
    });
    setModalOpen(true);
  };

  const handleRoleChangeInForm = (nextRole: PortalRole) => {
    setForm((prev) => ({
      ...prev,
      role: nextRole,
      capabilities: [...ROLE_DEFAULT_CAPABILITIES[nextRole]],
    }));
  };

  const toggleCapability = (cap: Capability) => {
    setForm((prev) => ({
      ...prev,
      capabilities: prev.capabilities.includes(cap)
        ? prev.capabilities.filter((c) => c !== cap)
        : [...prev.capabilities, cap],
    }));
  };

  const setGroupCapabilities = (groupCaps: Capability[], selectAll: boolean) => {
    setForm((prev) => {
      const nextSet = new Set(prev.capabilities);
      for (const cap of groupCaps) {
        if (selectAll) nextSet.add(cap);
        else nextSet.delete(cap);
      }
      return { ...prev, capabilities: Array.from(nextSet) };
    });
  };

  const handleSaveUser = () => {
    if (!form.nameAr.trim() || !form.nameEn.trim() || !form.email.trim()) {
      toast.warning(
        isAr ? 'أدخل الاسم بالعربية والإنجليزية والبريد الإلكتروني' : 'Enter AR name, EN name, and email',
      );
      return;
    }

    const initials = form.nameEn
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'RF';

    const res = editingId
      ? updateUser(editingId, {
          nameAr: form.nameAr.trim(),
          nameEn: form.nameEn.trim(),
          email: form.email.trim().toLowerCase(),
          role: form.role,
          capabilities: form.capabilities,
          departmentAr: form.departmentAr.trim(),
          departmentEn: form.departmentEn.trim(),
          organizationAr: form.organizationAr.trim(),
          organizationEn: form.organizationEn.trim(),
          status: form.status,
          avatarInitials: initials,
        })
      : createUser({
          nameAr: form.nameAr.trim(),
          nameEn: form.nameEn.trim(),
          email: form.email.trim().toLowerCase(),
          role: form.role,
          capabilities: form.capabilities,
          departmentAr: form.departmentAr.trim(),
          departmentEn: form.departmentEn.trim(),
          organizationAr: form.organizationAr.trim(),
          organizationEn: form.organizationEn.trim(),
          status: form.status,
          avatarInitials: initials,
        });

    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
      return;
    }
    toast.success(
      editingId
        ? isAr
          ? 'تم تحديث المستخدم وصلاحياته'
          : 'User & RBAC capabilities updated'
        : isAr
          ? 'تم إنشاء حساب المستخدم بنجاح'
          : 'Portal user created',
    );
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PortalHero
        eyebrow={isAr ? 'حوكمة الوصول والصلاحيات (RBAC)' : 'Access Governance & RBAC'}
        title={isAr ? 'المستخدمون، الأدوار، وسجل التدقيق' : 'Users, Granular Permissions & Audit Log'}
        subtitle={
          isAr
            ? 'إدارة حسابات البوابات الخمس وتعيين الصلاحيات التفصيلية عبر 5 نطاقات ومراقبة سجل العمليات الزمني.'
            : 'Manage accounts across all 5 portals with our categorized 18-capability PermissionsPicker and full audit trail.'
        }
        actions={
          canManageUsers && activeTab === 'users' ? (
            <button
              type="button"
              onClick={openAddUser}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-deep"
            >
              <Plus className="h-4 w-4" />
              <span>{isAr ? 'إضافة مستخدم' : 'Add User'}</span>
            </button>
          ) : undefined
        }
      />

      <Tabs
        value={activeTab}
        onChange={setActiveTab}
        items={[
          ...(canManageUsers
            ? [
                {
                  id: 'users' as const,
                  label: isAr ? 'دليل المستخدمين والصلاحيات' : 'Users & Permissions',
                  icon: <Users className="h-3.5 w-3.5" />,
                  badge: users.length,
                },
              ]
            : []),
          {
            id: 'audit' as const,
            label: isAr ? 'سجل التدقيق الزمني' : 'Chronological Audit Log',
            icon: <History className="h-3.5 w-3.5" />,
            badge: auditLog.length,
          },
        ]}
      />

      {activeTab === 'users' && canManageUsers && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-border-subtle bg-surface p-4 shadow-soft sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label={dict.nav.search}
                placeholder={isAr ? 'بحث بالاسم أو البريد أو الوحدة...' : 'Search by name, email, or unit...'}
                className="w-full rounded-xl border border-border-strong bg-canvas/50 py-2 pe-3 ps-9 text-sm"
              />
            </div>
            <select
              aria-label={dict.auth.role}
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | PortalRole)}
              className="rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs font-bold"
            >
              <option value="all">{dict.labels.all}</option>
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {tRole(r)}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-soft">
            <div className="table-scroll overflow-x-auto">
              <table className="shat-table-stacked w-full text-start text-sm">
                <thead className="border-b border-border-subtle bg-canvas/80 text-xs font-bold text-ink-muted">
                  <tr>
                    <th className="px-4 py-3 text-start">{isAr ? 'المستخدم' : 'User'}</th>
                    <th className="px-4 py-3 text-start">{dict.auth.role}</th>
                    <th className="px-4 py-3 text-start">{isAr ? 'الوحدة / الجهة' : 'Unit / Organization'}</th>
                    <th className="px-4 py-3 text-start">{isAr ? 'الصلاحيات' : 'Capabilities'}</th>
                    <th className="px-4 py-3 text-start">{dict.labels.status}</th>
                    <th className="px-4 py-3 text-end">{dict.labels.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-canvas/40">
                      <td data-label={isAr ? 'المستخدم' : 'User'} className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-charcoal-brand text-xs font-extrabold text-amber-brand-light">
                            {u.avatarInitials}
                          </span>
                          <div>
                            <p className="text-xs font-bold text-ink">
                              {isAr ? u.nameAr : u.nameEn}
                              {currentUser?.id === u.id && (
                                <span className="ms-1.5 text-[10px] font-extrabold text-brand-deep">
                                  ({isAr ? 'أنت' : 'You'})
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-ink-muted">
                              <bdi dir="ltr">{u.email}</bdi>
                            </p>
                          </div>
                        </div>
                      </td>
                      <td data-label={dict.auth.role} className="px-4 py-3">
                        <Badge variant="amber">{tRole(u.role)}</Badge>
                      </td>
                      <td data-label={isAr ? 'الوحدة' : 'Unit'} className="px-4 py-3 text-xs text-ink-secondary">
                        <div>{isAr ? u.departmentAr : u.departmentEn}</div>
                        <div className="text-[11px] text-ink-muted">
                          {isAr ? u.organizationAr : u.organizationEn}
                        </div>
                      </td>
                      <td data-label={isAr ? 'الصلاحيات' : 'Capabilities'} className="px-4 py-3">
                        <Badge variant="neutral">
                          <ShieldCheck className="h-3 w-3 text-brand-deep" />
                          <span className="tabular-nums">{u.capabilities.length} / 18</span>
                        </Badge>
                      </td>
                      <td data-label={dict.labels.status} className="px-4 py-3">
                        <Badge variant={u.status === 'active' ? 'olive' : 'danger'} dot>
                          {u.status === 'active'
                            ? isAr
                              ? 'نشط'
                              : 'Active'
                            : isAr
                              ? 'معلّق'
                              : 'Suspended'}
                        </Badge>
                      </td>
                      <td data-label={dict.labels.actions} className="px-4 py-3 text-end">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditUser(u)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border-subtle px-2.5 text-xs font-bold text-ink hover:bg-surface-subtle"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>{dict.labels.edit}</span>
                          </button>
                          {currentUser?.id !== u.id && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(u)}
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
        </div>
      )}

      {activeTab === 'audit' && (
        <section className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft">
          <div className="divide-y divide-border-subtle">
            {auditLog.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="charcoal">{ev.entityType}</Badge>
                    <Badge variant="amber">{ev.action}</Badge>
                    <span className="text-xs font-bold text-ink">{ev.actorName}</span>
                    <span className="text-[11px] text-ink-muted">({tRole(ev.actorRole)})</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-ink">
                    {isAr ? ev.summaryAr : ev.summaryEn}
                  </p>
                  {ev.diffChips && ev.diffChips.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {ev.diffChips.map((chip) => (
                        <span
                          key={chip}
                          className="rounded-md bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary"
                        >
                          <bdi dir="ltr">{chip}</bdi>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <span className="tabular-nums shrink-0 text-xs text-ink-muted">
                  {formatLocaleDate(ev.timestamp, locale, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Add / Edit User + Categorized PermissionsPicker Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingId
            ? isAr
              ? 'تعديل المستخدم ومصفوفة الصلاحيات'
              : 'Edit User & Granular Capabilities'
            : isAr
              ? 'إضافة مستخدم جديد وتعيين الصلاحيات'
              : 'Create Portal User & Assign Capabilities'
        }
        size="xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[40px] rounded-xl border border-border-strong px-4 text-sm font-semibold"
            >
              {dict.labels.cancel}
            </button>
            <button
              type="button"
              onClick={handleSaveUser}
              className="min-h-[40px] rounded-xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-deep"
            >
              {dict.labels.save}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="usr-nar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الاسم الكامل (عربي) *' : 'Full Name (AR) *'}
              </label>
              <input
                id="usr-nar"
                dir="rtl"
                value={form.nameAr}
                onChange={(e) => setForm((p) => ({ ...p, nameAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="usr-nen" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الاسم الكامل (إنجليزي) *' : 'Full Name (EN) *'}
              </label>
              <input
                id="usr-nen"
                dir="ltr"
                value={form.nameEn}
                onChange={(e) => setForm((p) => ({ ...p, nameEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="usr-email" className="mb-1 block text-xs font-bold text-ink">
                {dict.auth.email} *
              </label>
              <input
                id="usr-email"
                type="email"
                dir="ltr"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="usr-role" className="mb-1 block text-xs font-bold text-ink">
                  {dict.auth.role}
                </label>
                <select
                  id="usr-role"
                  value={form.role}
                  onChange={(e) => handleRoleChangeInForm(e.target.value as PortalRole)}
                  className="w-full rounded-xl border border-border-strong bg-surface px-2.5 py-2 text-xs font-bold"
                >
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {tRole(r)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="usr-status" className="mb-1 block text-xs font-bold text-ink">
                  {dict.labels.status}
                </label>
                <select
                  id="usr-status"
                  value={form.status}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, status: e.target.value as 'active' | 'suspended' }))
                  }
                  className="w-full rounded-xl border border-border-strong bg-surface px-2.5 py-2 text-xs font-bold"
                >
                  <option value="active">{isAr ? 'نشط' : 'Active'}</option>
                  <option value="suspended">{isAr ? 'معلّق' : 'Suspended'}</option>
                </select>
              </div>
            </div>
          </div>

          {/* SHAT Categorized PermissionsPicker */}
          <div className="rounded-2xl border border-border-subtle bg-canvas/70 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-brand-deep" />
                <h3 className="text-sm font-extrabold text-ink">
                  {isAr ? 'مصفوفة الصلاحيات التفصيلية (PermissionsPicker)' : 'Categorized PermissionsPicker'}
                </h3>
                <Badge variant="amber">
                  <span className="tabular-nums">{form.capabilities.length} / 18</span>
                </Badge>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                <input
                  value={permSearch}
                  onChange={(e) => setPermSearch(e.target.value)}
                  aria-label={isAr ? 'بحث في الصلاحيات' : 'Search capabilities'}
                  placeholder={isAr ? 'تصفية الصلاحيات...' : 'Filter capabilities...'}
                  className="w-full rounded-lg border border-border-strong bg-surface py-1.5 pe-2.5 ps-8 text-xs"
                />
              </div>
            </div>

            <div className="space-y-3">
              {CAPABILITY_GROUPS.map((group) => {
                const matching = group.capabilities.filter((cap) =>
                  matchesSmartSearch(
                    permSearch,
                    cap.id,
                    cap.labelAr,
                    cap.labelEn,
                    cap.descAr,
                    cap.descEn,
                  ),
                );
                if (matching.length === 0) return null;
                const groupIds = group.capabilities.map((c) => c.id);
                const selectedInGroup = groupIds.filter((id) => form.capabilities.includes(id)).length;

                return (
                  <div
                    key={group.id}
                    className="rounded-xl border border-border-subtle bg-surface p-3.5"
                  >
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2">
                      <div>
                        <p className="text-xs font-extrabold text-ink">
                          {isAr ? group.labelAr : group.labelEn}{' '}
                          <span className="tabular-nums text-brand-deep">
                            ({selectedInGroup}/{groupIds.length})
                          </span>
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {isAr ? group.descAr : group.descEn}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setGroupCapabilities(groupIds, true)}
                          className="rounded-lg border border-brand-border bg-brand-soft px-2 py-1 text-[11px] font-bold text-brand-text"
                        >
                          {isAr ? 'تحديد الكل' : 'Select All'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setGroupCapabilities(groupIds, false)}
                          className="rounded-lg border border-border-subtle px-2 py-1 text-[11px] font-semibold text-ink-muted hover:bg-surface-subtle"
                        >
                          {isAr ? 'مسح' : 'Clear'}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                      {matching.map((cap) => {
                        const checked = form.capabilities.includes(cap.id);
                        return (
                          <label
                            key={cap.id}
                            className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 transition-colors ${
                              checked
                                ? 'border-brand-border bg-brand-tint/60'
                                : 'border-border-subtle bg-canvas/40 hover:bg-surface-subtle'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCapability(cap.id)}
                              className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-ink">
                                {isAr ? cap.labelAr : cap.labelEn}
                              </p>
                              <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">
                                {isAr ? cap.descAr : cap.descEn}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = deleteUser(deleteTarget.id);
          setDeleteTarget(null);
          if (res.ok) toast.success(isAr ? 'تم حذف الحساب' : 'User deleted');
          else toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
        }}
        variant="danger"
        title={isAr ? 'حذف حساب المستخدم؟' : 'Delete Portal User?'}
        description={deleteTarget?.email}
        confirmLabel={dict.labels.delete}
        cancelLabel={dict.labels.cancel}
      />
    </div>
  );
}
