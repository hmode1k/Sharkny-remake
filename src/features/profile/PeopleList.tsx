'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Search, User } from 'lucide-react';
import { AdSlot } from '@/components/ads/AdSlot';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { Tabs } from '@/components/ui/Tabs';
import { FollowButton } from './FollowButton';
import { useProfile, usePeople, type PeopleKind } from './hooks';

export function PeopleList({ username, kind }: { username: string; kind: PeopleKind }) {
  const { data: p } = useProfile(username);
  const [q, setQ] = useState('');
  const list = usePeople(username, kind, q.trim());
  const items = list.data?.pages.flatMap((x) => x.items) ?? [];
  const base = `/u/${username}`;
  return (
    <div className="mx-auto grid w-full max-w-page gap-8 px-4 py-8 md:grid-cols-[1fr_340px] md:px-10">
      <div className="min-w-0">
        {p && (
          <div className="flex items-center gap-4 rounded-card border border-line bg-surface-1 p-4">
            <Avatar name={p.displayName} src={p.avatarUrl} size={56} />
            <div className="min-w-0 flex-1"><div className="truncate text-xl font-bold">{p.displayName}</div><div className="text-sm text-muted">@{p.username}</div></div>
            <Button href={base}><User size={16} aria-hidden />Back to profile</Button>
          </div>
        )}
        <Tabs label="People" active={kind} className="mt-5"
          items={[
            { id: 'followers', label: 'Followers', count: p?.followersCount, href: `${base}/followers` },
            { id: 'following', label: 'Following', count: p?.followingCount, href: `${base}/following` },
            { id: 'mutual', label: 'Mutual', href: `${base}/mutual` },
          ]} />
        {kind !== 'mutual' && (
          <div className="relative mt-5">
            <Search size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" aria-hidden />
            <input type="search" aria-label={`Search ${kind}`} placeholder={`Search ${kind}…`} value={q} onChange={(e) => setQ(e.target.value)}
              className="min-h-12 w-full rounded-btn border border-line-strong bg-surface-1 pr-4 pl-11 text-text placeholder:text-[#71717a] focus:border-accent focus:outline-none" />
          </div>
        )}
        <ul className="mt-5 divide-y divide-line rounded-card border border-line bg-surface-1" aria-busy={list.isLoading}>
          {list.isLoading && <li className="h-40 animate-pulse" />}
          {items.map((u) => (
            <li key={u.id} className="flex items-center gap-3 p-4">
              <Link href={`/u/${u.username}`} aria-label={u.displayName}><Avatar name={u.displayName} src={u.avatarUrl} size={48} /></Link>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/u/${u.username}`} className="font-semibold hover:text-accent">@{u.username}</Link>
                  {u.viewer?.followedBy && <Pill>Follows you</Pill>}
                </div>
                <p className="truncate text-sm text-muted">{[u.bio, u.viewer ? `${u.viewer.gamesInCommon} games in common` : null].filter(Boolean).join(' · ')}</p>
              </div>
              <FollowButton profile={u} size="sm" />
            </li>
          ))}
        </ul>
        {!list.isLoading && items.length === 0 && (
          <p className="mt-6 rounded-card border border-line bg-surface-1 p-8 text-center text-muted">{q ? `No one matches “${q}”.` : 'No one here yet.'}</p>
        )}
        {list.hasNextPage && <div className="mt-6 text-center"><Button disabled={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>{list.isFetchingNextPage ? 'Loading…' : 'Load more'}</Button></div>}
      </div>
      <aside aria-label="Sponsored"><AdSlot name="profile-sidebar" /></aside>
    </div>
  );
}
