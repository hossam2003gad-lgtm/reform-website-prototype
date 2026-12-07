import type { Locale } from './config';

export interface TranslationDict {
  banner: string;
  brandName: string;
  brandSub: string;
  nav: {
    home: string;
    about: string;
    programs: string;
    publications: string;
    media: string;
    contact: string;
    search: string;
    portal: string;
    login: string;
    language: string;
  };
  hero: {
    badge: string;
    title: string;
    subtitle: string;
    ctaPrimary: string;
    ctaPortal: string;
    ctaSearch: string;
    ringTag: string;
    ringTitle: string;
    ringDesc: string;
    kualoTag: string;
    kualoDesc: string;
  };
  sections: {
    impactTitle: string;
    impactSub: string;
    programsTitle: string;
    programsSub: string;
    viewAllPrograms: string;
    pubsTitle: string;
    pubsSub: string;
    viewAllPubs: string;
    videosTitle: string;
    videosSub: string;
    viewAllVideos: string;
    portalsBannerTitle: string;
    portalsBannerSub: string;
    portalsBannerBtn: string;
    portalsRegisterBtn: string;
  };
  labels: {
    publishedOn: string;
    updatedOn: string;
    originalDateProtected: string;
    readMore: string;
    watchVideo: string;
    close: string;
    targetGroup: string;
    coverage: string;
    searchPlaceholder: string;
    searchEmpty: string;
    all: string;
  };
  auth: {
    title: string;
    subtitle: string;
    signInTab: string;
    registerTab: string;
    email: string;
    password: string;
    fullName: string;
    organization: string;
    role: string;
    signInBtn: string;
    registerBtn: string;
    demoQuickTitle: string;
    demoQuickSub: string;
    oneClickLogin: string;
    invalidCreds: string;
    emailExists: string;
    backToSite: string;
    trialBadge: string;
  };
  portal: {
    title: string;
    switchRole: string;
    logout: string;
    tabs: {
      overview: string;
      cms: string;
      videos: string;
      impact: string;
      access: string;
    };
  };
  footer: {
    rights: string;
    address: string;
    rfqNote: string;
  };
}

export const TRANSLATIONS: Record<Locale, TranslationDict> = {
  ar: {
    banner:
      'نموذج واجهة وتجربة مستخدم تفاعلي (UI/UX & 7-Locale CMS Prototype) لعطاء REFORM رقم R/(S)/0026/2026 — التسليم الإنتاجي النهائي بـ PHP/Laravel + MySQL على استضافة Kualo',
    brandName: 'REFORM',
    brandSub: 'المؤسسة الفلسطينية للتمكين والتنمية المحلية',
    nav: {
      home: 'الرئيسية',
      about: 'عن ريفورم',
      programs: 'البرامج',
      publications: 'المكتبة والأبحاث',
      media: 'الإعلام والفيديو',
      contact: 'تواصل معنا',
      search: 'بحث شامل',
      portal: 'بوابات التحكم',
      login: 'دخول / تسجيل تجريبي',
      language: 'اللغة',
    },
    hero: {
      badge: 'عطاء R/(S)/0026/2026 • منصة مؤسسية بـ 7 لغات وتجربة 3D',
      title: 'تمكين الفئات المهمشة وصناعة التغيير المجتمعي في فلسطين',
      subtitle:
        'منصة رقمية متطورة بـ 7 لغات (عربي RTL ولغات دولية LTR) تضم بحثاً فورياً، مركز فيديو عالي الأداء، عدادات أثر تفاعلية، و4 بوابات تحكم ذكية لفريق ريفورم مع الحفاظ الصارم على تواريخ النشر الأصلية.',
      ctaPrimary: 'استكشف البرامج والمكتبة',
      ctaPortal: 'تجربة بوابات التحكم والـ CMS',
      ctaSearch: 'بحث فوري في الموقع (Ctrl+K)',
      ringTag: 'بيئة Kualo + Laravel',
      ringTitle: 'جاهزية إنتاجية كاملة',
      ringDesc: 'ترحيل آمن للبيانات، حماية CSRF/XSS، وأرشفة دائمة للمنشورات',
      kualoTag: 'بوابة التسجيل التجريبي',
      kualoDesc: 'جرّب إضافة منشور أو فيديو أو تسجيل حساب تجريبي فوراً',
    },
    sections: {
      impactTitle: 'أثر ريفورم بالأرقام (تُحدّث حياً من بوابة البرامج)',
      impactSub: 'عدادات تفاعلية تُظهر حجم التدخلات المجتمعية والبحثية في الضفة الغربية وقطاع غزة.',
      programsTitle: 'البرامج الاستراتيجية للتمكين والتحول الاجتماعي',
      programsSub: 'مبادرات مصممة ببطاقات ثلاثية الأبعاد تفاعلية تبرز الفئات المستهدفة والتغطية الجغرافية.',
      viewAllPrograms: 'عرض كافة البرامج',
      pubsTitle: 'المكتبة البحثية وأوراق السياسات والأخبار',
      pubsSub: 'مقالات ودراسات قابلة للتعديل من لوحة التحكم مع الاحتفاظ التلقائي بتاريخ النشر الأصلي.',
      viewAllPubs: 'فتح المكتبة الكاملة',
      videosTitle: 'مركز الفيديو والتغطية الميدانية',
      videosSub: 'إدارة مرنة للفيديوهات المرفوعة والمضمنة مع تحميل كسول (Lazy Loading) لسرعة التصفح.',
      viewAllVideos: 'كل الفيديوهات',
      portalsBannerTitle: 'جرّب بوابات التحكم الـ 4 والتسجيل التجريبي مباشرة الآن',
      portalsBannerSub:
        'أُنشئت هذه البوابة خصيصاً للجنة المشتريات ورئيسة وحدة الاتصال والتطوير لاختبار تحرير المحتوى ثنائي اللغة، الحفاظ على تاريخ النشر، إدارة الفيديو، وتعديل عدادات الإحصائيات.',
      portalsBannerBtn: 'الدخول السريع لبوابات التحكم',
      portalsRegisterBtn: 'إنشاء حساب تجريبي جديد',
    },
    labels: {
      publishedOn: 'تاريخ النشر الأصلي',
      updatedOn: 'آخر تعديل',
      originalDateProtected: 'محمي ضد التغيير عند التعديل',
      readMore: 'قراءة التفاصيل',
      watchVideo: 'مشاهدة الفيديو',
      close: 'إغلاق',
      targetGroup: 'الفئة المستهدفة',
      coverage: 'النطاق الجغرافي',
      searchPlaceholder: 'ابحث في الصفحات، البرامج، الأبحاث، الفيديوهات باللغتين...',
      searchEmpty: 'لم يتم العثور على نتائج مطابقة — جرّب كلمة أخرى مثل «شباب» أو «حوكمة» أو «Youth».',
      all: 'الكل',
    },
    auth: {
      title: 'بوابة الدخول والتسجيل التجريبي — REFORM Portals',
      subtitle: 'اختر الدخول بضغطة واحدة عبر أحد الأدوار الجاهزة، أو أنشئ حساباً تجريبياً مخصصاً لاختبار الصلاحيات.',
      signInTab: 'تسجيل الدخول',
      registerTab: 'تسجيل حساب تجريبي',
      email: 'البريد الإلكتروني',
      password: 'كلمة المرور',
      fullName: 'الاسم الكامل',
      organization: 'الوحدة / المؤسسة',
      role: 'الصلاحية / البوابة المطلوبة',
      signInBtn: 'دخول إلى بوابة التحكم',
      registerBtn: 'إنشاء الحساب التجريبي والدخول فوراً',
      demoQuickTitle: 'دخول تجريبي فوري بضغطة واحدة (4 بوابات تحكم)',
      demoQuickSub: 'اختر أي دور لاختبار واجهة الإدارة المخصصة له دون الحاجة لإدخال كلمة مرور:',
      oneClickLogin: 'دخول فوري',
      invalidCreds: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      emailExists: 'هذا البريد مسجّل مسبقاً — يمكنك تسجيل الدخول مباشرة.',
      backToSite: 'العودة للموقع العام',
      trialBadge: 'حساب تجريبي',
    },
    portal: {
      title: 'منظومة بوابات التحكم — REFORM CMS & Control Portals',
      switchRole: 'تبديل بوابة الدور',
      logout: 'تسجيل الخروج',
      tabs: {
        overview: 'النظرة العامة وجاهزية Kualo',
        cms: 'استوديو الـ CMS وحماية التاريخ',
        videos: 'إدارة الفيديو والوسائط',
        impact: 'إدارة عدادات الأثر والبرامج',
        access: 'المستخدمون والتسجيل التجريبي والرسائل',
      },
    },
    footer: {
      rights: '© 2026 المؤسسة الفلسطينية للتمكين والتنمية المحلية — REFORM. نموذج مقترح مقدم من م. حسام جاد.',
      address: 'ص.ب 4455، مبنى الطيراوي، الطابق الثاني، الماصيون، رام الله، فلسطين • info@reform.ps • +970 2 2966645',
      rfqNote: 'تصميم واجهة وتجربة تفاعلية لعطاء R/(S)/0026/2026 (التسليم الإنتاجي بـ PHP/Laravel + MySQL على Kualo)',
    },
  },
  en: {
    banner:
      'Interactive 7-Locale UI/UX & CMS Prototype for REFORM RFQ R/(S)/0026/2026 — Production Delivery in PHP/Laravel + MySQL on Kualo Hosting',
    brandName: 'REFORM',
    brandSub: 'Palestinian Association for Empowerment & Local Development',
    nav: {
      home: 'Home',
      about: 'About REFORM',
      programs: 'Programs',
      publications: 'Library & Research',
      media: 'Media & Videos',
      contact: 'Contact',
      search: 'Global Search',
      portal: 'Control Portals',
      login: 'Sign In / Trial Register',
      language: 'Language',
    },
    hero: {
      badge: 'RFQ R/(S)/0026/2026 • 7-Locale Institutional Platform & 3D UX',
      title: 'Advancing Inclusion, Social Solidarity & Structural Reform in Palestine',
      subtitle:
        'A responsive 7-language platform (Arabic RTL + 6 LTR languages) featuring instant site-wide search, optimized video streaming, scroll-triggered 3D statistics, and 4 role-based control portals with strict original publication date preservation.',
      ctaPrimary: 'Explore Programs & Library',
      ctaPortal: 'Test Control Portals & CMS',
      ctaSearch: 'Instant Site Search (Ctrl+K)',
      ringTag: 'Kualo + Laravel Ready',
      ringTitle: 'Production-Grade Stack',
      ringDesc: 'Zero-loss migration, CSRF/XSS hardening & immutable post dates',
      kualoTag: 'Trial Registration Gate',
      kualoDesc: 'Test publishing posts, embedding videos, or creating a trial account',
    },
    sections: {
      impactTitle: 'REFORM Impact in Numbers (Live-Editable from Portal)',
      impactSub: 'Scroll-triggered animated counters showcasing empowerment reach across the West Bank and Gaza.',
      programsTitle: 'Strategic Programs & Social Transformation',
      programsSub: 'Interactive 3D cards highlighting marginalized youth, women leadership, and local governance.',
      viewAllPrograms: 'View All Programs',
      pubsTitle: 'Research Library, Policy Papers & Field Updates',
      pubsSub: 'Managed via the bilingual CMS while strictly retaining each post’s original publication date.',
      viewAllPubs: 'Open Full Library',
      videosTitle: 'Video Center & Field Documentaries',
      videosSub: 'Upload or embed videos with lazy-loaded posters tuned for fast performance on Kualo.',
      viewAllVideos: 'All Videos',
      portalsBannerTitle: 'Experience the 4 Role-Based Control Portals & Trial Registration',
      portalsBannerSub:
        'Built specifically for REFORM’s Procurement Committee and Head of Communications & Development Unit to test bilingual editing, date-preservation, video uploads, and live metric updates.',
      portalsBannerBtn: 'Open Control Portals',
      portalsRegisterBtn: 'Create Trial Account',
    },
    labels: {
      publishedOn: 'Original Published Date',
      updatedOn: 'Last Edited',
      originalDateProtected: 'Locked on Edit',
      readMore: 'Read Full Brief',
      watchVideo: 'Play Video',
      close: 'Close',
      targetGroup: 'Target Group',
      coverage: 'Coverage',
      searchPlaceholder: 'Search pages, programs, research papers, videos in AR/EN...',
      searchEmpty: 'No matching results found — try "Youth", "Governance", or "تمكين".',
      all: 'All',
    },
    auth: {
      title: 'Control Portals & Trial Registration — REFORM',
      subtitle: 'Use 1-click demo login for any of the 4 institutional roles, or self-register a trial account.',
      signInTab: 'Sign In',
      registerTab: 'Trial Registration',
      email: 'Email Address',
      password: 'Password',
      fullName: 'Full Name',
      organization: 'Unit / Organization',
      role: 'Portal Access Role',
      signInBtn: 'Sign In to Portal',
      registerBtn: 'Create Trial Account & Enter',
      demoQuickTitle: '1-Click Demo Role Access (4 Portals)',
      demoQuickSub: 'Select any role below to preview its dedicated workspace immediately:',
      oneClickLogin: 'Quick Enter',
      invalidCreds: 'Invalid email or password.',
      emailExists: 'Email already exists — please sign in directly.',
      backToSite: 'Back to Public Site',
      trialBadge: 'Trial Account',
    },
    portal: {
      title: 'REFORM CMS & Role-Based Control Portals',
      switchRole: 'Switch Portal Role',
      logout: 'Sign Out',
      tabs: {
        overview: 'Overview & Kualo Readiness',
        cms: 'Bilingual CMS & Date Guard',
        videos: 'Video & Media Studio',
        impact: 'Impact Counters & Programs',
        access: 'Roles, Trial Users & Inbox',
      },
    },
    footer: {
      rights: '© 2026 REFORM — Palestinian Association for Empowerment and Local Development. Proposal Prototype by Husam Jad.',
      address: 'P.O.Box 4455, Tirawi Building, 2nd Floor, Al-Masyoun, Ramallah • info@reform.ps • +970 2 2966645',
      rfqNote: 'Interactive UI/UX Prototype for RFQ R/(S)/0026/2026 (Production build in PHP/Laravel + MySQL on Kualo)',
    },
  },
  fr: {
    banner:
      'Prototype UI/UX & CMS 7 langues pour l’appel d’offres REFORM R/(S)/0026/2026 — Livraison finale en PHP/Laravel + MySQL sur Kualo',
    brandName: 'REFORM',
    brandSub: 'Association palestinienne pour l’autonomisation et le développement local',
    nav: {
      home: 'Accueil',
      about: 'À propos',
      programs: 'Programmes',
      publications: 'Publications',
      media: 'Médias & Vidéos',
      contact: 'Contact',
      search: 'Recherche',
      portal: 'Portails de contrôle',
      login: 'Connexion / Essai',
      language: 'Langue',
    },
    hero: {
      badge: 'RFQ R/(S)/0026/2026 • Plateforme 7 langues & UX 3D',
      title: 'Promouvoir l’inclusion, la solidarité sociale et la réforme en Palestine',
      subtitle:
        'Plateforme institutionnelle en 7 langues avec recherche globale instantanée, centre vidéo optimisé, compteurs d’impact 3D et 4 portails de gestion conservant strictement la date de publication d’origine.',
      ctaPrimary: 'Explorer les programmes',
      ctaPortal: 'Tester les portails CMS',
      ctaSearch: 'Recherche globale (Ctrl+K)',
      ringTag: 'Prêt pour Kualo + Laravel',
      ringTitle: 'Architecture de production',
      ringDesc: 'Migration sécurisée, protection CSRF/XSS et dates préservées',
      kualoTag: 'Inscription d’essai',
      kualoDesc: 'Testez la publication, les vidéos ou créez un compte d’essai',
    },
    sections: {
      impactTitle: 'L’impact de REFORM en chiffres',
      impactSub: 'Compteurs animés synchronisés en direct avec le portail des programmes.',
      programsTitle: 'Programmes stratégiques',
      programsSub: 'Cartes 3D interactives dédiées aux jeunes, aux femmes et à la bonne gouvernance.',
      viewAllPrograms: 'Tous les programmes',
      pubsTitle: 'Recherches, notes politiques et actualités',
      pubsSub: 'Éditable via le CMS bilingue sans modifier la date de publication initiale.',
      viewAllPubs: 'Toute la bibliothèque',
      videosTitle: 'Centre vidéo et reportages',
      videosSub: 'Intégration fluide de vidéos optimisées pour l’hébergement Kualo.',
      viewAllVideos: 'Toutes les vidéos',
      portalsBannerTitle: 'Testez les 4 portails de contrôle et l’inscription d’essai',
      portalsBannerSub:
        'Espace interactif pour évaluer la gestion CMS bilingue, la préservation des dates et la gestion des médias.',
      portalsBannerBtn: 'Accéder aux portails',
      portalsRegisterBtn: 'Créer un compte d’essai',
    },
    labels: {
      publishedOn: 'Date initiale',
      updatedOn: 'Mis à jour',
      originalDateProtected: 'Verrouillé à l’édition',
      readMore: 'Lire la suite',
      watchVideo: 'Lire la vidéo',
      close: 'Fermer',
      targetGroup: 'Public cible',
      coverage: 'Couverture',
      searchPlaceholder: 'Rechercher pages, programmes, publications, vidéos...',
      searchEmpty: 'Aucun résultat trouvé.',
      all: 'Tout',
    },
    auth: {
      title: 'Portails & Inscription d’essai — REFORM',
      subtitle: 'Connectez-vous en un clic ou créez un compte d’essai personnalisé.',
      signInTab: 'Connexion',
      registerTab: 'Inscription d’essai',
      email: 'E-mail',
      password: 'Mot de passe',
      fullName: 'Nom complet',
      organization: 'Unité / Organisation',
      role: 'Rôle d’accès',
      signInBtn: 'Se connecter',
      registerBtn: 'Créer un compte d’essai',
      demoQuickTitle: 'Accès démo en 1 clic (4 portails)',
      demoQuickSub: 'Choisissez un rôle institutionnel :',
      oneClickLogin: 'Entrer',
      invalidCreds: 'Identifiants invalides.',
      emailExists: 'Cet e-mail existe déjà.',
      backToSite: 'Retour au site public',
      trialBadge: 'Compte d’essai',
    },
    portal: {
      title: 'Portails de contrôle REFORM CMS',
      switchRole: 'Changer de rôle',
      logout: 'Déconnexion',
      tabs: {
        overview: 'Vue globale & Kualo',
        cms: 'Studio CMS & Dates',
        videos: 'Gestion Vidéos',
        impact: 'Compteurs & Programmes',
        access: 'Rôles & Comptes d’essai',
      },
    },
    footer: {
      rights: '© 2026 REFORM Palestine. Prototype proposé par Husam Jad.',
      address: 'B.P. 4455, Al-Masyoun, Ramallah, Palestine • info@reform.ps',
      rfqNote: 'Prototype interactif pour RFQ R/(S)/0026/2026 (Production PHP/Laravel + MySQL sur Kualo)',
    },
  },
  es: {
    banner:
      'Prototipo interactivo UI/UX y CMS en 7 idiomas para la licitación REFORM R/(S)/0026/2026 — Entrega final en PHP/Laravel + MySQL en Kualo',
    brandName: 'REFORM',
    brandSub: 'Asociación Palestina para el Empoderamiento y el Desarrollo Local',
    nav: {
      home: 'Inicio',
      about: 'Sobre REFORM',
      programs: 'Programas',
      publications: 'Biblioteca',
      media: 'Medios y Videos',
      contact: 'Contacto',
      search: 'Buscar',
      portal: 'Portales de Control',
      login: 'Acceso / Registro',
      language: 'Idioma',
    },
    hero: {
      badge: 'RFQ R/(S)/0026/2026 • Plataforma 7 Idiomas & UX 3D',
      title: 'Impulsando la inclusión, solidaridad social y reforma en Palestina',
      subtitle:
        'Plataforma institucional en 7 idiomas con búsqueda instantánea, centro de video optimizado, contadores 3D y 4 portales de control con preservación estricta de la fecha original de publicación.',
      ctaPrimary: 'Explorar Programas',
      ctaPortal: 'Probar Portales CMS',
      ctaSearch: 'Búsqueda global (Ctrl+K)',
      ringTag: 'Listo para Kualo + Laravel',
      ringTitle: 'Arquitectura de Producción',
      ringDesc: 'Migración segura, protección CSRF/XSS y fechas inmutables',
      kualoTag: 'Registro de Prueba',
      kualoDesc: 'Prueba publicar artículos, videos o crea una cuenta de prueba',
    },
    sections: {
      impactTitle: 'Impacto de REFORM en cifras',
      impactSub: 'Contadores animados editables en vivo desde el portal de programas.',
      programsTitle: 'Programas Estratégicos',
      programsSub: 'Tarjetas 3D interactivas para juventud, liderazgo femenino y gobernanza.',
      viewAllPrograms: 'Ver todos los programas',
      pubsTitle: 'Estudios, Políticas y Noticias',
      pubsSub: 'Editables en el CMS conservando la fecha de publicación original.',
      viewAllPubs: 'Abrir biblioteca',
      videosTitle: 'Centro de Video',
      videosSub: 'Gestión de videos subidos o incrustados con carga diferida.',
      viewAllVideos: 'Todos los videos',
      portalsBannerTitle: 'Prueba los 4 Portales de Control y el Registro de Prueba',
      portalsBannerSub:
        'Diseñado para que el comité de evaluación pruebe la edición bilingüe, fechas protegidas y gestión multimedia.',
      portalsBannerBtn: 'Abrir Portales',
      portalsRegisterBtn: 'Crear Cuenta de Prueba',
    },
    labels: {
      publishedOn: 'Fecha original',
      updatedOn: 'Editado el',
      originalDateProtected: 'Protegida al editar',
      readMore: 'Leer más',
      watchVideo: 'Ver video',
      close: 'Cerrar',
      targetGroup: 'Grupo objetivo',
      coverage: 'Cobertura',
      searchPlaceholder: 'Buscar páginas, programas, estudios o videos...',
      searchEmpty: 'No se encontraron resultados.',
      all: 'Todo',
    },
    auth: {
      title: 'Portales de Acceso y Registro de Prueba — REFORM',
      subtitle: 'Inicia sesión en 1 clic con cualquier rol o crea una cuenta de prueba.',
      signInTab: 'Iniciar Sesión',
      registerTab: 'Registro de Prueba',
      email: 'Correo electrónico',
      password: 'Contraseña',
      fullName: 'Nombre completo',
      organization: 'Unidad / Organización',
      role: 'Rol del portal',
      signInBtn: 'Entrar al Portal',
      registerBtn: 'Crear cuenta y entrar',
      demoQuickTitle: 'Acceso Demo en 1 Clic (4 Portales)',
      demoQuickSub: 'Selecciona un rol para explorar su panel:',
      oneClickLogin: 'Entrar',
      invalidCreds: 'Credenciales incorrectas.',
      emailExists: 'El correo ya está registrado.',
      backToSite: 'Volver al sitio público',
      trialBadge: 'Cuenta de Prueba',
    },
    portal: {
      title: 'Portales de Control REFORM CMS',
      switchRole: 'Cambiar rol',
      logout: 'Cerrar sesión',
      tabs: {
        overview: 'Resumen y Kualo',
        cms: 'Estudio CMS y Fechas',
        videos: 'Gestor de Videos',
        impact: 'Métricas y Programas',
        access: 'Roles y Usuarios',
      },
    },
    footer: {
      rights: '© 2026 REFORM Palestina. Prototipo presentado por Husam Jad.',
      address: 'P.O.Box 4455, Al-Masyoun, Ramallah, Palestina • info@reform.ps',
      rfqNote: 'Prototipo interactivo para RFQ R/(S)/0026/2026 (Entrega PHP/Laravel + MySQL en Kualo)',
    },
  },
  it: {
    banner:
      'Prototipo interattivo UI/UX & CMS a 7 lingue per la gara REFORM R/(S)/0026/2026 — Consegna finale in PHP/Laravel + MySQL su Kualo',
    brandName: 'REFORM',
    brandSub: 'Associazione Palestinese per l’Empowerment e lo Sviluppo Locale',
    nav: {
      home: 'Home',
      about: 'Chi siamo',
      programs: 'Programmi',
      publications: 'Pubblicazioni',
      media: 'Media e Video',
      contact: 'Contatti',
      search: 'Cerca',
      portal: 'Portali di Controllo',
      login: 'Accedi / Prova',
      language: 'Lingua',
    },
    hero: {
      badge: 'RFQ R/(S)/0026/2026 • Piattaforma 7 Lingue & UX 3D',
      title: 'Promuovere inclusione, solidarietà sociale e riforma in Palestina',
      subtitle:
        'Piattaforma istituzionale a 7 lingue con ricerca globale istantanea, centro video ottimizzato, contatori 3D e 4 portali di controllo con conservazione rigorosa della data originale di pubblicazione.',
      ctaPrimary: 'Esplora i Programmi',
      ctaPortal: 'Prova i Portali CMS',
      ctaSearch: 'Ricerca nel sito (Ctrl+K)',
      ringTag: 'Pronto per Kualo + Laravel',
      ringTitle: 'Architettura di Produzione',
      ringDesc: 'Migrazione sicura, protezione CSRF/XSS e date immutabili',
      kualoTag: 'Registrazione di Prova',
      kualoDesc: 'Testa la pubblicazione di post, video o crea un account di prova',
    },
    sections: {
      impactTitle: 'L’impatto di REFORM in numeri',
      impactSub: 'Contatori animati aggiornabili dal portale programmi.',
      programsTitle: 'Programmi Strategici',
      programsSub: 'Schede 3D interattive per giovani, leadership femminile e governance.',
      viewAllPrograms: 'Tutti i programmi',
      pubsTitle: 'Ricerche, Policy Paper e Notizie',
      pubsSub: 'Modificabile dal CMS mantenendo la data di pubblicazione originale.',
      viewAllPubs: 'Apri biblioteca',
      videosTitle: 'Centro Video',
      videosSub: 'Gestione fluida di video caricati o incorporati con caricamento lazy.',
      viewAllVideos: 'Tutti i video',
      portalsBannerTitle: 'Prova i 4 Portali di Controllo e la Registrazione di Prova',
      portalsBannerSub:
        'Spazio interattivo per testare CMS bilingue, protezione delle date e gestione video.',
      portalsBannerBtn: 'Apri i Portali',
      portalsRegisterBtn: 'Crea Account di Prova',
    },
    labels: {
      publishedOn: 'Data originale',
      updatedOn: 'Modificato il',
      originalDateProtected: 'Protetta in modifica',
      readMore: 'Leggi di più',
      watchVideo: 'Guarda video',
      close: 'Chiudi',
      targetGroup: 'Gruppo target',
      coverage: 'Copertura',
      searchPlaceholder: 'Cerca pagine, programmi, studi o video...',
      searchEmpty: 'Nessun risultato trovato.',
      all: 'Tutti',
    },
    auth: {
      title: 'Portali & Registrazione di Prova — REFORM',
      subtitle: 'Accedi con 1 clic a qualsiasi ruolo o crea un account di prova.',
      signInTab: 'Accedi',
      registerTab: 'Registrazione Prova',
      email: 'E-mail',
      password: 'Password',
      fullName: 'Nome completo',
      organization: 'Unità / Organizzazione',
      role: 'Ruolo portale',
      signInBtn: 'Accedi al Portale',
      registerBtn: 'Crea account e accedi',
      demoQuickTitle: 'Accesso Demo 1-Clic (4 Portali)',
      demoQuickSub: 'Seleziona un ruolo per testare la dashboard:',
      oneClickLogin: 'Accedi',
      invalidCreds: 'Credenziali non valide.',
      emailExists: 'Email già registrata.',
      backToSite: 'Torna al sito pubblico',
      trialBadge: 'Account di Prova',
    },
    portal: {
      title: 'Portali di Controllo REFORM CMS',
      switchRole: 'Cambia ruolo',
      logout: 'Esci',
      tabs: {
        overview: 'Panoramica & Kualo',
        cms: 'Studio CMS & Date',
        videos: 'Gestione Video',
        impact: 'Contatori & Programmi',
        access: 'Ruoli & Utenti Prova',
      },
    },
    footer: {
      rights: '© 2026 REFORM Palestina. Prototipo proposto da Husam Jad.',
      address: 'P.O.Box 4455, Al-Masyoun, Ramallah, Palestina • info@reform.ps',
      rfqNote: 'Prototipo interattivo per RFQ R/(S)/0026/2026 (Produzione PHP/Laravel + MySQL su Kualo)',
    },
  },
  de: {
    banner:
      'Interaktiver 7-Sprachen UI/UX- & CMS-Prototyp für REFORM Ausschreibung R/(S)/0026/2026 — Produktive Auslieferung in PHP/Laravel + MySQL auf Kualo',
    brandName: 'REFORM',
    brandSub: 'Palästinensische Vereinigung für Empowerment und lokale Entwicklung',
    nav: {
      home: 'Startseite',
      about: 'Über REFORM',
      programs: 'Programme',
      publications: 'Bibliothek',
      media: 'Medien & Videos',
      contact: 'Kontakt',
      search: 'Suche',
      portal: 'Kontrollportale',
      login: 'Login / Testkonto',
      language: 'Sprache',
    },
    hero: {
      badge: 'RFQ R/(S)/0026/2026 • 7-Sprachen-Plattform & 3D UX',
      title: 'Inklusion, gesellschaftliche Solidarität und Reformen in Palästina stärken',
      subtitle:
        'Reaktionsfähige Plattform in 7 Sprachen mit Sofortsuche, optimiertem Video-Hub, 3D-Zählern und 4 rollenbasierten Kontrollportalen inklusive strenger Beibehaltung des ursprünglichen Veröffentlichungsdatums.',
      ctaPrimary: 'Programme entdecken',
      ctaPortal: 'CMS-Portale testen',
      ctaSearch: 'Seitensuche (Ctrl+K)',
      ringTag: 'Kualo + Laravel Bereit',
      ringTitle: 'Produktionsarchitektur',
      ringDesc: 'Sichere Migration, CSRF/XSS-Schutz & unveränderliche Daten',
      kualoTag: 'Test-Registrierung',
      kualoDesc: 'Testen Sie Beiträge, Videos oder erstellen Sie ein Testkonto',
    },
    sections: {
      impactTitle: 'Wirkung von REFORM in Zahlen',
      impactSub: 'Animierte Zähler, live bearbeitbar über das Programm-Portal.',
      programsTitle: 'Strategische Programme',
      programsSub: 'Interaktive 3D-Karten für Jugend, Frauenführung und Governance.',
      viewAllPrograms: 'Alle Programme',
      pubsTitle: 'Studien, Policy Papers & Berichte',
      pubsSub: 'Bearbeitbar im CMS bei Erhalt des ursprünglichen Veröffentlichungsdatums.',
      viewAllPubs: 'Zur Bibliothek',
      videosTitle: 'Video-Zentrum',
      videosSub: 'Optimierte Video-Uploads und Einbettungen für Kualo-Hosting.',
      viewAllVideos: 'Alle Videos',
      portalsBannerTitle: 'Testen Sie die 4 Kontrollportale & die Test-Registrierung',
      portalsBannerSub:
        'Interaktive Umgebung zur Prüfung von zweisprachigem CMS, Datumsschutz und Medienverwaltung.',
      portalsBannerBtn: 'Portale öffnen',
      portalsRegisterBtn: 'Testkonto erstellen',
    },
    labels: {
      publishedOn: 'Ursprungsdatum',
      updatedOn: 'Zuletzt bearbeitet',
      originalDateProtected: 'Bei Bearbeitung geschützt',
      readMore: 'Mehr lesen',
      watchVideo: 'Video ansehen',
      close: 'Schließen',
      targetGroup: 'Zielgruppe',
      coverage: 'Region',
      searchPlaceholder: 'Seiten, Programme, Studien, Videos durchsuchen...',
      searchEmpty: 'Keine Treffer gefunden.',
      all: 'Alle',
    },
    auth: {
      title: 'Zugangsportal & Test-Registrierung — REFORM',
      subtitle: '1-Klick-Demo-Login für 4 Rollen oder eigenes Testkonto erstellen.',
      signInTab: 'Anmelden',
      registerTab: 'Test-Registrierung',
      email: 'E-Mail-Adresse',
      password: 'Passwort',
      fullName: 'Vollständiger Name',
      organization: 'Abteilung / Organisation',
      role: 'Portal-Rolle',
      signInBtn: 'Im Portal anmelden',
      registerBtn: 'Testkonto erstellen & starten',
      demoQuickTitle: '1-Klick Demo-Zugang (4 Portale)',
      demoQuickSub: 'Wählen Sie eine Rolle:',
      oneClickLogin: 'Öffnen',
      invalidCreds: 'Ungültige Zugangsdaten.',
      emailExists: 'E-Mail existiert bereits.',
      backToSite: 'Zurück zur Website',
      trialBadge: 'Testkonto',
    },
    portal: {
      title: 'REFORM CMS & Kontrollportale',
      switchRole: 'Rolle wechseln',
      logout: 'Abmelden',
      tabs: {
        overview: 'Übersicht & Kualo',
        cms: 'CMS-Studio & Datumsschutz',
        videos: 'Video-Verwaltung',
        impact: 'Kennzahlen & Programme',
        access: 'Rollen & Testkonten',
      },
    },
    footer: {
      rights: '© 2026 REFORM Palästina. Prototyp von Husam Jad.',
      address: 'P.O.Box 4455, Al-Masyoun, Ramallah, Palästina • info@reform.ps',
      rfqNote: 'Interaktiver Prototyp für RFQ R/(S)/0026/2026 (Produktion PHP/Laravel + MySQL auf Kualo)',
    },
  },
  tr: {
    banner:
      'REFORM R/(S)/0026/2026 İhalesi için 7 Dilli Etkileşimli UI/UX & CMS Prototipi — Nihai Teslimat Kualo üzerinde PHP/Laravel + MySQL ile',
    brandName: 'REFORM',
    brandSub: 'Filistin Güçlendirme ve Yerel Kalkınma Derneği',
    nav: {
      home: 'Ana Sayfa',
      about: 'Hakkımızda',
      programs: 'Programlar',
      publications: 'Kütüphane',
      media: 'Medya & Video',
      contact: 'İletişim',
      search: 'Site İçi Arama',
      portal: 'Kontrol Portalları',
      login: 'Giriş / Deneme Kaydı',
      language: 'Dil',
    },
    hero: {
      badge: 'RFQ R/(S)/0026/2026 • 7 Dilli Platform & 3D UX',
      title: 'Filistin’de Toplumsal Kapsayıcılık, Dayanışma ve Reformu Güçlendirmek',
      subtitle:
        'Anlık site içi arama, optimize edilmiş video merkezi, 3D etki sayaçları ve orijinal yayın tarihini koruyan 4 rol tabanlı kontrol portalına sahip 7 dilli kurumsal web platformu.',
      ctaPrimary: 'Programları Keşfet',
      ctaPortal: 'CMS Portallarını Dene',
      ctaSearch: 'Anlık Arama (Ctrl+K)',
      ringTag: 'Kualo + Laravel Hazır',
      ringTitle: 'Üretim Mimarisi',
      ringDesc: 'Güvenli veri taşıma, CSRF/XSS koruması ve korunan tarihler',
      kualoTag: 'Deneme Kaydı',
      kualoDesc: 'İçerik/video eklemeyi veya deneme hesabı açmayı test edin',
    },
    sections: {
      impactTitle: 'Rakamlarla REFORM Etkisi',
      impactSub: 'Program portalından canlı olarak güncellenebilen animasyonlu sayaçlar.',
      programsTitle: 'Stratejik Programlar',
      programsSub: 'Gençlik, kadın liderliği ve yerel yönetişim için 3D etkileşimli kartlar.',
      viewAllPrograms: 'Tüm Programlar',
      pubsTitle: 'Araştırmalar, Politika Notları ve Haberler',
      pubsSub: 'Düzenlendiğinde bile orijinal yayın tarihini koruyan iki dilli CMS.',
      viewAllPubs: 'Tüm Kütüphane',
      videosTitle: 'Video Merkezi',
      videosSub: 'Kualo hosting için optimize edilmiş video yükleme ve yerleştirme.',
      viewAllVideos: 'Tüm Videolar',
      portalsBannerTitle: '4 Kontrol Portalını ve Deneme Kaydını Şimdi Test Edin',
      portalsBannerSub:
        'İhale komitesinin iki dilli CMS, tarih koruma ve medya yönetimini canlı test etmesi için hazırlanmıştır.',
      portalsBannerBtn: 'Portallara Gir',
      portalsRegisterBtn: 'Deneme Hesabı Oluştur',
    },
    labels: {
      publishedOn: 'Orijinal Yayın Tarihi',
      updatedOn: 'Son Düzenleme',
      originalDateProtected: 'Düzenlemede Kilitli',
      readMore: 'Detayları Oku',
      watchVideo: 'Videoyu İzle',
      close: 'Kapat',
      targetGroup: 'Hedef Kitle',
      coverage: 'Kapsam',
      searchPlaceholder: 'Sayfalar, programlar, araştırmalar ve videolarda ara...',
      searchEmpty: 'Eşleşen sonuç bulunamadı.',
      all: 'Tümü',
    },
    auth: {
      title: 'Kontrol Portalları ve Deneme Kaydı — REFORM',
      subtitle: '4 kurumsal rolden biriyle tek tıkla giriş yapın veya deneme hesabı oluşturun.',
      signInTab: 'Giriş Yap',
      registerTab: 'Deneme Kaydı',
      email: 'E-posta',
      password: 'Şifre',
      fullName: 'Ad Soyad',
      organization: 'Birim / Kurum',
      role: 'Portal Rolü',
      signInBtn: 'Portala Gir',
      registerBtn: 'Deneme Hesabı Oluştur ve Gir',
      demoQuickTitle: 'Tek Tıkla Demo Girişi (4 Portal)',
      demoQuickSub: 'İncelemek istediğiniz rolü seçin:',
      oneClickLogin: 'Hızlı Giriş',
      invalidCreds: 'E-posta veya şifre hatalı.',
      emailExists: 'Bu e-posta zaten kayıtlı.',
      backToSite: 'Genel Siteye Dön',
      trialBadge: 'Deneme Hesabı',
    },
    portal: {
      title: 'REFORM CMS & Kontrol Portalları',
      switchRole: 'Rol Değiştir',
      logout: 'Çıkış',
      tabs: {
        overview: 'Genel Bakış & Kualo',
        cms: 'CMS Stüdyosu & Tarih',
        videos: 'Video Yöneticisi',
        impact: 'Etki Sayaçları',
        access: 'Roller & Deneme Hesapları',
      },
    },
    footer: {
      rights: '© 2026 REFORM Filistin. Husam Jad tarafından sunulan prototip.',
      address: 'P.O.Box 4455, Al-Masyoun, Ramallah, Filistin • info@reform.ps',
      rfqNote: 'RFQ R/(S)/0026/2026 Etkileşimli Prototipi (Kualo üzerinde PHP/Laravel + MySQL)',
    },
  },
};
