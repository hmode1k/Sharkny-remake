'use client';
import { Fragment, useState } from 'react';
import Link from 'next/link';
import { Plus, Search, Star } from 'lucide-react';
import { AdSlot } from '@/components/ads/AdSlot';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { CoverImage } from '@/components/ui/CoverImage';
import { StatusDot, StatusPill, statusMeta } from '@/components/ui/Pill';
import type { LibraryStatus } from '@/lib/types';
import { useIsOwn, useUserLibrary } from './hooks';

type Sort = 'updated' | 'rating' | 'name' | 'hours';
const selectCls = 'min-h-11 rounded-btn border border-line-strong bg-surface-2 px-3 text-sm font-medium text-text focus:border-accent focus:outline-none';
const platforms = ['PC', 'PS5', 'PS4', 'Switch', 'Xbox Series X|S', 'Android', 'iOS'];

export function LibraryTab({ username }: { username: string }) {
  const own = useIsOwn(username);
  const [status, setStatus] = useState<LibraryStatus | undefined>();
  const [platform, setPlatform] = useState('');
  const [sort, setSort] = useState<Sort>('updated');
  const [q, setQ] = useState('');
  const query = useUserLibrary(username, { status, platform: platform || undefined, sort, q: q.trim() || undefined });
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  const counts = query.data?.pages[0]?.counts;
  const all = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : undefined;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
          <Chip selected={!status} onClick={() => setStatus(undefined)}>All {all !== undefined && <span className="text-muted">{all}</span>}</Chip>
          {(Object.keys(statusMeta) as LibraryStatus[]).map((s) => (
            <Chip key={s} selected={status === s} onClick={() => setStatus(status === s ? undefined : s)}>
              <StatusDot status={s} />{statusMeta[s].label}{counts && <span className="text-muted">{counts[s]}</span>}
            </Chip>
          ))}
        </div>
        {own && <Button href="/games" variant="primary" className="ml-auto"><Plus size={18} aria-hidden />Add game</Button>}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1 md:max-w-[280px]">
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" aria-label="Search this library" placeholder="Search this library" value={q} onChange={(e) => setQ(e.target.value)}
            className="min-h-11 w-full rounded-btn border border-line-strong bg-surface-2 pr-3 pl-9 text-sm text-text placeholder:text-[#71717a] focus:border-accent focus:outline-none" />
        </div>
        <select aria-label="Platform" className={selectCls} value={platform} onChange={(e) => setPlatform(e.target.value)}>
          <option value="">Platform: All</option>{platforms.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select aria-label="Sort" className={selectCls} value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          <option value="updated">Sort: Recently updated</option><option value="rating">Sort: Rating</option><option value="hours">Sort: Hours played</option><option value="name">Sort: Name</option>
        </select>
      </div>
      <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4 xl:grid-cols-6" aria-busy={query.isLoading}>
        {query.isLoading && Array.from({ length: 6 }, (_, i) => <li key={i} className="aspect-[2/3] animate-pulse rounded-xl bg-surface-1" />)}
        {items.map((e, i) => (
          <Fragment key={e.gameId}>
            <li className="min-w-0">
              <Link href={`/games/${e.game?.slug}`} className="group block">
                <div className="relative">
                  <CoverImage src={e.game?.coverUrl} alt="" className="w-full" sizes="200px" />
                  {e.rating != null && <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-bg/80 px-2 py-0.5 text-xs font-bold backdrop-blur"><Star size={12} className="fill-accent text-accent" aria-hidden />{e.rating / 2}</span>}
                  <StatusPill status={e.status} className="absolute bottom-2 left-2 backdrop-blur" />
                </div>
                <div className="mt-2 truncate font-semibold group-hover:text-accent">{e.game?.name}</div>
                <div className="text-[13px] text-muted">{[e.platform, e.hours != null ? `${e.hours}h` : '—'].filter(Boolean).join(' · ')}</div>
              </Link>
            </li>
            {i === 5 && items.length > 6 && <li className="col-span-full"><AdSlot name="library-inline" /></li>}
          </Fragment>
        ))}
      </ul>
      {!query.isLoading && items.length === 0 && (
        <div className="mt-6 rounded-card border border-line bg-surface-1 p-10 text-center">
          <p className="font-semibold">{all ? 'No games match' : 'No games yet'}</p>
          <p className="mt-1 text-muted">{all ? 'Try a different filter.' : own ? 'Add the games you play, finished or want to play.' : 'Nothing in this library yet.'}</p>
          {own && !all && <Button href="/games" variant="primary" className="mt-4">Browse games</Button>}
        </div>
      )}
      {query.hasNextPage && (
        <div className="mt-8 text-center"><Button disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>{query.isFetchingNextPage ? 'Loading…' : 'Load more'}</Button></div>
      )}
    </div>
  );
}
