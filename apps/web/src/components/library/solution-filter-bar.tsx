'use client';

import { useMemo, useState, type ReactNode } from 'react';
import type { Solution } from '@rulepack/db';
import { Search, X, SlidersHorizontal } from 'lucide-react';
import { cn } from '@/lib/cn';
import {
  ALL_DIFFICULTIES,
  categoryMeta,
  estimateDurationMinutes,
  type Difficulty,
} from './meta';
import { SolutionCard } from './solution-card';

export type SortMode = 'recent' | 'popularity' | 'duration';

interface SolutionFilterBarProps {
  solutions: Solution[];
  /** Solution IDs the current user has already installed. */
  installedIds: string[];
  /** Popularity map (solution_id → install count). Optional; defaults to 0. */
  popularity?: Record<string, number>;
  /** Categories present in the catalog (derived server-side). */
  availableCategories: string[];
  /** Optional initial query — used when users land via a search link. */
  initialQuery?: string;
  /** Optional initial category — used for deep-links like ?category=security. */
  initialCategory?: string;
}

/**
 * Full filter + grid for the library catalog.
 *
 * State lives entirely in-memory: the catalog is small (<100 rows for Phase 1) and
 * instant filtering feels better than a round-trip. We push the initial query into
 * the URL so `?q=…` deep-links still work without a reload.
 */
export function SolutionFilterBar({
  solutions,
  installedIds,
  popularity,
  availableCategories,
  initialQuery,
  initialCategory,
}: SolutionFilterBarProps) {
  const [query, setQuery] = useState(initialQuery ?? '');
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(
    () => new Set(initialCategory ? [initialCategory] : []),
  );
  const [selectedDifficulties, setSelectedDifficulties] = useState<Set<Difficulty>>(new Set());
  const [sort, setSort] = useState<SortMode>('recent');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const installedSet = useMemo(() => new Set(installedIds), [installedIds]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const out = solutions.filter((s) => {
      if (selectedCategories.size > 0 && !selectedCategories.has(s.category)) return false;
      if (selectedDifficulties.size > 0 && !selectedDifficulties.has(s.skill_level as Difficulty))
        return false;
      if (!needle) return true;
      if (s.id.toLowerCase().includes(needle)) return true;
      if (s.title.toLowerCase().includes(needle)) return true;
      if (s.category.toLowerCase().includes(needle)) return true;
      if (s.addresses_checks.some((c) => c.toLowerCase().includes(needle))) return true;
      if (s.stack_tags.some((t) => t.toLowerCase().includes(needle))) return true;
      return false;
    });

    const popularityFor = (id: string) => popularity?.[id] ?? 0;
    const durationFor = (s: Solution) => estimateDurationMinutes(s.category, s.skill_level);

    const sorted = [...out].sort((a, b) => {
      if (sort === 'popularity') return popularityFor(b.id) - popularityFor(a.id);
      if (sort === 'duration') return durationFor(a) - durationFor(b);
      // recent — newest first by updated_at, falling back to created_at
      const da = new Date(a.updated_at || a.created_at).getTime();
      const db = new Date(b.updated_at || b.created_at).getTime();
      return db - da;
    });

    return sorted;
  }, [solutions, query, selectedCategories, selectedDifficulties, sort, popularity]);

  const activeFilterCount = selectedCategories.size + selectedDifficulties.size;
  const hasFilters = activeFilterCount > 0 || query.trim().length > 0;

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const toggleDifficulty = (d: Difficulty) => {
    setSelectedDifficulties((prev) => {
      const next = new Set(prev);
      if (next.has(d)) next.delete(d);
      else next.add(d);
      return next;
    });
  };

  const clearAll = () => {
    setQuery('');
    setSelectedCategories(new Set());
    setSelectedDifficulties(new Set());
  };

  return (
    <div className="space-y-6">
      <div className="sticky top-0 z-10 -mx-6 border-b border-border bg-background/80 px-6 py-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <label className="sr-only" htmlFor="solution-search">
                Search solutions
              </label>
              <input
                id="solution-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="sandbox, SEC-06, hook, CLAUDE.md…"
                className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-8 font-mono text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-foreground/40"
                autoComplete="off"
                spellCheck={false}
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowMobileFilters((s) => !s)}
              className={cn(
                'relative inline-flex h-10 items-center gap-1.5 rounded-md border border-border px-3 font-mono text-xs md:hidden',
                activeFilterCount > 0 && 'border-foreground/40 bg-muted/40',
              )}
              aria-expanded={showMobileFilters}
              aria-controls="library-filter-panel"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
              Filter
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-foreground px-1.5 py-0.5 text-[10px] text-background">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <SortDropdown sort={sort} onChange={setSort} />
          </div>

          <div
            id="library-filter-panel"
            className={cn(
              'flex flex-wrap items-center gap-x-4 gap-y-2',
              'md:flex',
              !showMobileFilters && 'hidden md:flex',
            )}
          >
            <FilterGroup label="Category">
              {availableCategories.map((cat) => (
                <FilterChip
                  key={cat}
                  active={selectedCategories.has(cat)}
                  onClick={() => toggleCategory(cat)}
                >
                  {categoryMeta(cat).label}
                </FilterChip>
              ))}
            </FilterGroup>

            <FilterGroup label="Difficulty">
              {ALL_DIFFICULTIES.map((d) => (
                <FilterChip
                  key={d}
                  active={selectedDifficulties.has(d)}
                  onClick={() => toggleDifficulty(d)}
                >
                  {d[0]?.toUpperCase()}
                  {d.slice(1)}
                </FilterChip>
              ))}
            </FilterGroup>

            {hasFilters && (
              <button
                type="button"
                onClick={clearAll}
                className="font-mono text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                Clear all
              </button>
            )}
          </div>
        </div>
      </div>

      <div aria-live="polite" className="sr-only">
        {filtered.length} solutions match.
      </div>

      {filtered.length === 0 ? (
        <EmptyState hasFilters={hasFilters} onClear={clearAll} />
      ) : (
        <div>
          <p className="mb-4 font-mono text-xs text-muted-foreground">
            {filtered.length} solution{filtered.length === 1 ? '' : 's'}
            {hasFilters && ' match your filters'}
          </p>
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((s) => (
              <SolutionCard key={s.id} solution={s} installed={installedSet.has(s.id)} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function FilterGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'rounded-full border px-2.5 py-0.5 font-mono text-[11px] transition',
        active
          ? 'border-foreground bg-foreground text-background'
          : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

function SortDropdown({
  sort,
  onChange,
}: {
  sort: SortMode;
  onChange: (mode: SortMode) => void;
}) {
  return (
    <div className="relative">
      <label className="sr-only" htmlFor="solution-sort">
        Sort solutions
      </label>
      <select
        id="solution-sort"
        value={sort}
        onChange={(e) => onChange(e.target.value as SortMode)}
        className="h-10 rounded-md border border-border bg-background pl-3 pr-8 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-foreground/40"
      >
        <option value="recent">Recent</option>
        <option value="popularity">Popularity</option>
        <option value="duration">Duration</option>
      </select>
    </div>
  );
}

function EmptyState({ hasFilters, onClear }: { hasFilters: boolean; onClear: () => void }) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-muted/20 p-10 text-center">
      <p className="font-mono text-sm text-muted-foreground">
        {hasFilters ? 'No solutions match your filters.' : 'No solutions in the library yet.'}
      </p>
      {hasFilters && (
        <button
          type="button"
          onClick={onClear}
          className="mt-3 font-mono text-xs text-foreground underline underline-offset-2 hover:opacity-80"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
