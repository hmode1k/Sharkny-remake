'use client';
import { Fragment, useState } from 'react';
import Link from 'next/link';
import { MessageCircle, Star } from 'lucide-react';
import { AdSlot } from '@/components/ads/AdSlot';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { CoverImage } from '@/components/ui/CoverImage';
import { StatusPill } from '@/components/ui/Pill';
import { formatCount, timeAgo } from '@/lib/utils';
import { LikeButton } from '@/features/games/ReviewList';
import { useIsOwn, useUserReviews } from './hooks';

const sorts = [{ id: 'newest', label: 'Newest' }, { id: 'liked', label: 'Most liked' }, { id: 'rated', label: 'Highest rated' }] as const;

export function ReviewsTab({ username }: { username: string }) {
  const own = useIsOwn(username);
  const [sort, setSort] = useState<(typeof sorts)[number]['id']>('newest');
  const q = useUserReviews(username, sort);
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <div className="max-w-[860px]">
      <div role="group" aria-label="Sort reviews" className="flex flex-wrap gap-2">
        {sorts.map((s) => <Chip key={s.id} selected={sort === s.id} onClick={() => setSort(s.id)}>{s.label}</Chip>)}
      </div>
      <div className="mt-5 flex flex-col gap-4" aria-busy={q.isLoading}>
        {q.isLoading && <div className="h-44 animate-pulse rounded-card bg-surface-1" />}
        {items.map((r, i) => (
          <Fragment key={r.id}>
            <article className="flex gap-4 rounded-card border border-line bg-surface-1 p-4 md:p-5">
              <Link href={`/games/${r.game.slug}`} className="w-14 shrink-0 md:w-20" aria-label={r.game.name}><CoverImage src={r.game.coverUrl} alt="" className="w-full" sizes="80px" /></Link>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Link href={`/games/${r.game.slug}`} className="text-lg font-bold hover:text-accent">{r.game.name}</Link>
                  {r.rating != null && <span className="flex items-center gap-1 font-display font-bold"><Star size={15} className="fill-accent text-accent" aria-hidden />{r.rating / 2}</span>}
                  {r.status && <StatusPill status={r.status} />}
                  <span className="text-[13px] text-muted">{[r.platform, r.hours != null ? `${r.hours}h` : null, timeAgo(r.createdAt)].filter(Boolean).join(' · ')}</span>
                </div>
                <p className="mt-2 leading-relaxed text-[#d4d4d8]">{r.body}</p>
                <div className="mt-2 flex items-center gap-4">
                  <LikeButton review={r} />
                  <span className="inline-flex items-center gap-1.5 text-sm text-muted"><MessageCircle size={16} aria-hidden />{formatCount(r.commentCount)}</span>
                </div>
              </div>
            </article>
            {(i + 1) % 3 === 0 && i < items.length - 1 && <AdSlot name="profile-reviews" />}
          </Fragment>
        ))}
      </div>
      {!q.isLoading && items.length === 0 && (
        <div className="rounded-card border border-line bg-surface-1 p-10 text-center">
          <p className="font-semibold">No reviews yet</p>
          <p className="mt-1 text-muted">{own ? 'Open a game in your library and write your first review.' : 'Nothing written yet.'}</p>
        </div>
      )}
      {q.hasNextPage && <div className="mt-6 text-center"><Button disabled={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>{q.isFetchingNextPage ? 'Loading…' : 'Load more'}</Button></div>}
    </div>
  );
}
