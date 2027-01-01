'use client';
import { Fragment, useState } from 'react';
import Link from 'next/link';
import { Check, ListPlus, Pencil, Play, Star } from 'lucide-react';
import { AdSlot } from '@/components/ads/AdSlot';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { timeAgo } from '@/lib/utils';
import type { Activity } from '@/lib/types';
import { useProfile, useUserActivity, useYearStats } from './hooks';

const filters = [{ id: 'all', label: 'All' }, { id: 'library', label: 'Library' }, { id: 'reviews', label: 'Reviews' }, { id: 'lists', label: 'Lists' }];
const icons = { started: Play, finished: Check, reviewed: Pencil, list_created: ListPlus } as const;

function group(items: Activity[]) {
  const now = Date.now();
  const g: Record<string, Activity[]> = { Today: [], 'This week': [], Earlier: [] };
  for (const a of items) {
    const age = now - new Date(a.createdAt).getTime();
    g[age < 86_400_000 ? 'Today' : age < 7 * 86_400_000 ? 'This week' : 'Earlier'].push(a);
  }
  return Object.entries(g).filter(([, v]) => v.length);
}

function Row({ a, name }: { a: Activity; name: string }) {
  const Icon = icons[a.type as keyof typeof icons] ?? Check;
  const gameLink = a.game && <Link href={`/games/${a.game.slug}`} className="font-bold hover:text-accent">{a.game.name}</Link>;
  return (
    <li className="flex gap-3 p-4">
      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-line-strong text-accent"><Icon size={16} aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px]">
          <span className="font-bold">{name}</span>{' '}
          {a.type === 'started' && <>started playing {gameLink}</>}
          {a.type === 'finished' && <>finished {gameLink}</>}
          {a.type === 'reviewed' && <>reviewed {gameLink}</>}
          {a.type === 'list_created' && a.list && <>created the list <Link href={`/lists/${a.list.id}`} className="font-bold hover:text-accent">{a.list.title}</Link></>}
          <span className="text-muted"> · {timeAgo(a.createdAt)}</span>
        </p>
        {a.type === 'finished' && (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
            {a.payload.rating != null && <><Star size={13} className="fill-accent text-accent" aria-hidden /><span className="font-semibold text-text">{a.payload.rating / 2}</span></>}
            {[a.payload.hours != null ? `${a.payload.hours}h` : null, a.payload.platform].filter(Boolean).map((x) => <span key={x}>· {x}</span>)}
          </p>
        )}
        {a.type === 'reviewed' && a.review && <p className="mt-1 line-clamp-3 text-[15px] text-[#d4d4d8]">{a.review.body}</p>}
      </div>
    </li>
  );
}

export function ActivityTab({ username }: { username: string }) {
  const [filter, setFilter] = useState('all');
  const q = useUserActivity(username, filter);
  const stats = useYearStats(username).data;
  const name = useProfile(username).data?.displayName ?? username;
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const groups = group(items);
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_340px]">
      <div className="min-w-0">
        <div role="group" aria-label="Filter activity" className="flex flex-wrap gap-2">
          {filters.map((f) => <Chip key={f.id} selected={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</Chip>)}
        </div>
        <div className="mt-5 flex flex-col gap-6" aria-busy={q.isLoading}>
          {q.isLoading && <div className="h-40 animate-pulse rounded-card bg-surface-1" />}
          {groups.map(([label, list], gi) => (
            <Fragment key={label}>
              <section>
                <h2 className="mb-2 text-xs font-bold tracking-[0.08em] text-muted uppercase">{label}</h2>
                <ul className="divide-y divide-line rounded-card border border-line bg-surface-1">{list.map((a) => <Row key={a.id} a={a} name={name} />)}</ul>
              </section>
              {gi === 1 && groups.length > 2 && <AdSlot name="profile-activity" />}
            </Fragment>
          ))}
          {!q.isLoading && items.length === 0 && <div className="rounded-card border border-line bg-surface-1 p-10 text-center"><p className="font-semibold">No activity yet</p></div>}
        </div>
        {q.hasNextPage && <div className="mt-6 text-center"><Button disabled={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>{q.isFetchingNextPage ? 'Loading…' : 'Load more'}</Button></div>}
      </div>
      <aside className="flex flex-col gap-5" aria-label="Year summary">
        {stats && (
          <section className="rounded-card border border-line bg-surface-1 p-5">
            <h2 className="font-bold">{stats.year} so far</h2>
            <dl className="mt-4 grid grid-cols-2 gap-5">
              {[['Games finished', stats.gamesFinished], ['Hours played', `${stats.hoursPlayed}h`], ['Reviews written', stats.reviewsWritten], ['Lists made', stats.listsMade]].map(([k, v]) => (
                <div key={k as string}><dd className="font-display text-2xl font-bold">{v}</dd><dt className="text-[13px] text-muted">{k}</dt></div>
              ))}
            </dl>
          </section>
        )}
        <AdSlot name="profile-sidebar" />
      </aside>
    </div>
  );
}
