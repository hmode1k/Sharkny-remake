'use client';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { AdSlot } from '@/components/ads/AdSlot';
import { Avatar } from '@/components/ui/Avatar';
import { CoverImage } from '@/components/ui/CoverImage';
import { StatusPill } from '@/components/ui/Pill';
import { useFriendsWhoPlay, useListsWithGame, useRatingDistribution, useSimilarGames } from './hooks';

const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="rounded-card border border-line bg-surface-1 p-5">
    <h2 className="text-base font-bold">{title}</h2>
    <div className="mt-3">{children}</div>
  </section>
);

export function Sidebar({ gameId }: { gameId: number }) {
  const friends = useFriendsWhoPlay(gameId);
  const dist = useRatingDistribution(gameId);
  const lists = useListsWithGame(gameId);
  const similar = useSimilarGames(gameId);

  return (
    <aside className="flex flex-col gap-5" aria-label="More about this game">
      <AdSlot name="game-sidebar" />
      {!!friends.data?.length && (
        <Card title="Friends who play this">
          <ul className="flex flex-col gap-3">
            {friends.data.map((f) => (
              <li key={f.user.id} className="flex items-center gap-3">
                <Avatar name={f.user.displayName} src={f.user.avatarUrl} size={36} />
                <div className="min-w-0 flex-1">
                  <Link href={`/u/${f.user.username}`} className="font-semibold hover:text-accent">@{f.user.username}</Link>
                  <div className="mt-0.5"><StatusPill status={f.status} /></div>
                </div>
                {f.rating != null && <span className="flex items-center gap-1 text-sm font-bold"><Star size={14} className="fill-accent text-accent" aria-hidden />{f.rating / 2}</span>}
              </li>
            ))}
          </ul>
        </Card>
      )}
      {dist.data && (
        <Card title="Community ratings">
          <ul className="flex flex-col gap-2">
            {([5, 4, 3, 2, 1] as const).map((n) => (
              <li key={n} className="flex items-center gap-3 text-sm">
                <span className="w-3 font-semibold text-muted">{n}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-3"><span className="block h-full rounded-full bg-accent" style={{ width: `${dist.data[n]}%` }} /></span>
                <span className="w-9 text-right text-muted">{dist.data[n]}%</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {!!lists.data?.length && (
        <Card title="In lists">
          <ul className="flex flex-col gap-3">
            {lists.data.map((l) => (
              <li key={l.id}>
                <Link href={`/lists/${l.id}`} className="block rounded-xl border border-line bg-surface-2 p-3 hover:border-line-strong">
                  <div className="font-semibold">{l.title}</div>
                  <div className="mt-0.5 text-sm text-muted">by @{l.owner.username} · {l.itemCount} games</div>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {!!similar.data?.length && (
        <Card title="Similar games">
          <ul className="grid grid-cols-3 gap-3">
            {similar.data.map((s) => (
              <li key={s.id}>
                <Link href={`/games/${s.slug}`} className="block" aria-label={s.name}>
                  <CoverImage src={s.coverUrl} alt={s.name} sizes="120px" />
                  <span className="mt-1.5 line-clamp-2 block text-xs font-medium">{s.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </aside>
  );
}
