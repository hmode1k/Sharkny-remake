'use client';
import { Fragment, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { AdSlot } from '@/components/ads/AdSlot';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { RequestGameDialog } from '@/features/safety/RequestGameDialog';
import { Modal } from '@/components/ui/Modal';
import type { GameFilters } from '@/lib/types';
import { GameCard } from './GameCard';
import { useBrowseGames } from './hooks';

const options = {
  platforms: ['PC', 'PlayStation', 'Xbox', 'Switch', 'Android', 'iOS'],
  genres: ['Action', 'Action RPG', 'RPG', 'Roguelike', 'Simulation', 'Platformer', 'Adventure', 'Puzzle'],
  modes: ['Single-player', 'Co-op', 'PvP'],
} as const;
type Key = keyof typeof options;
const sorts: { id: NonNullable<GameFilters['sort']>; label: string }[] = [
  { id: 'popular', label: 'Most popular' }, { id: 'rating', label: 'Top rated' }, { id: 'newest', label: 'Newest' }, { id: 'name', label: 'Name A-Z' },
];

function Filters({ f, toggle, setMin, clear }: { f: GameFilters; toggle: (k: Key, v: string) => void; setMin: (n: number | undefined) => void; clear: () => void }) {
  return (
    <div className="flex flex-col gap-6">
      {(Object.keys(options) as Key[]).map((k) => (
        <fieldset key={k}>
          <legend className="mb-3 font-bold capitalize">{k === 'modes' ? 'Mode' : k.slice(0, -1)}</legend>
          <div className="flex flex-col gap-1">
            {options[k].map((v) => (
              <label key={v} className="flex min-h-9 cursor-pointer items-center gap-3 text-[15px]">
                <input type="checkbox" className="size-[18px] accent-[#ff6b2c]" checked={!!f[k]?.includes(v)} onChange={() => toggle(k, v)} />
                {v}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <div>
        <label htmlFor="min-rating" className="mb-3 block font-bold">Minimum rating</label>
        <select id="min-rating" value={f.minRating ?? ''} onChange={(e) => setMin(e.target.value ? Number(e.target.value) : undefined)}
          className="min-h-11 w-full rounded-btn border border-line-strong bg-surface-2 px-3 text-text focus:border-accent focus:outline-none">
          <option value="">Any</option><option value="3">3.0 and up</option><option value="4">4.0 and up</option><option value="4.5">4.5 and up</option>
        </select>
      </div>
      <Button onClick={clear}>Clear filters</Button>
    </div>
  );
}

export function BrowseView() {
  const [f, setF] = useState<GameFilters>({ sort: 'popular' });
  const [sheet, setSheet] = useState(false);
  const [request, setRequest] = useState(false);
  const q = useBrowseGames(f);
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const total = q.data?.pages[0]?.total;

  const toggle = (k: Key, v: string) => setF((s) => {
    const cur = s[k] ?? [];
    return { ...s, [k]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] };
  });
  const setMin = (minRating?: number) => setF((s) => ({ ...s, minRating }));
  const clear = () => setF((s) => ({ sort: s.sort, q: s.q }));
  const active = (Object.keys(options) as Key[]).flatMap((k) => (f[k] ?? []).map((v) => ({ k, v })));
  const filterCount = active.length + (f.minRating ? 1 : 0);
  const filters = <Filters f={f} toggle={toggle} setMin={setMin} clear={clear} />;

  return (
    <div className="grid gap-8 md:grid-cols-[240px_1fr]">
      <aside className="hidden h-fit rounded-card border border-line bg-surface-1 p-5 md:block" aria-label="Filters">{filters}</aside>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <h1 className="text-3xl font-bold">Games</h1>
          {total !== undefined && <span className="text-muted">{total} results</span>}
          <div className="ml-auto flex items-center gap-2">
            <Button className="md:hidden" onClick={() => setSheet(true)}><SlidersHorizontal size={16} aria-hidden />Filters{filterCount ? ` (${filterCount})` : ''}</Button>
            <label className="sr-only" htmlFor="sort">Sort</label>
            <select id="sort" value={f.sort} onChange={(e) => setF((s) => ({ ...s, sort: e.target.value as GameFilters['sort'] }))}
              className="min-h-11 rounded-btn border border-line-strong bg-surface-2 px-3 text-sm font-medium">
              {sorts.map((s) => <option key={s.id} value={s.id}>Sort: {s.label}</option>)}
            </select>
          </div>
        </div>
        <div className="relative mt-4">
          <Search size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" aria-label="Search games" placeholder="Search games…" value={f.q ?? ''} onChange={(e) => setF((s) => ({ ...s, q: e.target.value }))}
            className="min-h-12 w-full rounded-btn border border-accent bg-surface-1 pr-4 pl-11 text-text placeholder:text-[#71717a] focus:outline-none" />
        </div>
        {active.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {active.map(({ k, v }) => (
              <Chip key={k + v} selected onClick={() => toggle(k, v)} aria-label={`Remove filter ${v}`}>{v}<X size={14} aria-hidden /></Chip>
            ))}
          </div>
        )}
        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 xl:grid-cols-4" aria-busy={q.isLoading}>
          {q.isLoading && Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-[2/3] animate-pulse rounded-xl bg-surface-1" />)}
          {items.map((g, i) => (
            <Fragment key={g.id}>
              <GameCard game={g} />
              {i === 3 && items.length > 4 && <div className="col-span-full"><AdSlot name="browse-inline" /></div>}
            </Fragment>
          ))}
        </div>
        {q.isError && <p className="mt-6 text-danger">Could not load games. <button className="underline" onClick={() => q.refetch()}>Try again</button></p>}
        {!q.isLoading && !q.isError && items.length === 0 && (
          <div className="mt-6 rounded-card border border-line bg-surface-1 p-10 text-center">
            <p className="font-semibold">No games match</p>
            <p className="mt-1 text-muted">Try removing a filter or searching for something else.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-3"><Button onClick={clear}>Clear filters</Button><Button variant="primary" onClick={() => setRequest(true)}>Request a game</Button></div>
          </div>
        )}
        {q.hasNextPage && (
          <div className="mt-8 text-center">
            <Button disabled={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>{q.isFetchingNextPage ? 'Loading…' : 'Load more'}</Button>
          </div>
        )}
      </div>
      <RequestGameDialog open={request} onClose={() => setRequest(false)} initialName={f.q ?? ''} />
      <Modal open={sheet} onClose={() => setSheet(false)} title="Filters">
        {filters}
        <Button variant="primary" className="mt-4 w-full" onClick={() => setSheet(false)}>Show {total ?? ''} results</Button>
      </Modal>
    </div>
  );
}
