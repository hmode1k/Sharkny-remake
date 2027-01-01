'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Tabs } from '@/components/ui/Tabs';
import { getApi } from '@/lib/api/client';
import { timeAgo } from '@/lib/utils';
import type { AppNotification } from '@/lib/types';
import { useSession } from '@/features/auth/hooks';
import { FollowButton } from '@/features/profile/FollowButton';
import { useProfile } from '@/features/profile/hooks';

type Tab = 'all' | 'follows' | 'comments_likes';
function splitToday(items: AppNotification[]): [AppNotification[], AppNotification[]] {
  if (items.length === 0) return [[], []]; // nothing to split (also keeps the prerender free of the clock)
  const now = Date.now();
  const today = items.filter((n) => now - new Date(n.createdAt).getTime() < 86_400_000);
  return [today, items.filter((n) => !today.includes(n))];
}
const B = ({ children }: { children: React.ReactNode }) => <b className="text-text">{children}</b>;

function describe(n: AppNotification) {
  const who = n.actor ? <B>@{n.actor.username}</B> : null;
  const p = n.payload as { gameName?: string; gameSlug?: string; listTitle?: string; listId?: string; snippet?: string };
  switch (n.type) {
    case 'follow': return { text: <>{who} started following you</>, href: `/u/${n.actor?.username}` };
    case 'review_like': return { text: <>{who} liked your review of <B>{p.gameName}</B></>, href: `/games/${p.gameSlug}` };
    case 'list_like': return { text: <>{who} liked your list <B>{p.listTitle}</B></>, href: `/lists/${n.targetId}` };
    case 'comment': return { text: <>{who} commented on your list <B>{p.listTitle}</B>{p.snippet && <>: “{p.snippet}”</>}</>, href: `/lists/${n.targetId}` };
    case 'reply': return { text: <>{who} replied to your comment{p.listTitle && <> on <B>{p.listTitle}</B></>}</>, href: p.listId ? `/lists/${p.listId}` : '/' };
    default: return { text: <>Your game request <B>{p.gameName}</B> was added to the database</>, href: `/games/${p.gameSlug}` };
  }
}

function Row({ n }: { n: AppNotification }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { data: actorProfile } = useProfile(n.type === 'follow' && n.actor ? n.actor.username : '');
  const read = useMutation({ mutationFn: () => getApi().markNotificationsRead([n.id]), onSuccess: () => { qc.invalidateQueries({ queryKey: ['notifications'] }); qc.invalidateQueries({ queryKey: ['unread-count'] }); } });
  const { text, href } = describe(n);
  const open = () => { if (!n.readAt) read.mutate(); router.push(href); };
  return (
    <li className={`flex items-center gap-3 p-4 ${n.readAt ? '' : 'bg-accent-soft/50'}`}>
      <span className="relative shrink-0">
        {!n.readAt && <span className="absolute top-1/2 -left-2.5 size-2 -translate-y-1/2 rounded-full bg-accent" aria-label="Unread" role="img" />}
        {n.actor ? <Avatar name={n.actor.displayName} src={n.actor.avatarUrl} size={44} /> : <span className="inline-flex size-11 items-center justify-center rounded-lg border border-line-strong text-accent"><Check size={18} aria-hidden /></span>}
      </span>
      <button type="button" onClick={open} className="min-w-0 flex-1 text-left">
        <span className="block text-[15px] text-[#d4d4d8]">{text}</span>
        <span className="text-[13px] text-muted">{timeAgo(n.createdAt)}</span>
      </button>
      {n.type === 'follow' && actorProfile?.viewer && <FollowButton profile={actorProfile} size="sm" />}
    </li>
  );
}

export function Notifications() {
  const { data: session, isLoading: sessionLoading } = useSession();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>('all');
  const q = useInfiniteQuery({
    queryKey: ['notifications', tab], enabled: !!session,
    queryFn: ({ pageParam }) => getApi().getNotifications({ tab, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (l) => l.nextCursor ?? undefined,
  });
  const markAll = useMutation({ mutationFn: () => getApi().markNotificationsRead(), onSuccess: () => { qc.invalidateQueries({ queryKey: ['notifications'] }); qc.invalidateQueries({ queryKey: ['unread-count'] }); } });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const [today, earlier] = splitToday(items);
  const unread = items.some((n) => !n.readAt);

  if (sessionLoading) return <div className="h-64 animate-pulse rounded-card bg-surface-1" aria-busy />;
  if (!session) return <p className="rounded-card border border-line bg-surface-1 p-8 text-center">Log in to see your notifications. <Link href="/login" className="text-accent underline">Log in</Link></p>;

  const group = (label: string, list: AppNotification[]) => list.length > 0 && (
    <section>
      <h2 className="px-4 pt-4 pb-1 text-xs font-bold tracking-[0.08em] text-muted uppercase">{label}</h2>
      <ul className="divide-y divide-line">{list.map((n) => <Row key={n.id} n={n} />)}</ul>
    </section>
  );
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Notifications</h1>
        <button type="button" disabled={!unread || markAll.isPending} onClick={() => markAll.mutate()} className="min-h-11 font-bold text-accent disabled:opacity-40">Mark all as read</button>
      </div>
      <Tabs label="Notification types" active={tab} onChange={(t) => setTab(t as Tab)} className="mt-3"
        items={[{ id: 'all', label: 'All' }, { id: 'follows', label: 'Follows' }, { id: 'comments_likes', label: 'Comments and likes' }]} />
      <div className="mt-5 overflow-hidden rounded-card border border-line bg-surface-1" aria-busy={q.isLoading}>
        {q.isLoading && <div className="h-40 animate-pulse" />}
        {group('Today', today)}
        {group('Earlier', earlier)}
        {!q.isLoading && items.length === 0 && <p className="p-10 text-center text-muted">You are all caught up.</p>}
      </div>
      {q.hasNextPage && <div className="mt-6 text-center"><Button disabled={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>{q.isFetchingNextPage ? 'Loading…' : 'Load more'}</Button></div>}
    </>
  );
}
