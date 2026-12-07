import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Film, Compass, Search, X, Layers } from 'lucide-react';
import { SEARCHABLE_PAGES, pickLocalized } from '@/data/seedData';
import { normalizeSearchText, usePlatform } from '@/context/PlatformContext';
import { useI18n } from '@/i18n';

interface SearchResultItem {
  id: string;
  kind: 'page' | 'program' | 'publication' | 'video';
  title: string;
  subtitle: string;
  to: string;
}

export function GlobalSearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { locale, dict } = useI18n();
  const { programs, publications, videos } = usePlatform();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const results = useMemo<SearchResultItem[]>(() => {
    const q = normalizeSearchText(query);
    const items: SearchResultItem[] = [];

    for (const p of SEARCHABLE_PAGES) {
      const hay = normalizeSearchText(`${p.title.ar} ${p.title.en} ${p.summary.ar} ${p.summary.en}`);
      if (!q || hay.includes(q)) {
        items.push({
          id: `page-${p.path}`,
          kind: 'page',
          title: pickLocalized(p.title, locale),
          subtitle: pickLocalized(p.summary, locale),
          to: p.path,
        });
      }
    }

    for (const pr of programs) {
      const hay = normalizeSearchText(`${pr.title.ar} ${pr.title.en} ${pr.summary.ar} ${pr.summary.en}`);
      if (!q || hay.includes(q)) {
        items.push({
          id: pr.id,
          kind: 'program',
          title: pickLocalized(pr.title, locale),
          subtitle: pickLocalized(pr.summary, locale),
          to: '/programs',
        });
      }
    }

    for (const pub of publications) {
      const hay = normalizeSearchText(
        `${pub.title.ar} ${pub.title.en} ${pub.excerpt.ar} ${pub.excerpt.en} ${pub.body.ar} ${pub.body.en}`,
      );
      if (!q || hay.includes(q)) {
        items.push({
          id: pub.id,
          kind: 'publication',
          title: pickLocalized(pub.title, locale),
          subtitle: `${pub.publishedAt} — ${pickLocalized(pub.excerpt, locale)}`,
          to: '/publications',
        });
      }
    }

    for (const vid of videos) {
      const hay = normalizeSearchText(`${vid.title.ar} ${vid.title.en} ${vid.description.ar} ${vid.description.en}`);
      if (!q || hay.includes(q)) {
        items.push({
          id: vid.id,
          kind: 'video',
          title: pickLocalized(vid.title, locale),
          subtitle: `${vid.duration} — ${pickLocalized(vid.description, locale)}`,
          to: '/media',
        });
      }
    }

    return items.slice(0, 14);
  }, [query, locale, programs, publications, videos]);

  if (!open) return null;

  const iconFor = (kind: SearchResultItem['kind']) => {
    if (kind === 'program') return <Layers className="h-4 w-4 text-olive-brand" />;
    if (kind === 'publication') return <FileText className="h-4 w-4 text-amber-brand-deep" />;
    if (kind === 'video') return <Film className="h-4 w-4 text-navy-brand" />;
    return <Compass className="h-4 w-4 text-ink-muted" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-navy-brand-deep/60 p-4 pt-16 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-3xl border border-border-subtle bg-surface shadow-floating"
      >
        <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-3.5">
          <Search className="h-5 w-5 text-amber-brand-deep shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={dict.labels.searchPlaceholder}
            className="w-full bg-transparent text-sm font-medium text-ink outline-none placeholder:text-ink-muted"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.labels.close}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-subtle hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[62vh] overflow-y-auto p-3 space-y-1.5">
          {results.length === 0 ? (
            <div className="py-10 text-center text-sm text-ink-muted">{dict.labels.searchEmpty}</div>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onClose();
                  navigate(item.to);
                }}
                className="flex w-full items-start gap-3 rounded-2xl p-3 text-start transition hover:bg-amber-brand-soft/45 cursor-pointer"
              >
                <div className="mt-0.5 rounded-xl bg-surface-subtle p-2">{iconFor(item.kind)}</div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-ink truncate">{item.title}</div>
                  <div className="mt-0.5 text-xs text-ink-muted line-clamp-1">{item.subtitle}</div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
