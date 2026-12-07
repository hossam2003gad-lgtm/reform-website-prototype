import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  FileText,
  Handshake,
  Layers,
  Newspaper,
  PlayCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { Badge, Modal } from '@/components/ui';
import { usePlatform } from '@/context/PlatformContext';
import { useI18n } from '@/i18n/I18nContext';
import { formatLocaleDate } from '@/i18n/config';
import type { SearchResultItem } from '@/types/cms';

export interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
}

type SearchFilterType = 'all' | SearchResultItem['type'];

const FILTER_OPTIONS: Array<{
  id: SearchFilterType;
  labelAr: string;
  labelEn: string;
}> = [
  { id: 'all', labelAr: 'الكل', labelEn: 'All' },
  { id: 'page', labelAr: 'الصفحات', labelEn: 'Pages' },
  { id: 'program', labelAr: 'البرامج', labelEn: 'Programs' },
  { id: 'news', labelAr: 'الأخبار', labelEn: 'News' },
  { id: 'publication', labelAr: 'الإصدارات', labelEn: 'Publications' },
  { id: 'video', labelAr: 'الفيديو', labelEn: 'Videos' },
  { id: 'partner', labelAr: 'الشركاء', labelEn: 'Partners' },
  { id: 'opportunity', labelAr: 'الفرص', labelEn: 'Opportunities' },
];

const QUICK_TERMS: Record<'ar' | 'en', string[]> = {
  ar: ['الحوكمة', 'الشباب', 'السياسة النسوية', 'التقرير السنوي', 'غزة', '89 بلدية', 'عطاء'],
  en: ['Governance', 'Youth', 'Feminist Policy', 'Annual Report', 'Gaza', 'Municipalities', 'Tender'],
};

function getTypeIcon(type: SearchResultItem['type']) {
  switch (type) {
    case 'program':
      return Layers;
    case 'news':
      return Newspaper;
    case 'publication':
      return BookOpen;
    case 'video':
      return PlayCircle;
    case 'partner':
      return Handshake;
    case 'opportunity':
      return Briefcase;
    case 'page':
    default:
      return FileText;
  }
}

export function GlobalSearchModal({ open, onClose }: GlobalSearchModalProps) {
  const { locale, dict, localizePath } = useI18n();
  const { searchSite } = usePlatform();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SearchFilterType>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setCategory('all');
      setActiveIndex(0);
      return;
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open]);

  const rawResults = useMemo(() => searchSite(query, locale), [searchSite, query, locale]);

  const categoryCounts = useMemo(() => {
    const counts: Record<SearchFilterType, number> = {
      all: rawResults.length,
      page: 0,
      program: 0,
      news: 0,
      publication: 0,
      video: 0,
      partner: 0,
      opportunity: 0,
    };
    for (const item of rawResults) {
      counts[item.type] = (counts[item.type] ?? 0) + 1;
    }
    return counts;
  }, [rawResults]);

  const filteredResults = useMemo(() => {
    if (category === 'all') return rawResults;
    return rawResults.filter((item) => item.type === category);
  }, [rawResults, category]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, category]);

  useEffect(() => {
    const activeEl = itemRefs.current[activeIndex];
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  const selectItem = (item: SearchResultItem) => {
    onClose();
    navigate(localizePath(item.path));
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (filteredResults.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filteredResults.length);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (filteredResults.length > 0) {
        setActiveIndex((prev) => (prev - 1 + filteredResults.length) % filteredResults.length);
      }
    } else if (event.key === 'Enter' && filteredResults[activeIndex]) {
      event.preventDefault();
      selectItem(filteredResults[activeIndex]);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={dict.nav.search}
      subtitle={
        locale === 'ar'
          ? 'بحث فوري ثنائي اللغة في الصفحات والبرامج والأخبار والإصدارات والفيديو والشركاء والفرص'
          : 'Instant bilingual search across pages, programmes, news, publications, videos, partners, and opportunities'
      }
      closeLabel={dict.labels.close}
    >
      <div className="space-y-4">
        {/* Search Input */}
        <div className="relative">
          <label htmlFor="reform-global-search-input" className="sr-only">
            {dict.nav.search}
          </label>
          <Search
            className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-deep"
            aria-hidden="true"
          />
          <input
            id="reform-global-search-input"
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder={dict.labels.searchPlaceholder}
            className="h-12 w-full rounded-2xl border border-border-strong bg-canvas ps-10 pe-11 text-base text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none sm:text-sm"
            autoComplete="off"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label={dict.labels.clearFilters}
              className="absolute end-2.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-subtle hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Suggested Quick Searches when empty */}
        {!query.trim() && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted">
              <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              {locale === 'ar' ? 'بحث سريع:' : 'Quick search:'}
            </span>
            {QUICK_TERMS[locale].map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setQuery(term)}
                className="rounded-full border border-border-subtle bg-canvas px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-brand-border hover:bg-brand-soft hover:text-brand-text"
              >
                {term}
              </button>
            ))}
          </div>
        )}

        {/* Category Filter Chips */}
        <div
          role="tablist"
          aria-label={dict.labels.filterBy}
          className="flex flex-wrap items-center gap-1.5 border-b border-border-subtle pb-3"
        >
          {FILTER_OPTIONS.map((opt) => {
            const count = categoryCounts[opt.id] ?? 0;
            const active = category === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-charcoal-brand bg-charcoal-brand text-white'
                    : 'border-border-subtle bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
                }`}
              >
                <span>{locale === 'ar' ? opt.labelAr : opt.labelEn}</span>
                <span
                  className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-surface-subtle text-ink-muted'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Results List */}
        {filteredResults.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border-strong bg-canvas/70 px-6 py-10 text-center">
            <p className="text-sm font-bold text-ink">{dict.labels.searchEmpty}</p>
            <p className="mt-1 text-xs text-ink-muted">{dict.labels.searchHint}</p>
          </div>
        ) : (
          <div className="space-y-1.5" role="listbox" aria-label={dict.nav.search}>
            {filteredResults.map((item, idx) => {
              const Icon = getTypeIcon(item.type);
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={`${item.type}-${item.id}`}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => selectItem(item)}
                  className={`group flex w-full items-start gap-3 rounded-2xl border p-3.5 text-start transition-all ${
                    isSelected
                      ? 'border-brand-border bg-brand-tint shadow-xs'
                      : 'border-transparent bg-surface hover:border-border-subtle hover:bg-canvas'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                      isSelected
                        ? 'border-brand-border bg-brand-soft text-brand-deep'
                        : 'border-border-subtle bg-canvas text-ink-secondary'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-bold text-ink">
                        {locale === 'ar' ? item.titleAr : item.titleEn}
                      </span>
                      <Badge variant={isSelected ? 'amber' : 'neutral'} size="sm">
                        {locale === 'ar' ? item.badgeAr : item.badgeEn}
                      </Badge>
                      {item.date && (
                        <span className="tabular-nums text-[11px] font-medium text-ink-muted">
                          {formatLocaleDate(item.date, locale)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-ink-muted">
                      {locale === 'ar' ? item.subtitleAr : item.subtitleEn}
                    </p>
                  </div>

                  <ArrowRight
                    className={`rtl-flip mt-2 h-4 w-4 shrink-0 transition-transform ${
                      isSelected
                        ? 'translate-x-0.5 text-brand-deep rtl:-translate-x-0.5'
                        : 'text-ink-muted/60 group-hover:text-ink'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* Keyboard Help Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3 text-[11px] text-ink-muted">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              <kbd className="rounded border border-border-strong bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink">
                ↑↓
              </kbd>{' '}
              {locale === 'ar' ? 'للتنقل' : 'Navigate'}
            </span>
            <span>
              <kbd className="rounded border border-border-strong bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink">
                Enter
              </kbd>{' '}
              {locale === 'ar' ? 'لفتح النتيجة' : 'Open'}
            </span>
            <span>
              <kbd className="rounded border border-border-strong bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink">
                Esc
              </kbd>{' '}
              {dict.labels.close}
            </span>
          </div>
          <span className="tabular-nums font-semibold">
            {filteredResults.length} {dict.labels.resultsCount}
          </span>
        </div>
      </div>
    </Modal>
  );
}
