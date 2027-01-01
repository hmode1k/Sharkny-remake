'use client';
import Link from 'next/link';
import { Copy, Pin, Star } from 'lucide-react';
import { AdSlot } from '@/components/ads/AdSlot';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { CoverImage } from '@/components/ui/CoverImage';
import { StatusPill, statusMeta } from '@/components/ui/Pill';
import { cn, timeAgo } from '@/lib/utils';
import type { LibraryStatus } from '@/lib/types';
import { useIsOwn, useLinkedAccounts, usePins, useProfile, useUserLibrary } from './hooks';

const Card = ({ title, aside, children, accent }: { title: string; aside?: React.ReactNode; children: React.ReactNode; accent?: boolean }) => (
  <section className={cn('rounded-card border bg-surface-1 p-5', accent ? 'border-accent' : 'border-line')}>
    <div className="flex items-baseline justify-between gap-3"><h2 className="text-base font-bold">{title}</h2>{aside}</div>
    <div className="mt-3">{children}</div>
  </section>
);

const providerName: Record<string, string> = { steam: 'Steam', discord: 'Discord', xbox: 'Xbox', playstation: 'PlayStation', nintendo: 'Nintendo' };
const providerBadge: Record<string, string> = { steam: 'S', discord: 'D', xbox: 'X', playstation: 'PS', nintendo: 'N' };

function Favorites({ username }: { username: string }) {
  const { data } = usePins(username);
  if (!data?.games.length) return null;
  return (
    <section aria-label="Favorites">
      <div className="flex items-baseline gap-3"><h2 className="text-2xl font-bold">Favorites</h2><span className="text-sm text-muted">Pinned</span></div>
      <ul className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
        {data.games.map((g) => (
          <li key={g.id} className="min-w-0">
            <Link href={`/games/${g.slug}`} className="group block">
              <div className="relative">
                <CoverImage src={g.coverUrl} alt="" className="w-full" sizes="240px" />
                <span className="absolute top-2 left-2 inline-flex size-7 items-center justify-center rounded-lg bg-bg/80 text-accent"><Pin size={14} aria-hidden /></span>
              </div>
              <div className="mt-2 truncate font-semibold group-hover:text-accent">{g.name}</div>
              <div className="flex items-center gap-1 text-[13px] text-muted"><Star size={12} className="fill-accent text-accent" aria-hidden />{g.ratingAvg.toFixed(1)}</div>
            </Link>
          </li>
        ))}
      </ul>
      {data.list && (
        <div className="mt-6 rounded-card border border-accent bg-surface-1 p-5">
          <div className="flex items-center gap-2 text-xs font-bold tracking-[0.08em] text-accent"><Pin size={14} aria-hidden />PINNED COLLECTION</div>
          <div className="mt-2 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold">{data.list.title}</h3>
              <p className="text-sm text-muted">{data.list.itemCount} games · updated {timeAgo(data.list.updatedAt)}</p>
            </div>
            <Button href={`/lists/${data.list.id}`} className="shrink-0">View all</Button>
          </div>
          <ul className="mt-4 grid grid-cols-4 gap-3 md:grid-cols-6">
            {Array.from({ length: 6 }, (_, i) => <li key={i} className={i > 3 ? 'hidden md:block' : ''}><CoverImage alt="" className="w-full" sizes="120px" /></li>)}
          </ul>
        </div>
      )}
    </section>
  );
}

function CurrentlyPlaying({ username }: { username: string }) {
  const { data } = useUserLibrary(username, { status: 'playing' });
  const items = data?.pages[0]?.items ?? [];
  const total = data?.pages[0]?.counts.playing ?? 0;
  if (!items.length) return null;
  return (
    <section aria-label="Currently playing">
      <div className="flex items-baseline justify-between"><h2 className="text-2xl font-bold">Currently playing</h2><span className="text-sm text-muted">{total} games</span></div>
      <ul className="mt-4 divide-y divide-line rounded-card border border-line bg-surface-1">
        {items.map((e) => (
          <li key={e.gameId}>
            <Link href={`/games/${e.game?.slug}`} className="flex items-center gap-4 p-4 hover:bg-surface-2/50">
              <CoverImage src={e.game?.coverUrl} alt="" className="w-11" sizes="44px" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{e.game?.name}</div>
                <div className="text-[13px] text-muted">{[e.platform, e.hours != null ? `${e.hours}h played` : null].filter(Boolean).join(' · ')}</div>
              </div>
              <StatusPill status="playing" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function LinkedAccounts({ username, own }: { username: string; own: boolean }) {
  const { data } = useLinkedAccounts(username);
  if (!data?.length && !own) return null;
  return (
    <Card title="Linked accounts" aside={own ? <span className="text-xs text-muted">Only you can edit</span> : null}>
      <ul className="flex flex-col gap-3">
        {data?.map((a) => (
          <li key={a.provider} className="flex items-center gap-3">
            <span className="inline-flex size-9 items-center justify-center rounded-lg bg-surface-3 text-xs font-bold">{providerBadge[a.provider]}</span>
            <div className="min-w-0 flex-1"><div className="font-semibold">{providerName[a.provider]}</div><div className="truncate text-[13px] text-muted">{a.handle}</div></div>
            <button type="button" aria-label={`Copy ${providerName[a.provider]} handle`} onClick={() => navigator.clipboard?.writeText(a.handle)} className="inline-flex size-9 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-text"><Copy size={16} aria-hidden /></button>
          </li>
        ))}
      </ul>
      {own && <Button href="/settings/profile#linked" className="mt-4 w-full">Link account</Button>}
    </Card>
  );
}

function LibrarySummary({ username }: { username: string }) {
  const { data } = useUserLibrary(username, {});
  const counts = data?.pages[0]?.counts;
  if (!counts) return null;
  const order: LibraryStatus[] = ['completed', 'playing', 'backlog', 'on_hold', 'dropped'];
  const total = order.reduce((a, s) => a + counts[s], 0) || 1;
  return (
    <Card title="Library">
      <div className="flex h-2 overflow-hidden rounded-full bg-surface-3" role="img" aria-label="Library breakdown by status">
        {order.map((s) => <span key={s} className={statusMeta[s].dot} style={{ width: `${(counts[s] / total) * 100}%` }} />)}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        {order.map((s) => (
          <li key={s} className="flex items-center gap-2"><span className={cn('size-2 rounded-full', statusMeta[s].dot)} aria-hidden /><span className="text-muted">{statusMeta[s].label}</span><span className="ml-auto font-semibold">{counts[s]}</span></li>
        ))}
      </ul>
    </Card>
  );
}

export function Overview({ username }: { username: string }) {
  const own = useIsOwn(username);
  const { data: p } = useProfile(username);
  const v = p?.viewer;
  const pins = usePins(username).data;
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_340px]">
      <div className="flex min-w-0 flex-col gap-10">
        {v && v.mutualFollowers.length > 0 && (
          <p className="flex items-center gap-3 text-sm text-muted">
            <span className="flex -space-x-2">{v.mutualFollowers.map((m) => <Avatar key={m} name={m} size={24} className="border-2 border-bg" />)}</span>
            Followed by {v.mutualFollowers.map((m) => `@${m}`).join(', ')}
          </p>
        )}
        <Favorites username={username} />
        <CurrentlyPlaying username={username} />
      </div>
      <aside className="flex flex-col gap-5" aria-label="About this profile">
        {own && p && (
          <Card accent title="Make it yours">
            <dl className="flex flex-col gap-2.5 text-sm">
              {[['Pinned games', `${pins?.games.length ?? 0} of 4`], ['Pinned collection', `${pins?.list ? 1 : 0} of 1`], ['Tags', `${p.tags.length} of 6`]].map(([k, val]) => (
                <div key={k} className="flex justify-between"><dt className="text-[#d4d4d8]">{k}</dt><dd className="text-muted">{val}</dd></div>
              ))}
            </dl>
            <Button href="/settings/profile" variant="primary" className="mt-4 w-full">Edit profile</Button>
          </Card>
        )}
        {v && (
          <Card title="Games you both play">
            <div className="flex items-center gap-4">
              <div><div className="font-display text-3xl font-bold">{v.gamesInCommon}</div><div className="text-sm text-muted">in common</div></div>
            </div>
          </Card>
        )}
        <AdSlot name="profile-sidebar" />
        {own !== null && <LinkedAccounts username={username} own={own} />}
        <LibrarySummary username={username} />
      </aside>
    </div>
  );
}
