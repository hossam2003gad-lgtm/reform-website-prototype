import { useState } from 'react';
import { CalendarClock, Lock, Search } from 'lucide-react';
import { pickLocalized, type PublicationItem } from '@/data/seedData';
import { normalizeSearchText, usePlatform } from '@/context/PlatformContext';
import { useI18n } from '@/i18n';

export function PublicationsPage() {
  const { locale, dict } = useI18n();
  const { publications } = usePlatform();
  const [cat, setCat] = useState<'all' | PublicationItem['category']>('all');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<PublicationItem | null>(null);

  const filtered = publications.filter((pub) => {
    if (cat !== 'all' && pub.category !== cat) return false;
    if (!q.trim()) return true;
    const hay = normalizeSearchText(
      `${pub.title.ar} ${pub.title.en} ${pub.excerpt.ar} ${pub.excerpt.en} ${pub.body.ar} ${pub.body.en}`,
    );
    return hay.includes(normalizeSearchText(q));
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-black text-navy-brand">{dict.sections.pubsTitle}</h1>
          <p className="mt-1.5 text-sm text-ink-muted">{dict.sections.pubsSub}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="h-4 w-4 text-ink-muted absolute top-2.5 start-3" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={dict.labels.searchPlaceholder}
              className="h-9 rounded-xl border border-border-subtle bg-surface ps-9 pe-3 text-xs outline-none focus:border-amber-brand w-60"
            />
          </div>
          {(['all', 'research', 'policy', 'news', 'factsheet'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`rounded-xl px-3 py-2 text-xs font-bold uppercase cursor-pointer ${
                cat === c
                  ? 'bg-navy-brand text-white'
                  : 'border border-border-subtle bg-surface text-ink-secondary hover:bg-surface-subtle'
              }`}
            >
              {c === 'all' ? dict.labels.all : c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {filtered.map((pub) => (
          <article
            key={pub.id}
            className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-card flex flex-col justify-between"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-lg bg-amber-brand-soft px-2.5 py-1 text-[11px] font-bold uppercase text-amber-brand-deep">
                  {pub.category}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-olive-brand">
                  <Lock className="h-3 w-3" />
                  {dict.labels.publishedOn}: {pub.publishedAt}
                </span>
              </div>
              <h2 className="mt-3 text-lg font-extrabold text-navy-brand">
                {pickLocalized(pub.title, locale)}
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-ink-secondary leading-relaxed">
                {pickLocalized(pub.excerpt, locale)}
              </p>
            </div>

            <div className="mt-5 pt-3 border-t border-border-subtle flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSelected(pub)}
                className="text-xs font-extrabold text-amber-brand-deep hover:underline cursor-pointer"
              >
                {dict.labels.readMore}
              </button>
              {pub.updatedAt && (
                <span className="inline-flex items-center gap-1 rounded bg-surface-subtle px-2 py-0.5 text-[11px] font-semibold text-ink-muted">
                  <CalendarClock className="h-3 w-3" />
                  {dict.labels.updatedOn}: {pub.updatedAt}
                </span>
              )}
            </div>
          </article>
        ))}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl bg-surface p-6 shadow-floating space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-olive-brand-soft px-3 py-1 text-xs font-bold text-olive-brand">
                <Lock className="h-3.5 w-3.5" />
                {dict.labels.publishedOn}: {selected.publishedAt} ({dict.labels.originalDateProtected})
              </span>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg px-3 py-1 text-xs font-bold text-ink-muted hover:bg-surface-subtle cursor-pointer"
              >
                {dict.labels.close}
              </button>
            </div>
            <h3 className="text-xl font-black text-navy-brand">{pickLocalized(selected.title, locale)}</h3>
            <p className="text-sm text-ink-secondary leading-relaxed">{pickLocalized(selected.body, locale)}</p>
          </div>
        </div>
      )}
    </div>
  );
}
