'use client';
import { Fragment, useState } from 'react';
import { Heart, MessageCircle, Star } from 'lucide-react';
import { ActionMenu } from '@/components/ui/ActionMenu';
import { ReportDialog } from '@/features/safety/ReportDialog';
import { AdSlot } from '@/components/ads/AdSlot';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { StatusPill } from '@/components/ui/Pill';
import { formatCount } from '@/lib/utils';
import type { Review } from '@/lib/types';
import { useGameReviews, useLike, type ReviewSort } from './hooks';

const sorts: { id: ReviewSort; label: string }[] = [{ id: 'popular', label: 'Popular' }, { id: 'recent', label: 'Recent' }, { id: 'friends', label: 'Friends' }];

export function LikeButton({ review }: { review: Review }) {
  const like = useLike(review.id);
  const [liked, setLiked] = useState(review.likedByMe);
  const count = review.likeCount + (liked === review.likedByMe ? 0 : liked ? 1 : -1);
  return (
    <button
      type="button" aria-pressed={liked} aria-label={`Like, ${count} likes`}
      onClick={() => { const next = !liked; setLiked(next); like.mutate(next, { onError: () => setLiked(!next) }); }}
      className={`inline-flex min-h-9 items-center gap-1.5 text-sm ${liked ? 'text-accent' : 'text-muted hover:text-text'}`}
    >
      <Heart size={16} className={liked ? 'fill-accent' : ''} aria-hidden />{formatCount(count)}
    </button>
  );
}

function ReviewCard({ review }: { review: Review }) {
  const [reporting, setReporting] = useState(false);
  return (
    <article className="rounded-card border border-line bg-surface-1 p-4 md:p-5">
      <header className="flex items-center gap-3">
        <Avatar name={review.user.displayName} src={review.user.avatarUrl} size={40} />
        <div className="min-w-0 flex-1">
          <div className="font-semibold">@{review.user.username}</div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {review.status && <StatusPill status={review.status} />}
            {review.hours != null && <span className="text-xs text-muted">{review.hours}h</span>}
          </div>
        </div>
        {review.rating != null && (
          <span className="flex items-center gap-1 font-display font-bold"><Star size={16} className="fill-accent text-accent" aria-hidden />{review.rating / 2}</span>
        )}
        <ActionMenu label={`More actions for the review by @${review.user.username}`} items={[{ label: 'Report review', onSelect: () => setReporting(true) }]} />
      </header>
      <ReportDialog open={reporting} onClose={() => setReporting(false)} target={{ type: 'review', id: review.id }} title="Report review" />
      <p className="mt-3 text-[15px] leading-relaxed text-[#d4d4d8]">{review.body}</p>
      <footer className="mt-2 flex items-center gap-4">
        <LikeButton review={review} />
        <span className="inline-flex items-center gap-1.5 text-sm text-muted"><MessageCircle size={16} aria-hidden />{formatCount(review.commentCount)}</span>
      </footer>
    </article>
  );
}

export function ReviewList({ gameId }: { gameId: number }) {
  const [sort, setSort] = useState<ReviewSort>('popular');
  const q = useGameReviews(gameId, sort);
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div>
      <div role="group" aria-label="Sort reviews" className="flex flex-wrap gap-2">
        {sorts.map((s) => <Chip key={s.id} selected={sort === s.id} onClick={() => setSort(s.id)}>{s.label}</Chip>)}
      </div>
      <div className="mt-4 flex flex-col gap-4" aria-busy={q.isLoading}>
        {q.isLoading && <div className="h-40 animate-pulse rounded-card border border-line bg-surface-1" />}
        {q.isError && <p className="text-danger">Could not load reviews. <button className="underline" onClick={() => q.refetch()}>Try again</button></p>}
        {!q.isLoading && !q.isError && items.length === 0 && <p className="rounded-card border border-line bg-surface-1 p-6 text-center text-muted">No reviews yet. Be the first to write one.</p>}
        {items.map((r, i) => (
          <Fragment key={r.id}>
            <ReviewCard review={r} />
            {(i + 1) % 3 === 0 && i < items.length - 1 && <AdSlot name="game-reviews" />}
          </Fragment>
        ))}
      </div>
      {q.hasNextPage && (
        <Button variant="secondary" className="mt-4 w-full" disabled={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>
          {q.isFetchingNextPage ? 'Loading…' : 'Show more reviews'}
        </Button>
      )}
    </div>
  );
}
