import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Film,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { pickLocalized, type VideoItem } from '@/data/seedData';
import { usePlatform } from '@/context/PlatformContext';
import { useI18n } from '@/i18n';
import { Hero3DScene } from '@/components/motion/Hero3DScene';
import { TiltCard3D } from '@/components/motion/TiltCard3D';
import { AnimatedCounter } from '@/components/motion/AnimatedCounter';
import { ScrollReveal } from '@/components/motion/ScrollReveal';

export function HomePage() {
  const { locale, isRtl, dict } = useI18n();
  const { metrics, programs, publications, videos } = usePlatform();
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div>
      {/* 3D Interactive Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#fffaf0] via-canvas to-canvas py-12 sm:py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-brand/30 bg-amber-brand-soft px-3.5 py-1.5 text-xs font-extrabold text-amber-brand-deep">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{dict.hero.badge}</span>
            </div>

            <h1 className="text-3xl font-black tracking-tight text-navy-brand sm:text-4xl lg:text-[2.65rem] leading-[1.2]">
              {dict.hero.title}
            </h1>

            <p className="text-sm sm:text-base text-ink-secondary leading-relaxed max-w-xl">
              {dict.hero.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/portal"
                className="inline-flex items-center gap-2 rounded-2xl bg-navy-brand px-5 py-3 text-sm font-bold text-white shadow-card transition hover:bg-navy-brand-mid"
              >
                <ShieldCheck className="h-4 w-4 text-amber-300" />
                <span>{dict.hero.ctaPortal}</span>
                <ArrowIcon className="h-4 w-4" />
              </Link>

              <Link
                to="/programs"
                className="inline-flex items-center gap-2 rounded-2xl border border-border-strong bg-surface px-5 py-3 text-sm font-bold text-ink transition hover:border-amber-brand hover:bg-amber-brand-soft/40"
              >
                <span>{dict.hero.ctaPrimary}</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <Hero3DScene />
          </div>
        </div>
      </section>

      {/* Animated Impact Statistics Strip */}
      <section className="py-10 bg-navy-brand text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-white">{dict.sections.impactTitle}</h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-300">{dict.sections.impactSub}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {metrics.map((m, idx) => (
              <ScrollReveal key={m.id} delay={idx * 0.06}>
                <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
                  <div className="text-2xl sm:text-3xl font-black text-amber-300">
                    <AnimatedCounter value={m.value} suffix={m.suffix} />
                  </div>
                  <div className="mt-1.5 text-xs sm:text-sm font-semibold text-slate-100">
                    {pickLocalized(m.label, locale)}
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Strategic Programs (3D Tilt Cards) */}
      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-black text-navy-brand">{dict.sections.programsTitle}</h2>
              <p className="mt-1 text-sm text-ink-muted">{dict.sections.programsSub}</p>
            </div>
            <Link to="/programs" className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-brand-deep hover:underline">
              <span>{dict.sections.viewAllPrograms}</span>
              <ArrowIcon className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {programs.map((prog, idx) => (
              <ScrollReveal key={prog.id} delay={idx * 0.06}>
                <TiltCard3D className="p-5 flex flex-col justify-between">
                  <div>
                    <span
                      className={`inline-block rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                        prog.accent === 'amber'
                          ? 'bg-amber-brand-soft text-amber-brand-deep'
                          : prog.accent === 'olive'
                            ? 'bg-olive-brand-soft text-olive-brand'
                            : 'bg-navy-brand-soft text-navy-brand'
                      }`}
                    >
                      {pickLocalized(prog.coverage, locale)}
                    </span>
                    <h3 className="mt-3 text-base font-extrabold text-navy-brand leading-snug">
                      {pickLocalized(prog.title, locale)}
                    </h3>
                    <p className="mt-2 text-xs text-ink-secondary leading-relaxed">
                      {pickLocalized(prog.summary, locale)}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between text-xs font-bold text-ink-muted">
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-amber-brand-deep" />
                      {prog.participants.toLocaleString('en-US')}+
                    </span>
                    <span>{pickLocalized(prog.targetGroup, locale)}</span>
                  </div>
                </TiltCard3D>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Publications (Original Publication Date Protected) */}
      <section className="py-14 bg-surface-subtle/60 border-y border-border-subtle">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-black text-navy-brand">{dict.sections.pubsTitle}</h2>
              <p className="mt-1 text-sm text-ink-muted">{dict.sections.pubsSub}</p>
            </div>
            <Link to="/publications" className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-brand-deep hover:underline">
              <span>{dict.sections.viewAllPubs}</span>
              <ArrowIcon className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {publications.slice(0, 4).map((pub, idx) => (
              <ScrollReveal key={pub.id} delay={idx * 0.05}>
                <div className="h-full rounded-2xl border border-border-subtle bg-surface p-5 shadow-card flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-lg bg-navy-brand-soft px-2.5 py-1 text-[11px] font-bold uppercase text-navy-brand">
                        {pub.category}
                      </span>
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-olive-brand">
                        <Lock className="h-3 w-3" />
                        <span>
                          {dict.labels.publishedOn}: {pub.publishedAt}
                        </span>
                      </div>
                    </div>
                    <h3 className="mt-3 text-base font-extrabold text-navy-brand">
                      {pickLocalized(pub.title, locale)}
                    </h3>
                    <p className="mt-2 text-xs text-ink-secondary leading-relaxed">
                      {pickLocalized(pub.excerpt, locale)}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between text-[11px] text-ink-muted">
                    <span>{pub.author}</span>
                    {pub.updatedAt && (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-brand-soft px-2 py-0.5 font-bold text-amber-brand-deep">
                        <CalendarClock className="h-3 w-3" />
                        {dict.labels.updatedOn}: {pub.updatedAt}
                      </span>
                    )}
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Video Center Preview */}
      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-black text-navy-brand">{dict.sections.videosTitle}</h2>
              <p className="mt-1 text-sm text-ink-muted">{dict.sections.videosSub}</p>
            </div>
            <Link to="/media" className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-brand-deep hover:underline">
              <span>{dict.sections.viewAllVideos}</span>
              <ArrowIcon className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {videos.slice(0, 3).map((vid, idx) => (
              <ScrollReveal key={vid.id} delay={idx * 0.06}>
                <TiltCard3D className="overflow-hidden flex flex-col justify-between">
                  <div className="relative h-44 bg-gradient-to-br from-navy-brand to-navy-brand-deep p-5 flex flex-col justify-between text-white">
                    <div className="flex items-center justify-between">
                      <span className="rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold">
                        {vid.sourceType === 'embed' ? 'Embed' : 'MP4 Upload'}
                      </span>
                      <span className="rounded-lg bg-amber-400/20 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                        {vid.duration}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveVideo(vid)}
                      className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-brand text-navy-brand-deep shadow-floating transition hover:scale-105 cursor-pointer"
                      aria-label={dict.labels.watchVideo}
                    >
                      <Play className="h-5 w-5 fill-current" />
                    </button>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                      <Film className="h-3.5 w-3.5 text-amber-300" />
                      <span>{vid.publishedAt}</span>
                    </div>
                  </div>

                  <div className="p-4">
                    <h3 className="text-sm font-extrabold text-navy-brand">
                      {pickLocalized(vid.title, locale)}
                    </h3>
                    <p className="mt-1.5 text-xs text-ink-muted line-clamp-2">
                      {pickLocalized(vid.description, locale)}
                    </p>
                  </div>
                </TiltCard3D>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Control Portals & Trial Registration CTA Banner */}
      <section className="py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="rounded-3xl bg-gradient-to-br from-navy-brand-deep via-navy-brand to-[#14375c] p-8 sm:p-10 text-white shadow-floating">
            <div className="max-w-3xl space-y-4">
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                {dict.sections.portalsBannerTitle}
              </h2>
              <p className="text-sm text-slate-200 leading-relaxed">
                {dict.sections.portalsBannerSub}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-2xl bg-amber-brand px-5 py-3 text-sm font-extrabold text-navy-brand-deep transition hover:bg-amber-400"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>{dict.sections.portalsBannerBtn}</span>
                </Link>
                <Link
                  to="/login?mode=register"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20"
                >
                  <UserPlus className="h-4 w-4 text-amber-300" />
                  <span>{dict.sections.portalsRegisterBtn}</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Lightbox Video Modal */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setActiveVideo(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl overflow-hidden rounded-3xl bg-surface shadow-floating"
          >
            <div className="flex items-center justify-between border-b border-border-subtle px-5 py-3">
              <h3 className="text-sm font-extrabold text-navy-brand">
                {pickLocalized(activeVideo.title, locale)}
              </h3>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="rounded-lg px-3 py-1 text-xs font-bold text-ink-muted hover:bg-surface-subtle cursor-pointer"
              >
                {dict.labels.close}
              </button>
            </div>
            <div className="aspect-video bg-black">
              {activeVideo.sourceType === 'embed' ? (
                <iframe
                  src={activeVideo.embedUrl}
                  title={pickLocalized(activeVideo.title, locale)}
                  className="h-full w-full"
                  allowFullScreen
                />
              ) : (
                <video src={activeVideo.embedUrl} controls autoPlay className="h-full w-full" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
