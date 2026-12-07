import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Compass,
  ExternalLink,
  FileCheck2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { ReformRingWatermark } from '@/components/brand/ReformLogo';
import { InteractiveCard3D } from '@/components/motion/InteractiveCard3D';
import { ScrollReveal } from '@/components/motion/ScrollReveal';
import { Badge } from '@/components/ui';
import { usePlatform } from '@/context/PlatformContext';
import { useI18n } from '@/i18n/I18nContext';
import { sanitizeExternalHref, sanitizeMediaUrl } from '@/lib/mediaSanitizer';
import { usePageMeta } from '@/lib/usePageMeta';

export function AboutPage() {
  const { locale, dict, localizePath } = useI18n();
  const { siteSettings, pages, boardMembers, teamMembers, publishedPosts } = usePlatform();

  const aboutCms = pages.about;

  usePageMeta({
    title:
      (locale === 'ar' ? aboutCms?.seoTitleAr : aboutCms?.seoTitleEn) ||
      (locale === 'ar' ? 'عن مؤسسة REFORM' : 'About REFORM Association'),
    description:
      (locale === 'ar' ? aboutCms?.seoDescriptionAr : aboutCms?.seoDescriptionEn) ||
      (locale === 'ar' ? siteSettings.aboutAr : siteSettings.aboutEn),
    locale,
    path: '/about',
  });

  const governanceReports = useMemo(
    () =>
      publishedPosts
        .filter((p) => p.type === 'publication' && p.category === 'annual-financial')
        .slice(0, 4),
    [publishedPosts],
  );

  const visibleCustomBlocks = useMemo(
    () =>
      [...(aboutCms?.customBlocks ?? [])]
        .filter((b) => b.visible)
        .sort((a, b) => a.order - b.order),
    [aboutCms?.customBlocks],
  );

  return (
    <div className="bg-canvas">
      {/* Minimalist Institutional Header */}
      <section className="relative overflow-hidden border-b border-border-subtle bg-surface">
        <ReformRingWatermark
          size={400}
          opacity={0.07}
          className="pointer-events-none absolute -top-20 end-0"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="reform-accent-bar">
            <Badge variant="amber" size="md" dot>
              {locale === 'ar'
                ? aboutCms?.eyebrowAr || `تأسست عام ${siteSettings.foundedYear}`
                : aboutCms?.eyebrowEn || `Established ${siteSettings.foundedYear}`}
            </Badge>
            <h1 className="mt-4 text-3xl font-extrabold text-ink sm:text-4xl">
              {locale === 'ar'
                ? aboutCms?.titleAr || siteSettings.nameAr
                : aboutCms?.titleEn || siteSettings.nameEn}
            </h1>
            <p className="mt-3 max-w-3xl text-base leading-relaxed text-ink-secondary">
              {locale === 'ar'
                ? aboutCms?.subtitleAr || siteSettings.legalStatusAr
                : aboutCms?.subtitleEn || siteSettings.legalStatusEn}
            </p>
          </div>

          <div className="mt-8 rounded-3xl border border-border-subtle bg-canvas/80 p-6 sm:p-8">
            <p className="text-sm leading-loose text-ink-secondary sm:text-base">
              {locale === 'ar' ? siteSettings.aboutAr : siteSettings.aboutEn}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Badge variant="charcoal" size="md">
                {locale === 'ar' ? `منذ عام ${siteSettings.foundedYear}` : `Founded ${siteSettings.foundedYear}`}
              </Badge>
              <Badge variant="neutral" size="md">
                {locale === 'ar' ? siteSettings.legalStatusAr : siteSettings.legalStatusEn}
              </Badge>
            </div>
          </div>
        </div>
      </section>

      {/* Vision, Mission & Theory of Change */}
      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Compass,
                titleAr: 'الرؤية',
                titleEn: 'Our Vision',
                body: locale === 'ar' ? siteSettings.visionAr : siteSettings.visionEn,
              },
              {
                icon: Target,
                titleAr: 'الرسالة',
                titleEn: 'Our Mission',
                body: locale === 'ar' ? siteSettings.missionAr : siteSettings.missionEn,
              },
              {
                icon: Sparkles,
                titleAr: 'نظرية التغيير',
                titleEn: 'Theory of Change',
                body:
                  locale === 'ar'
                    ? siteSettings.theoryOfChangeAr
                    : siteSettings.theoryOfChangeEn,
              },
            ].map((card, idx) => {
              const Icon = card.icon;
              return (
                <ScrollReveal key={card.titleEn} delay={idx * 0.06}>
                  <InteractiveCard3D glowColor={idx === 1 ? 'olive' : 'amber'} className="h-full">
                    <div className="flex h-full flex-col rounded-[1.75rem] border border-border-subtle bg-surface p-6 shadow-organic">
                      <div className="flex items-center gap-3">
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-brand-border bg-brand-soft text-brand-deep">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <h2 className="text-lg font-extrabold text-ink">
                          {locale === 'ar' ? card.titleAr : card.titleEn}
                        </h2>
                      </div>
                      <p className="mt-4 text-sm leading-relaxed text-ink-secondary">{card.body}</p>
                    </div>
                  </InteractiveCard3D>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5 Guiding Principles & 3 Strategic Objectives */}
      <section className="border-y border-border-subtle bg-surface py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            {/* 5 Guiding Principles */}
            <div className="lg:col-span-7">
              <div className="reform-accent-bar">
                <h2 className="text-2xl font-extrabold text-ink">
                  {locale === 'ar' ? 'المبادئ الخمسة الحاكمة' : 'Five Guiding Principles'}
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  {locale === 'ar'
                    ? 'القيم المؤسسية التي توجه برامج ريفورم وعلاقتها بالمجتمع والهيئات المحلية.'
                    : 'Institutional values guiding REFORM’s programmes, governance, and partnerships.'}
                </p>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {siteSettings.guidingPrinciples.map((principle, idx) => (
                  <ScrollReveal key={principle.id} delay={idx * 0.04}>
                    <div className="h-full rounded-[1.5rem] border border-border-subtle bg-canvas/70 p-5 transition-colors hover:border-brand-border hover:bg-surface">
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums flex h-7 w-7 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand-text">
                          {idx + 1}
                        </span>
                        <h3 className="text-sm font-bold text-ink">
                          {locale === 'ar' ? principle.titleAr : principle.titleEn}
                        </h3>
                      </div>
                      <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
                        {locale === 'ar' ? principle.descAr : principle.descEn}
                      </p>
                    </div>
                  </ScrollReveal>
                ))}
              </div>
            </div>

            {/* 3 Strategic Objectives */}
            <div className="lg:col-span-5">
              <div className="reform-accent-bar">
                <h2 className="text-2xl font-extrabold text-ink">
                  {locale === 'ar' ? 'الأهداف الاستراتيجية الثلاثة' : 'Three Strategic Objectives'}
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  {locale === 'ar'
                    ? 'الإطار الاستراتيجي الموثق في التقرير السنوي لمؤسسة ريفورم.'
                    : 'Core strategic objectives documented in REFORM’s Annual Report.'}
                </p>
              </div>

              <div className="mt-6 space-y-3.5">
                {siteSettings.strategicObjectives.map((obj) => (
                  <div
                    key={obj.number}
                    className="rounded-[1.5rem] border border-border-subtle bg-canvas/70 p-5 transition-colors hover:border-brand-border hover:bg-surface"
                  >
                    <div className="flex items-start gap-3.5">
                      <span className="tabular-nums flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-charcoal-brand text-sm font-extrabold text-brand-emblem">
                        0{obj.number}
                      </span>
                      <p className="pt-1 text-sm font-bold leading-snug text-ink">
                        {locale === 'ar' ? obj.titleAr : obj.titleEn}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Affiliated Initiatives */}
      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="reform-accent-bar">
            <h2 className="text-2xl font-extrabold text-ink">
              {locale === 'ar' ? 'المبادرات والمنصات المنبثقة والشريكة' : 'Affiliated Initiatives & Platforms'}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {locale === 'ar'
                ? 'منصات مجتمعية وإعلامية وبحثية تأسست أو تُدار ضمن منظومة ريفورم.'
                : 'Civic, media, and policy monitoring initiatives established or coordinated with REFORM.'}
            </p>
          </div>

          <div className="mt-7 grid gap-5 md:grid-cols-2">
            {siteSettings.affiliatedInitiatives.map((init) => {
              const safeHref = sanitizeExternalHref(init.sourceUrl);
              return (
                <InteractiveCard3D key={init.id} glowColor="olive" className="h-full">
                  <div className="flex h-full flex-col justify-between rounded-[1.75rem] border border-border-subtle bg-surface p-6 shadow-xs transition-colors hover:border-brand-border">
                    <div>
                      <h3 className="text-base font-bold text-ink">
                        {locale === 'ar' ? init.nameAr : init.nameEn}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                        {locale === 'ar' ? init.descAr : init.descEn}
                      </p>
                    </div>
                    {safeHref && (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 text-xs font-bold text-brand-text hover:text-brand-deep"
                      >
                        <span>{dict.labels.openSource}</span>
                        <ExternalLink className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </InteractiveCard3D>
              );
            })}
          </div>
        </div>
      </section>

      {/* Governance: Board of Directors, Executive Team & Audited Reports */}
      <section id="governance" className="scroll-mt-24 border-y border-border-subtle bg-surface py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Board of Directors */}
          <div className="reform-accent-bar">
            <Badge variant="neutral" size="sm">
              {locale === 'ar' ? 'الحوكمة الرشيدة' : 'Institutional Governance'}
            </Badge>
            <h2 className="mt-2 text-2xl font-extrabold text-ink">
              {locale === 'ar'
                ? `مجلس الإدارة (${boardMembers.length} أعضاء)`
                : `Board of Directors (${boardMembers.length} Members)`}
            </h2>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {boardMembers.map((member) => (
              <div
                key={member.id}
                className="flex items-start gap-3.5 rounded-2xl border border-border-subtle bg-canvas/70 p-4"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-border bg-brand-soft text-brand-deep">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-ink">
                    {locale === 'ar' ? member.nameAr : member.nameEn}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-ink-muted">
                    {locale === 'ar' ? member.roleAr : member.roleEn}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Executive Team */}
          <div className="mt-12 reform-accent-bar">
            <h2 className="text-2xl font-extrabold text-ink">
              {locale === 'ar'
                ? `الفريق التنفيذي (${teamMembers.length})`
                : `Executive Team (${teamMembers.length})`}
            </h2>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {teamMembers.map((member) => {
              const imgUrl = sanitizeMediaUrl(member.imageUrl, { allowDataImage: true });
              const initials = (locale === 'ar' ? member.nameAr : member.nameEn)
                .split(' ')
                .slice(0, 2)
                .map((w) => w[0])
                .join('');
              return (
                <div
                  key={member.id}
                  className="flex items-center gap-3.5 rounded-2xl border border-border-subtle bg-canvas/70 p-4"
                >
                  {imgUrl ? (
                    <img
                      src={imgUrl}
                      alt={locale === 'ar' ? member.nameAr : member.nameEn}
                      loading="lazy"
                      className="h-12 w-12 shrink-0 rounded-xl object-cover border border-border-subtle"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border-strong bg-surface text-xs font-extrabold text-charcoal-brand">
                      {initials || <Users className="h-4 w-4" aria-hidden="true" />}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-ink">
                      {locale === 'ar' ? member.nameAr : member.nameEn}
                    </h3>
                    <p className="mt-0.5 line-clamp-2 text-xs text-ink-muted">
                      {locale === 'ar' ? member.roleAr : member.roleEn}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Governance & Audited Reports */}
          <div className="mt-12 rounded-3xl border border-brand-border bg-brand-tint/60 p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <FileCheck2 className="mt-0.5 h-6 w-6 shrink-0 text-brand-deep" aria-hidden="true" />
                <div>
                  <h3 className="text-lg font-extrabold text-ink">
                    {locale === 'ar'
                      ? 'الشفافية والتقارير السنوية والمالية المدققة'
                      : 'Governance, Annual Reports & Audited Financials'}
                  </h3>
                  <p className="mt-1 text-xs text-ink-secondary">
                    {locale === 'ar'
                      ? 'تنشر مؤسسة ريفورم تقاريرها السنوية وبياناتها المالية المدققة بشكل دوري التزاماً بحق الجمهور في الوصول للمعلومة.'
                      : 'REFORM publishes its annual narrative reports and independently audited financial statements as part of our public accountability commitment.'}
                  </p>
                </div>
              </div>
              <Link
                to={localizePath('/publications?category=annual-financial')}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-charcoal-brand px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-brand"
              >
                <span>{locale === 'ar' ? 'كافة التقارير الرسمية' : 'All Official Reports'}</span>
                <ArrowRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {governanceReports.length > 0 && (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {governanceReports.map((rep) => (
                  <Link
                    key={rep.id}
                    to={localizePath(`/publications/${rep.slug}`)}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface px-4 py-3.5 transition-colors hover:border-brand-border"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">
                        {locale === 'ar' ? rep.titleAr : rep.titleEn}
                      </p>
                      <p className="tabular-nums mt-0.5 text-xs text-ink-muted">
                        {rep.year} {rep.pagesCount ? `• ${rep.pagesCount} ${locale === 'ar' ? 'صفحة' : 'pp.'}` : ''}
                      </p>
                    </div>
                    <ArrowRight className="rtl-flip h-4 w-4 shrink-0 text-brand-deep" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Offices: Ramallah HQ & Gaza Office */}
      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="reform-accent-bar">
            <h2 className="text-2xl font-extrabold text-ink">
              {locale === 'ar' ? 'مكاتب المؤسسة في فلسطين' : 'Our Offices in Palestine'}
            </h2>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {siteSettings.offices.map((office) => (
              <div
                key={office.id}
                className="rounded-[1.75rem] border border-border-subtle bg-surface p-6 shadow-organic"
              >
                <div className="flex items-center gap-2.5">
                  <Building2 className="h-5 w-5 text-brand-deep" aria-hidden="true" />
                  <h3 className="text-base font-bold text-ink">
                    {locale === 'ar' ? office.nameAr : office.nameEn}
                  </h3>
                </div>
                <p className="mt-3 flex items-start gap-2 text-sm text-ink-secondary">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                  <span>{locale === 'ar' ? office.addressAr : office.addressEn}</span>
                </p>
                <div className="mt-4 flex flex-wrap gap-4 border-t border-border-subtle pt-3 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                    <bdi dir="ltr">{siteSettings.phone}</bdi>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MessageCircle className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                    <bdi dir="ltr">{siteSettings.whatsapp}</bdi>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                    <bdi dir="ltr">{siteSettings.email}</bdi>
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Optional CMS Custom Blocks */}
          {visibleCustomBlocks.length > 0 && (
            <div className="mt-10 space-y-5">
              {visibleCustomBlocks.map((block) => (
                <div
                  key={block.id}
                  className="rounded-2xl border border-border-subtle bg-surface p-6"
                >
                  <h3 className="text-lg font-bold text-ink">
                    {locale === 'ar' ? block.titleAr : block.titleEn}
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-sm text-ink-secondary">
                    {locale === 'ar' ? block.bodyAr : block.bodyEn}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
