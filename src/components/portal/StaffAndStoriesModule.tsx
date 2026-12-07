import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  Building2,
  CheckCircle2,
  CheckSquare,
  Circle,
  Clock,
  Eye,
  EyeOff,
  ListTodo,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { formatLocaleDate } from '@/i18n/config';
import { usePlatform } from '@/context/PlatformContext';
import { matchesSmartSearch } from '@/lib/smartSearch';
import { sanitizeMediaUrl } from '@/lib/mediaSanitizer';
import {
  ALL_CAPABILITIES,
  CAPABILITY_GROUPS,
  ROLE_DEFAULT_CAPABILITIES,
  type Capability,
  type PortalRole,
  type StaffDepartment,
  type StaffProfile,
  type StaffTaskItem,
  type StoryAccentTheme,
  type StoryItem,
} from '@/types/cms';
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  Modal,
  PortalHero,
  Tabs,
  useToast,
} from '@/components/ui';

const DEPARTMENTS: Array<{ id: StaffDepartment; ar: string; en: string }> = [
  { id: 'executive', ar: 'الإدارة التنفيذية', en: 'Executive Leadership' },
  { id: 'programs_meal', ar: 'البرامج والمتابعة والتقييم (MEAL)', en: 'Programs & MEAL' },
  { id: 'comms_media', ar: 'الإعلام والاتصال والتوعية', en: 'Communications & Media' },
  { id: 'finance_admin', ar: 'المالية والإدارة والعمليات', en: 'Finance & Admin' },
  { id: 'gaza_office', ar: 'مكتب قطاع غزة الميداني', en: 'Gaza Field Office' },
  { id: 'innovation_hub', ar: 'مختبر الابتكار والشباب', en: 'Innovation & Youth Hub' },
];

const OFFICES: Array<{ id: StaffProfile['office']; ar: string; en: string }> = [
  { id: 'ramallah', ar: 'رام الله — المقر الرئيسي', en: 'Ramallah HQ' },
  { id: 'gaza', ar: 'مكتب غزة', en: 'Gaza Office' },
  { id: 'field', ar: 'فريق ميداني — المحافظات', en: 'Field / Governorates' },
];

const ALL_ROLES: PortalRole[] = ['super_admin', 'comms_editor', 'programs_meal', 'partner', 'youth'];

const STORY_THEMES: Array<{
  id: StoryAccentTheme;
  ar: string;
  en: string;
  ring: string;
  cardBg: string;
}> = [
  {
    id: 'amber',
    ar: 'ذهبي ريفورم',
    en: 'REFORM Amber',
    ring: 'from-amber-brand-emblem via-amber-500 to-brand-deep',
    cardBg: 'from-amber-brand-emblem/25 to-charcoal-brand',
  },
  {
    id: 'olive',
    ar: 'زيتوني',
    en: 'Olive Green',
    ring: 'from-olive-brand via-emerald-600 to-olive-brand-deep',
    cardBg: 'from-olive-brand/30 to-charcoal-brand',
  },
  {
    id: 'charcoal',
    ar: 'فحمي مؤسسي',
    en: 'Institutional Charcoal',
    ring: 'from-charcoal-brand-mid via-charcoal-brand to-amber-brand-emblem',
    cardBg: 'from-charcoal-brand-mid to-charcoal-brand-deep',
  },
  {
    id: 'terracotta',
    ar: 'تيراكوتا دافئ',
    en: 'Warm Terracotta',
    ring: 'from-orange-600 via-amber-600 to-red-800',
    cardBg: 'from-orange-700/30 to-charcoal-brand',
  },
];

const LINKED_PATH_OPTIONS = [
  { path: '/', ar: 'الصفحة الرئيسية', en: 'Homepage (/)' },
  { path: '/programs', ar: 'البرامج والمشاريع', en: 'Programs (/programs)' },
  { path: '/media', ar: 'المركز الإعلامي والأخبار', en: 'Media Center (/media)' },
  { path: '/publications', ar: 'الإصدارات والتقارير', en: 'Publications (/publications)' },
  { path: '/opportunities', ar: 'الفرص والعطاءات', en: 'Opportunities (/opportunities)' },
  { path: '/about', ar: 'عن المؤسسة', en: 'About REFORM (/about)' },
  { path: '/contact', ar: 'تواصل معنا', en: 'Contact (/contact)' },
];

export function StaffAndStoriesModule() {
  const { locale, dict, tRole } = useI18n();
  const isAr = locale === 'ar';
  const toast = useToast();
  const {
    currentUser,
    staffProfiles,
    stories,
    hasCapability,
    createStaffProfile,
    updateStaffProfile,
    deleteStaffProfile,
    addStaffTask,
    toggleStaffTaskStatus,
    createStory,
    updateStory,
    deleteStory,
    reorderStory,
    toggleStoryActive,
  } = usePlatform();

  const canManageStaff = hasCapability('users.manage') || hasCapability('programs.manage');
  const canManageStories = hasCapability('stories.manage');

  const [activeTab, setActiveTab] = useState<'staff' | 'stories' | 'tasks'>(
    canManageStaff ? 'staff' : 'stories',
  );

  // Filters for Staff Directory
  const [staffSearch, setStaffSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<'all' | StaffDepartment>('all');
  const [officeFilter, setOfficeFilter] = useState<'all' | StaffProfile['office']>('all');

  // Add/Edit Staff Modal
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [permSearch, setPermSearch] = useState('');
  const [staffForm, setStaffForm] = useState({
    nameAr: '',
    nameEn: '',
    titleAr: '',
    titleEn: '',
    department: 'programs_meal' as StaffDepartment,
    office: 'ramallah' as StaffProfile['office'],
    email: '',
    phone: '',
    status: 'active' as StaffProfile['status'],
    role: 'programs_meal' as PortalRole,
    joinedYear: new Date().getFullYear(),
    bioAr: '',
    bioEn: '',
    capabilities: [...ROLE_DEFAULT_CAPABILITIES.programs_meal] as Capability[],
  });
  const [deleteStaffTarget, setDeleteStaffTarget] = useState<StaffProfile | null>(null);

  // Quick Add Task Modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskForm, setTaskForm] = useState({
    staffId: '',
    titleAr: '',
    titleEn: '',
    priority: 'medium' as StaffTaskItem['priority'],
    dueDate: new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10),
  });

  // Add/Edit Story Modal
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [editingStoryId, setEditingStoryId] = useState<string | null>(null);
  const [storyForm, setStoryForm] = useState({
    titleAr: '',
    titleEn: '',
    captionAr: '',
    captionEn: '',
    categoryAr: 'تحديث ميداني',
    categoryEn: 'Field Update',
    authorNameAr: '',
    authorNameEn: '',
    authorRoleAr: '',
    authorRoleEn: '',
    accentTheme: 'amber' as StoryAccentTheme,
    imageUrl: '',
    durationSec: 6,
    linkedPath: '/programs',
    active: true,
  });
  const [deleteStoryTarget, setDeleteStoryTarget] = useState<StoryItem | null>(null);

  const deptLabel = (id: StaffDepartment) => {
    const found = DEPARTMENTS.find((d) => d.id === id);
    return found ? (isAr ? found.ar : found.en) : id;
  };

  const officeLabel = (id: StaffProfile['office']) => {
    const found = OFFICES.find((o) => o.id === id);
    return found ? (isAr ? found.ar : found.en) : id;
  };

  const filteredStaff = useMemo(() => {
    return staffProfiles.filter((s) => {
      if (deptFilter !== 'all' && s.department !== deptFilter) return false;
      if (officeFilter !== 'all' && s.office !== officeFilter) return false;
      return matchesSmartSearch(
        staffSearch,
        s.nameAr,
        s.nameEn,
        s.titleAr,
        s.titleEn,
        s.email,
        s.bioAr,
        s.bioEn,
        deptLabel(s.department),
      );
    });
  }, [staffProfiles, deptFilter, officeFilter, staffSearch]);

  const sortedStories = useMemo(
    () => [...stories].sort((a, b) => a.order - b.order),
    [stories],
  );

  const allTasks = useMemo(() => {
    return staffProfiles.flatMap((staff) =>
      staff.tasks.map((task) => ({
        staff,
        task,
      })),
    );
  }, [staffProfiles]);

  const tasksByStatus = useMemo(
    () => ({
      todo: allTasks.filter((item) => item.task.status === 'todo'),
      in_progress: allTasks.filter((item) => item.task.status === 'in_progress'),
      done: allTasks.filter((item) => item.task.status === 'done'),
    }),
    [allTasks],
  );

  // Staff Form Handlers
  const openAddStaff = () => {
    setEditingStaffId(null);
    setPermSearch('');
    setStaffForm({
      nameAr: '',
      nameEn: '',
      titleAr: '',
      titleEn: '',
      department: 'programs_meal',
      office: 'ramallah',
      email: '',
      phone: '',
      status: 'active',
      role: 'programs_meal',
      joinedYear: new Date().getFullYear(),
      bioAr: '',
      bioEn: '',
      capabilities: [...ROLE_DEFAULT_CAPABILITIES.programs_meal],
    });
    setStaffModalOpen(true);
  };

  const openEditStaff = (staff: StaffProfile) => {
    setEditingStaffId(staff.id);
    setPermSearch('');
    setStaffForm({
      nameAr: staff.nameAr,
      nameEn: staff.nameEn,
      titleAr: staff.titleAr,
      titleEn: staff.titleEn,
      department: staff.department,
      office: staff.office,
      email: staff.email,
      phone: staff.phone ?? '',
      status: staff.status,
      role: staff.role,
      joinedYear: staff.joinedYear,
      bioAr: staff.bioAr,
      bioEn: staff.bioEn,
      capabilities: [...staff.capabilities],
    });
    setStaffModalOpen(true);
  };

  const toggleStaffCapability = (cap: Capability) => {
    setStaffForm((prev) => ({
      ...prev,
      capabilities: prev.capabilities.includes(cap)
        ? prev.capabilities.filter((c) => c !== cap)
        : [...prev.capabilities, cap],
    }));
  };

  const setStaffGroupCapabilities = (groupCaps: Capability[], selectAll: boolean) => {
    setStaffForm((prev) => {
      const next = new Set(prev.capabilities);
      for (const cap of groupCaps) {
        if (selectAll) next.add(cap);
        else next.delete(cap);
      }
      return { ...prev, capabilities: Array.from(next) };
    });
  };

  const handleSaveStaff = () => {
    if (!staffForm.nameAr.trim() || !staffForm.nameEn.trim() || !staffForm.email.trim()) {
      toast.warning(
        isAr
          ? 'أدخل الاسم بالعربية والإنجليزية والبريد الإلكتروني للموظف.'
          : 'Please enter Arabic name, English name, and email.',
      );
      return;
    }

    const initials =
      staffForm.nameEn
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .join('') || 'RF';

    const payload = {
      nameAr: staffForm.nameAr.trim(),
      nameEn: staffForm.nameEn.trim(),
      titleAr: staffForm.titleAr.trim() || 'موظف في مؤسسة REFORM',
      titleEn: staffForm.titleEn.trim() || 'REFORM Staff Member',
      department: staffForm.department,
      office: staffForm.office,
      email: staffForm.email.trim().toLowerCase(),
      phone: staffForm.phone.trim() || undefined,
      role: staffForm.role,
      capabilities: staffForm.capabilities,
      status: staffForm.status,
      joinedYear: Number(staffForm.joinedYear) || new Date().getFullYear(),
      bioAr: staffForm.bioAr.trim(),
      bioEn: staffForm.bioEn.trim(),
      avatarInitials: initials,
    };

    const res = editingStaffId
      ? updateStaffProfile(editingStaffId, payload)
      : createStaffProfile({ ...payload, tasks: [], storiesCount: 0 });

    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'تعذر الحفظ') : (res.errorEn ?? 'Save failed'));
      return;
    }

    setStaffModalOpen(false);
    toast.success(
      editingStaffId
        ? isAr
          ? 'تم تحديث بيانات وصلاحيات الموظف'
          : 'Employee profile & permissions updated'
        : isAr
          ? 'تمت إضافة الموظف الجديد بنجاح'
          : 'New employee added to directory',
    );
  };

  // Task Modal Handlers
  const openAddTaskModal = (staffId?: string) => {
    setTaskForm({
      staffId: staffId || staffProfiles[0]?.id || '',
      titleAr: '',
      titleEn: '',
      priority: 'medium',
      dueDate: new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10),
    });
    setTaskModalOpen(true);
  };

  const handleSaveTask = () => {
    if (!taskForm.staffId) {
      toast.warning(isAr ? 'اختر الموظف المسؤول عن المهمة.' : 'Select an employee.');
      return;
    }
    const titleAr = taskForm.titleAr.trim() || taskForm.titleEn.trim();
    const titleEn = taskForm.titleEn.trim() || taskForm.titleAr.trim();
    if (!titleAr) {
      toast.warning(isAr ? 'أدخل عنوان المهمة.' : 'Enter a task title.');
      return;
    }
    const res = addStaffTask(taskForm.staffId, {
      titleAr,
      titleEn,
      status: 'todo',
      dueDate: taskForm.dueDate || new Date().toISOString().slice(0, 10),
      priority: taskForm.priority,
    });
    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
      return;
    }
    setTaskModalOpen(false);
    toast.success(isAr ? 'تمت إضافة المهمة للموظف بنجاح' : 'Task assigned successfully');
  };

  // Story Modal Handlers
  const openAddStory = () => {
    setEditingStoryId(null);
    setStoryForm({
      titleAr: '',
      titleEn: '',
      captionAr: '',
      captionEn: '',
      categoryAr: 'تحديث ميداني',
      categoryEn: 'Field Update',
      authorNameAr: currentUser?.nameAr || 'فريق REFORM',
      authorNameEn: currentUser?.nameEn || 'REFORM Team',
      authorRoleAr: currentUser?.departmentAr || 'فريق الإعلام والبرامج',
      authorRoleEn: currentUser?.departmentEn || 'Media & Programs Team',
      accentTheme: 'amber',
      imageUrl: '',
      durationSec: 6,
      linkedPath: '/programs',
      active: true,
    });
    setStoryModalOpen(true);
  };

  const openEditStory = (story: StoryItem) => {
    setEditingStoryId(story.id);
    setStoryForm({
      titleAr: story.titleAr,
      titleEn: story.titleEn,
      captionAr: story.captionAr,
      captionEn: story.captionEn,
      categoryAr: story.categoryAr,
      categoryEn: story.categoryEn,
      authorNameAr: story.authorNameAr,
      authorNameEn: story.authorNameEn,
      authorRoleAr: story.authorRoleAr,
      authorRoleEn: story.authorRoleEn,
      accentTheme: story.accentTheme,
      imageUrl: story.imageUrl ?? '',
      durationSec: story.durationSec,
      linkedPath: story.linkedPath ?? '/',
      active: story.active,
    });
    setStoryModalOpen(true);
  };

  const handleSaveStory = () => {
    const titleAr = storyForm.titleAr.trim() || storyForm.titleEn.trim();
    const titleEn = storyForm.titleEn.trim() || storyForm.titleAr.trim();
    if (!titleAr) {
      toast.warning(isAr ? 'أدخل عنوان القصة أولاً.' : 'Enter a story title first.');
      return;
    }

    const cleanImage = storyForm.imageUrl.trim()
      ? sanitizeMediaUrl(storyForm.imageUrl.trim(), { allowRelative: true })
      : undefined;
    if (storyForm.imageUrl.trim() && !cleanImage) {
      toast.error(isAr ? 'رابط الصورة غير صالح.' : 'Invalid cover image URL.');
      return;
    }

    const payload = {
      titleAr,
      titleEn,
      captionAr: storyForm.captionAr.trim() || titleAr,
      captionEn: storyForm.captionEn.trim() || titleEn,
      categoryAr: storyForm.categoryAr.trim() || 'تحديث ميداني',
      categoryEn: storyForm.categoryEn.trim() || 'Field Update',
      authorNameAr: storyForm.authorNameAr.trim() || 'فريق REFORM',
      authorNameEn: storyForm.authorNameEn.trim() || 'REFORM Team',
      authorRoleAr: storyForm.authorRoleAr.trim() || 'مؤسسة REFORM',
      authorRoleEn: storyForm.authorRoleEn.trim() || 'REFORM Association',
      accentTheme: storyForm.accentTheme,
      imageUrl: cleanImage ?? undefined,
      durationSec: Math.min(15, Math.max(3, Number(storyForm.durationSec) || 6)),
      linkedPath: storyForm.linkedPath || '/',
      active: storyForm.active,
    };

    const res = editingStoryId
      ? updateStory(editingStoryId, payload)
      : createStory({ ...payload, publishedAt: new Date().toISOString() });

    if (!res.ok) {
      toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
      return;
    }
    setStoryModalOpen(false);
    toast.success(
      editingStoryId
        ? isAr
          ? 'تم تحديث القصة الميدانية'
          : 'Field story updated'
        : isAr
          ? 'تم إنشاء القصة الميدانية ونشرها'
          : 'Field story created & published',
    );
  };

  return (
    <div className="space-y-6">
      <PortalHero
        eyebrow={isAr ? 'الموارد البشرية والقصص الميدانية التفاعلية' : 'Staff HR & Interactive Field Stories'}
        title={isAr ? 'إدارة الموظفين، الصلاحيات، وقصص الميدان' : 'Staff Directory, Team Tasks & Field Stories Studio'}
        subtitle={
          isAr
            ? 'دليل شامل لفريق رام الله وغزة والمحافظات مع مصفوفة الصلاحيات التفصيلية، لوحة المهام، واستوديو القصص الدائرية.'
            : 'Complete directory for Ramallah, Gaza, and Field teams with granular PermissionsPicker, operational tasks board, and live circular Stories studio.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {activeTab === 'staff' && canManageStaff && (
              <button
                type="button"
                onClick={openAddStaff}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-2xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-deep"
              >
                <UserPlus className="h-4 w-4" />
                <span>{isAr ? '+ إضافة موظف' : '+ Add Employee'}</span>
              </button>
            )}
            {activeTab === 'stories' && canManageStories && (
              <button
                type="button"
                onClick={openAddStory}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-2xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-deep"
              >
                <Plus className="h-4 w-4" />
                <span>{isAr ? '+ قصة ميدانية جديدة' : '+ New Field Story'}</span>
              </button>
            )}
            {activeTab === 'tasks' && canManageStaff && (
              <button
                type="button"
                onClick={() => openAddTaskModal()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-2xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-deep"
              >
                <Plus className="h-4 w-4" />
                <span>{isAr ? '+ إضافة مهمة' : '+ Assign Task'}</span>
              </button>
            )}
          </div>
        }
      />

      <Tabs
        value={activeTab}
        onChange={setActiveTab}
        items={[
          {
            id: 'staff',
            label: isAr ? 'إدارة الموظفين والصلاحيات' : 'Staff & Permissions',
            icon: <Users className="h-3.5 w-3.5" />,
            badge: staffProfiles.length,
          },
          {
            id: 'stories',
            label: isAr ? 'قصص الميدان والفريق' : 'Field & Staff Stories',
            icon: <Sparkles className="h-3.5 w-3.5" />,
            badge: stories.filter((s) => s.active).length,
          },
          {
            id: 'tasks',
            label: isAr ? 'مهام الفريق' : 'Team Tasks Board',
            icon: <ListTodo className="h-3.5 w-3.5" />,
            badge: allTasks.filter((t) => t.task.status !== 'done').length,
          },
        ]}
      />

      {/* TAB 1: STAFF DIRECTORY & PERMISSIONS */}
      {activeTab === 'staff' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col gap-3 rounded-[1.75rem] border border-border-subtle bg-surface p-4 shadow-soft lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                value={staffSearch}
                onChange={(e) => setStaffSearch(e.target.value)}
                aria-label={dict.nav.search}
                placeholder={
                  isAr
                    ? 'بحث بالاسم، المسمى الوظيفي، البريد، أو القسم...'
                    : 'Search by name, job title, email, or department...'
                }
                className="w-full rounded-2xl border border-border-strong bg-canvas/50 py-2.5 pe-3.5 ps-10 text-sm"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label={isAr ? 'القسم' : 'Department'}
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value as 'all' | StaffDepartment)}
                className="rounded-2xl border border-border-strong bg-surface px-3.5 py-2.5 text-xs font-bold"
              >
                <option value="all">{isAr ? 'جميع الأقسام' : 'All Departments'}</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {isAr ? d.ar : d.en}
                  </option>
                ))}
              </select>

              <select
                aria-label={isAr ? 'المكتب' : 'Office'}
                value={officeFilter}
                onChange={(e) => setOfficeFilter(e.target.value as 'all' | StaffProfile['office'])}
                className="rounded-2xl border border-border-strong bg-surface px-3.5 py-2.5 text-xs font-bold"
              >
                <option value="all">{isAr ? 'جميع المكاتب' : 'All Offices'}</option>
                {OFFICES.map((o) => (
                  <option key={o.id} value={o.id}>
                    {isAr ? o.ar : o.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredStaff.length === 0 ? (
            <EmptyState
              title={isAr ? 'لا يوجد موظفون مطابقون للبحث' : 'No matching employees found'}
              description={
                isAr
                  ? 'جرّب تغيير فلتر القسم أو المكتب أو أضف موظفاً جديداً.'
                  : 'Try adjusting the department or office filters, or add a new employee.'
              }
              icon={<Users className="h-6 w-6" />}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredStaff.map((staff) => {
                const doneTasks = staff.tasks.filter((t) => t.status === 'done').length;
                const totalTasks = staff.tasks.length;
                const taskPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

                return (
                  <article
                    key={staff.id}
                    className="flex flex-col justify-between rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-soft transition-shadow hover:shadow-card-hover"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-charcoal-brand text-sm font-extrabold text-amber-brand-light ring-2 ring-amber-brand-emblem/30">
                            {staff.avatarInitials}
                          </span>
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-extrabold text-ink">
                              {isAr ? staff.nameAr : staff.nameEn}
                            </h3>
                            <p className="truncate text-xs font-semibold text-brand-deep">
                              {isAr ? staff.titleAr : staff.titleEn}
                            </p>
                          </div>
                        </div>

                        <Badge
                          variant={
                            staff.status === 'active'
                              ? 'olive'
                              : staff.status === 'on_leave'
                                ? 'amber'
                                : 'danger'
                          }
                          dot
                        >
                          {staff.status === 'active'
                            ? isAr
                              ? 'نشط'
                              : 'Active'
                            : staff.status === 'on_leave'
                              ? isAr
                                ? 'في إجازة'
                                : 'On Leave'
                              : isAr
                                ? 'غير نشط'
                                : 'Inactive'}
                        </Badge>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <Badge variant="charcoal">
                          <Building2 className="h-3 w-3" />
                          <span>{deptLabel(staff.department)}</span>
                        </Badge>
                        <Badge variant="neutral">
                          <MapPin className="h-3 w-3 text-brand-deep" />
                          <span>{officeLabel(staff.office)}</span>
                        </Badge>
                        <Badge variant="amber">
                          <ShieldCheck className="h-3 w-3" />
                          <span className="tabular-nums">
                            {staff.capabilities.length}/{ALL_CAPABILITIES.length}
                          </span>
                        </Badge>
                      </div>

                      {(isAr ? staff.bioAr : staff.bioEn) && (
                        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                          {isAr ? staff.bioAr : staff.bioEn}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-muted">
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          <bdi dir="ltr">{staff.email}</bdi>
                        </span>
                        {staff.phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            <bdi dir="ltr">{staff.phone}</bdi>
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Briefcase className="h-3 w-3" />
                          <span>{tRole(staff.role)}</span>
                        </span>
                      </div>

                      {/* Tasks Progress Bar */}
                      <div className="mt-4 rounded-2xl bg-canvas/80 p-3">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-ink-secondary">
                            {isAr ? 'تقدّم المهام المسندة' : 'Assigned Tasks Progress'}
                          </span>
                          <span className="tabular-nums text-ink">
                            {doneTasks}/{totalTasks} ({taskPct}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-border-subtle">
                          <div
                            className="h-full rounded-full bg-olive-brand transition-all duration-300"
                            style={{ width: `${taskPct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {canManageStaff && (
                      <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-border-subtle pt-3">
                        <button
                          type="button"
                          onClick={() => openAddTaskModal(staff.id)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-olive-brand-border bg-olive-brand-soft px-3 text-xs font-bold text-olive-brand-deep hover:bg-olive-brand/15"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{isAr ? 'مهمة' : 'Add Task'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditStaff(staff)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-border-subtle px-3 text-xs font-bold text-ink hover:bg-surface-subtle"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>{dict.labels.edit}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteStaffTarget(staff)}
                          aria-label={dict.labels.delete}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-red-200 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: INTERACTIVE FIELD & STAFF STORIES STUDIO */}
      {activeTab === 'stories' && (
        <div className="space-y-5">
          {/* Live Circular Story Rings Preview Bar */}
          <section className="rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-soft">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-ink">
                  {isAr ? 'معاينة حية لحلقات القصص التفاعلية' : 'Live Circular Story Rings Preview'}
                </h2>
                <p className="text-xs text-ink-muted">
                  {isAr
                    ? 'انقر على أي حلقة لتعديلها مباشرة؛ الحلقات النشطة تظهر للزوار بالترتيب نفسه.'
                    : 'Click any ring to edit directly; active rings appear to website visitors in this exact order.'}
                </p>
              </div>
              <Badge variant="olive" dot>
                {stories.filter((s) => s.active).length} / {stories.length}{' '}
                {isAr ? 'نشطة على الموقع' : 'Live on Site'}
              </Badge>
            </div>

            <div className="mobile-snap-row flex items-center gap-4 overflow-x-auto py-2">
              {sortedStories.map((story) => {
                const theme = STORY_THEMES.find((t) => t.id === story.accentTheme) ?? STORY_THEMES[0];
                const safeImg = story.imageUrl
                  ? sanitizeMediaUrl(story.imageUrl, { allowRelative: true })
                  : null;
                return (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() => canManageStories && openEditStory(story)}
                    className={`group flex w-24 shrink-0 flex-col items-center gap-2 text-center transition-opacity ${
                      story.active ? 'opacity-100' : 'opacity-45'
                    }`}
                  >
                    <div
                      className={`relative rounded-full bg-gradient-to-tr p-[3px] shadow-soft transition-transform group-hover:scale-105 ${theme.ring}`}
                    >
                      <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-surface bg-charcoal-brand text-white">
                        {safeImg ? (
                          <img
                            src={safeImg}
                            alt={isAr ? story.titleAr : story.titleEn}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Sparkles className="h-6 w-6 text-amber-brand-light" />
                        )}
                      </div>
                      {!story.active && (
                        <span className="absolute -bottom-1 end-0 flex h-5 w-5 items-center justify-center rounded-full bg-charcoal-brand text-white ring-2 ring-surface">
                          <EyeOff className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <span className="line-clamp-2 text-[11px] font-bold leading-tight text-ink">
                      {isAr ? story.titleAr : story.titleEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Stories Management Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {sortedStories.map((story, idx) => {
              const safeImg = story.imageUrl
                ? sanitizeMediaUrl(story.imageUrl, { allowRelative: true })
                : null;
              const theme = STORY_THEMES.find((t) => t.id === story.accentTheme) ?? STORY_THEMES[0];
              return (
                <article
                  key={story.id}
                  className="flex flex-col justify-between overflow-hidden rounded-[1.75rem] border border-border-subtle bg-surface shadow-soft"
                >
                  <div className="flex gap-4 p-4">
                    <div
                      className={`relative h-24 w-20 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br ${theme.cardBg}`}
                    >
                      {safeImg ? (
                        <img
                          src={safeImg}
                          alt={isAr ? story.titleAr : story.titleEn}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-amber-brand-light">
                          <Sparkles className="h-6 w-6" />
                        </div>
                      )}
                      <span className="tabular-nums absolute bottom-1.5 start-1.5 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {story.durationSec}s
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={story.active ? 'olive' : 'neutral'} dot>
                          {story.active
                            ? isAr
                              ? 'ظاهرة للزوار'
                              : 'Visible'
                            : isAr
                              ? 'مخفية'
                              : 'Hidden'}
                        </Badge>
                        <Badge variant="amber">
                          {isAr ? story.categoryAr : story.categoryEn}
                        </Badge>
                      </div>
                      <h3 className="mt-2 truncate text-sm font-extrabold text-ink">
                        {isAr ? story.titleAr : story.titleEn}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                        {isAr ? story.captionAr : story.captionEn}
                      </p>
                      <p className="mt-2 text-[11px] text-ink-muted">
                        {isAr ? story.authorNameAr : story.authorNameEn} •{' '}
                        <bdi dir="ltr">{story.linkedPath || '/'}</bdi>
                      </p>
                    </div>
                  </div>

                  {canManageStories && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-canvas/50 px-4 py-2.5">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => reorderStory(story.id, 'up')}
                          aria-label={isAr ? 'نقل للأعلى' : 'Move up'}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-border-subtle bg-surface text-ink hover:bg-surface-subtle disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === sortedStories.length - 1}
                          onClick={() => reorderStory(story.id, 'down')}
                          aria-label={isAr ? 'نقل للأسفل' : 'Move down'}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-border-subtle bg-surface text-ink hover:bg-surface-subtle disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const res = toggleStoryActive(story.id);
                            if (res.ok) {
                              toast.info(
                                story.active
                                  ? isAr
                                    ? 'تم إخفاء القصة عن الموقع'
                                    : 'Story hidden'
                                  : isAr
                                    ? 'تم إظهار القصة على الموقع'
                                    : 'Story published',
                              );
                            }
                          }}
                          className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-2.5 text-xs font-bold text-ink hover:bg-surface-subtle"
                        >
                          {story.active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          <span>{story.active ? (isAr ? 'إخفاء' : 'Hide') : isAr ? 'إظهار' : 'Show'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditStory(story)}
                          className="inline-flex h-8 items-center gap-1 rounded-xl border border-border-subtle bg-surface px-2.5 text-xs font-bold text-ink hover:bg-surface-subtle"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>{dict.labels.edit}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteStoryTarget(story)}
                          aria-label={dict.labels.delete}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-red-200 bg-surface text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: TEAM OPERATIONAL TASKS BOARD */}
      {activeTab === 'tasks' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {(
            [
              {
                key: 'todo' as const,
                titleAr: 'قيد الانتظار',
                titleEn: 'To Do',
                badgeVariant: 'neutral' as const,
                icon: Circle,
              },
              {
                key: 'in_progress' as const,
                titleAr: 'قيد التنفيذ',
                titleEn: 'In Progress',
                badgeVariant: 'amber' as const,
                icon: Clock,
              },
              {
                key: 'done' as const,
                titleAr: 'مكتملة',
                titleEn: 'Completed',
                badgeVariant: 'olive' as const,
                icon: CheckCircle2,
              },
            ] as const
          ).map((column) => {
            const items = tasksByStatus[column.key];
            const ColIcon = column.icon;
            return (
              <section
                key={column.key}
                className="flex flex-col rounded-[1.75rem] border border-border-subtle bg-surface p-4 shadow-soft"
              >
                <div className="mb-3 flex items-center justify-between border-b border-border-subtle pb-3">
                  <div className="flex items-center gap-2">
                    <ColIcon className="h-4 w-4 text-brand-deep" />
                    <h3 className="text-sm font-extrabold text-ink">
                      {isAr ? column.titleAr : column.titleEn}
                    </h3>
                  </div>
                  <Badge variant={column.badgeVariant}>{items.length}</Badge>
                </div>

                <div className="space-y-2.5">
                  {items.length === 0 ? (
                    <p className="py-6 text-center text-xs text-ink-muted">
                      {isAr ? 'لا توجد مهام في هذا العمود.' : 'No tasks in this column.'}
                    </p>
                  ) : (
                    items.map(({ staff, task }) => (
                      <div
                        key={`${staff.id}-${task.id}`}
                        className="rounded-2xl border border-border-subtle bg-canvas/60 p-3.5 transition-colors hover:border-brand-border"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-extrabold leading-snug text-ink">
                            {isAr ? task.titleAr : task.titleEn}
                          </p>
                          <Badge
                            variant={
                              task.priority === 'high'
                                ? 'danger'
                                : task.priority === 'medium'
                                  ? 'amber'
                                  : 'neutral'
                            }
                            size="sm"
                          >
                            {task.priority === 'high'
                              ? isAr
                                ? 'عاجل'
                                : 'High'
                              : task.priority === 'medium'
                                ? isAr
                                  ? 'متوسط'
                                  : 'Medium'
                                : isAr
                                  ? 'عادي'
                                  : 'Low'}
                          </Badge>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-ink-muted">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-ink-secondary">
                            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-charcoal-brand text-[9px] font-extrabold text-amber-brand-light">
                              {staff.avatarInitials}
                            </span>
                            <span className="truncate">{isAr ? staff.nameAr : staff.nameEn}</span>
                          </span>
                          <span className="tabular-nums shrink-0">
                            {formatLocaleDate(task.dueDate, locale)}
                          </span>
                        </div>

                        {canManageStaff && (
                          <button
                            type="button"
                            onClick={() => {
                              const res = toggleStaffTaskStatus(staff.id, task.id);
                              if (res.ok) {
                                toast.success(
                                  isAr ? 'تم تحديث حالة المهمة' : 'Task status advanced',
                                );
                              }
                            }}
                            className="mt-3 w-full rounded-xl border border-border-subtle bg-surface py-1.5 text-[11px] font-bold text-brand-deep transition-colors hover:border-brand-border hover:bg-brand-soft"
                          >
                            {task.status === 'todo'
                              ? isAr
                                ? 'ابدأ التنفيذ →'
                                : 'Move to In Progress →'
                              : task.status === 'in_progress'
                                ? isAr
                                  ? 'تحديد كمكتملة ✓'
                                  : 'Mark Completed ✓'
                                : isAr
                                  ? 'إعادة فتح المهمة ↺'
                                  : 'Reopen to To-Do ↺'}
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* ADD / EDIT STAFF + PERMISSIONSPICKER MODAL */}
      <Modal
        open={staffModalOpen}
        onClose={() => setStaffModalOpen(false)}
        size="xl"
        title={
          editingStaffId
            ? isAr
              ? 'تعديل ملف الموظف وصلاحياته'
              : 'Edit Employee Profile & Permissions'
            : isAr
              ? 'إضافة موظف جديد إلى فريق REFORM'
              : 'Add New REFORM Employee'
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setStaffModalOpen(false)}
              className="min-h-[40px] rounded-2xl border border-border-strong px-4 text-sm font-semibold"
            >
              {dict.labels.cancel}
            </button>
            <button
              type="button"
              onClick={handleSaveStaff}
              className="min-h-[40px] rounded-2xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-deep"
            >
              {dict.labels.save}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="stf-nar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الاسم الكامل (عربي) *' : 'Full Name (AR) *'}
              </label>
              <input
                id="stf-nar"
                dir="rtl"
                value={staffForm.nameAr}
                onChange={(e) => setStaffForm((p) => ({ ...p, nameAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="stf-nen" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الاسم الكامل (إنجليزي) *' : 'Full Name (EN) *'}
              </label>
              <input
                id="stf-nen"
                dir="ltr"
                value={staffForm.nameEn}
                onChange={(e) => setStaffForm((p) => ({ ...p, nameEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="stf-tar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'المسمى الوظيفي (عربي)' : 'Job Title (AR)'}
              </label>
              <input
                id="stf-tar"
                dir="rtl"
                value={staffForm.titleAr}
                onChange={(e) => setStaffForm((p) => ({ ...p, titleAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="stf-ten" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'المسمى الوظيفي (إنجليزي)' : 'Job Title (EN)'}
              </label>
              <input
                id="stf-ten"
                dir="ltr"
                value={staffForm.titleEn}
                onChange={(e) => setStaffForm((p) => ({ ...p, titleEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="stf-dept" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'القسم' : 'Department'}
              </label>
              <select
                id="stf-dept"
                value={staffForm.department}
                onChange={(e) =>
                  setStaffForm((p) => ({ ...p, department: e.target.value as StaffDepartment }))
                }
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs font-bold"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {isAr ? d.ar : d.en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="stf-off" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'المكتب' : 'Office'}
              </label>
              <select
                id="stf-off"
                value={staffForm.office}
                onChange={(e) =>
                  setStaffForm((p) => ({ ...p, office: e.target.value as StaffProfile['office'] }))
                }
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs font-bold"
              >
                {OFFICES.map((o) => (
                  <option key={o.id} value={o.id}>
                    {isAr ? o.ar : o.en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="stf-email" className="mb-1 block text-xs font-bold text-ink">
                {dict.auth.email} *
              </label>
              <input
                id="stf-email"
                type="email"
                dir="ltr"
                value={staffForm.email}
                onChange={(e) => setStaffForm((p) => ({ ...p, email: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="stf-phone" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الهاتف (اختياري)' : 'Phone (Optional)'}
              </label>
              <input
                id="stf-phone"
                dir="ltr"
                value={staffForm.phone}
                onChange={(e) => setStaffForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="+970 59 ..."
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="stf-role" className="mb-1 block text-xs font-bold text-ink">
                {dict.auth.role}
              </label>
              <select
                id="stf-role"
                value={staffForm.role}
                onChange={(e) => {
                  const nextRole = e.target.value as PortalRole;
                  setStaffForm((p) => ({
                    ...p,
                    role: nextRole,
                    capabilities: [...ROLE_DEFAULT_CAPABILITIES[nextRole]],
                  }));
                }}
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs font-bold"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {tRole(r)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="stf-status" className="mb-1 block text-xs font-bold text-ink">
                {dict.labels.status}
              </label>
              <select
                id="stf-status"
                value={staffForm.status}
                onChange={(e) =>
                  setStaffForm((p) => ({ ...p, status: e.target.value as StaffProfile['status'] }))
                }
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs font-bold"
              >
                <option value="active">{isAr ? 'نشط' : 'Active'}</option>
                <option value="on_leave">{isAr ? 'في إجازة' : 'On Leave'}</option>
                <option value="inactive">{isAr ? 'غير نشط' : 'Inactive'}</option>
              </select>
            </div>
            <div>
              <label htmlFor="stf-bio-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'نبذة مختصرة (عربي)' : 'Short Bio (AR)'}
              </label>
              <textarea
                id="stf-bio-ar"
                dir="rtl"
                rows={2}
                value={staffForm.bioAr}
                onChange={(e) => setStaffForm((p) => ({ ...p, bioAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="stf-bio-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'نبذة مختصرة (إنجليزي)' : 'Short Bio (EN)'}
              </label>
              <textarea
                id="stf-bio-en"
                dir="ltr"
                rows={2}
                value={staffForm.bioEn}
                onChange={(e) => setStaffForm((p) => ({ ...p, bioEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* Interactive Categorized PermissionsPicker */}
          <div className="rounded-2xl border border-border-subtle bg-canvas/70 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-brand-deep" />
                <h3 className="text-sm font-extrabold text-ink">
                  {isAr ? 'مصفوفة صلاحيات الموظف (PermissionsPicker)' : 'Employee PermissionsPicker'}
                </h3>
                <Badge variant="amber">
                  <span className="tabular-nums">
                    {staffForm.capabilities.length} / {ALL_CAPABILITIES.length}
                  </span>
                </Badge>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                <input
                  value={permSearch}
                  onChange={(e) => setPermSearch(e.target.value)}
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
                const selectedCount = groupIds.filter((id) => staffForm.capabilities.includes(id)).length;

                return (
                  <div key={group.id} className="rounded-xl border border-border-subtle bg-surface p-3.5">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2">
                      <div>
                        <p className="text-xs font-extrabold text-ink">
                          {isAr ? group.labelAr : group.labelEn}{' '}
                          <span className="tabular-nums text-brand-deep">
                            ({selectedCount}/{groupIds.length})
                          </span>
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {isAr ? group.descAr : group.descEn}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setStaffGroupCapabilities(groupIds, true)}
                          className="rounded-lg border border-brand-border bg-brand-soft px-2 py-1 text-[11px] font-bold text-brand-text"
                        >
                          {isAr ? 'تحديد الكل' : 'Select All'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setStaffGroupCapabilities(groupIds, false)}
                          className="rounded-lg border border-border-subtle px-2 py-1 text-[11px] font-semibold text-ink-muted hover:bg-surface-subtle"
                        >
                          {isAr ? 'مسح' : 'Clear'}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                      {matching.map((cap) => {
                        const checked = staffForm.capabilities.includes(cap.id);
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
                              onChange={() => toggleStaffCapability(cap.id)}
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

      {/* QUICK ADD TASK MODAL */}
      <Modal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        size="md"
        title={isAr ? 'إسناد مهمة تشغيلية لموظف' : 'Assign Operational Task'}
        footer={
          <>
            <button
              type="button"
              onClick={() => setTaskModalOpen(false)}
              className="min-h-[40px] rounded-2xl border border-border-strong px-4 text-sm font-semibold"
            >
              {dict.labels.cancel}
            </button>
            <button
              type="button"
              onClick={handleSaveTask}
              className="min-h-[40px] rounded-2xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-deep"
            >
              {isAr ? 'حفظ المهمة' : 'Assign Task'}
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div>
            <label htmlFor="tsk-staff" className="mb-1 block text-xs font-bold text-ink">
              {isAr ? 'الموظف المسؤول' : 'Assign To Employee'}
            </label>
            <select
              id="tsk-staff"
              value={taskForm.staffId}
              onChange={(e) => setTaskForm((p) => ({ ...p, staffId: e.target.value }))}
              className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs font-bold"
            >
              {staffProfiles.map((s) => (
                <option key={s.id} value={s.id}>
                  {isAr ? `${s.nameAr} — ${s.titleAr}` : `${s.nameEn} — ${s.titleEn}`}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="tsk-ar" className="mb-1 block text-xs font-bold text-ink">
              {isAr ? 'عنوان المهمة (عربي) *' : 'Task Title (AR) *'}
            </label>
            <input
              id="tsk-ar"
              dir="rtl"
              value={taskForm.titleAr}
              onChange={(e) => setTaskForm((p) => ({ ...p, titleAr: e.target.value }))}
              className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="tsk-en" className="mb-1 block text-xs font-bold text-ink">
              {isAr ? 'عنوان المهمة (إنجليزي)' : 'Task Title (EN)'}
            </label>
            <input
              id="tsk-en"
              dir="ltr"
              value={taskForm.titleEn}
              onChange={(e) => setTaskForm((p) => ({ ...p, titleEn: e.target.value }))}
              className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="tsk-prio" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الأولوية' : 'Priority'}
              </label>
              <select
                id="tsk-prio"
                value={taskForm.priority}
                onChange={(e) =>
                  setTaskForm((p) => ({ ...p, priority: e.target.value as StaffTaskItem['priority'] }))
                }
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs font-bold"
              >
                <option value="low">{isAr ? 'عادي' : 'Low'}</option>
                <option value="medium">{isAr ? 'متوسط' : 'Medium'}</option>
                <option value="high">{isAr ? 'عاجل' : 'High'}</option>
              </select>
            </div>
            <div>
              <label htmlFor="tsk-due" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'تاريخ الاستحقاق' : 'Due Date'}
              </label>
              <input
                id="tsk-due"
                type="date"
                value={taskForm.dueDate}
                onChange={(e) => setTaskForm((p) => ({ ...p, dueDate: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs font-bold"
              />
            </div>
          </div>
        </div>
      </Modal>

      {/* CREATE / EDIT STORY MODAL */}
      <Modal
        open={storyModalOpen}
        onClose={() => setStoryModalOpen(false)}
        size="lg"
        title={
          editingStoryId
            ? isAr
              ? 'تعديل القصة الميدانية'
              : 'Edit Field Story'
            : isAr
              ? 'إنشاء قصة ميدانية تفاعلية جديدة'
              : 'Create New Interactive Field Story'
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setStoryModalOpen(false)}
              className="min-h-[40px] rounded-2xl border border-border-strong px-4 text-sm font-semibold"
            >
              {dict.labels.cancel}
            </button>
            <button
              type="button"
              onClick={handleSaveStory}
              className="min-h-[40px] rounded-2xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-deep"
            >
              {dict.labels.save}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="str-tar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'عنوان القصة (عربي) *' : 'Story Title (AR) *'}
              </label>
              <input
                id="str-tar"
                dir="rtl"
                value={storyForm.titleAr}
                onChange={(e) => setStoryForm((p) => ({ ...p, titleAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="str-ten" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'عنوان القصة (إنجليزي) *' : 'Story Title (EN) *'}
              </label>
              <input
                id="str-ten"
                dir="ltr"
                value={storyForm.titleEn}
                onChange={(e) => setStoryForm((p) => ({ ...p, titleEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="str-car" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'النص التوضيحي (عربي)' : 'Caption (AR)'}
              </label>
              <textarea
                id="str-car"
                dir="rtl"
                rows={3}
                value={storyForm.captionAr}
                onChange={(e) => setStoryForm((p) => ({ ...p, captionAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="str-cen" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'النص التوضيحي (إنجليزي)' : 'Caption (EN)'}
              </label>
              <textarea
                id="str-cen"
                dir="ltr"
                rows={3}
                value={storyForm.captionEn}
                onChange={(e) => setStoryForm((p) => ({ ...p, captionEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="str-cat-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'التصنيف (عربي)' : 'Category (AR)'}
              </label>
              <input
                id="str-cat-ar"
                dir="rtl"
                value={storyForm.categoryAr}
                onChange={(e) => setStoryForm((p) => ({ ...p, categoryAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="str-cat-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'التصنيف (إنجليزي)' : 'Category (EN)'}
              </label>
              <input
                id="str-cat-en"
                dir="ltr"
                value={storyForm.categoryEn}
                onChange={(e) => setStoryForm((p) => ({ ...p, categoryEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="str-auth-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'اسم الكاتب / المنسق (عربي)' : 'Author Name (AR)'}
              </label>
              <input
                id="str-auth-ar"
                dir="rtl"
                value={storyForm.authorNameAr}
                onChange={(e) => setStoryForm((p) => ({ ...p, authorNameAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="str-auth-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'اسم الكاتب / المنسق (إنجليزي)' : 'Author Name (EN)'}
              </label>
              <input
                id="str-auth-en"
                dir="ltr"
                value={storyForm.authorNameEn}
                onChange={(e) => setStoryForm((p) => ({ ...p, authorNameEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="str-role-ar" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الصفة / الوحدة (عربي)' : 'Author Role (AR)'}
              </label>
              <input
                id="str-role-ar"
                dir="rtl"
                value={storyForm.authorRoleAr}
                onChange={(e) => setStoryForm((p) => ({ ...p, authorRoleAr: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="str-role-en" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الصفة / الوحدة (إنجليزي)' : 'Author Role (EN)'}
              </label>
              <input
                id="str-role-en"
                dir="ltr"
                value={storyForm.authorRoleEn}
                onChange={(e) => setStoryForm((p) => ({ ...p, authorRoleEn: e.target.value }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="str-theme" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'السمة اللونية' : 'Accent Theme'}
              </label>
              <select
                id="str-theme"
                value={storyForm.accentTheme}
                onChange={(e) =>
                  setStoryForm((p) => ({ ...p, accentTheme: e.target.value as StoryAccentTheme }))
                }
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs font-bold"
              >
                {STORY_THEMES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {isAr ? t.ar : t.en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="str-dur" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'مدة العرض (ثوانٍ)' : 'Duration (Seconds)'}
              </label>
              <input
                id="str-dur"
                type="number"
                min={3}
                max={15}
                value={storyForm.durationSec}
                onChange={(e) => setStoryForm((p) => ({ ...p, durationSec: Number(e.target.value) }))}
                className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs font-bold"
              />
            </div>
            <div>
              <label htmlFor="str-path" className="mb-1 block text-xs font-bold text-ink">
                {isAr ? 'الرابط الداخلي' : 'Linked Website Path'}
              </label>
              <select
                id="str-path"
                value={storyForm.linkedPath}
                onChange={(e) => setStoryForm((p) => ({ ...p, linkedPath: e.target.value }))}
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs font-bold"
              >
                {LINKED_PATH_OPTIONS.map((opt) => (
                  <option key={opt.path} value={opt.path}>
                    {isAr ? opt.ar : opt.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="str-img" className="mb-1 block text-xs font-bold text-ink">
              {isAr ? 'رابط صورة الغلاف (اختياري)' : 'Cover Image URL (Optional)'}
            </label>
            <input
              id="str-img"
              dir="ltr"
              value={storyForm.imageUrl}
              onChange={(e) => setStoryForm((p) => ({ ...p, imageUrl: e.target.value }))}
              placeholder="https://reform.ps/uploads/..."
              className="w-full rounded-xl border border-border-strong px-3 py-2 text-xs"
            />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteStaffTarget)}
        onClose={() => setDeleteStaffTarget(null)}
        onConfirm={() => {
          if (!deleteStaffTarget) return;
          const res = deleteStaffProfile(deleteStaffTarget.id);
          setDeleteStaffTarget(null);
          if (res.ok) toast.success(isAr ? 'تم حذف ملف الموظف' : 'Employee removed');
          else toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
        }}
        variant="danger"
        title={isAr ? 'حذف ملف الموظف؟' : 'Delete Employee Profile?'}
        description={
          deleteStaffTarget ? (isAr ? deleteStaffTarget.nameAr : deleteStaffTarget.nameEn) : undefined
        }
        confirmLabel={dict.labels.delete}
        cancelLabel={dict.labels.cancel}
      />

      <ConfirmDialog
        open={Boolean(deleteStoryTarget)}
        onClose={() => setDeleteStoryTarget(null)}
        onConfirm={() => {
          if (!deleteStoryTarget) return;
          const res = deleteStory(deleteStoryTarget.id);
          setDeleteStoryTarget(null);
          if (res.ok) toast.success(isAr ? 'تم حذف القصة الميدانية' : 'Field story deleted');
          else toast.error(isAr ? (res.errorAr ?? 'خطأ') : (res.errorEn ?? 'Error'));
        }}
        variant="danger"
        title={isAr ? 'حذف القصة الميدانية؟' : 'Delete Field Story?'}
        description={
          deleteStoryTarget ? (isAr ? deleteStoryTarget.titleAr : deleteStoryTarget.titleEn) : undefined
        }
        confirmLabel={dict.labels.delete}
        cancelLabel={dict.labels.cancel}
      />
    </div>
  );
}
