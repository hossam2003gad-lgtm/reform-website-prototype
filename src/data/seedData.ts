import type { Locale } from '@/i18n';

export type PortalRole = 'comms_admin' | 'super_admin' | 'programs_meal' | 'partner';

export interface BilingualText {
  ar: string;
  en: string;
}

export interface ProgramItem {
  id: string;
  title: BilingualText;
  summary: BilingualText;
  targetGroup: BilingualText;
  coverage: BilingualText;
  accent: 'amber' | 'navy' | 'olive';
  participants: number;
}

export interface PublicationItem {
  id: string;
  category: 'research' | 'policy' | 'news' | 'factsheet';
  title: BilingualText;
  excerpt: BilingualText;
  body: BilingualText;
  publishedAt: string; // Strictly preserved when edited
  updatedAt?: string;
  editCount: number;
  author: string;
}

export interface VideoItem {
  id: string;
  category: 'documentary' | 'youth' | 'women' | 'governance';
  title: BilingualText;
  description: BilingualText;
  sourceType: 'embed' | 'upload_demo';
  embedUrl: string;
  duration: string;
  publishedAt: string;
}

export interface ImpactMetric {
  id: string;
  key: string;
  label: BilingualText;
  value: number;
  suffix: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: PortalRole;
  organization: string;
  isTrial?: boolean;
  createdAt: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export function pickLocalized(text: BilingualText, locale: Locale): string {
  return locale === 'ar' ? text.ar : text.en;
}

export const ROLE_LABELS: Record<PortalRole, { ar: string; en: string; descAr: string; descEn: string }> = {
  comms_admin: {
    ar: 'رئيسة وحدة الاتصال والتطوير',
    en: 'Head of Communications & Dev',
    descAr: 'تحرير المنشورات باللغتين، حماية تاريخ النشر الأصلي، وإدارة الفيديوهات.',
    descEn: 'Bilingual CMS publishing, original date lock, and media/video center.',
  },
  super_admin: {
    ar: 'الإدارة العليا ومسؤول المنصة',
    en: 'Executive Director / Super Admin',
    descAr: 'إشراف شامل على البوابات السبع لغات، جاهزية Kualo/Laravel، ومصفوفة الصلاحيات.',
    descEn: 'Full platform governance, 7-locale readiness, Kualo/Laravel SLA & user roles.',
  },
  programs_meal: {
    ar: 'منسق البرامج والمتابعة (MEAL)',
    en: 'Programs & MEAL Coordinator',
    descAr: 'تحديث عدادات الأثر الحية على الصفحة الرئيسية ومتابعة البرامج والمنشورات.',
    descEn: 'Live-update homepage impact counters, programs reach, and field briefs.',
  },
  partner: {
    ar: 'شريك مجتمعي / عضو شبابي',
    en: 'Community Partner / Youth Member',
    descAr: 'استعراض الموارد البحثية، متابعة المبادرات، وإرسال الملاحظات والاستفسارات.',
    descEn: 'Access open resources, program updates, and submit community feedback.',
  },
};

export const INITIAL_DEMO_USERS: UserAccount[] = [
  {
    id: 'usr-comms',
    name: 'Head of Communications & Development Unit',
    email: 'comms@reform.ps',
    password: 'Reform@2026',
    role: 'comms_admin',
    organization: 'REFORM Ramallah HQ',
    createdAt: '2026-01-10',
  },
  {
    id: 'usr-admin',
    name: 'Executive System Administrator',
    email: 'admin@reform.ps',
    password: 'Reform@2026',
    role: 'super_admin',
    organization: 'REFORM Executive Office',
    createdAt: '2026-01-10',
  },
  {
    id: 'usr-meal',
    name: 'MEAL & Research Coordinator',
    email: 'programs@reform.ps',
    password: 'Reform@2026',
    role: 'programs_meal',
    organization: 'REFORM Programs & Database Unit',
    createdAt: '2026-01-12',
  },
  {
    id: 'usr-partner',
    name: 'Youth Change Agent (Demo)',
    email: 'partner@reform.ps',
    password: 'Reform@2026',
    role: 'partner',
    organization: 'Community Partner Network',
    createdAt: '2026-02-01',
  },
];

export const INITIAL_IMPACT_METRICS: ImpactMetric[] = [
  {
    id: 'met-1',
    key: 'youth_women',
    label: { ar: 'شاب وشابة وامرأة مستفيدة', en: 'Youth & Women Empowered' },
    value: 14850,
    suffix: '+',
  },
  {
    id: 'met-2',
    key: 'dialogues',
    label: { ar: 'حوار مجتمعي ومبادرة محلية', en: 'Community Dialogues & Initiatives' },
    value: 340,
    suffix: '+',
  },
  {
    id: 'met-3',
    key: 'papers',
    label: { ar: 'دراسة وورقة سياسات منشورة', en: 'Research & Policy Publications' },
    value: 92,
    suffix: '+',
  },
  {
    id: 'met-4',
    key: 'cbo',
    label: { ar: 'هيئة محلية ومؤسسة شريكة', en: 'Partner Municipalities & CBOs' },
    value: 68,
    suffix: '+',
  },
];

export const INITIAL_PROGRAMS: ProgramItem[] = [
  {
    id: 'prog-youth',
    title: {
      ar: 'برنامج «الشباب هم التغيير» والقيادة المدنية',
      en: '“Youth Are the Change” & Civic Leadership',
    },
    summary: {
      ar: 'تأهيل الشباب والشابات (19–29 عاماً) في المناطق المهمشة ومخيمات اللجوء ومناطق (ج) لقيادة حملات المناصرة والمساءلة المجتمعية.',
      en: 'Equipping marginalized young Palestinians (ages 19–29) in rural villages, refugee camps, and Area C with lobbying, advocacy, and civic participation tools.',
    },
    targetGroup: { ar: 'الشباب والناشطون (19–29 عاماً)', en: 'Marginalized Youth (19–29)' },
    coverage: { ar: 'الضفة الغربية وقطاع غزة', en: 'West Bank & Gaza Strip' },
    accent: 'amber',
    participants: 5400,
  },
  {
    id: 'prog-women',
    title: {
      ar: 'تمكين النساء والعدالة الجندرية في الهيئات المحلية',
      en: 'Women’s Leadership & Local Council Inclusion (GAP)',
    },
    summary: {
      ar: 'تعزيز وصول النساء لمواقع صنع القرار، وتنفيذ تدقيق النوع الاجتماعي في البلديات، ودعم المشاريع الصغيرة والمتناهية الصغر بقيادة نسوية.',
      en: 'Closing gender gaps in public leadership through municipal gender audits, policy advocacy, and support for women-led micro-enterprises.',
    },
    targetGroup: { ar: 'النساء القياديات وعضوات المجالس', en: 'Women Leaders & Council Members' },
    coverage: { ar: 'البلديات والقرى الريفية', en: 'Municipalities & Rural Communities' },
    accent: 'olive',
    participants: 4120,
  },
  {
    id: 'prog-cohesion',
    title: {
      ar: 'منهجية التحول الاجتماعي والتماسك المجتمعي',
      en: 'Social Transformation & Community Cohesion',
    },
    summary: {
      ar: 'توظيف القيادة التكيفية والمساحات الثقافية الآمنة لتفكيك الحواجز الاجتماعية وتخفيف النزاعات المحلية وبناء التضامن الاجتماعي.',
      en: 'Applying adaptive leadership and safe cultural spaces to mitigate local conflicts, bridge social fault lines, and foster solidarity.',
    },
    targetGroup: { ar: 'الأندية الشبابية والمجتمعات المحلية', en: 'Cultural Clubs & Local Communities' },
    coverage: { ar: '48 تجمعاً مهمشاً', en: '48 Marginalized Localities' },
    accent: 'navy',
    participants: 3280,
  },
  {
    id: 'prog-governance',
    title: {
      ar: 'الحوكمة الرشيدة وقاعدة بيانات صناع القرار',
      en: 'Good Governance & Decision-Maker Knowledge Base',
    },
    summary: {
      ar: 'إعداد أوراق السياسات والدراسات المسحية لتوفير قاعدة بيانات موثوقة لصناع القرار السياسي والإداري في فلسطين.',
      en: 'Producing empirical research, policy briefs, and reliable public-utility datasets for Palestinian administrative and political decision-makers.',
    },
    targetGroup: { ar: 'صناع القرار والهيئات العامة', en: 'Policy Makers & Public Utilities' },
    coverage: { ar: 'المستوى الوطني والمحلي', en: 'National & Municipal Level' },
    accent: 'amber',
    participants: 2050,
  },
];

export const INITIAL_PUBLICATIONS: PublicationItem[] = [
  {
    id: 'pub-1',
    category: 'policy',
    title: {
      ar: 'ورقة سياسات: توسيع وصول الشباب والنساء إلى الخدمات العامة في المناطق المهمشة',
      en: 'Policy Brief: Expanding Equal Youth & Women Access to Public Utilities',
    },
    excerpt: {
      ar: 'توصيات عملية لتعزيز الشراكة بين المجالس القروية ومجموعات الضغط الشبابية لضمان عدالة توزيع الخدمات الأساسية.',
      en: 'Actionable recommendations for strengthening municipal accountability and inclusive public service delivery in hard-to-reach localities.',
    },
    body: {
      ar: 'تتناول هذه الورقة التحديات البنيوية التي تواجه التجمعات المهمشة في الوصول إلى المرافق العامة، وتقترح آليات تشاركية لدمج الشباب والنساء في لجان التخطيط المحلي ومراقبة الأداء. كما توثق الورقة مؤشرات قابلة للقياس لدعم صناع القرار.',
      en: 'This policy brief examines structural barriers limiting marginalized communities from equal access to public utilities, proposing participatory planning committees where youth and women co-monitor municipal service quality.',
    },
    publishedAt: '2025-11-14',
    editCount: 0,
    author: 'REFORM Research Unit',
  },
  {
    id: 'pub-2',
    category: 'research',
    title: {
      ar: 'دراسة مسحية: أثر القيادة التكيفية في تخفيف النزاعات المجتمعية وبناء السلم الأهلي',
      en: 'Empirical Study: Adaptive Leadership in Local Conflict Mitigation',
    },
    excerpt: {
      ar: 'قراءة تحليلية لـ 35 مبادرة حوار مجتمعي نفذتها فرق ريفورم خلال العام الماضي في الضفة الغربية وقطاع غزة.',
      en: 'Analytical assessment of 35 community dialogue initiatives facilitated across marginalized neighborhoods and camps.',
    },
    body: {
      ar: 'استندت الدراسة إلى مقابلات معمقة ومجموعات بؤرية مع ميسرين مجتمعيين وقيادات محلية، وأظهرت تحسناً ملموساً في الثقة المتبادلة وفاعلية أنظمة الإنذار المبكر للنزاعات عند إشراك الفئات غير الممثلة.',
      en: 'Based on focus groups with community facilitators and local actors, the study demonstrates measurable gains in social cohesion when marginalized voices co-design early conflict-response mechanisms.',
    },
    publishedAt: '2026-03-22',
    editCount: 0,
    author: 'REFORM Social Transformation Team',
  },
  {
    id: 'pub-3',
    category: 'news',
    title: {
      ar: 'إطلاق سلسلة الورش التدريبية للمبادرات الشبابية ومشاريع المساءلة الاجتماعية',
      en: 'Launch of Community Accountability & Youth Advocacy Workshops',
    },
    excerpt: {
      ar: 'اختتمت ريفورم المرحلة الأولى من تدريب 120 ناشطاً شاباً على أدوات المناصرة والرقابة المدنية.',
      en: 'REFORM concluded the first cohort training 120 youth activists in civic lobbying and public accountability tools.',
    },
    body: {
      ar: 'شارك المتدربون في محاكاة عملية لإعداد أوراق الموقف، وإدارة جلسات الاستماع العامة مع الهيئات المحلية، وبناء تحالفات مجتمعية مدافعة عن الحقوق الاقتصادية والاجتماعية.',
      en: 'Participants engaged in practical simulations covering position paper drafting, public hearing facilitation with local councils, and coalition building.',
    },
    publishedAt: '2026-06-10',
    editCount: 0,
    author: 'Communications & Development Unit',
  },
  {
    id: 'pub-4',
    category: 'factsheet',
    title: {
      ar: 'ورقة حقائق: مؤشرات المشاركة السياسية والإدارية للنساء في المجالس المحلية',
      en: 'Factsheet: Women’s Civic & Administrative Representation Indicators',
    },
    excerpt: {
      ar: 'بيانات محدثة حول التمثيل الفعلي في اللجان البلدية وأبرز الفجوات التشريعية والتنظيمية.',
      en: 'Updated dataset tracking women’s representation across local governance committees and policy gaps.',
    },
    body: {
      ar: 'تقدم ورقة الحقائق ملخصاً رقمياً سريعاً لصناع القرار والإعلام حول نسب المشاركة الفعلية وتوصيات الموازنات المستجيبة للنوع الاجتماعي.',
      en: 'Provides a concise statistical snapshot for decision-makers and civil society advocates tracking gender-responsive municipal budgeting.',
    },
    publishedAt: '2026-09-05',
    editCount: 0,
    author: 'REFORM Database & MEAL Team',
  },
];

export const INITIAL_VIDEOS: VideoItem[] = [
  {
    id: 'vid-1',
    category: 'documentary',
    title: {
      ar: 'التحول الاجتماعي: كيف يصنع الشباب التغيير في التجمعات المهمشة؟',
      en: 'Social Transformation: Youth Driving Local Change in Palestine',
    },
    description: {
      ar: 'تقرير مرئي يوثق قصص نجاح مبادرات الشباب في تحسين الخدمات المحلية وتعزيز المشاركة المجتمعية.',
      en: 'Field documentary highlighting youth-led initiatives strengthening civic participation and solidarity.',
    },
    sourceType: 'embed',
    embedUrl: 'https://www.youtube.com/embed/aqz-KE-bpKQ',
    duration: '04:18',
    publishedAt: '2026-05-19',
  },
  {
    id: 'vid-2',
    category: 'women',
    title: {
      ar: 'المرأة والهيئات المحلية — نحو سياسات بلدية عادلة وشاملة',
      en: 'Women in Local Councils — Inclusive Municipal Governance',
    },
    description: {
      ar: 'مقابلات مع قيادات نسوية حول تجربة تدقيق النوع الاجتماعي وبناء قدرات المشاريع النسوية.',
      en: 'Interviews with women leaders sharing outcomes from municipal gender audits and capacity workshops.',
    },
    sourceType: 'embed',
    embedUrl: 'https://www.youtube.com/embed/ScMzIvxBSi4',
    duration: '03:42',
    publishedAt: '2026-07-11',
  },
  {
    id: 'vid-3',
    category: 'governance',
    title: {
      ar: 'جلسات المساءلة المجتمعية: حوار مباشر بين المواطنين وصناع القرار',
      en: 'Social Accountability Hearings: Citizens & Local Officials',
    },
    description: {
      ar: 'لقطات من جلسات الحوار المفتوح لتعزيز الشفافية وجودة الخدمات العامة.',
      en: 'Highlights from public dialogue sessions advancing transparency and utility access.',
    },
    sourceType: 'upload_demo',
    embedUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    duration: '01:15',
    publishedAt: '2026-08-27',
  },
];

export const SEARCHABLE_PAGES: Array<{
  path: string;
  title: BilingualText;
  summary: BilingualText;
}> = [
  {
    path: '/',
    title: { ar: 'الصفحة الرئيسية — REFORM', en: 'Home — REFORM Palestine' },
    summary: { ar: 'الرؤية، الأثر بالأرقام، البرامج الاستراتيجية، والمكتبة', en: 'Mission, 3D impact overview, programs & library' },
  },
  {
    path: '/about',
    title: { ar: 'عن مؤسسة ريفورم وبنية Kualo/Laravel', en: 'About REFORM & Kualo/Laravel Architecture' },
    summary: { ar: 'منهجية التحول الاجتماعي، المقر في رام الله، وخطة الترحيل والدعم لـ 12 شهراً', en: 'Social transformation methodology, Ramallah HQ & 12-month SLA' },
  },
  {
    path: '/programs',
    title: { ar: 'البرامج الاستراتيجية للتمكين', en: 'Strategic Empowerment Programs' },
    summary: { ar: 'برامج الشباب، تمكين النساء، التماسك المجتمعي، والحوكمة الرشيدة', en: 'Youth, women leadership, social cohesion & governance' },
  },
  {
    path: '/publications',
    title: { ar: 'المكتبة البحثية وأوراق السياسات', en: 'Publications, Research & Policy Library' },
    summary: { ar: 'دراسات، أوراق سياسات، أخبار، وأوراق حقائق بتواريخ نشر محمية', en: 'Studies, policy briefs, news & factsheets with date preservation' },
  },
  {
    path: '/media',
    title: { ar: 'مركز الفيديو والإعلام', en: 'Media & Video Center' },
    summary: { ar: 'فيديوهات ميدانية وتقارير مرئية عالية الأداء', en: 'Field documentaries and embedded/uploaded videos' },
  },
  {
    path: '/login',
    title: { ar: 'بوابة الدخول والتسجيل التجريبي', en: 'Control Portals Login & Trial Registration' },
    summary: { ar: 'دخول فوري بـ 4 أدوار أو إنشاء حساب تجريبي جديد', en: '1-click demo role access or trial account registration' },
  },
];
