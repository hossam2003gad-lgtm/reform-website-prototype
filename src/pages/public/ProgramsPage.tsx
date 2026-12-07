import { useState } from 'react';
import { Users, MapPin } from 'lucide-react';
import { pickLocalized } from '@/data/seedData';
import { usePlatform } from '@/context/PlatformContext';
import { useI18n } from '@/i18n';
import { TiltCard3D } from '@/components/motion/TiltCard3D';
import { ScrollReveal } from '@/components/motion/ScrollReveal';

export function ProgramsPage() {
  const { locale, dict } = useI18n();
  const { programs } = usePlatform();
  const [filter, setFilter] = useState<'all' | 'amber' | 'olive' | 'navy'>('all');

  const filtered = filter === 'all' ? programs : programs.filter((p) => p.accent === filter);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-black text-navy-brand">{dict.sections.programsTitle}</h1>
          <p className="mt-1.5 text-sm text-ink-muted">{dict.sections.programsSub}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['all', 'amber', 'olive', 'navy'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                filter === key
                  ? 'bg-navy-brand text-white'
                  : 'border border-border-subtle bg-surface text-ink-secondary hover:bg-surface-subtle'
              }`}
            >
              {key === 'all'
                ? dict.labels.all
                : key === 'amber'
                  ? locale === 'ar' ? 'الشباب والحوكمة' : 'Youth & Governance'
                  : key === 'olive'
                    ? locale === 'ar' ? 'المرأة' : 'Women'
                    : locale === 'ar' ? 'التماسك الاجتماعي' : 'Cohesion'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {filtered.map((prog, idx) => (
          <ScrollReveal key={prog.id} delay={idx * 0.05}>
            <TiltCard3D className="p-6 flex flex-col justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-navy-brand">
                  {pickLocalized(prog.title, locale)}
                </h2>
                <p className="mt-3 text-sm text-ink-secondary leading-relaxed">
                  {pickLocalized(prog.summary, locale)}
                </p>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3 border-t border-border-subtle pt-4 text-xs">
                <div className="flex items-center gap-2 text-ink-secondary font-semibold">
                  <Users className="h-4 w-4 text-amber-brand-deep shrink-0" />
                  <span>{pickLocalized(prog.targetGroup, locale)}</span>
                </div>
                <div className="flex items-center gap-2 text-ink-secondary font-semibold">
                  <MapPin className="h-4 w-4 text-olive-brand shrink-0" />
                  <span>{pickLocalized(prog.coverage, locale)}</span>
                </div>
              </div>
            </TiltCard3D>
          </ScrollReveal>
        ))}
      </div>
    </div>
  );
}
