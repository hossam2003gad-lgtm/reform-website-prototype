import { useState } from 'react';
import { Film, Play } from 'lucide-react';
import { pickLocalized, type VideoItem } from '@/data/seedData';
import { usePlatform } from '@/context/PlatformContext';
import { useI18n } from '@/i18n';
import { TiltCard3D } from '@/components/motion/TiltCard3D';

export function MediaPage() {
  const { locale, dict } = useI18n();
  const { videos } = usePlatform();
  const [active, setActive] = useState<VideoItem | null>(null);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 space-y-8">
      <div>
        <h1 className="text-3xl font-black text-navy-brand">{dict.sections.videosTitle}</h1>
        <p className="mt-1.5 text-sm text-ink-muted">{dict.sections.videosSub}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {videos.map((vid) => (
          <TiltCard3D key={vid.id} className="overflow-hidden flex flex-col justify-between">
            <div className="relative h-48 bg-gradient-to-br from-navy-brand to-navy-brand-deep p-5 flex flex-col justify-between text-white">
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold uppercase">
                  {vid.category}
                </span>
                <span className="rounded-lg bg-amber-400/20 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                  {vid.duration}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActive(vid)}
                className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-brand text-navy-brand-deep shadow-floating hover:scale-105 transition cursor-pointer"
                aria-label={dict.labels.watchVideo}
              >
                <Play className="h-6 w-6 fill-current" />
              </button>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                <Film className="h-3.5 w-3.5 text-amber-300" />
                <span>{vid.publishedAt}</span>
              </div>
            </div>
            <div className="p-5">
              <h2 className="text-base font-extrabold text-navy-brand">{pickLocalized(vid.title, locale)}</h2>
              <p className="mt-2 text-xs text-ink-secondary leading-relaxed">
                {pickLocalized(vid.description, locale)}
              </p>
            </div>
          </TiltCard3D>
        ))}
      </div>

      {active && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setActive(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl overflow-hidden rounded-3xl bg-surface shadow-floating"
          >
            <div className="flex items-center justify-between border-b border-border-subtle px-5 py-3">
              <h3 className="text-sm font-extrabold text-navy-brand">{pickLocalized(active.title, locale)}</h3>
              <button
                type="button"
                onClick={() => setActive(null)}
                className="rounded-lg px-3 py-1 text-xs font-bold text-ink-muted hover:bg-surface-subtle cursor-pointer"
              >
                {dict.labels.close}
              </button>
            </div>
            <div className="aspect-video bg-black">
              {active.sourceType === 'embed' ? (
                <iframe src={active.embedUrl} title={pickLocalized(active.title, locale)} className="h-full w-full" allowFullScreen />
              ) : (
                <video src={active.embedUrl} controls autoPlay className="h-full w-full" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
