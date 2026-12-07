import type { Locale } from './config';

export interface TranslationDict {
  brand: {
    name: string;
    fullName: string;
    shortSub: string;
    slogan: string;
    ramallahOffice: string;
    gazaOffice: string;
    poBox: string;
    phone: string;
    telefax: string;
    whatsapp: string;
    email: string;
    website: string;
  };
  nav: {
    home: string;
    about: string;
    programs: string;
    knowledge: string;
    publications: string;
    news: string;
    media: string;
    partners: string;
    opportunities: string;
    getInvolved: string;
    contact: string;
    portals: string;
    login: string;
    search: string;
    explore: string;
    language: string;
    skipToContent: string;
    openMenu: string;
    closeMenu: string;
    accessibility: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaPrograms: string;
    ctaPublications: string;
    ctaSearch: string;
    ctaContact: string;
    foundedBadge: string;
  };
  sections: {
    impactTitle: string;
    impactSub: string;
    programsTitle: string;
    programsSub: string;
    viewAllPrograms: string;
    newsTitle: string;
    newsSub: string;
    viewAllNews: string;
    pubsTitle: string;
    pubsSub: string;
    viewAllPubs: string;
    videosTitle: string;
    videosSub: string;
    viewAllVideos: string;
    partnersTitle: string;
    partnersSub: string;
    viewAllPartners: string;
    opportunitiesTitle: string;
    opportunitiesSub: string;
    viewAllOpportunities: string;
    portalsBannerTitle: string;
    portalsBannerSub: string;
    portalsBannerBtn: string;
    portalsApplyBtn: string;
  };
  labels: {
    publishedOn: string;
    updatedOn: string;
    originalDateProtected: string;
    revisionHistory: string;
    readMore: string;
    watchVideo: string;
    downloadPdf: string;
    openSource: string;
    share: string;
    print: string;
    copyLink: string;
    copyCitation: string;
    copied: string;
    backToList: string;
    close: string;
    targetGroup: string;
    coverage: string;
    duration: string;
    author: string;
    year: string;
    category: string;
    tags: string;
    status: string;
    actions: string;
    searchPlaceholder: string;
    searchEmpty: string;
    searchHint: string;
    all: string;
    filterBy: string;
    clearFilters: string;
    resultsCount: string;
    noResults: string;
    loading: string;
    save: string;
    savePublish: string;
    cancel: string;
    delete: string;
    edit: string;
    create: string;
    preview: string;
    confirm: string;
    reset: string;
    exportJson: string;
    importJson: string;
    featured: string;
    pinnedToHero: string;
    requiredField: string;
    reasonLabel: string;
    reasonPlaceholder: string;
    trackingCode: string;
  };
  accessibility: {
    title: string;
    buttonLabel: string;
    fontSize: string;
    highContrast: string;
    reducedMotion: string;
    underlineLinks: string;
    reset: string;
    on: string;
    off: string;
  };
  auth: {
    gatewayTitle: string;
    gatewaySubtitle: string;
    signInTab: string;
    quickDemoTab: string;
    registerTab: string;
    email: string;
    password: string;
    fullName: string;
    organization: string;
    role: string;
    signInBtn: string;
    registerBtn: string;
    enterPortal: string;
    backToSite: string;
    invalidCreds: string;
    emailExists: string;
    sandboxNotice: string;
  };
  portal: {
    title: string;
    switchRole: string;
    switchPortal: string;
    publicSite: string;
    logout: string;
    notifications: string;
    markAllRead: string;
    noNotifications: string;
    tabs: {
      overview: string;
      cms: string;
      navigation: string;
      pages: string;
      media: string;
      programs: string;
      inbox: string;
      users: string;
      settings: string;
      handover: string;
      partnerView: string;
      youthView: string;
    };
  };
  footer: {
    aboutHeading: string;
    quickLinksHeading: string;
    programsHeading: string;
    connectHeading: string;
    newsletterTitle: string;
    newsletterSubtitle: string;
    newsletterPlaceholder: string;
    newsletterBtn: string;
    newsletterSuccess: string;
    rights: string;
    address: string;
    privacy: string;
    accessibilityLink: string;
  };
}

export const TRANSLATIONS: Record<Locale, TranslationDict> = {
  ar: {
    brand: {
      name: 'REFORM',
      fullName: 'المؤسسة الفلسطينية للتمكين والتنمية المحلية',
      shortSub: 'التمكين والتنمية المحلية — فلسطين',
      slogan: 'نحو مشاركة مجتمعية فاعلة وتنمية محلية شاملة وعدالة اجتماعية في فلسطين',
      ramallahOffice: 'عمارة الطيراوي، الطابق الثاني، الماصيون، رام الله، فلسطين',
      gazaOffice: 'مجمع الرحاب، الطابق الثالث، السرايا، غزة، فلسطين',
      poBox: 'ص.ب: 4455، رام الله، فلسطين',
      phone: '+970 2 2966646',
      telefax: '+970 2 2966645',
      whatsapp: '+970 592 333 231',
      email: 'info@reform.ps',
      website: 'www.reform.ps',
    },
    nav: {
      home: 'الرئيسية',
      about: 'عن ريفورم',
      programs: 'البرامج',
      knowledge: 'المعرفة والإعلام',
      publications: 'الإصدارات والأبحاث',
      news: 'الأخبار والتحديثات',
      media: 'مركز الإعلام والفيديو',
      partners: 'الشركاء والمانحون',
      opportunities: 'الفرص والعطاءات',
      getInvolved: 'شارك معنا',
      contact: 'تواصل معنا',
      portals: 'البوابات',
      login: 'دخول البوابات',
      search: 'بحث في الموقع',
      explore: 'استكشف',
      language: 'اللغة',
      skipToContent: 'الانتقال مباشرة إلى المحتوى الرئيسي',
      openMenu: 'فتح قائمة التنقل',
      closeMenu: 'إغلاق قائمة التنقل',
      accessibility: 'أدوات سهولة الوصول',
    },
    hero: {
      eyebrow: 'المؤسسة الفلسطينية للتمكين والتنمية المحلية • تأسست عام 2012',
      title: 'تمكين الفئات المهمشة وبناء تنمية محلية شاملة في فلسطين',
      subtitle:
        'تعمل مؤسسة ريفورم على تعزيز المشاركة الاجتماعية والسياسية للشباب والنساء والفئات المهمشة، وتقوية الحوكمة المحلية التشاركية، وتوفير قاعدة معرفية موثوقة لصناع القرار في فلسطين.',
      ctaPrograms: 'استكشف برامجنا',
      ctaPublications: 'مكتبة الإصدارات والأبحاث',
      ctaSearch: 'ابحث في الموقع (Ctrl+K)',
      ctaContact: 'تواصل معنا',
      foundedBadge: 'منذ عام 2012 • رام الله وغزة',
    },
    sections: {
      impactTitle: 'الأثر المجتمعي بالأرقام',
      impactSub: 'مؤشرات موثقة لحجم التدخلات والمبادرات والبرامج المنفذة في الضفة الغربية وقطاع غزة.',
      programsTitle: 'البرامج الاستراتيجية والمبادرات',
      programsSub: 'برامج متكاملة في التنوع والتناغم المجتمعي، والحوكمة والسياسات العامة، وتمكين الشباب والنساء.',
      viewAllPrograms: 'عرض جميع البرامج',
      newsTitle: 'أحدث الأخبار والأنشطة الميدانية',
      newsSub: 'تغطية مباشرة للمبادرات المجتمعية والمؤتمرات والحملات والتحديثات الرسمية لمؤسسة ريفورم.',
      viewAllNews: 'جميع الأخبار والتحديثات',
      pubsTitle: 'مكتبة الإصدارات والأبحاث وأوراق السياسات',
      pubsSub: 'دراسات محكّمة، تقارير رقابة، أدلة تدريبية، وأوراق سياسات متاحة للاطلاع والتحميل بصيغة PDF.',
      viewAllPubs: 'تصفح المكتبة الكاملة',
      videosTitle: 'مركز الفيديو والتوثيق المرئي',
      videosSub: 'مواد مرئية وتقارير ميدانية وجلسات حوارية توثق صوت المجتمع ومبادرات التمكين المحلي.',
      viewAllVideos: 'جميع الفيديوهات',
      partnersTitle: 'الشركاء والمانحون',
      partnersSub: 'شراكات استراتيجية مع مؤسسات دولية وهيئات محلية ومنظمات مجتمع مدني لتعزيز الصمود والتنمية.',
      viewAllPartners: 'دليل الشركاء والمانحين',
      opportunitiesTitle: 'الفرص المفتوحة والعطاءات',
      opportunitiesSub: 'العطاءات وطلبات عروض الأسعار، الوظائف الشاغرة، وبرامج التطوع والزمالات الشبابية.',
      viewAllOpportunities: 'استعراض كافة الفرص',
      portalsBannerTitle: 'البوابات المؤسسية وفضاءات التعاون',
      portalsBannerSub:
        'منصات مخصصة لفريق العمل والتحرير، ووحدة البرامج والمتابعة والتقييم، والشركاء والمانحين، والشباب والمتطوعين.',
      portalsBannerBtn: 'الدخول إلى البوابات',
      portalsApplyBtn: 'انضم كمتطوع أو شريك',
    },
    labels: {
      publishedOn: 'تاريخ النشر الأصلي',
      updatedOn: 'آخر تحديث',
      originalDateProtected: 'تاريخ النشر الأصلي محفوظ',
      revisionHistory: 'سجل التعديلات',
      readMore: 'اقرأ المزيد',
      watchVideo: 'مشاهدة الفيديو',
      downloadPdf: 'تحميل الملف (PDF)',
      openSource: 'فتح المصدر الأصلي',
      share: 'مشاركة',
      print: 'طباعة',
      copyLink: 'نسخ الرابط',
      copyCitation: 'نسخ التوثيق',
      copied: 'تم النسخ',
      backToList: 'العودة إلى القائمة',
      close: 'إغلاق',
      targetGroup: 'الفئة المستهدفة',
      coverage: 'النطاق الجغرافي',
      duration: 'المدة',
      author: 'إعداد',
      year: 'السنة',
      category: 'التصنيف',
      tags: 'الوسوم',
      status: 'الحالة',
      actions: 'الإجراءات',
      searchPlaceholder: 'ابحث في البرامج، الأبحاث، الأخبار، الفيديوهات، والفرص...',
      searchEmpty: 'لم يتم العثور على نتائج مطابقة لبحثك.',
      searchHint: 'جرّب كلمات مفتاحية مثل: الحوكمة، الشباب، التقرير السنوي، البلديات، المرأة',
      all: 'الكل',
      filterBy: 'تصفية حسب',
      clearFilters: 'مسح التصفية',
      resultsCount: 'نتيجة',
      noResults: 'لا توجد عناصر مطابقة للخيارات المحددة حالياً.',
      loading: 'جارٍ التحميل...',
      save: 'حفظ',
      savePublish: 'حفظ ونشر',
      cancel: 'إلغاء',
      delete: 'حذف',
      edit: 'تعديل',
      create: 'إضافة جديد',
      preview: 'معاينة',
      confirm: 'تأكيد',
      reset: 'استعادة الافتراضي',
      exportJson: 'تصدير نسخة احتياطية (JSON)',
      importJson: 'استيراد نسخة احتياطية',
      featured: 'مميز',
      pinnedToHero: 'مثبت في الرئيسية',
      requiredField: 'حقل مطلوب',
      reasonLabel: 'السبب أو الملاحظة',
      reasonPlaceholder: 'يرجى توضيح السبب قبل التأكيد...',
      trackingCode: 'رمز المتابعة',
    },
    accessibility: {
      title: 'أدوات سهولة الوصول',
      buttonLabel: 'خيارات سهولة الوصول',
      fontSize: 'حجم النص',
      highContrast: 'تباين عالٍ',
      reducedMotion: 'تقليل الحركة',
      underlineLinks: 'تسطير الروابط',
      reset: 'إعادة ضبط الإعدادات',
      on: 'مفعّل',
      off: 'متوقف',
    },
    auth: {
      gatewayTitle: 'بوابات مؤسسة ريفورم الرقمية',
      gatewaySubtitle: 'اختر البوابة المناسبة لدورك المؤسسي أو سجّل الدخول للوصول إلى مساحة العمل الخاصة بك.',
      signInTab: 'تسجيل الدخول',
      quickDemoTab: 'دخول البوابات التفاعلي',
      registerTab: 'تسجيل حساب جديد',
      email: 'البريد الإلكتروني',
      password: 'كلمة المرور',
      fullName: 'الاسم الكامل',
      organization: 'المؤسسة أو الجهة',
      role: 'نوع البوابة / الدور',
      signInBtn: 'دخول إلى البوابة',
      registerBtn: 'إنشاء الحساب والدخول',
      enterPortal: 'دخول البوابة',
      backToSite: 'العودة إلى الموقع العام',
      invalidCreds: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      emailExists: 'هذا البريد الإلكتروني مسجل مسبقاً.',
      sandboxNotice: 'وضع المعاينة التفاعلية يتيح اختبار صلاحيات كل بوابة بشكل مستقل وآمن داخل المتصفح.',
    },
    portal: {
      title: 'بوابات ريفورم المؤسسية',
      switchRole: 'تبديل الدور',
      switchPortal: 'تبديل البوابة',
      publicSite: 'الموقع العام',
      logout: 'تسجيل الخروج',
      notifications: 'الإشعارات',
      markAllRead: 'تحديد الكل كمقروء',
      noNotifications: 'لا توجد إشعارات جديدة حالياً.',
      tabs: {
        overview: 'نظرة عامة',
        cms: 'استوديو النشر والمحتوى',
        navigation: 'محرر القوائم والتنقل',
        pages: 'محرر الصفحات والشرائح',
        media: 'مكتبة الفيديو والإعلام',
        programs: 'البرامج والمتابعة والتقييم',
        inbox: 'صندوق الطلبات والرسائل',
        users: 'المستخدمون والصلاحيات',
        settings: 'إعدادات الموقع والنسخ الاحتياطي',
        handover: 'دليل الإدارة والاستضافة',
        partnerView: 'بوابة الشركاء والمانحين',
        youthView: 'بوابة الشباب والمتطوعين',
      },
    },
    footer: {
      aboutHeading: 'عن مؤسسة ريفورم',
      quickLinksHeading: 'روابط سريعة',
      programsHeading: 'البرامج والمعرفة',
      connectHeading: 'تواصل معنا',
      newsletterTitle: 'النشرة البريدية لمؤسسة ريفورم',
      newsletterSubtitle: 'اشترك لتصلك أحدث الأبحاث وأوراق السياسات والفرص المفتوحة.',
      newsletterPlaceholder: 'أدخل بريدك الإلكتروني',
      newsletterBtn: 'اشتراك',
      newsletterSuccess: 'شكراً لاشتراكك في النشرة البريدية لمؤسسة ريفورم.',
      rights: '© 2026 المؤسسة الفلسطينية للتمكين والتنمية المحلية (REFORM). جميع الحقوق محفوظة.',
      address: 'ص.ب: 4455 • عمارة الطيراوي، الطابق الثاني، الماصيون، رام الله، فلسطين',
      privacy: 'سياسة الخصوصية والحوكمة',
      accessibilityLink: 'بيان سهولة الوصول',
    },
  },
  en: {
    brand: {
      name: 'REFORM',
      fullName: 'The Palestinian Association for Empowerment and Local Development',
      shortSub: 'Empowerment & Local Development — Palestine',
      slogan: 'Advancing inclusive participation, local governance, and social transformation in Palestine',
      ramallahOffice: 'Tirawi Building, 2nd Floor, Al-Masyoun, Ramallah, Palestine',
      gazaOffice: 'Al-Rehab Complex, 3rd Floor, Al-Saraya, Gaza, Palestine',
      poBox: 'P.O. Box: 4455, Ramallah, Palestine',
      phone: '+970 2 2966646',
      telefax: '+970 2 2966645',
      whatsapp: '+970 592 333 231',
      email: 'info@reform.ps',
      website: 'www.reform.ps',
    },
    nav: {
      home: 'Home',
      about: 'About REFORM',
      programs: 'Programs',
      knowledge: 'Knowledge & Media',
      publications: 'Publications & Research',
      news: 'News & Updates',
      media: 'Media & Video Center',
      partners: 'Partners & Donors',
      opportunities: 'Opportunities & Tenders',
      getInvolved: 'Get Involved',
      contact: 'Contact Us',
      portals: 'Portals',
      login: 'Portal Sign In',
      search: 'Search Website',
      explore: 'Explore',
      language: 'Language',
      skipToContent: 'Skip to main content',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
      accessibility: 'Accessibility tools',
    },
    hero: {
      eyebrow: 'Palestinian Association for Empowerment & Local Development • Est. 2012',
      title: 'Empowering Marginalized Communities and Advancing Inclusive Local Development in Palestine',
      subtitle:
        'REFORM works to strengthen the social and political participation of youth, women, and underserved groups, promote participatory local governance, and provide reliable evidence for decision-makers across Palestine.',
      ctaPrograms: 'Explore Programs',
      ctaPublications: 'Research & Policy Library',
      ctaSearch: 'Search Website (Ctrl+K)',
      ctaContact: 'Contact Us',
      foundedBadge: 'Established 2012 • Ramallah & Gaza',
    },
    sections: {
      impactTitle: 'Community Impact in Numbers',
      impactSub: 'Verified indicators of outreach, local initiatives, and research across the West Bank and Gaza Strip.',
      programsTitle: 'Strategic Programs & Initiatives',
      programsSub: 'Core programmes advancing Diversity & Cohesion, Governance & Public Policy, and Youth & Women Leadership.',
      viewAllPrograms: 'View All Programs',
      newsTitle: 'Latest News & Field Updates',
      newsSub: 'Direct updates from REFORM community initiatives, conferences, advocacy campaigns, and official channels.',
      viewAllNews: 'All News & Updates',
      pubsTitle: 'Publications, Policy Papers & Research',
      pubsSub: 'Peer-reviewed studies, monitoring reports, training manuals, and policy briefs available to read and download.',
      viewAllPubs: 'Browse Full Library',
      videosTitle: 'Video & Documentary Center',
      videosSub: 'Field documentaries, community dialogues, and civic awareness media amplifying local voices.',
      viewAllVideos: 'All Videos',
      partnersTitle: 'Partners & Donors',
      partnersSub: 'Strategic partnerships with international agencies, local municipalities, and civil society organizations.',
      viewAllPartners: 'Partners & Donors Directory',
      opportunitiesTitle: 'Open Opportunities & Tenders',
      opportunitiesSub: 'Procurement tenders and RFQs, career vacancies, and youth volunteering & fellowship calls.',
      viewAllOpportunities: 'Browse All Opportunities',
      portalsBannerTitle: 'Institutional Portals & Collaboration Spaces',
      portalsBannerSub:
        'Dedicated workspaces for communications & CMS editors, programs & MEAL teams, donors & partners, and youth volunteers.',
      portalsBannerBtn: 'Open Portals Gateway',
      portalsApplyBtn: 'Volunteer or Partner',
    },
    labels: {
      publishedOn: 'Original Publication Date',
      updatedOn: 'Last Updated',
      originalDateProtected: 'Original publication date preserved',
      revisionHistory: 'Revision History',
      readMore: 'Read More',
      watchVideo: 'Watch Video',
      downloadPdf: 'Download PDF',
      openSource: 'View Original Source',
      share: 'Share',
      print: 'Print',
      copyLink: 'Copy Link',
      copyCitation: 'Copy Citation',
      copied: 'Copied',
      backToList: 'Back to List',
      close: 'Close',
      targetGroup: 'Target Group',
      coverage: 'Geographic Coverage',
      duration: 'Duration',
      author: 'Author',
      year: 'Year',
      category: 'Category',
      tags: 'Tags',
      status: 'Status',
      actions: 'Actions',
      searchPlaceholder: 'Search programs, publications, news, videos, and opportunities...',
      searchEmpty: 'No matching results found for your query.',
      searchHint: 'Try keywords like: governance, youth, annual report, municipalities, women',
      all: 'All',
      filterBy: 'Filter by',
      clearFilters: 'Clear filters',
      resultsCount: 'results',
      noResults: 'No items match the selected filters right now.',
      loading: 'Loading...',
      save: 'Save',
      savePublish: 'Save & Publish',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      create: 'Create New',
      preview: 'Preview',
      confirm: 'Confirm',
      reset: 'Reset to Defaults',
      exportJson: 'Export Backup (JSON)',
      importJson: 'Import Backup',
      featured: 'Featured',
      pinnedToHero: 'Pinned to Hero',
      requiredField: 'Required field',
      reasonLabel: 'Reason / Note',
      reasonPlaceholder: 'Please provide a brief reason before confirming...',
      trackingCode: 'Tracking Code',
    },
    accessibility: {
      title: 'Accessibility Tools',
      buttonLabel: 'Accessibility preferences',
      fontSize: 'Text Size',
      highContrast: 'High Contrast',
      reducedMotion: 'Reduced Motion',
      underlineLinks: 'Underline Links',
      reset: 'Reset Preferences',
      on: 'On',
      off: 'Off',
    },
    auth: {
      gatewayTitle: 'REFORM Institutional Portals',
      gatewaySubtitle: 'Select your institutional workspace or sign in to access role-based tools and resources.',
      signInTab: 'Sign In',
      quickDemoTab: 'Interactive Portal Access',
      registerTab: 'Create Account',
      email: 'Email Address',
      password: 'Password',
      fullName: 'Full Name',
      organization: 'Organization / Affiliation',
      role: 'Portal Role',
      signInBtn: 'Sign In to Portal',
      registerBtn: 'Create Account & Enter',
      enterPortal: 'Enter Portal',
      backToSite: 'Back to Public Website',
      invalidCreds: 'Invalid email address or password.',
      emailExists: 'An account with this email already exists.',
      sandboxNotice: 'Interactive sandbox mode lets you evaluate each role-based portal safely inside your browser.',
    },
    portal: {
      title: 'REFORM Institutional Portals',
      switchRole: 'Switch Role',
      switchPortal: 'Switch Portal',
      publicSite: 'Public Website',
      logout: 'Sign Out',
      notifications: 'Notifications',
      markAllRead: 'Mark all read',
      noNotifications: 'No new notifications at the moment.',
      tabs: {
        overview: 'Overview',
        cms: 'Publishing & CMS Studio',
        navigation: 'Navigation & Menu Builder',
        pages: 'Pages & Hero Slides',
        media: 'Video & Media Center',
        programs: 'Programs & MEAL',
        inbox: 'Submissions & Inbox',
        users: 'Users & Permissions',
        settings: 'Site Settings & Backup',
        handover: 'CMS Guide & Hosting',
        partnerView: 'Partners & Donors View',
        youthView: 'Youth & Volunteers View',
      },
    },
    footer: {
      aboutHeading: 'About REFORM',
      quickLinksHeading: 'Quick Links',
      programsHeading: 'Programs & Knowledge',
      connectHeading: 'Contact & Offices',
      newsletterTitle: 'REFORM Newsletter',
      newsletterSubtitle: 'Subscribe to receive our latest research, policy briefs, and open calls.',
      newsletterPlaceholder: 'Enter your email address',
      newsletterBtn: 'Subscribe',
      newsletterSuccess: 'Thank you for subscribing to the REFORM newsletter.',
      rights: '© 2026 The Palestinian Association for Empowerment and Local Development (REFORM). All rights reserved.',
      address: 'P.O. Box 4455 • Tirawi Building, 2nd Floor, Al-Masyoun, Ramallah, Palestine',
      privacy: 'Governance & Privacy',
      accessibilityLink: 'Accessibility Statement',
    },
  },
};

/* ==========================================================================
   Strict Bilingual Lookup Helpers (prevents raw English slugs leaking in AR)
   ========================================================================== */

const CATEGORY_MAP: Record<string, { ar: string; en: string }> = {
  research: { ar: 'دراسات وأبحاث', en: 'Research & Studies' },
  policy: { ar: 'أوراق سياسات', en: 'Policy Briefs' },
  factsheet: { ar: 'أوراق حقائق', en: 'Factsheets' },
  report: { ar: 'تقارير رسمية', en: 'Official Reports' },
  annual_report: { ar: 'التقارير السنوية', en: 'Annual Reports' },
  manual: { ar: 'أدلة تدريبية ومنهجية', en: 'Guides & Manuals' },
  news: { ar: 'أخبار ميدانية', en: 'Field News' },
  campaign: { ar: 'حملات ومناصرة', en: 'Campaigns & Advocacy' },
  event: { ar: 'مؤتمرات وفعاليات', en: 'Events & Conferences' },
  social: { ar: 'تحديثات التواصل الاجتماعي', en: 'Social Updates' },
  documentary: { ar: 'أفلام وثائقية', en: 'Documentary' },
  youth: { ar: 'تمكين الشباب', en: 'Youth Empowerment' },
  women: { ar: 'المرأة والعدالة الجندرية', en: 'Women & Gender Justice' },
  cohesion: { ar: 'التنوع والتناغم المجتمعي', en: 'Diversity & Cohesion' },
  governance: { ar: 'الحوكمة والسياسات العامة', en: 'Governance & Public Policy' },
  resilience: { ar: 'الصمود والتنمية المحلية', en: 'Resilience & Local Development' },
  accountability: { ar: 'المساءلة المجتمعية', en: 'Social Accountability' },
  advocacy: { ar: 'المناصرة والسياسات', en: 'Advocacy & Policy' },
  diversity_cohesion: { ar: 'التنوع والتناغم المجتمعي', en: 'Diversity & Cohesion' },
  governance_policy: { ar: 'الحوكمة والسياسات العامة', en: 'Governance & Public Policy' },
  youth_innovation: { ar: 'الشباب والابتكار المجتمعي', en: 'Youth & Civic Innovation' },
  gender_justice: { ar: 'العدالة الجندرية وتمكين المرأة', en: 'Gender Justice & Women' },
  un_agency: { ar: 'وكالات الأمم المتحدة', en: 'UN Agencies' },
  international_donor: { ar: 'مانحون وشركاء دوليون', en: 'International Donors & Partners' },
  local_partner: { ar: 'شركاء محليون ومجتمع مدني', en: 'Local & Civil Society Partners' },
  ministry_public: { ar: 'وزارات وهيئات عامة', en: 'Ministries & Public Institutions' },
  embed: { ar: 'فيديو مضمّن', en: 'Embedded Video' },
  mp4: { ar: 'فيديو مرفوع (MP4)', en: 'Uploaded Video (MP4)' },
  youtube: { ar: 'يوتيوب', en: 'YouTube' },
  vimeo: { ar: 'فيميو', en: 'Vimeo' },
};

const STATUS_MAP: Record<string, { ar: string; en: string }> = {
  draft: { ar: 'مسودة', en: 'Draft' },
  review: { ar: 'قيد المراجعة', en: 'In Review' },
  in_review: { ar: 'قيد المراجعة', en: 'In Review' },
  scheduled: { ar: 'مجدول للنشر', en: 'Scheduled' },
  published: { ar: 'منشور', en: 'Published' },
  archived: { ar: 'مؤرشف', en: 'Archived' },
  active: { ar: 'نشط', en: 'Active' },
  open: { ar: 'مفتوح للتقديم', en: 'Open' },
  closed: { ar: 'مغلق', en: 'Closed' },
  new: { ar: 'جديد', en: 'New' },
  replied: { ar: 'تم الرد', en: 'Replied' },
  approved: { ar: 'معتمد', en: 'Approved' },
  rejected: { ar: 'مرفوض', en: 'Rejected' },
  pending: { ar: 'قيد الانتظار', en: 'Pending' },
  completed: { ar: 'مكتمل', en: 'Completed' },
};

const ROLE_MAP: Record<string, { ar: string; en: string }> = {
  super_admin: { ar: 'الإدارة العليا ونظام المحتوى', en: 'Executive & Super Admin' },
  admin: { ar: 'الإدارة ونظام المحتوى', en: 'Admin & CMS' },
  comms_admin: { ar: 'وحدة الاتصال والإعلام (CMS)', en: 'Communications & CMS' },
  comms_editor: { ar: 'التحرير والإعلام (CMS)', en: 'Communications & Media Studio' },
  editor: { ar: 'التحرير والإعلام', en: 'Editor & Media' },
  programs_meal: { ar: 'البرامج والمتابعة والتقييم', en: 'Programs & MEAL' },
  programs: { ar: 'البرامج والمتابعة والتقييم', en: 'Programs & MEAL' },
  partner: { ar: 'الشركاء والمانحون', en: 'Partners & Donors' },
  beneficiary: { ar: 'الشباب والمتطوعون', en: 'Youth & Volunteers' },
  youth: { ar: 'الشباب والمتطوعون', en: 'Youth & Volunteers' },
};

const PLATFORM_MAP: Record<string, { ar: string; en: string }> = {
  website: { ar: 'الموقع الرسمي', en: 'Official Website' },
  facebook: { ar: 'فيسبوك', en: 'Facebook' },
  instagram: { ar: 'إنستغرام', en: 'Instagram' },
  linkedin: { ar: 'لينكدإن', en: 'LinkedIn' },
  youtube: { ar: 'يوتيوب', en: 'YouTube' },
  x: { ar: 'منصة X', en: 'X (Twitter)' },
  twitter: { ar: 'منصة X', en: 'X (Twitter)' },
  tiktok: { ar: 'تيك توك', en: 'TikTok' },
  threads: { ar: 'ثريدز', en: 'Threads' },
  whatsapp: { ar: 'واتساب', en: 'WhatsApp' },
};

const SUBMISSION_TYPE_MAP: Record<string, { ar: string; en: string }> = {
  contact: { ar: 'رسالة تواصل', en: 'Contact Inquiry' },
  general: { ar: 'استفسار عام', en: 'General Inquiry' },
  media: { ar: 'تواصل إعلامي', en: 'Media & Press' },
  partnership: { ar: 'مقترح شراكة', en: 'Partnership Proposal' },
  procurement: { ar: 'عطاءات ومشتريات', en: 'Procurement & Tenders' },
  tender: { ar: 'تقديم عطاء / RFQ', en: 'Tender / RFQ Submission' },
  vacancy: { ar: 'طلب توظيف', en: 'Job Application' },
  volunteer: { ar: 'طلب تطوع / زمالة', en: 'Volunteer / Fellowship' },
  safeguarding: { ar: 'ملاحظات ومساءلة', en: 'Feedback & Safeguarding' },
};

function lookupTranslated(
  map: Record<string, { ar: string; en: string }>,
  key: string,
  locale: Locale,
): string {
  const normalized = key.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const hit = map[normalized];
  if (hit) return hit[locale];
  return key;
}

export function translateCategory(key: string, locale: Locale): string {
  return lookupTranslated(CATEGORY_MAP, key, locale);
}

export function translateStatus(key: string, locale: Locale): string {
  return lookupTranslated(STATUS_MAP, key, locale);
}

export function translateRole(key: string, locale: Locale): string {
  return lookupTranslated(ROLE_MAP, key, locale);
}

export function translatePlatform(key: string, locale: Locale): string {
  return lookupTranslated(PLATFORM_MAP, key, locale);
}

export function translateSubmissionType(key: string, locale: Locale): string {
  return lookupTranslated(SUBMISSION_TYPE_MAP, key, locale);
}
