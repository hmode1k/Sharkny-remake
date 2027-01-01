'use client';
import { Fragment, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { AdSlot } from '@/components/ads/AdSlot';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { CoverImage } from '@/components/ui/CoverImage';
import { Tabs } from '@/components/ui/Tabs';
import { formatCount } from '@/lib/utils';
import type { Profile } from '@/lib/types';
import { useSession } from '@/features/auth/hooks';
import { useTrendingGames } from '@/features/games/hooks';
import { FollowButton } from '@/features/profile/FollowButton';
import { useUserLibrary } from '@/features/profile/hooks';
import { ActivityCard } from './ActivityCard';
import { useFeed, useSuggestedPeople, type FeedFilter, type FeedTab } from './hooks';

const filters: { id: FeedFilter; label: string }[] = [{ id: 'all', label: 'All' }, { id: 'library', label: 'Library' }, { id: 'reviews', label: 'Reviews' }, { id: 'lists', label: 'Lists' }];
const Card = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="rounded-card border border-line bg-surface-1 p-5"><h2 className="font-bold">{title}</h2><div className="mt-3">{children}</div></section>;

function Composer({ me }: { me: Profile }) {
  return (
    <section className="rounded-card border border-line bg-surface-1 p-4 md:p-5" aria-label="Quick actions">
      <div className="flex items-center gap-3">
        <Avatar name={me.displayName} src={me.avatarUrl} size={40} />
        <Link href="/games" className="flex min-h-12 flex-1 items-center rounded-btn border border-line-strong bg-surface-2 px-4 text-[#71717a]">What are you playing?</Link>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button href="/games" className="min-h-10 text-sm"><Plus size={16} aria-hidden />Log a game</Button>
        <Button href="/search" className="min-h-10 text-sm">Find people</Button>
      </div>
    </section>
  );
}

function ContinuePlaying({ username }: { username: string }) {
  const { data } = useUserLibrary(username, { status: 'playing' });
  const items = data?.pages[0]?.items.slice(0, 3) ?? [];
  if (!items.length) return null;
  return (
    <section aria-label="Continue playing">
      <div className="flex items-baseline justify-between"><h2 className="text-xl font-bold">Continue playing</h2><Link href={`/u/${username}/library`} className="text-sm text-muted hover:text-text">See library</Link></div>
      <ul className="mt-3 grid gap-3 md:grid-cols-3">
        {items.map((e) => (
          <li key={e.gameId}>
            <Link href={`/games/${e.game?.slug}`} className="flex items-center gap-3 rounded-card border border-line bg-surface-1 p-3 hover:bg-surface-2/50">
              <CoverImage src={e.game?.coverUrl} alt="" className="w-11 shrink-0" sizes="44px" />
              <div className="min-w-0"><div className="truncate font-semibold">{e.game?.name}</div><div className="text-[13px] text-muted">{e.hours != null ? `${e.hours}h played` : 'Playing'}</div></div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function WhoToFollow() {
  const { data } = useSuggestedPeople();
  if (!data?.length) return null;
  return (
    <Card title="Who to follow">
      <ul className="flex flex-col gap-3">
        {data.map((p) => (
          <li key={p.id} className="flex items-center gap-3">
            <Link href={`/u/${p.username}`} aria-label={p.displayName}><Avatar name={p.displayName} src={p.avatarUrl} size={40} /></Link>
            <div className="min-w-0 flex-1"><Link href={`/u/${p.username}`} className="block truncate font-semibold hover:text-accent">@{p.username}</Link><span className="block truncate text-[13px] text-muted">{p.viewer ? `${p.viewer.gamesInCommon} games in common` : p.bio}</span></div>
            <FollowButton profile={p} size="sm" />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function TrendingWeek() {
  const { data } = useTrendingGames();
  return (
    <Card title="Trending this week">
      <ol className="flex flex-col gap-3">
        {data?.slice(0, 4).map((g, i) => (
          <li key={g.id}><Link href={`/games/${g.slug}`} className="flex items-center gap-3 hover:text-accent">
            <span className="w-4 text-center font-display font-bold text-accent">{i + 1}</span>
            <CoverImage src={g.coverUrl} alt="" className="w-9 shrink-0" sizes="36px" />
            <span className="min-w-0"><span className="block truncate font-semibold">{g.name}</span><span className="block text-[13px] text-muted">{formatCount(g.playingCount)} playing</span></span>
          </Link></li>
        ))}
      </ol>
    </Card>
  );
}

export function HomeFeed() {
  const { data: session } = useSession();
  const [tab, setTab] = useState<FeedTab>('following');
  const [filter, setFilter] = useState<FeedFilter>('all');
  const feed = useFeed(tab, filter);
  const items = feed.data?.pages.flatMap((p) => p.items) ?? [];
  if (!session) return null;
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_340px]">
      <div className="flex min-w-0 flex-col gap-6">
        <Composer me={session.profile} />
        <ContinuePlaying username={session.profile.username} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs label="Feed" active={tab} onChange={(t) => setTab(t as FeedTab)} items={[{ id: 'following', label: 'Following' }, { id: 'trending', label: 'Trending' }]} />
          <div role="group" aria-label="Filter feed" className="flex flex-wrap gap-2">{filters.map((f) => <Chip key={f.id} selected={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</Chip>)}</div>
        </div>
        <div className="flex flex-col gap-4" aria-busy={feed.isLoading}>
          {feed.isLoading && <div className="h-56 animate-pulse rounded-card bg-surface-1" />}
          {items.map((a, i) => (
            <Fragment key={a.id}>
              <ActivityCard a={a} />
              {(i + 1) % 3 === 0 && i < items.length - 1 && <AdSlot name="feed" />}
            </Fragment>
          ))}
          {!feed.isLoading && items.length === 0 && (
            <div className="rounded-card border border-line bg-surface-1 p-10 text-center">
              <p className="font-semibold">{tab === 'following' ? 'Nothing here yet' : 'No trending activity'}</p>
              <p className="mt-1 text-muted">{tab === 'following' ? 'Follow people to see what they play, rate and review.' : 'Check back soon.'}</p>
              {tab === 'following' && <Button href="/search" variant="primary" className="mt-4">Find people</Button>}
            </div>
          )}
        </div>
        {feed.hasNextPage && <div className="text-center"><Button disabled={feed.isFetchingNextPage} onClick={() => feed.fetchNextPage()}>{feed.isFetchingNextPage ? 'Loading…' : 'Load more'}</Button></div>}
      </div>
      <aside className="flex flex-col gap-5" aria-label="Suggestions">
        <WhoToFollow />
        <AdSlot name="home-sidebar" />
        <TrendingWeek />
      </aside>
    </div>
  );
}
