/**
 * Bilingual Client-Side Grounded RAG Engine for REFORM.
 * Decoupled cleanly so it accepts CMS slices via KnowledgeSourceInput
 * AND carries verified institutional knowledge (founded 2012, 17 publications with PDFs,
 * Ramallah & Gaza offices, programmes, leadership, partners, and 2024–2026 impact figures).
 */

import type { Locale } from '@/i18n/config';
import {
  matchesSmartSearch,
  normalizeSearchText,
  scoreSmartSearch,
  tokenizeSearchQuery,
} from '@/lib/smartSearch';
import type {
  OpportunityItem,
  PartnerItem,
  ProgramItem,
  PublishingItem,
  SiteSettingsConfig,
} from '@/types/cms';

export interface KnowledgeDocItem {
  id: string;
  titleAr: string;
  titleEn?: string;
  category?: string;
  /** Supports CMS `KnowledgeDocument.content` as well as bilingual `contentAr`/`contentEn` */
  content?: string;
  contentAr?: string;
  contentEn?: string;
  summaryAr?: string;
  summaryEn?: string;
  sizeKb?: number;
  fileName?: string;
  sourceUrl?: string;
  routePath?: string;
  updatedAt?: string;
  enabled?: boolean;
  /** True when uploaded locally by the visitor for the current browser session */
  isSessionUpload?: boolean;
}

export interface KnowledgeSourceInput {
  knowledgeDocs?: KnowledgeDocItem[];
  programs?: ProgramItem[];
  posts?: PublishingItem[];
  partners?: PartnerItem[];
  opportunities?: OpportunityItem[];
  siteSettings?: Partial<SiteSettingsConfig> | null;
}

export interface ChatCitation {
  id: string;
  title: string;
  path?: string;
  externalUrl?: string;
  kind: 'page' | 'program' | 'publication' | 'news' | 'opportunity' | 'partner' | 'document';
}

export interface RetrievedKnowledgeContext {
  contextText: string;
  citations: ChatCitation[];
  matchedDocsCount: number;
  matchedPrograms: ProgramItem[];
  matchedPublications: PublishingItem[];
  matchedNews: PublishingItem[];
  matchedOpportunities: OpportunityItem[];
  matchedPartners: PartnerItem[];
  matchedKnowledgeDocs: KnowledgeDocItem[];
}

export interface VerifiedPublicationEntry {
  id: string;
  year: number;
  date: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  pdfUrl: string;
  sourceUrl: string;
}

/**
 * All 17 verified REFORM official publications with direct PDF links
 * (used as guaranteed RAG baseline even if CMS posts list is filtered/partial).
 */
export const VERIFIED_REFORM_PUBLICATIONS: readonly VerifiedPublicationEntry[] = [
  {
    id: 'pub-19th-gov-2025',
    year: 2026,
    date: '2026-02-16',
    titleAr: 'تقرير رصد أداء الحكومة التاسعة عشرة لعام 2025 (الإصدار السابع)',
    titleEn: '19th Government Performance Monitoring Report for 2025 (7th Annual Edition)',
    summaryAr: 'التقرير السنوي السابع للمساءلة المجتمعية لرصد أداء الحكومة الفلسطينية التاسعة عشرة واستجابة الوزارات للمواطنين.',
    summaryEn: "Seventh annual social accountability report monitoring the 19th Palestinian Government's commitments and ministerial responsiveness.",
    sourceUrl: 'https://reform.ps/publications/19th-government-performance-monitoring-report-for-2025',
    pdfUrl: 'https://reform.ps/uploads/pdf/177124221919th%20Government%20Performance%20Monitoring%20Report%20for%202025.pdf',
  },
  {
    id: 'pub-national-feminist-policy',
    year: 2026,
    date: '2026-11-23',
    titleAr: 'السياسة النسوية الوطنية لتعزيز صمود المرأة الفلسطينية في سياق الاحتلال',
    titleEn: "National Feminist Policy to Strengthen Palestinian Women's Resilience",
    summaryAr: 'إطار وطني شامل أطلقته ريفورم بالشراكة مع وزارة شؤون المرأة لحماية النساء الفلسطينيات وتعزيز صمودهن.',
    summaryEn: "Comprehensive national policy framework developed jointly by REFORM and the Ministry of Women's Affairs.",
    sourceUrl: 'https://reform.ps/publications/national-feminist-policy',
    pdfUrl: 'https://reform.ps/uploads/pdf/1795430907National%20Feminist%20Policy.pdf',
  },
  {
    id: 'pub-humanitarian-aid-gaza-2026',
    year: 2026,
    date: '2026-11-18',
    titleAr: 'واقع المساعدات الإنسانية في قطاع غزة وأولويات إعادة الإعمار',
    titleEn: 'The State of Humanitarian Assistance in the Gaza Strip and Priorities for Reconstruction',
    summaryAr: 'ورقة سياسات قائمة على الأدلة تحلل فجوات الوصول الإنساني في قطاع غزة وتقترح أولويات مجتمعية لإعادة الإعمار.',
    summaryEn: 'Evidence-based policy paper analyzing humanitarian assistance gaps in Gaza and proposing community-driven reconstruction priorities.',
    sourceUrl: 'https://reform.ps/publications/the-state-of-humanitarian-assistance-in-the-gaza-strip-and-priorities-for-reconstruction',
    pdfUrl: 'https://reform.ps/uploads/pdf/1795004908The%20State%20of%20Humanitarian%20Assistance%20in%20the%20Gaza%20Strip%20and%20Priorities%20for%20Reconstruction.pdf',
  },
  {
    id: 'pub-transparency-aid-2026',
    year: 2026,
    date: '2026-11-18',
    titleAr: 'تصورات حول شفافية آليات توزيع المساعدات الإنسانية',
    titleEn: 'Perceptions of Transparency in Humanitarian Aid Distribution Mechanisms',
    summaryAr: 'تتناول تصورات المواطنين حول العدالة والشفافية والمساءلة في آليات توزيع المساعدات الإنسانية الطارئة.',
    summaryEn: 'Examines citizen perceptions of fairness, accountability, and transparency in emergency humanitarian aid distribution.',
    sourceUrl: 'https://reform.ps/publications/perceptions-of-transparency-in-humanitarian-aid-distribution-mechanisms',
    pdfUrl: 'https://reform.ps/uploads/pdf/1795003345Perceptions%20of%20Transparency%20in%20Humanitarian%20Aid%20Distribution%20Mechanisms.pdf',
  },
  {
    id: 'pub-youth-women-gaza-recon',
    year: 2026,
    date: '2026-11-18',
    titleAr: 'إشراك الشباب والنساء في إعادة إعمار قطاع غزة',
    titleEn: 'Engaging Youth and Women in the Reconstruction of the Gaza Strip',
    summaryAr: 'توصيات سياساتية لدمج قيادة الشباب والنساء وأولوياتهم في حوكمة التعافي وإعادة إعمار قطاع غزة.',
    summaryEn: "Policy recommendations embedding Palestinian youth and women's leadership into Gaza's recovery and reconstruction.",
    sourceUrl: 'https://reform.ps/publications/engaging-youth-and-women-in-the-reconstruction-of-the-gaza-strip',
    pdfUrl: 'https://reform.ps/uploads/pdf/1795000228Engaging%20Youth%20and%20Women%20in%20the%20Reconstruction%20of%20the%20Gaza%20Strip.pdf',
  },
  {
    id: 'pub-separated-children-gaza',
    year: 2026,
    date: '2026-11-01',
    titleAr: 'نحو سياسات حمائية للأطفال المنفصلين عن ذويهم خلال الإبادة في قطاع غزة',
    titleEn: 'Towards a Comprehensive Protection Policy for Children Separated from Their Families in Gaza',
    summaryAr: 'إطار سياساتي يعالج الاحتياجات القانونية والنفسية والمؤسسية لحماية الأطفال المنفصلين عن ذويهم في غزة.',
    summaryEn: 'Policy framework addressing legal, psychosocial, and institutional protection for separated children in Gaza.',
    sourceUrl: 'https://reform.ps/publications/towards-a-comprehensive-protection-policy-for-children-separated-from-their-families-amid-the-genocide-in-the-gaza-strip',
    pdfUrl: 'https://reform.ps/uploads/pdf/1793562560Towards%20a%20Comprehensive%20Protection%20Policy%20for%20Children%20Separated%20from%20Their%20Families%20Amid%20the%20Genocide%20in%20the%20Gaza%20Strip.pdf',
  },
  {
    id: 'pub-local-elections-2026',
    year: 2026,
    date: '2026-10-14',
    titleAr: 'تقرير الرقابة على الانتخابات المحلية لعام 2026',
    titleEn: '2026 Local Elections Monitoring Report',
    summaryAr: 'تقرير رقابة مدنية مستقل يوثق نزاهة العملية الانتخابية وتمثيل الشباب والنساء في الانتخابات المحلية 2026.',
    summaryEn: "Independent civic observation report documenting electoral integrity and youth/women's representation in the 2026 local elections.",
    sourceUrl: 'https://reform.ps/publications/2026-local-elections-monitoring-report',
    pdfUrl: 'https://reform.ps/uploads/pdf/17919806002026%20Local%20Elections%20Monitoring%20Report.pdf',
  },
  {
    id: 'pub-lgu-vulnerability-index',
    year: 2026,
    date: '2026-08-12',
    titleAr: 'نتائج مؤشر الهشاشة للهيئات المحلية',
    titleEn: 'LGU Vulnerability Index',
    summaryAr: 'مؤشر تشخيصي يقيم مستويات الهشاشة المؤسسية والاجتماعية والخدمية في الهيئات المحلية الفلسطينية.',
    summaryEn: 'Diagnostic index assessing institutional, socio-economic, and service-delivery vulnerabilities across Palestinian municipalities.',
    sourceUrl: 'https://reform.ps/publications/lgu-vulnerability-index',
    pdfUrl: 'https://reform.ps/uploads/pdf/1786538166LGU%20Vulnerability%20Index.pdf',
  },
  {
    id: 'pub-citizen-scorecard-lgu',
    year: 2026,
    date: '2026-04-27',
    titleAr: 'مقياس المواطن للهيئات المحلية',
    titleEn: 'Citizen Scorecard for Local Government Units',
    summaryAr: 'أداة مساءلة مجتمعية تشاركية لقياس الإفصاح والاستجابة وجودة الخدمات البلدية من منظور المواطنين.',
    summaryEn: 'Participatory social accountability tool measuring disclosure, responsiveness, and municipal service quality.',
    sourceUrl: 'https://reform.ps/publications/citizen-scorecard-for-local-government-units',
    pdfUrl: 'https://reform.ps/uploads/pdf/1777292311Citizen%20Scorecard%20for%20Local%20Government%20Units.pdf',
  },
  {
    id: 'pub-under-siege-civic-spaces',
    year: 2026,
    date: '2026-03-02',
    titleAr: 'تقرير رصد – تحت الحصار: التفكيك الممنهج للفضاء المدني الفلسطيني',
    titleEn: 'Monitoring Report — Under Siege: The Systematic Dismantling of Palestinian Civic Spaces',
    summaryAr: 'تقرير رصدي معمّق يوثق التضييقات على الحريات العامة ومؤسسات المجتمع المدني والفضاء المدني الرقمي.',
    summaryEn: 'In-depth monitoring report documenting restrictions on public freedoms, CSOs, and digital civic space in Palestine.',
    sourceUrl: 'https://reform.ps/publications/monitoring-report-under-siege-the-systematic-dismantling-of-palestinian-civic-spaces',
    pdfUrl: 'https://reform.ps/uploads/pdf/1772459852Under%20Siege%20-%20The%20Systematic%20Dismantling%20of%20Palestinian%20Civic%20Spaces.pdf',
  },
  {
    id: 'pub-socio-economic-occupation-wb',
    year: 2026,
    date: '2026-01-08',
    titleAr: 'الآثار الاقتصادية والاجتماعية لإجراءات الاحتلال الإسرائيلي في الضفة الغربية',
    titleEn: 'The Socio-Economic Impacts of Israeli Occupation Measures in the West Bank',
    summaryAr: 'دراسة مشتركة مع وزارة الداخلية الفلسطينية توثق آثار الحواجز والبوابات والإغلاقات على الصحة والتعليم والعدالة.',
    summaryEn: 'Joint study with the Ministry of Interior documenting impacts of checkpoints and closures on health, education, and livelihoods.',
    sourceUrl: 'https://reform.ps/publications/the-socio-economic-impacts-of-israeli-occupation-measures-in-the-west-bank',
    pdfUrl: 'https://reform.ps/uploads/pdf/1767878852The%20Social%20and%20Economic%20Impacts%20of%20Israeli%20Occupation%20Measures%20in%20the%20West%20Bank.pdf',
  },
  {
    id: 'pub-gbv-protection-centers-wb',
    year: 2026,
    date: '2026-01-26',
    titleAr: 'دراسة رصدية تحليلية: واقع خدمات مراكز الحماية للنساء الناجيات من العنف في الضفة الغربية',
    titleEn: 'Analytical Monitoring Study: Protection Centers for Women Affected by Violence in the West Bank',
    summaryAr: 'تقيّم واقع الخدمات ومسارات التحويل وفجوات الحماية في مراكز حماية النساء الناجيات من العنف بالضفة الغربية.',
    summaryEn: 'Evaluates accessibility, referral pathways, and service gaps in protection shelters serving women survivors in the West Bank.',
    sourceUrl: 'https://reform.ps/publications/analytical-monitoring-study-the-reality-of-services-provided-by-protection-centers-for-women-affected-by-violence-in-the-west-bank',
    pdfUrl: 'https://reform.ps/uploads/pdf/1769422117The%20Reality%20of%20Services%20Provided%20by%20Protection%20Centers%20for%20Women%20Affected%20by%20Violence%20in%20the%20West%20Bank.pdf',
  },
  {
    id: 'pub-gender-mainstreaming-manual',
    year: 2026,
    date: '2026-06-08',
    titleAr: 'دليل السياسات والممارسات الداعمة للعدالة والشمول في الهيئات المحلية',
    titleEn: 'Gender Mainstreaming Manual for Palestinian Local Government Units',
    summaryAr: 'دليل عملي ومؤسسي لتدقيق إدماج النساء وترسيخ العدالة والشمول في السياسات والخدمات البلدية.',
    summaryEn: 'Practical institutional guide launched across municipalities to audit women’s inclusion and embed gender-responsive governance.',
    sourceUrl: 'https://reform.ps/publications/gender-mainstreaming-manual',
    pdfUrl: 'https://reform.ps/uploads/pdf/1780922740Gender%20Mainstreaming%20Manual.pdf',
  },
  {
    id: 'pub-social-transformation-guide-ii',
    year: 2026,
    date: '2026-08-24',
    titleAr: 'الدليل التيسيري للتحويل الاجتماعي II',
    titleEn: 'Social Transformation Guide II',
    summaryAr: 'المنهجية التيسيرية المحدثة لمعالجة النزاعات والاستقطاب وتعزيز التحول الاجتماعي الإيجابي عبر المنصات الآمنة.',
    summaryEn: 'Updated facilitation methodology for community practitioners addressing conflict, polarization, and behavioral change.',
    sourceUrl: 'https://reform.ps/publications/social-transformation-guide-ii',
    pdfUrl: 'https://reform.ps/uploads/pdf/1787566824Social%20Transformation%20Guide%20II.pdf',
  },
  {
    id: 'pub-cpp-facilitation-guide',
    year: 2026,
    date: '2026-02-09',
    titleAr: 'الدليل التيسيري في الاستعداد والحماية لمواجهة النزاعات (CPP)',
    titleEn: 'Conflict Preparedness and Protection (CPP) Facilitation Guide',
    summaryAr: 'دليل تيسيري عملي يزود المتطوعين والعاملين الميدانيين بمهارات الاستعداد والحماية وتخطيط السلامة المجتمعية.',
    summaryEn: 'Practical facilitation guide equipping community volunteers and humanitarian workers with conflict preparedness protocols.',
    sourceUrl: 'https://reform.ps/publications/conflict-preparedness-and-protection-cpp-facilitation-guide',
    pdfUrl: 'https://reform.ps/uploads/pdf/1770624250Conflict%20Preparedness%20and%20Protection%20(CPP)%20Facilitation%20Guide.pdf',
  },
  {
    id: 'pub-annual-report-2024',
    year: 2025,
    date: '2025-11-14',
    titleAr: 'التقرير السنوي لمؤسسة REFORM لعام 2024 – نحو مجتمع شامل وتعددي',
    titleEn: 'REFORM Annual Report 2024 — Towards an Inclusive, Pluralistic Society',
    summaryAr: 'التقرير السنوي الشامل (118 صفحة): 19,579 مستفيداً مباشراً، 1,597 نشاطاً، 14 مشروعاً، والتقرير المالي المدقق.',
    summaryEn: 'Comprehensive 118-page report detailing 19,579 direct beneficiaries, 1,597 activities, 14 projects, and audited financials.',
    sourceUrl: 'https://reform.ps/publications/annual-report-2024',
    pdfUrl: 'https://reform.ps/uploads/pdf/1763125943Annual%20Report%202024.pdf',
  },
  {
    id: 'pub-2025-financial-statement',
    year: 2026,
    date: '2026-09-01',
    titleAr: 'التقرير المالي المدقق لعام 2025',
    titleEn: '2025 Audited Financial Statement',
    summaryAr: 'البيانات المالية المدققة بشكل مستقل للسنة المالية 2025 تجسيداً لالتزام ريفورم بالشفافية والمساءلة المالية.',
    summaryEn: 'Independently audited financial statements for fiscal year 2025 reflecting full financial transparency.',
    sourceUrl: 'https://reform.ps/publications/2025-financial-statement',
    pdfUrl: 'https://reform.ps/uploads/pdf/17882961312025%20Financial%20Statement.pdf',
  },
];

/**
 * Default verified REFORM knowledge documents shown in the "Attached Org Files" drawer
 * whenever the CMS hasn't injected custom overrides (or merged with CMS docs by id).
 */
export const DEFAULT_REFORM_KNOWLEDGE_DOCS: KnowledgeDocItem[] = [
  {
    id: 'doc-org-profile',
    titleAr: 'الملف المؤسسي والرؤية والرسالة (2012–2026)',
    titleEn: 'Institutional Profile, Vision & Mission (2012–2026)',
    category: 'institutional',
    fileName: 'REFORM-Institutional-Profile.md',
    routePath: '/about',
    sourceUrl: 'https://reform.ps/page/vision-and-mission',
    updatedAt: '2026-12-01',
    enabled: true,
    contentAr:
      'المؤسسة الفلسطينية للتمكين والتنمية المحلية (REFORM) مؤسسة مجتمع مدني فلسطينية مستقلة، علمانية، غير حزبية وغير ربحية تأسست عام 2012 على يد مجموعة من النشطاء الشباب. شعارها: «نحو مجتمع شامل وتعددي». الرؤية: مجتمع فلسطيني يتمتع فيه الكل بالقدرة على المشاركة الفاعلة وتُصان فيه التعددية في ظل دولة مستقلة. القيم الخمس: المشاركة، الشفافية والمساءلة، الاستدامة، النزاهة، والملكية. الأهداف الاستراتيجية الثلاثة: مناهضة الاستقطاب والتشرذم، تعزيز وصول المجتمعات المحلية والفئات المهمشة إلى العدالة والأمن، وتعزيز المواطنة الفاعلة ومشاركة الشباب والنساء. المدير العام والمؤسس المشارك: عدي أبو كرش. رئيس مجلس الإدارة: أ. محمد رباح. نائبة الرئيس: أ. كارمن كشك.',
    contentEn:
      'The Palestinian Association for Empowerment and Local Development (REFORM) is an independent, secular, non-partisan Palestinian non-profit NGO founded in 2012 by young activists. Tagline: "Towards an inclusive, pluralistic society." Vision: A Palestinian society where everyone participates effectively and pluralism is ensured in an independent state. 5 Guiding Principles: Participation, Transparency & Accountability, Sustainability, Integrity, Ownership. 3 Strategic Objectives: Combat polarization, enhance access to justice & security, and promote active citizenship & youth/women engagement. General Director & Co-Founder: Oday Abu Karsh. Board Chair: Mr. Mohammad Rabah.',
  },
  {
    id: 'doc-offices-contact',
    titleAr: 'دليل التواصل ومقرات رام الله وقطاع غزة والمشتريات',
    titleEn: 'Contact Directory, Ramallah & Gaza Offices & Procurement',
    category: 'contact',
    fileName: 'REFORM-Offices-Contact.md',
    routePath: '/contact',
    sourceUrl: 'https://reform.ps/page/contact-us',
    updatedAt: '2026-12-01',
    enabled: true,
    contentAr:
      'المقر الرئيسي (رام الله - الضفة الغربية): مجمع الطيراوي، الطابق الثاني، حي الماصيون، رام الله، فلسطين. مكتب قطاع غزة: مول الرحاب، الطابق الثالث، السرايا، قطاع غزة، فلسطين. ص.ب 4455، رام الله. البريد الإلكتروني الرسمي: info@reform.ps. بريد المشتريات والعطاءات: procurement.reform.1@gmail.com. الهاتف: +970 2 2966646. التلفاكس: +970 2 2966645. واتساب الرسمي: +970 592 333 231. الموقع الرسمي: https://reform.ps وبوابة eConnect: https://www.econnect.ps. يوتيوب: @REFORMAssociation، فيسبوك: @REFORM.Association، إنستغرام وتيك توك: @reform.ps.',
    contentEn:
      'Ramallah HQ (West Bank): Tirawi Building, 2nd Floor, Al-Masyoun, Ramallah, Palestine. Gaza Strip Office: Al-Rehab Mall, 3rd Floor, Al-Saraya, Gaza Strip, Palestine. P.O. Box 4455, Ramallah. Official Email: info@reform.ps. Procurement/Tenders Email: procurement.reform.1@gmail.com. Phone: +970 2 2966646. Telefax: +970 2 2966645. WhatsApp: +970 592 333 231. Website: https://reform.ps, eConnect portal: https://www.econnect.ps.',
  },
  {
    id: 'doc-programs-impact',
    titleAr: 'دليل البرامج المحورية ومؤشرات الأثر الموثّقة (2024–2026)',
    titleEn: 'Core Programmes & Verified Impact Figures (2024–2026)',
    category: 'programs',
    fileName: 'REFORM-Programmes-Impact.md',
    routePath: '/programs',
    sourceUrl: 'https://reform.ps/publications/annual-report-2024',
    updatedAt: '2026-12-01',
    enabled: true,
    contentAr:
      'تعمل ريفورم عبر برنامجين محوريين ومشاريع متعددة في الضفة والغزة: (1) برنامج الحوكمة والسياسات العامة (الحكم المحلي الشامل في 89 هيئة محلية مع MDLF، الوصول للعدالة والوساطة المجتمعية ADR المرحلة الرابعة مع سواسية 3، مشروع GAP لمشاركة النساء السياسية في 16 بلدية، الرقابة المجتمعية Prospect، مشروع صدى II لأصوات الشباب، مشروع حوارية Symposia II مع دياكونيا وSida، ومشروع هي تقود التغيير مع WPHF). (2) برنامج التنوع والتماسك الاجتماعي (مشروع أقران PEER II & III للاستعداد للنزاعات CPP والتوعية بمخلفات الحرب EORE والدعم النفسي MHPSS في غزة والضفة، مشروع روافد مع KAS، مشروع تواصل دافع تحرك، المقاهي الثقافية Resilience Rise في مخيمات اللاجئين مع GIZ، ودعم 17 مبادرة مجتمعية للصمود مع UNDP وKfW في نوفمبر 2026). مؤشرات الأثر: 19,579 مستفيداً مباشراً في 2024 (10,558 امرأة وفتاة و9,021 رجلاً وفتى)، 1,597 نشاطاً، 89 بلدية، 800,000+ مستمع لبرنامج «قضايا في المواطنة» على راية FM، و475+ وسيطاً وممارساً مجتمعياً.',
    contentEn:
      'REFORM operates across two core programmes in the West Bank and Gaza Strip: (1) Governance & Public Policy (Inclusive Local Governance across 89 municipalities with MDLF, ADR & Access to Justice Phase IV with Sawasya III, GAP women political participation in 16 municipalities, Civic Oversight Prospect, Youth Voices for Change II / Sada II, Symposia II with Diakonia/Sida, She Leads Change with WPHF). (2) Diversity & Social Cohesion (PEER II & III for CPP/EORE/MHPSS in Gaza & West Bank with NPA/DRC/Danida/Carter Center, Rawafed with KAS, Connect Defend Act, Resilience Rise Cultural Cafés in refugee camps with BMZ/GIZ, and Partnerships for Resilience supporting 17 initiatives with UNDP/KfW in Nov 2026). Impact: 19,579 direct beneficiaries (2024), 1,597 activities, 89 municipalities, 800,000+ Raya FM listeners, 475+ trained practitioners.',
  },
  {
    id: 'doc-tenders-volunteering',
    titleAr: 'إجراءات التقديم للعطاءات والوظائف والتطوع وتتبع الطلبات',
    titleEn: 'Tenders/RFQs, Jobs, Volunteering & Application Tracking Guide',
    category: 'opportunities',
    fileName: 'REFORM-Opportunities-Procurement-Guide.md',
    routePath: '/opportunities',
    sourceUrl: 'https://reform.ps',
    updatedAt: '2026-12-01',
    enabled: true,
    contentAr:
      'يمكن التقديم الإلكتروني المباشر عبر صفحة «الفرص والعطاءات» (/opportunities) للعطاءات وطلبات عروض الأسعار (RFQs) والوظائف الشاغرة وبرامج التطوع والزمالة الشبابية. عند إرسال أي طلب (تطوع، وظيفة، عطاء، شراكة، أو تواصل) يحصل مقدم الطلب فوراً على رمز متابعة فريد (مثل REF-2026-XXXX) يمكن إدخاله في صفحة «تتبع الطلب» (/track) لمعرفة حالة الطلب وملاحظات اللجنة. للاستفسارات الخاصة بالمشتريات والعطاءات: procurement.reform.1@gmail.com، أو البريد العام info@reform.ps.',
    contentEn:
      'Applicants can submit tenders/RFQs, job applications, and youth volunteer/fellowship forms directly via the Opportunities page (/opportunities). Every submission generates a unique tracking code (e.g., REF-2026-XXXX) that can be checked anytime on the Track Application page (/track). Procurement inquiries: procurement.reform.1@gmail.com; general inquiries: info@reform.ps.',
  },
  {
    id: 'doc-publications-index',
    titleAr: 'فهرس الإصدارات والتقارير الرسمية (17 إصداراً PDF موثّقاً)',
    titleEn: 'Official Publications & Policy Papers Index (17 Verified PDFs)',
    category: 'publications',
    fileName: 'REFORM-Publications-Catalog-2026.md',
    routePath: '/publications',
    sourceUrl: 'https://reform.ps/publications/annual-report-2024',
    updatedAt: '2026-12-01',
    enabled: true,
    contentAr:
      'تضم مكتبة ريفورم 17 إصداراً رسمياً متاحاً للتحميل بصيغة PDF، أبرزها: تقرير رصد أداء الحكومة الـ19 لعام 2025 (الإصدار السابع - سلسلة ميتر)، السياسة النسوية الوطنية لتعزيز صمود المرأة الفلسطينية (نوفمبر 2026)، واقع المساعدات الإنسانية في غزة وأولويات إعادة الإعمار، شفافية توزيع المساعدات، إشراك الشباب والنساء في إعمار غزة، حماية الأطفال المنفصلين عن ذويهم في غزة، تقرير الرقابة على الانتخابات المحلية 2026، مؤشر الهشاشة للهيئات المحلية، مقياس المواطن، تقرير «تحت الحصار» حول الفضاء المدني، الآثار الاقتصادية لإجراءات الاحتلال بالضفة، دراسة مراكز حماية النساء، دليل الإدماج القائم على النوع الاجتماعي، الدليل التيسيري للتحويل الاجتماعي II، دليل الاستعداد والحماية CPP، التقرير السنوي 2024، والتقرير المالي المدقق 2025.',
    contentEn:
      'REFORM library hosts 17 official PDF publications including: 19th Government Performance Monitoring Report for 2025 (7th edition), National Feminist Policy (Nov 2026), State of Humanitarian Assistance in Gaza, Transparency in Aid Distribution, Engaging Youth & Women in Gaza Reconstruction, Separated Children Protection Policy, 2026 Local Elections Monitoring Report, LGU Vulnerability Index, Citizen Scorecard, Under Siege Civic Spaces Report, Socio-Economic Impacts of Occupation in West Bank, GBV Protection Centers Study, Gender Mainstreaming Manual, Social Transformation Guide II, CPP Facilitation Guide, Annual Report 2024, and 2025 Audited Financial Statement.',
  },
];

const STOPWORDS = new Set([
  // Arabic conversational stopwords (normalized forms)
  'ما',
  'هي',
  'هو',
  'هل',
  'كيف',
  'اين',
  'متي',
  'كم',
  'من',
  'في',
  'عن',
  'علي',
  'الي',
  'او',
  'و',
  'مع',
  'عن',
  'هذا',
  'هذه',
  'تلك',
  'ذلك',
  'التي',
  'الذي',
  'اعطني',
  'اريد',
  'يمكن',
  'يمكنني',
  'ممكن',
  'اخبرني',
  'وش',
  'شو',
  'حول',
  'لديكم',
  'عندكم',
  'عنكم',
  'موسسه',
  'ريفورم',
  'reform',
  // English conversational stopwords
  'what',
  'where',
  'when',
  'how',
  'who',
  'why',
  'is',
  'are',
  'the',
  'a',
  'an',
  'in',
  'on',
  'at',
  'to',
  'for',
  'of',
  'with',
  'about',
  'can',
  'could',
  'please',
  'tell',
  'me',
  'give',
  'show',
  'find',
  'do',
  'does',
  'your',
  'their',
  'and',
  'or',
  'i',
  'we',
]);

type IntentKind =
  | 'programs'
  | 'publications'
  | 'opportunities'
  | 'contact'
  | 'about'
  | 'partners'
  | 'news'
  | 'gaza'
  | 'women'
  | 'youth'
  | 'general';

function extractMeaningfulTokens(query: string): string[] {
  const tokens = tokenizeSearchQuery(query);
  const meaningful = tokens.filter((t) => t.length >= 2 && !STOPWORDS.has(t));
  return meaningful.length > 0 ? meaningful : tokens;
}

function detectIntents(query: string): Set<IntentKind> {
  const q = normalizeSearchText(query);
  const intents = new Set<IntentKind>();

  if (/(برامج|برنامج|مشاريع|مشروع|مبادرات|program|project|initiative|adr|gap|peer|سواسيه|حواريه|صدي|روافد)/i.test(q)) {
    intents.add('programs');
  }
  if (/(تقارير|تقرير|اصدار|اصدارات|منشورات|دراسات|دراسه|اوراق|سياسات|دليل|pdf|تقرير مالي|التقرير السنوي|ميتر|publication|report|manual|guide|paper|study|financial)/i.test(q)) {
    intents.add('publications');
  }
  if (/(عطاء|عطاءات|تطوع|متطوع|وظيفه|وظائف|فرص|فرصه|تقديم|اقدم|تتبع|مشتريات|rfq|tender|job|vacanc|volunteer|opportunit|apply|track|procurement)/i.test(q)) {
    intents.add('opportunities');
  }
  if (/(تواصل|اتصال|عنوان|مقر|مكتب|رام الله|غزه|هاتف|رقم|ايميل|بريد|واتساب|موقع|contact|address|office|ramallah|phone|email|whatsapp|location)/i.test(q)) {
    intents.add('contact');
  }
  if (/(عن |من هي|رؤيه|رساله|اهداف|قيم|تاسست|تاسيس|فريق|اداره|مجلس|عدي|مدير|نظريه التغيير|about|vision|mission|founded|team|board|director|leadership|theory)/i.test(q)) {
    intents.add('about');
  }
  if (/(شركاء|شريك|مانح|مانحين|ممثل|داعمين|تمويل|partner|donor|undp|giz|kfw|sida|un women|kas|oxfam)/i.test(q)) {
    intents.add('partners');
  }
  if (/(اخبار|خبر|فعاليات|احدث|جديد|حمله|رايه|العفو|news|blog|event|latest|update|campaign|media|video|فيديو)/i.test(q)) {
    intents.add('news');
  }
  if (/(غزه|قطاع غزه|نازح|خيام|اعمار|gaza|humanitarian|reconstruction|tents)/i.test(q)) {
    intents.add('gaza');
  }
  if (/(مراه|نساء|نسويه|عنف|حمايه|women|feminist|gender|gbv)/i.test(q)) {
    intents.add('women');
  }
  if (/(شباب|شابات|زماله|youth|fellowship)/i.test(q)) {
    intents.add('youth');
  }

  if (intents.size === 0) {
    intents.add('general');
  }
  return intents;
}

function scoreFlexibleMatch(
  query: string,
  tokens: string[],
  primaryFields: Array<string | null | undefined>,
  secondaryFields: Array<string | null | undefined> = [],
): number {
  let score = 0;

  // Exact/all-token smartSearch match gets a strong boost
  if (matchesSmartSearch(query, ...primaryFields, ...secondaryFields)) {
    score += scoreSmartSearch(query, primaryFields, secondaryFields) + 40;
  }

  const primaryText = normalizeSearchText(primaryFields.filter(Boolean).join(' '));
  const secondaryText = normalizeSearchText(secondaryFields.filter(Boolean).join(' '));

  for (const token of tokens) {
    if (primaryText.includes(token)) score += 18;
    else if (secondaryText.includes(token)) score += 8;
  }

  return score;
}

function resolveDocBody(doc: KnowledgeDocItem, isAr: boolean): string {
  if (isAr) {
    return doc.contentAr || doc.content || doc.summaryAr || doc.contentEn || '';
  }
  return doc.contentEn || doc.content || doc.summaryEn || doc.contentAr || '';
}

export function mergeKnowledgeDocs(providedDocs?: KnowledgeDocItem[]): KnowledgeDocItem[] {
  // If CMS provides its own rich knowledge documents, use enabled CMS docs (plus session uploads);
  // otherwise fall back to the verified institutional baseline docs.
  if (providedDocs && providedDocs.length > 0) {
    return providedDocs.filter((doc) => doc.enabled !== false);
  }
  return [...DEFAULT_REFORM_KNOWLEDGE_DOCS];
}

function addUniqueCitation(list: ChatCitation[], citation: ChatCitation): void {
  const exists = list.some(
    (c) =>
      c.id === citation.id ||
      (citation.externalUrl && c.externalUrl === citation.externalUrl) ||
      (citation.path && !citation.externalUrl && c.path === citation.path && c.kind === citation.kind),
  );
  if (!exists) {
    list.push(citation);
  }
}

export function retrieveRelevantContext(
  query: string,
  data: KnowledgeSourceInput,
  locale: Locale,
): RetrievedKnowledgeContext {
  const tokens = extractMeaningfulTokens(query);
  const intents = detectIntents(query);
  const isAr = locale === 'ar';

  const allDocs = mergeKnowledgeDocs(data.knowledgeDocs);
  const sessionUploads = allDocs.filter((d) => d.isSessionUpload);
  const orgDocs = allDocs.filter((d) => !d.isSessionUpload);

  // Score attached org docs
  const scoredDocs = orgDocs
    .map((doc) => {
      let score = scoreFlexibleMatch(
        query,
        tokens,
        [doc.titleAr, doc.titleEn, doc.category, doc.fileName, doc.summaryAr, doc.summaryEn],
        [doc.content, doc.contentAr, doc.contentEn],
      );
      if (
        (doc.category === 'contact' || doc.category === 'faq') &&
        (intents.has('contact') || intents.has('opportunities'))
      ) {
        score += 45;
      }
      if (doc.category === 'programs' && intents.has('programs')) score += 45;
      if (doc.category === 'opportunities' && intents.has('opportunities')) score += 45;
      if (doc.category === 'publications' && intents.has('publications')) score += 45;
      if (
        (doc.category === 'institutional' ||
          doc.category === 'profile' ||
          doc.category === 'annual_report') &&
        (intents.has('about') || intents.has('general'))
      ) {
        score += 35;
      }
      return { doc, score };
    })
    .sort((a, b) => b.score - a.score);

  const matchedKnowledgeDocs: KnowledgeDocItem[] = [
    ...sessionUploads,
    ...scoredDocs.filter((x) => x.score > 0).slice(0, 3).map((x) => x.doc),
  ];
  if (matchedKnowledgeDocs.length === 0 && orgDocs.length > 0) {
    matchedKnowledgeDocs.push(orgDocs[0]);
  }

  // Score Programs
  const programs = data.programs ?? [];
  const scoredPrograms = programs
    .map((p) => {
      let score = scoreFlexibleMatch(
        query,
        tokens,
        [p.titleAr, p.titleEn, p.pillar],
        [p.summaryAr, p.summaryEn, p.locationsAr, p.locationsEn, ...(p.partnerNames ?? [])],
      );
      if (intents.has('programs')) score += p.featured ? 24 : 14;
      if (intents.has('gaza') && `${p.locationsAr} ${p.locationsEn}`.toLowerCase().includes('gaza')) {
        score += 22;
      }
      if (intents.has('women') && p.pillar === 'gender_justice') score += 22;
      if (intents.has('youth') && p.pillar === 'youth_innovation') score += 22;
      return { item: p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.item);

  // Score Publications & News from CMS posts
  const publishedPosts = (data.posts ?? []).filter(
    (p) => !p.status || p.status === 'published',
  );
  const cmsPublications = publishedPosts.filter((p) => p.type === 'publication');
  const cmsNews = publishedPosts.filter((p) => p.type !== 'publication');

  const matchedPublications = cmsPublications
    .map((p) => {
      let score = scoreFlexibleMatch(
        query,
        tokens,
        [p.titleAr, p.titleEn, p.categoryLabelAr, p.categoryLabelEn],
        [p.summaryAr, p.summaryEn, ...(p.tags ?? [])],
      );
      if (intents.has('publications')) score += p.isFeatured ? 25 : 15;
      if (intents.has('gaza') && `${p.titleEn} ${p.summaryEn}`.toLowerCase().includes('gaza')) {
        score += 25;
      }
      if (intents.has('women') && `${p.titleEn} ${p.summaryEn}`.toLowerCase().includes('wom')) {
        score += 22;
      }
      return { item: p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.item);

  // Also score baseline verified 17 publications (ensuring direct PDF citations always work!)
  const matchedBaselinePubs = VERIFIED_REFORM_PUBLICATIONS.map((pub) => {
    let score = scoreFlexibleMatch(
      query,
      tokens,
      [pub.titleAr, pub.titleEn],
      [pub.summaryAr, pub.summaryEn, String(pub.year)],
    );
    if (intents.has('publications')) score += 14;
    if (intents.has('gaza') && pub.titleEn.toLowerCase().includes('gaza')) score += 26;
    if (intents.has('women') && /women|feminist|gender/i.test(pub.titleEn)) score += 24;
    return { pub, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.pub);

  const matchedNews = cmsNews
    .map((p) => {
      let score = scoreFlexibleMatch(
        query,
        tokens,
        [p.titleAr, p.titleEn, p.category],
        [p.summaryAr, p.summaryEn, ...(p.tags ?? [])],
      );
      if (intents.has('news')) score += p.isFeatured ? 22 : 12;
      return { item: p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.item);

  // Score Opportunities
  const opportunities = data.opportunities ?? [];
  const matchedOpportunities = opportunities
    .map((o) => {
      let score = scoreFlexibleMatch(
        query,
        tokens,
        [o.titleAr, o.titleEn, o.refCode, o.type],
        [o.summaryAr, o.summaryEn, o.locationAr, o.locationEn],
      );
      if (intents.has('opportunities')) score += o.status === 'open' ? 28 : 10;
      return { item: o, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.item);

  // Score Partners
  const partners = data.partners ?? [];
  const matchedPartners = partners
    .map((pt) => {
      let score = scoreFlexibleMatch(
        query,
        tokens,
        [pt.nameAr, pt.nameEn, pt.countryOrType],
        [pt.focusAr, pt.focusEn, pt.category],
      );
      if (intents.has('partners')) score += 16;
      return { item: pt, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((x) => x.item);

  // Build compact cited context string for the LLM
  const sections: string[] = [];
  const citations: ChatCitation[] = [];

  const settings = data.siteSettings;
  const email = settings?.email ?? 'info@reform.ps';
  const procurementEmail = settings?.procurementEmail ?? 'procurement.reform.1@gmail.com';
  const phone = settings?.phone ?? '+970 2 2966646';
  const whatsapp = settings?.whatsapp ?? '+970 592 333 231';

  sections.push(
    isAr
      ? `[هوية المؤسسة] المؤسسة الفلسطينية للتمكين والتنمية المحلية (REFORM) — تأسست عام ${settings?.foundedYear ?? 2012}. البريد: ${email} | المشتريات: ${procurementEmail} | الهاتف: ${phone} | واتساب: ${whatsapp} | رام الله: مجمع الطيراوي ط2، الماصيون | غزة: مول الرحاب ط3، السرايا.`
      : `[Organization] The Palestinian Association for Empowerment and Local Development (REFORM), founded ${settings?.foundedYear ?? 2012}. Email: ${email} | Procurement: ${procurementEmail} | Phone: ${phone} | WhatsApp: ${whatsapp} | Ramallah HQ: Tirawi Bldg 2nd Fl, Al-Masyoun | Gaza Office: Al-Rehab Mall 3rd Fl, Al-Saraya.`,
  );

  if (matchedKnowledgeDocs.length > 0) {
    sections.push(
      '[Attached Knowledge Documents]\n' +
        matchedKnowledgeDocs
          .map((doc) => {
            const title = isAr ? doc.titleAr : doc.titleEn || doc.titleAr;
            const body = resolveDocBody(doc, isAr).slice(0, 1500);
            const tag = doc.isSessionUpload ? '(Visitor Attached File)' : '(Official Org File)';
            return `- ${tag} ${title}: ${body}`;
          })
          .join('\n'),
    );
    for (const doc of matchedKnowledgeDocs) {
      if (doc.routePath) {
        addUniqueCitation(citations, {
          id: `doc-route-${doc.id}`,
          title: isAr ? doc.titleAr : doc.titleEn || doc.titleAr,
          path: doc.routePath,
          kind: 'document',
        });
      }
    }
  }

  if (scoredPrograms.length > 0) {
    sections.push(
      '[Matched REFORM Programs]\n' +
        scoredPrograms
          .map((p) => {
            const title = isAr ? p.titleAr : p.titleEn;
            const summary = isAr ? p.summaryAr : p.summaryEn;
            const loc = isAr ? p.locationsAr : p.locationsEn;
            return `- ${title} (${loc}, beneficiaries: ${p.beneficiariesCount}): ${summary}`;
          })
          .join('\n'),
    );
    for (const p of scoredPrograms.slice(0, 2)) {
      addUniqueCitation(citations, {
        id: `prog-${p.id}`,
        title: isAr ? p.titleAr : p.titleEn,
        path: `/programs/${p.slug}`,
        kind: 'program',
      });
    }
  } else if (intents.has('programs')) {
    addUniqueCitation(citations, {
      id: 'page-programs',
      title: isAr ? 'استعراض جميع برامج ومشاريع ريفورم' : 'Explore All REFORM Programmes',
      path: '/programs',
      kind: 'page',
    });
  }

  if (matchedPublications.length > 0) {
    sections.push(
      '[Matched Publications & Reports]\n' +
        matchedPublications
          .map((p) => {
            const title = isAr ? p.titleAr : p.titleEn;
            const summary = isAr ? p.summaryAr : p.summaryEn;
            return `- ${title} (${p.year}): ${summary}${p.pdfUrl ? ` | PDF: ${p.pdfUrl}` : ''}`;
          })
          .join('\n'),
    );
    for (const p of matchedPublications.slice(0, 3)) {
      addUniqueCitation(citations, {
        id: `pub-${p.id}`,
        title: isAr ? p.titleAr : p.titleEn,
        path: `/publications/${p.slug}`,
        externalUrl: p.pdfUrl,
        kind: 'publication',
      });
    }
  } else if (matchedBaselinePubs.length > 0) {
    sections.push(
      '[Matched Official REFORM Publications (PDF)]\n' +
        matchedBaselinePubs
          .map((pub) => {
            const title = isAr ? pub.titleAr : pub.titleEn;
            const summary = isAr ? pub.summaryAr : pub.summaryEn;
            return `- ${title} (${pub.year}): ${summary} | PDF: ${pub.pdfUrl}`;
          })
          .join('\n'),
    );
    for (const pub of matchedBaselinePubs.slice(0, 3)) {
      addUniqueCitation(citations, {
        id: `bpub-${pub.id}`,
        title: isAr ? pub.titleAr : pub.titleEn,
        externalUrl: pub.pdfUrl,
        kind: 'publication',
      });
    }
  }

  if (matchedNews.length > 0) {
    sections.push(
      '[Matched 2026 News & Media]\n' +
        matchedNews
          .map((n) => `- ${isAr ? n.titleAr : n.titleEn} (${n.publishedAt.slice(0, 10)}): ${isAr ? n.summaryAr : n.summaryEn}`)
          .join('\n'),
    );
    for (const n of matchedNews.slice(0, 2)) {
      addUniqueCitation(citations, {
        id: `news-${n.id}`,
        title: isAr ? n.titleAr : n.titleEn,
        path: `/news/${n.slug}`,
        kind: 'news',
      });
    }
  }

  if (matchedOpportunities.length > 0) {
    sections.push(
      '[Matched Opportunities, Tenders & Volunteering]\n' +
        matchedOpportunities
          .map(
            (o) =>
              `- [${o.refCode} | ${o.status}] ${isAr ? o.titleAr : o.titleEn} (Deadline: ${o.deadline}, Contact: ${o.contactEmail}): ${isAr ? o.summaryAr : o.summaryEn}`,
          )
          .join('\n'),
    );
    addUniqueCitation(citations, {
      id: 'page-opportunities',
      title: isAr ? 'صفحة الفرص والعطاءات والتطوع' : 'Opportunities, Tenders & Volunteering',
      path: '/opportunities',
      kind: 'opportunity',
    });
    addUniqueCitation(citations, {
      id: 'page-track',
      title: isAr ? 'تتبع حالة طلبك برمز المتابعة' : 'Track Your Application Status',
      path: '/track',
      kind: 'page',
    });
  } else if (intents.has('opportunities')) {
    addUniqueCitation(citations, {
      id: 'page-opportunities',
      title: isAr ? 'صفحة الفرص والعطاءات والتطوع' : 'Opportunities, Tenders & Volunteering',
      path: '/opportunities',
      kind: 'opportunity',
    });
    addUniqueCitation(citations, {
      id: 'page-track',
      title: isAr ? 'تتبع حالة الطلب' : 'Track Application',
      path: '/track',
      kind: 'page',
    });
  }

  if (matchedPartners.length > 0) {
    sections.push(
      '[Matched Partners & Donors]\n' +
        matchedPartners
          .map((pt) => `- ${isAr ? pt.nameAr : pt.nameEn} (${pt.countryOrType}): ${isAr ? pt.focusAr : pt.focusEn}`)
          .join('\n'),
    );
    addUniqueCitation(citations, {
      id: 'page-partners',
      title: isAr ? 'دليل الشركاء والمانحين' : 'Partners & Donors Directory',
      path: '/partners',
      kind: 'partner',
    });
  }

  // Ensure helpful primary route citations per detected intent
  if (intents.has('contact')) {
    addUniqueCitation(citations, {
      id: 'page-contact',
      title: isAr ? 'صفحة التواصل ومقرات المؤسسة' : 'Contact Us & Offices',
      path: '/contact',
      kind: 'page',
    });
  }
  if (intents.has('publications')) {
    addUniqueCitation(citations, {
      id: 'page-publications',
      title: isAr ? 'مكتبة الإصدارات والتقارير (17 إصداراً)' : 'Publications Library (17 Reports)',
      path: '/publications',
      kind: 'page',
    });
  }
  if (intents.has('about')) {
    addUniqueCitation(citations, {
      id: 'page-about',
      title: isAr ? 'عن مؤسسة ريفورم وفريق القيادة' : 'About REFORM & Leadership',
      path: '/about',
      kind: 'page',
    });
  }
  if (intents.has('news')) {
    addUniqueCitation(citations, {
      id: 'page-news',
      title: isAr ? 'الأخبار والبيانات الرسمية' : 'Latest News & Statements',
      path: '/news',
      kind: 'page',
    });
  }

  const contextText = sections.join('\n\n').slice(0, 8200);

  return {
    contextText,
    citations: citations.slice(0, 6),
    matchedDocsCount:
      matchedKnowledgeDocs.length +
      scoredPrograms.length +
      matchedPublications.length +
      matchedNews.length +
      matchedOpportunities.length,
    matchedPrograms: scoredPrograms,
    matchedPublications,
    matchedNews,
    matchedOpportunities,
    matchedPartners,
    matchedKnowledgeDocs,
  };
}

/**
 * Deterministic, warm, well-formatted bilingual answer directly from REFORM's real files & data.
 * Activated seamlessly whenever upstream free LLM APIs are offline, throttled, or local_rag is chosen.
 */
export function buildGroundedFallbackReply(
  query: string,
  data: KnowledgeSourceInput,
  locale: Locale,
): { reply: string; citations: ChatCitation[] } {
  const retrieved = retrieveRelevantContext(query, data, locale);
  const intents = detectIntents(query);
  const isAr = locale === 'ar';
  const settings = data.siteSettings;

  const email = settings?.email ?? 'info@reform.ps';
  const procurementEmail = settings?.procurementEmail ?? 'procurement.reform.1@gmail.com';
  const phone = settings?.phone ?? '+970 2 2966646';
  const telefax = settings?.telefax ?? '+970 2 2966645';
  const whatsapp = settings?.whatsapp ?? '+970 592 333 231';

  // If the visitor uploaded a session note and asks about it, highlight matching lines directly!
  const sessionUploads = retrieved.matchedKnowledgeDocs.filter((d) => d.isSessionUpload);
  const tokens = extractMeaningfulTokens(query);
  if (sessionUploads.length > 0) {
    const upload = sessionUploads[0];
    const text = resolveDocBody(upload, isAr);
    const matchedInUpload = tokens.some((t) => normalizeSearchText(text).includes(t));
    if (matchedInUpload || /(ملف|مرفق|مستند|file|upload|note|document)/i.test(query)) {
      const snippet = text.slice(0, 560).trim();
      return {
        reply: isAr
          ? `بناءً على الملف الذي أرفقته (${upload.fileName || upload.titleAr}):\n\n${snippet}${text.length > 560 ? '...' : ''}\n\nيمكنك طرح سؤال أكثر تحديداً حول أي فقرة داخل هذا الملف أو حول برامج وخدمات مؤسسة ريفورم.`
          : `Based on the file you attached (${upload.fileName || upload.titleEn || upload.titleAr}):\n\n${snippet}${text.length > 560 ? '...' : ''}\n\nFeel free to ask a more specific question about any section of this file or about REFORM's programmes and publications.`,
        citations: retrieved.citations,
      };
    }
  }

  // Contact & Offices intent
  if (intents.has('contact')) {
    const offices = settings?.offices?.length
      ? settings.offices
      : [
          {
            id: 'ramallah-hq',
            nameAr: 'المقر الرئيسي – رام الله (الضفة الغربية)',
            nameEn: 'Ramallah Headquarters (West Bank)',
            addressAr: 'مجمع الطيراوي، الطابق الثاني، حي الماصيون، رام الله، فلسطين',
            addressEn: 'Tirawi Building, 2nd Floor, Al-Masyoun, Ramallah, West Bank, Palestine',
          },
          {
            id: 'gaza-office',
            nameAr: 'مكتب قطاع غزة',
            nameEn: 'Gaza Strip Office',
            addressAr: 'مول الرحاب، الطابق الثالث، السرايا، قطاع غزة، فلسطين',
            addressEn: 'Al-Rehab Mall, 3rd Floor, Al-Saraya, Gaza Strip, Palestine',
          },
        ];

    const officesLines = offices
      .map((o) => `• ${isAr ? o.nameAr : o.nameEn}: ${isAr ? o.addressAr : o.addressEn}`)
      .join('\n');

    const reply = isAr
      ? `يسعدنا تواصلك مع مؤسسة ريفورم (REFORM). إليك بيانات التواصل الرسمية والمقرات:\n\n${officesLines}\n\n• الهاتف: ${phone} | التلفاكس: ${telefax}\n• واتساب الرسمي: ${whatsapp}\n• البريد العام: ${email}\n• بريد المشتريات والعطاءات: ${procurementEmail}\n• صندوق البريد: ص.ب 4455، رام الله، فلسطين`
      : `We're glad to help you reach REFORM. Here are our official offices and verified contact channels:\n\n${officesLines}\n\n• Phone: ${phone} | Telefax: ${telefax}\n• Official WhatsApp: ${whatsapp}\n• General Email: ${email}\n• Procurement & Tenders: ${procurementEmail}\n• Mailing Address: P.O. Box 4455, Ramallah, Palestine`;

    return { reply, citations: retrieved.citations };
  }

  // Opportunities / Tenders / Volunteering intent
  if (intents.has('opportunities')) {
    const openOpps = (retrieved.matchedOpportunities.length > 0
      ? retrieved.matchedOpportunities
      : (data.opportunities ?? []).filter((o) => o.status === 'open')
    ).slice(0, 4);

    const oppList =
      openOpps.length > 0
        ? openOpps
            .map(
              (o) =>
                `• ${isAr ? o.titleAr : o.titleEn} (${o.refCode}) — ${isAr ? 'الموعد النهائي:' : 'Deadline:'} ${o.deadline}`,
            )
            .join('\n')
        : isAr
          ? '• العطاءات وطلبات عروض الأسعار (RFQs)\n• الوظائف الشاغرة والخبراء الاستشاريين\n• التطوع والزمالة الشبابية في الضفة الغربية وقطاع غزة'
          : '• Procurement Tenders & RFQs\n• Open Staff Vacancies & Consultancies\n• Youth Volunteering & Fellowship Tracks (West Bank & Gaza)';

    const reply = isAr
      ? `يمكنك التقديم مباشرة عبر بوابة «الفرص والعطاءات» على الموقع، والحصول فوراً على رمز متابعة لتتبع حالة طلبك:\n\n${oppList}\n\nخطوات التقديم:\n1. انتقل إلى صفحة الفرص والعطاءات واختر الفرصة المناسبة.\n2. عبّئ النموذج الإلكتروني واحتفظ برمز المتابعة (REF-2026-XXXX).\n3. تابع حالة الطلب في أي وقت عبر صفحة «تتبع الطلب»، أو تواصل مع وحدة المشتريات عبر ${procurementEmail}.`
      : `You can apply directly through REFORM's Opportunities Portal and receive an instant tracking code:\n\n${oppList}\n\nHow to apply:\n1. Open the Opportunities page and select a tender, vacancy, or volunteer track.\n2. Submit your online form and save your tracking code (REF-2026-XXXX).\n3. Check review updates anytime on the Track Application page, or email procurement at ${procurementEmail}.`;

    return { reply, citations: retrieved.citations };
  }

  // Publications & Reports intent
  if (intents.has('publications')) {
    const pubs =
      retrieved.matchedPublications.length > 0
        ? retrieved.matchedPublications.map((p) => ({
            title: isAr ? p.titleAr : p.titleEn,
            summary: isAr ? p.summaryAr : p.summaryEn,
            year: p.year,
          }))
        : VERIFIED_REFORM_PUBLICATIONS.slice(0, 5).map((p) => ({
            title: isAr ? p.titleAr : p.titleEn,
            summary: isAr ? p.summaryAr : p.summaryEn,
            year: p.year,
          }));

    const bullets = pubs
      .map((p) => `• ${p.title} (${p.year}): ${p.summary}`)
      .join('\n');

    const reply = isAr
      ? `تضم مكتبة إصدارات مؤسسة ريفورم 17 تقريراً ودراسة ودليلاً رسمياً متاحاً بصيغة PDF. إليك أبرز الإصدارات المطابقة:\n\n${bullets}\n\nيمكنك تحميل ملفات PDF مباشرة من الروابط أدناه أو تصفح المكتبة الكاملة.`
      : `REFORM's library features 17 verified official reports, policy papers, and facilitation manuals in PDF format. Top relevant publications:\n\n${bullets}\n\nUse the direct PDF download buttons below or browse the full Publications library.`;

    return { reply, citations: retrieved.citations };
  }

  // Programs intent
  if (intents.has('programs')) {
    const progs = retrieved.matchedPrograms.slice(0, 4);
    const progBullets =
      progs.length > 0
        ? progs
            .map(
              (p) =>
                `• ${isAr ? p.titleAr : p.titleEn}: ${isAr ? p.summaryAr : p.summaryEn}`,
            )
            .join('\n')
        : isAr
          ? '• برنامج الحوكمة والسياسات العامة: الحكم المحلي الشامل (89 هيئة محلية)، الوساطة والوصول للعدالة (ADR IV)، تعزيز مشاركة النساء (GAP)، وأصوات الشباب (صدى II).\n• برنامج التنوع والتماسك الاجتماعي: الاستجابة المبكرة والطوارئ في غزة والضفة (PEER II & III)، مشروع روافد، المقاهي الثقافية في مخيمات اللاجئين، ودعم 17 مبادرة مجتمعية للصمود.'
          : '• Governance & Public Policy: Inclusive Local Governance (89 municipalities), ADR & Access to Justice IV, GAP Women Political Participation, Youth Voices for Change II (Sada II).\n• Diversity & Social Cohesion: PEER II & III (CPP/EORE/MHPSS in Gaza & West Bank), Rawafed, Resilience Rise Cultural Cafés, and 17 Community Resilience Initiatives.';

    const reply = isAr
      ? `تعمل مؤسسة ريفورم عبر برنامجين استراتيجيين محوريين في الضفة الغربية وقطاع غزة (19,579 مستفيداً مباشراً و1,597 نشاطاً في عام 2024):\n\n${progBullets}\n\nيمكنك استكشاف تفاصيل كل برنامج ومشاريعه الميدانية من الروابط أدناه.`
      : `REFORM implements two overarching strategic programmes across the West Bank and Gaza Strip (19,579 direct beneficiaries and 1,597 activities in 2024):\n\n${progBullets}\n\nExplore full programme briefs and field results via the links below.`;

    return { reply, citations: retrieved.citations };
  }

  // Partners intent
  if (intents.has('partners')) {
    const partnerNames =
      retrieved.matchedPartners.length > 0
        ? retrieved.matchedPartners.map((p) => (isAr ? p.nameAr : p.nameEn)).join('، ')
        : isAr
          ? 'UNDP، هيئة الأمم المتحدة للمرأة (UN Women)، اليونيسف (سواسية 3)، الحكومة الألمانية (KfW / GIZ / BMZ)، Sida، دياكونيا، ممثلية سويسرا، Danida، AICS، KAS، NPA، DRC، أوكسفام، صندوق تطوير وإقراض الهيئات المحلية (MDLF)، ووزارة شؤون المرأة'
          : 'UNDP, UN Women & UNICEF (Sawasya III), German Government (KfW/GIZ/BMZ), Sida, Diakonia, Swiss FDFA, Danida, AICS, KAS, NPA, DRC, Oxfam, MDLF, and Palestinian Ministries';

    const reply = isAr
      ? `تتعاون مؤسسة ريفورم مع شبكة واسعة من الشركاء المحليين والوكالات الأممية والمانحين الدوليين، من أبرزهم:\n\n• ${partnerNames}.\n\nللمؤسسات الراغبة بالتعاون أو الشراكة، يمكن تقديم مقترح شراكة مباشرة عبر صفحة التواصل.`
      : `REFORM collaborates with a broad coalition of Palestinian institutions, UN agencies, and international donors, including:\n\n• ${partnerNames}.\n\nOrganizations interested in partnerships can submit a proposal directly through our Contact page.`;

    return { reply, citations: retrieved.citations };
  }

  // About / Leadership / General fallback
  const reply = isAr
    ? `المؤسسة الفلسطينية للتمكين والتنمية المحلية (REFORM) هي مؤسسة مجتمع مدني فلسطينية مستقلة وغير ربحية تأسست عام 2012، وتعمل تحت شعار «نحو مجتمع شامل وتعددي».\n\n• الأثر الموثّق: 19,579 مستفيداً مباشراً و1,597 نشاطاً (2024)، 89 هيئة محلية، 17 مبادرة صمود مجتمعية (2026)، و800,000+ مستمع لبرنامج «قضايا في المواطنة».\n• الإدارة: المدير العام والمؤسس المشارك عدي أبو كرش، ورئيس مجلس الإدارة أ. محمد رباح.\n• للتواصل السريع: ${phone} | ${email} | واتساب ${whatsapp}.\n\nيمكنك سؤالي عن البرامج، الإصدارات والتقارير (PDF)، العطاءات والتطوع، أو مقرات رام الله وغزة.`
    : `The Palestinian Association for Empowerment and Local Development (REFORM) is an independent Palestinian non-profit civil society organization established in 2012 ("Towards an inclusive, pluralistic society").\n\n• Verified Impact: 19,579 direct beneficiaries & 1,597 activities (2024), 89 municipalities, 17 community resilience initiatives (Nov 2026), and 800,000+ Raya FM listeners.\n• Leadership: General Director & Co-Founder Oday Abu Karsh; Board Chair Mr. Mohammad Rabah.\n• Quick Contact: ${phone} | ${email} | WhatsApp ${whatsapp}.\n\nAsk me about our programmes, 17 PDF publications, open tenders & volunteering, or Ramallah & Gaza offices.`;

  return { reply, citations: retrieved.citations };
}
