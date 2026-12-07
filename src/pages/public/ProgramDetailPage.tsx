import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Handshake,
  Layers,
  MapPin,
  Newspaper,
  Play,
  PlayCircle,
  Target,
  Users,
} from 'lucide-react';
import { ReformRingWatermark } from '@/components/brand/ReformLogo';
import { AnimatedCounter } from '@/components/motion/AnimatedCounter';
import { ScrollReveal } from '@/components/motion/ScrollReveal';
import { Badge, EmptyState, Modal } from '@/components/ui';
import { usePlatform } from '@/context/PlatformContext';
import { useI18n } from '@/i18n/I18nContext';
import { formatLocaleDate } from '@/i18n/config';
import {
  isTrustedIframeUrl,
  parseVideoUrl,
  sanitizeExternalHref,
  sanitizeMediaUrl,
} from '@/lib/mediaSanitizer';
import { usePageMeta } from '@/lib/usePageMeta';
import type { VideoItem } from '@/types/cms';

export function ProgramDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { locale, dict, localizePath, tCategory, tStatus } = useI18n();
  const { programs, publishedPosts, getVideosForProgram } = usePlatform();

  const program = useMemo(
    () => programs.find((p) => p.slug === slug) ?? null,
    [programs, slug],
  );

  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  usePageMeta({
    title: program
      ? locale === 'ar'
        ? program.titleAr
        : program.titleEn
      : locale === 'ar'
        ? 'البرنامج غير موجود'
        : 'Programme Not Found',
    description: program
      ? locale === 'ar'
        ? program.summaryAr
        : program.summaryEn
      : undefined,
    locale,
    path: slug ? `/programs/${slug}` : '/programs',
  });

  const attachedVideos = useMemo(
    () => (program ? getVideosForProgram(program.id) : []),
    [program, getVideosForProgram],
  );

  const relatedPosts = useMemo(() => {
    if (!program) return [];
    return publishedPosts
      .filter((post) => post.programIds.includes(program.id))
      .slice(0, 6);
  }, [program, publishedPosts]);

  const childProjects = useMemo(() => {
    if (!program || !program.isOverarching) return [];
    return programs.filter((p) => p.parentProgrammeId === program.id);
  }, [program, programs]);

  const activeVideoParsed = useMemo(
    () => (activeVideo ? parseVideoUrl(activeVideo.url) : null),
    [activeVideo],
  );

  if (!program) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title={locale === 'ar' ? 'لم يتم العثور على هذا البرنامج' : 'Programme Not Found'}
          description={
            locale === 'ar'
              ? 'ربما تم تعديل رابط البرنامج أو نقله. يمكنك استعراض جميع برامج ومشاريع ريفورم من القائمة الرئيسية.'
              : 'This programme URL may have moved. Browse all active REFORM programmes and projects below.'
          }
          action={
            <Link
              to={localizePath('/programs')}
              className="inline-flex items-center gap-2 rounded-xl bg-charcoal-brand px-4 py-2.5 text-xs font-bold text-white hover:bg-brand"
            >
              <ArrowLeft className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.sections.viewAllPrograms}</span>
            </Link>
          }
        />
      </div>
    );
  }

  const objectives = locale === 'ar' ? program.objectivesAr : program.objectivesEn;
  const targetGroups = locale === 'ar' ? program.targetGroupsAr : program.targetGroupsEn;
  const coverSrc = sanitizeMediaUrl(program.coverImage, { allowDataImage: true });
  const sourceHref = sanitizeExternalHref(program.sourceUrl);

  return (
    <div className="bg-canvas">
      {/* Header & Breadcrumbs */}
      <section className="relative overflow-hidden border-b border-border-subtle bg-surface">
        <ReformRingWatermark
          size={360}
          opacity={0.07}
          className="pointer-events-none absolute -top-20 end-0"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <nav
            aria-label={locale === 'ar' ? 'مسار التنقل' : 'Breadcrumb'}
            className="mb-6 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-ink-muted"
          >
            <Link to={localizePath('/')} className="hover:text-brand-text">
              {dict.nav.home}
            </Link>
            <ChevronRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
            <Link to={localizePath('/programs')} className="hover:text-brand-text">
              {dict.nav.programs}
            </Link>
            <ChevronRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
            <span className="truncate text-ink">
              {locale === 'ar' ? program.titleAr : program.titleEn}
            </span>
          </nav>

          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="amber" size="md" dot>
                  {tCategory(program.pillar)}
                </Badge>
                <Badge variant={program.status === 'completed' ? 'neutral' : 'olive'} size="md">
                  {tStatus(program.status)}
                </Badge>
                {program.year && (
                  <Badge variant="outline" size="md">
                    <span className="tabular-nums">{program.year}</span>
                  </Badge>
                )}
              </div>

              <h1 className="mt-4 text-3xl font-extrabold leading-tight text-ink sm:text-4xl">
                {locale === 'ar' ? program.titleAr : program.titleEn}
              </h1>

              <p className="mt-4 text-base leading-relaxed text-ink-secondary">
                {locale === 'ar' ? program.summaryAr : program.summaryEn}
              </p>

              {sourceHref && (
                <a
                  href={sourceHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-brand-text hover:text-brand-deep"
                >
                  <span>{dict.labels.openSource}</span>
                  <ExternalLink className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>

            {/* Key Reach & Location Summary Card */}
            <div className="rounded-3xl border border-border-subtle bg-canvas p-6 shadow-xs lg:col-span-4">
              <div className="reform-accent-bar">
                <p className="text-xs font-bold text-ink-muted">
                  {locale === 'ar' ? 'إجمالي المستفيدين الموثقين' : 'Documented Beneficiaries'}
                </p>
                <p className="mt-1 text-3xl font-extrabold text-charcoal-brand">
                  <AnimatedCounter value={program.beneficiariesCount} suffix="+" locale={locale} />
                </p>
              </div>

              <div className="mt-5 space-y-3 border-t border-border-subtle pt-4 text-xs">
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" aria-hidden="true" />
                  <div>
                    <p className="font-bold text-ink">{dict.labels.coverage}</p>
                    <p className="mt-0.5 text-ink-secondary">
                      {locale === 'ar' ? program.locationsAr : program.locationsEn}
                    </p>
                  </div>
                </div>

                {targetGroups.length > 0 && (
                  <div className="flex items-start gap-2.5">
                    <Users className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" aria-hidden="true" />
                    <div>
                      <p className="font-bold text-ink">{dict.labels.targetGroup}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {targetGroups.map((tg) => (
                          <Badge key={tg} variant="neutral" size="sm">
                            {tg}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Body, Objectives, Partners */}
      <section className="py-12">
        <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-8 lg:col-span-8">
              {coverSrc && !failedImages[program.id] && (
                <div className="overflow-hidden rounded-3xl border border-border-subtle bg-surface p-2 shadow-xs">
                  <img
                    src={coverSrc}
                    alt={locale === 'ar' ? program.titleAr : program.titleEn}
                    onError={() => setFailedImages((prev) => ({ ...prev, [program.id]: true }))}
                    className="aspect-[16/9] w-full rounded-2xl object-cover"
                  />
                </div>
              )}

              <div className="rounded-3xl border border-border-subtle bg-surface p-6 sm:p-8">
                <h2 className="reform-accent-bar text-xl font-extrabold text-ink">
                  {locale === 'ar' ? 'نظرة تفصيلية على البرنامج' : 'Programme Overview'}
                </h2>
                <div className="mt-4 space-y-4 text-sm leading-loose text-ink-secondary sm:text-base">
                  {(locale === 'ar' ? program.bodyAr : program.bodyEn)
                    .split('\n')
                    .filter((line) => line.trim().length > 0)
                    .map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                </div>
              </div>

              {objectives.length > 0 && (
                <div className="rounded-3xl border border-border-subtle bg-surface p-6 sm:p-8">
                  <div className="flex items-center gap-2.5">
                    <Target className="h-5 w-5 text-brand-deep" aria-hidden="true" />
                    <h2 className="text-xl font-extrabold text-ink">
                      {locale === 'ar' ? 'الأهداف والنتائج الرئيسية' : 'Key Objectives & Outcomes'}
                    </h2>
                  </div>
                  <ul className="mt-5 space-y-3">
                    {objectives.map((obj, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 rounded-2xl border border-border-subtle bg-canvas/60 p-4 text-sm text-ink-secondary"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-olive-brand"
                          aria-hidden="true"
                        />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Sidebar: Partners + Participate CTA */}
            <aside className="space-y-6 lg:col-span-4">
              {program.partnerNames.length > 0 && (
                <div className="rounded-3xl border border-border-subtle bg-surface p-6">
                  <div className="flex items-center gap-2">
                    <Handshake className="h-5 w-5 text-brand-deep" aria-hidden="true" />
                    <h2 className="text-base font-extrabold text-ink">
                      {locale === 'ar' ? 'المانحون والشركاء' : 'Donors & Implementing Partners'}
                    </h2>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {program.partnerNames.map((partner) => (
                      <Badge key={partner} variant="outline" size="md">
                        {partner}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Participate / Partner With Us CTA */}
              <div className="rounded-3xl border border-brand-border bg-brand-tint/70 p-6">
                <h2 className="text-base font-extrabold text-ink">
                  {locale === 'ar' ? 'شارك معنا أو اقترح شراكة' : 'Participate or Partner With Us'}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                  {locale === 'ar'
                    ? 'ندعو الهيئات المحلية والمؤسسات الشريكة والمتطوعين الشباب للتواصل والمشاركة في أنشطة ومبادرات هذا البرنامج.'
                    : 'Local councils, civil society partners, donors, and youth volunteers are welcome to collaborate on this programme.'}
                </p>
                <div className="mt-4 flex flex-col gap-2.5">
                  <Link
                    to={localizePath('/contact?queue=partnership')}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-charcoal-brand px-4 text-xs font-bold text-white transition-colors hover:bg-brand"
                  >
                    <span>{locale === 'ar' ? 'اقترح شراكة مؤسسية' : 'Propose a Partnership'}</span>
                    <ArrowRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    to={localizePath('/opportunities?type=volunteer')}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-4 text-xs font-bold text-ink transition-colors hover:border-brand-border hover:text-brand-text"
                  >
                    <span>{locale === 'ar' ? 'تطوّع في برامجنا' : 'Volunteer With REFORM'}</span>
                  </Link>
                </div>
              </div>
            </aside>
          </div>

          {/* Child Projects (if overarching programme) */}
          {childProjects.length > 0 && (
            <div>
              <h2 className="reform-accent-bar text-xl font-extrabold text-ink">
                {locale === 'ar' ? 'المشاريع المنفذة ضمن هذا البرنامج' : 'Projects Under This Programme'}
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {childProjects.map((child) => (
                  <Link
                    key={child.id}
                    to={localizePath(`/programs/${child.slug}`)}
                    className="group flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface p-5 transition-all hover:border-brand-border hover:shadow-card"
                  >
                    <div>
                      <Badge variant="neutral" size="sm">
                        {tStatus(child.status)}
                      </Badge>
                      <h3 className="mt-3 text-sm font-bold text-ink group-hover:text-brand-text">
                        {locale === 'ar' ? child.titleAr : child.titleEn}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs text-ink-muted">
                        {locale === 'ar' ? child.summaryAr : child.summaryEn}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand-text">
                      <span>{dict.labels.readMore}</span>
                      <ArrowRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Cross-Site Attached Videos */}
          {attachedVideos.length > 0 && (
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="reform-accent-bar text-xl font-extrabold text-ink">
                  {locale === 'ar' ? 'فيديوهات مرتبطة بالبرنامج' : 'Programme Videos & Field Stories'}
                </h2>
                <Link
                  to={localizePath('/media')}
                  className="text-xs font-bold text-brand-text hover:text-brand-deep"
                >
                  {dict.sections.viewAllVideos}
                </Link>
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {attachedVideos.map((video, idx) => {
                  const parsed = parseVideoUrl(video.url);
                  const poster =
                    sanitizeMediaUrl(video.posterUrl, { allowDataImage: true }) ||
                    parsed?.thumbnailUrl ||
                    null;
                  return (
                    <ScrollReveal key={video.id} delay={idx * 0.05}>
                      <button
                        type="button"
                        onClick={() => setActiveVideo(video)}
                        className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-border-subtle bg-surface text-start transition-all hover:border-brand-border hover:shadow-card"
                      >
                        <div className="relative aspect-video w-full overflow-hidden bg-charcoal-brand">
                          {poster && !failedImages[video.id] ? (
                            <img
                              src={poster}
                              alt={locale === 'ar' ? video.titleAr : video.titleEn}
                              loading="lazy"
                              onError={() =>
                                setFailedImages((prev) => ({ ...prev, [video.id]: true }))
                              }
                              className="h-full w-full object-cover opacity-90 transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <PlayCircle className="h-10 w-10 text-brand-emblem" aria-hidden="true" />
                            </div>
                          )}
                          <div className="absolute inset-0 flex items-center justify-center bg-charcoal-brand-deep/30">
                            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface/95 text-brand-deep shadow-floating">
                              <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                            </span>
                          </div>
                          <span className="tabular-nums absolute bottom-2 end-2 rounded-lg bg-charcoal-brand/85 px-2 py-0.5 text-[11px] font-bold text-white">
                            {video.duration}
                          </span>
                        </div>
                        <div className="p-4">
                          <h3 className="line-clamp-2 text-sm font-bold text-ink group-hover:text-brand-text">
                            {locale === 'ar' ? video.titleAr : video.titleEn}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 text-xs text-ink-muted">
                            {locale === 'ar' ? video.descriptionAr : video.descriptionEn}
                          </p>
                        </div>
                      </button>
                    </ScrollReveal>
                  );
                })}
              </div>
            </div>
          )}

          {/* Related Published Posts & Publications */}
          {relatedPosts.length > 0 && (
            <div>
              <h2 className="reform-accent-bar text-xl font-extrabold text-ink">
                {locale === 'ar' ? 'أخبار وإصدارات مرتبطة' : 'Related News & Publications'}
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {relatedPosts.map((post) => {
                  const isPub = post.type === 'publication';
                  const target = isPub ? `/publications/${post.slug}` : `/news/${post.slug}`;
                  return (
                    <Link
                      key={post.id}
                      to={localizePath(target)}
                      className="group flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface p-5 transition-all hover:border-brand-border hover:shadow-card"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant={isPub ? 'olive' : 'amber'} size="sm">
                            {isPub ? (
                              <span className="inline-flex items-center gap-1">
                                <BookOpen className="h-3 w-3" aria-hidden="true" />
                                {locale === 'ar' ? 'إصدار بحثي' : 'Publication'}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1">
                                <Newspaper className="h-3 w-3" aria-hidden="true" />
                                {locale === 'ar' ? 'خبر / تحديث' : 'News'}
                              </span>
                            )}
                          </Badge>
                          <time
                            dateTime={post.publishedAt}
                            className="tabular-nums inline-flex items-center gap-1 text-[11px] text-ink-muted"
                          >
                            <Calendar className="h-3 w-3" aria-hidden="true" />
                            {formatLocaleDate(post.publishedAt, locale)}
                          </time>
                        </div>
                        <h3 className="mt-3 line-clamp-2 text-sm font-bold text-ink group-hover:text-brand-text">
                          {locale === 'ar' ? post.titleAr : post.titleEn}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-xs text-ink-muted">
                          {locale === 'ar' ? post.summaryAr : post.summaryEn}
                        </p>
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand-text">
                        <span>{dict.labels.readMore}</span>
                        <ArrowRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Accessible Video Lightbox Modal */}
      <Modal
        open={Boolean(activeVideo)}
        onClose={() => setActiveVideo(null)}
        size="xl"
        title={activeVideo ? (locale === 'ar' ? activeVideo.titleAr : activeVideo.titleEn) : ''}
        subtitle={activeVideo ? activeVideo.duration : undefined}
        closeLabel={dict.labels.close}
      >
        {activeVideo && (
          <div className="space-y-4">
            <div className="aspect-video overflow-hidden rounded-2xl border border-border-subtle bg-charcoal-brand">
              {activeVideoParsed?.kind === 'mp4' ? (
                <video
                  controls
                  preload="metadata"
                  poster={
                    sanitizeMediaUrl(activeVideo.posterUrl, { allowDataImage: true }) ?? undefined
                  }
                  className="h-full w-full"
                >
                  <source src={activeVideoParsed.embedUrl} />
                </video>
              ) : activeVideoParsed && isTrustedIframeUrl(activeVideoParsed.embedUrl) ? (
                <iframe
                  src={activeVideoParsed.embedUrl}
                  title={locale === 'ar' ? activeVideo.titleAr : activeVideo.titleEn}
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : null}
            </div>
            <p className="text-sm leading-relaxed text-ink-secondary">
              {locale === 'ar' ? activeVideo.descriptionAr : activeVideo.descriptionEn}
            </p>
            {(activeVideo.captionsAr || activeVideo.captionsEn) && (
              <details className="rounded-2xl border border-border-subtle bg-canvas p-4">
                <summary className="cursor-pointer text-xs font-bold text-ink">
                  {locale === 'ar' ? 'النص والوصف التوضيحي' : 'Captions & Summary'}
                </summary>
                <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                  {locale === 'ar'
                    ? activeVideo.captionsAr || activeVideo.descriptionAr
                    : activeVideo.captionsEn || activeVideo.descriptionEn}
                </p>
              </details>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
