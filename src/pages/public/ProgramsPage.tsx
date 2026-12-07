import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Layers, MapPin, Search, Users, X } from 'lucide-react';
import { ReformRingWatermark } from '@/components/brand/ReformLogo';
import { InteractiveCard3D } from '@/components/motion/InteractiveCard3D';
import { ScrollReveal } from '@/components/motion/ScrollReveal';
import { Badge, EmptyState } from '@/components/ui';
import { usePlatform } from '@/context/PlatformContext';
import { useI18n } from '@/i18n/I18nContext';
import { formatLocaleNumber } from '@/i18n/config';
import { matchesSmartSearch } from '@/lib/smartSearch';
import { usePageMeta } from '@/lib/usePageMeta';
import type { ProgramPillar } from '@/types/cms';

type PillarFilter = 'all' | ProgramPillar;

const PILLARS: PillarFilter[] = [
  'all',
  'diversity_cohesion',
  'governance_policy',
  'youth_innovation',
  'gender_justice',
];

function isValidPillar(value: string | null): value is PillarFilter {
  return value !== null && (PILLARS as readonly string[]).includes(value);
}

export function ProgramsPage() {
  const { locale, dict, localizePath, tCategory, tStatus } = useI18n();
  const { programs, pages } = usePlatform();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialPillar = searchParams.get('pillar');
  const [selectedPillar, setSelectedPillar] = useState<PillarFilter>(
    isValidPillar(initialPillar) ? initialPillar : 'all',
  );
  const [query, setQuery] = useState('');

  useEffect(() => {
    const param = searchParams.get('pillar');
    if (isValidPillar(param)) {
      setSelectedPillar(param);
    } else if (!param) {
      setSelectedPillar('all');
    }
  }, [searchParams]);

  const programsCms = pages.programs;

  usePageMeta({
    title:
      (locale === 'ar' ? programsCms?.seoTitleAr : programsCms?.seoTitleEn) ||
      dict.nav.programs,
    description:
      (locale === 'ar' ? programsCms?.seoDescriptionAr : programsCms?.seoDescriptionEn) ||
      dict.sections.programsSub,
    locale,
    path: '/programs',
  });

  const handlePillarChange = (pillar: PillarFilter) => {
    setSelectedPillar(pillar);
    const next = new URLSearchParams(searchParams);
    if (pillar === 'all') next.delete('pillar');
    else next.set('pillar', pillar);
    setSearchParams(next, { replace: true });
  };

  const pillarCounts = useMemo(() => {
    const counts: Record<PillarFilter, number> = {
      all: programs.length,
      diversity_cohesion: 0,
      governance_policy: 0,
      youth_innovation: 0,
      gender_justice: 0,
    };
    for (const p of programs) {
      counts[p.pillar] = (counts[p.pillar] ?? 0) + 1;
    }
    return counts;
  }, [programs]);

  const filteredPrograms = useMemo(() => {
    return programs.filter((prog) => {
      if (selectedPillar !== 'all' && prog.pillar !== selectedPillar) return false;
      if (!query.trim()) return true;
      return matchesSmartSearch(
        query,
        prog.titleAr,
        prog.titleEn,
        prog.summaryAr,
        prog.summaryEn,
        prog.locationsAr,
        prog.locationsEn,
        ...prog.partnerNames,
        ...prog.targetGroupsAr,
        ...prog.targetGroupsEn,
      );
    });
  }, [programs, selectedPillar, query]);

  const overarching = useMemo(
    () => filteredPrograms.filter((p) => p.isOverarching),
    [filteredPrograms],
  );
  const fieldProjects = useMemo(
    () => filteredPrograms.filter((p) => !p.isOverarching),
    [filteredPrograms],
  );

  return (
    <div className="bg-canvas">
      {/* Page Hero */}
      <section className="relative overflow-hidden border-b border-border-subtle bg-surface">
        <ReformRingWatermark
          size={360}
          opacity={0.07}
          className="pointer-events-none absolute -top-16 end-0"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="reform-accent-bar">
            <Badge variant="amber" size="md" dot>
              {locale === 'ar'
                ? programsCms?.eyebrowAr || 'البرامج والمشاريع'
                : programsCms?.eyebrowEn || 'Strategic Programmes & Projects'}
            </Badge>
            <h1 className="mt-3 text-3xl font-extrabold text-ink sm:text-4xl">
              {locale === 'ar'
                ? programsCms?.titleAr || dict.sections.programsTitle
                : programsCms?.titleEn || dict.sections.programsTitle}
            </h1>
            <p className="mt-2.5 max-w-3xl text-base leading-relaxed text-ink-secondary">
              {locale === 'ar'
                ? programsCms?.subtitleAr || dict.sections.programsSub
                : programsCms?.subtitleEn || dict.sections.programsSub}
            </p>
          </div>

          {/* Filter Bar */}
          <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label={dict.labels.filterBy}
              className="flex flex-wrap items-center gap-2"
            >
              {PILLARS.map((pillar) => {
                const active = selectedPillar === pillar;
                const label = pillar === 'all' ? dict.labels.all : tCategory(pillar);
                return (
                  <button
                    key={pillar}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handlePillarChange(pillar)}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold transition-colors ${
                      active
                        ? 'border-charcoal-brand bg-charcoal-brand text-white'
                        : 'border-border-subtle bg-canvas text-ink-secondary hover:border-brand-border hover:bg-brand-tint hover:text-brand-text'
                    }`}
                  >
                    <span>{label}</span>
                    <span
                      className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] ${
                        active ? 'bg-white/20 text-white' : 'bg-surface text-ink-muted'
                      }`}
                    >
                      {pillarCounts[pillar]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-80">
              <label htmlFor="programs-search-input" className="sr-only">
                {dict.nav.search}
              </label>
              <Search
                className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-deep"
                aria-hidden="true"
              />
              <input
                id="programs-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  locale === 'ar'
                    ? 'ابحث في البرامج، البلديات، الشركاء...'
                    : 'Search programmes, locations, partners...'
                }
                className="h-11 w-full rounded-full border border-border-strong bg-canvas ps-10 pe-9 text-base text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none sm:text-sm"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={dict.labels.clearFilters}
                  className="absolute end-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Listings */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {filteredPrograms.length === 0 ? (
            <EmptyState
              icon={<Layers className="h-5 w-5" />}
              title={dict.labels.noResults}
              description={
                locale === 'ar'
                  ? 'جرّب تغيير محور البرنامج أو مسح كلمة البحث لعرض جميع البرامج والمشاريع.'
                  : 'Try selecting another pillar or clearing your search query to view all REFORM programmes.'
              }
              action={
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    handlePillarChange('all');
                  }}
                  className="rounded-xl bg-charcoal-brand px-4 py-2.5 text-xs font-bold text-white hover:bg-brand"
                >
                  {dict.labels.clearFilters}
                </button>
              }
            />
          ) : (
            <div className="space-y-12">
              {/* Overarching Programmes */}
              {overarching.length > 0 && (
                <div>
                  <h2 className="reform-accent-bar text-xl font-extrabold text-ink">
                    {locale === 'ar'
                      ? 'البرامج الاستراتيجية المحورية'
                      : 'Overarching Strategic Programmes'}
                  </h2>
                  <div className="mt-5 grid gap-6 md:grid-cols-2">
                    {overarching.map((prog, idx) => (
                      <ScrollReveal key={prog.id} delay={idx * 0.05}>
                        <InteractiveCard3D glowColor="amber" className="h-full">
                          <Link
                            to={localizePath(`/programs/${prog.slug}`)}
                            className="group flex h-full flex-col justify-between rounded-[1.75rem] border border-brand-border/80 bg-surface p-6 shadow-organic transition-all sm:p-7"
                          >
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <Badge variant="amber" size="md" dot>
                                  {tCategory(prog.pillar)}
                                </Badge>
                                <Badge variant="olive" size="sm">
                                  {tStatus(prog.status)}
                                </Badge>
                              </div>

                              <h3 className="mt-4 text-xl font-extrabold text-ink group-hover:text-brand-text">
                                {locale === 'ar' ? prog.titleAr : prog.titleEn}
                              </h3>
                              <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                                {locale === 'ar' ? prog.summaryAr : prog.summaryEn}
                              </p>
                            </div>

                            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4 text-xs">
                              <div className="flex flex-wrap items-center gap-4 text-ink-muted">
                                <span className="tabular-nums inline-flex items-center gap-1.5 font-semibold text-ink-secondary">
                                  <Users className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                                  {formatLocaleNumber(prog.beneficiariesCount, locale)}
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                  <MapPin className="h-3.5 w-3.5 text-brand-deep" aria-hidden="true" />
                                  {locale === 'ar' ? prog.locationsAr : prog.locationsEn}
                                </span>
                              </div>
                              <span className="inline-flex items-center gap-1 font-bold text-brand-text">
                                <span>{dict.labels.readMore}</span>
                                <ArrowRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                              </span>
                            </div>
                          </Link>
                        </InteractiveCard3D>
                      </ScrollReveal>
                    ))}
                  </div>
                </div>
              )}

              {/* Field Projects */}
              {fieldProjects.length > 0 && (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="reform-accent-bar text-xl font-extrabold text-ink">
                      {locale === 'ar' ? 'المشاريع والمبادرات الميدانية' : 'Field Projects & Initiatives'}
                    </h2>
                    <span className="tabular-nums text-xs font-semibold text-ink-muted">
                      {fieldProjects.length} {dict.labels.resultsCount}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {fieldProjects.map((proj, idx) => (
                      <ScrollReveal key={proj.id} delay={Math.min(idx, 5) * 0.04}>
                        <InteractiveCard3D glowColor="olive" className="h-full">
                          <Link
                            to={localizePath(`/programs/${proj.slug}`)}
                            className="group flex h-full flex-col justify-between rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-xs transition-all hover:border-brand-border hover:shadow-card"
                          >
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <Badge variant="neutral" size="sm">
                                  {tCategory(proj.pillar)}
                                </Badge>
                                <div className="flex items-center gap-1.5">
                                  {proj.year && (
                                    <span className="tabular-nums text-[11px] font-semibold text-ink-muted">
                                      {proj.year}
                                    </span>
                                  )}
                                  <Badge
                                    variant={proj.status === 'completed' ? 'neutral' : 'olive'}
                                    size="sm"
                                  >
                                    {tStatus(proj.status)}
                                  </Badge>
                                </div>
                              </div>

                              <h3 className="mt-3.5 text-base font-bold leading-snug text-ink group-hover:text-brand-text">
                                {locale === 'ar' ? proj.titleAr : proj.titleEn}
                              </h3>
                              <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-ink-secondary">
                                {locale === 'ar' ? proj.summaryAr : proj.summaryEn}
                              </p>
                            </div>

                            <div className="mt-5 space-y-2.5 border-t border-border-subtle pt-3.5 text-xs">
                              <div className="flex items-center justify-between text-ink-muted">
                                <span className="inline-flex items-center gap-1 truncate">
                                  <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-deep" aria-hidden="true" />
                                  <span className="truncate">
                                    {locale === 'ar' ? proj.locationsAr : proj.locationsEn}
                                  </span>
                                </span>
                                <span className="tabular-nums shrink-0 font-semibold text-ink-secondary">
                                  {formatLocaleNumber(proj.beneficiariesCount, locale)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between font-bold text-brand-text">
                                <span>{dict.labels.readMore}</span>
                                <ArrowRight className="rtl-flip h-3.5 w-3.5" aria-hidden="true" />
                              </div>
                            </div>
                          </Link>
                        </InteractiveCard3D>
                      </ScrollReveal>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
