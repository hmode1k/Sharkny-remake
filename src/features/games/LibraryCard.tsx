'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { StarRating } from '@/components/ui/StarRating';
import { StatusDot, statusMeta } from '@/components/ui/Pill';
import { cn } from '@/lib/utils';
import type { Game, LibraryStatus } from '@/lib/types';
import { useSession } from '@/features/auth/hooks';
import { AddToListModal } from '@/features/lists/AddToListModal';
import { LibraryModal } from './LibraryModal';
import { ReviewModal } from './ReviewModal';
import { useGame, useLibraryMutations } from './hooks';

const statuses = Object.keys(statusMeta) as LibraryStatus[];
const fieldCls = 'min-h-[46px] w-full rounded-btn border border-line-strong bg-surface-2 px-3.5 text-text focus:border-accent focus:outline-none';

/** "Your library" card: status, rating, platform, hours. Saves on every change. */
export function LibraryCard({ game }: { game: Pick<Game, 'id' | 'slug' | 'name' | 'coverUrl' | 'releaseDate' | 'developers' | 'platforms'> }) {
  const session = useSession();
  const { data } = useGame(game.slug);
  const { save, remove } = useLibraryMutations(game.slug, game.id);
  const entry = data?.myEntry ?? null;
  const [hours, setHours] = useState<string | null>(null);
  const [modal, setModal] = useState<'review' | 'library' | 'list' | 'remove' | null>(null);

  if (session.isLoading || !data) return <div className="min-h-[360px] animate-pulse rounded-card border border-line bg-surface-1" aria-busy />;
  if (!session.data) {
    return (
      <div className="rounded-card border border-line bg-surface-1 p-6">
        <h2 className="text-xl font-bold">Your library</h2>
        <p className="mt-2 text-muted">Log in to track this game, rate it and write a review.</p>
        <Button href="/login" variant="primary" className="mt-4 w-full">Log in</Button>
      </div>
    );
  }

  const setStatus = (status: LibraryStatus) => save.mutate({ status });
  const field = (patch: Partial<NonNullable<typeof entry>>) => save.mutate({ status: entry?.status ?? 'playing', ...patch });

  return (
    <div className="rounded-card border border-accent bg-surface-1 p-5 md:p-6">
      <h2 className="text-xl font-bold">Your library</h2>
      <div role="group" aria-label="Status" className="mt-4 flex flex-wrap gap-2">
        {statuses.map((s) => (
          <button
            key={s} type="button" aria-pressed={entry?.status === s} onClick={() => setStatus(s)}
            className={cn('inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors',
              entry?.status === s ? 'border-accent bg-accent-soft text-text' : 'border-line-strong text-[#d4d4d8] hover:bg-surface-2')}
          >
            <StatusDot status={s} />{statusMeta[s].label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        <span className="text-[13px] font-semibold text-muted">Your rating</span>
        <div className="mt-2 flex items-center gap-3">
          <StarRating value={entry?.rating ?? null} onChange={(r) => field({ rating: r })} size={30} label="Your rating" />
          {entry?.rating ? (
            <>
              <span className="font-display font-bold">{entry.rating / 2} / 5</span>
              <button type="button" onClick={() => field({ rating: null })} className="text-sm text-muted underline hover:text-text">Clear</button>
            </>
          ) : <span className="text-sm text-muted">Not rated</span>}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <label htmlFor="lib-platform" className="text-[13px] font-semibold text-muted">Platform</label>
          <select id="lib-platform" className={fieldCls} value={entry?.platform ?? ''} onChange={(e) => field({ platform: e.target.value || null })}>
            <option value="">Select</option>
            {game.platforms.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="lib-hours" className="text-[13px] font-semibold text-muted">Hours played</label>
          <input
            id="lib-hours" type="number" min={0} max={99999} inputMode="numeric" className={fieldCls}
            value={hours ?? entry?.hours ?? ''}
            onChange={(e) => setHours(e.target.value)}
            onBlur={() => { if (hours !== null) { field({ hours: hours === '' ? null : Math.max(0, Math.round(Number(hours))) }); setHours(null); } }}
          />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <Button variant="primary" disabled={!entry} title={entry ? undefined : 'Add the game to your library first'} onClick={() => setModal('review')}>Write a review</Button>
        <Button variant="outline" className="border-line-strong text-text hover:bg-surface-2" onClick={() => setModal('list')}>Add to list</Button>
      </div>
      {entry && (
        <div className="mt-4 flex gap-5 text-sm">
          <button type="button" onClick={() => setModal('library')} className="text-muted underline hover:text-text">Edit details</button>
          <button type="button" onClick={() => setModal('remove')} className="text-muted underline hover:text-danger">Remove from library</button>
        </div>
      )}
      <ConfirmDialog open={modal === 'remove'} onClose={() => setModal(null)} title="Remove from library?" confirmLabel="Remove game" pending={remove.isPending}
        body={`${game.name} will be removed from your library. Your rating and play time for it will be lost.`}
        onConfirm={() => remove.mutate(undefined, { onSuccess: () => setModal(null) })} />
      <AddToListModal open={modal === 'list'} onClose={() => setModal(null)} game={game} />
      <ReviewModal open={modal === 'review'} onClose={() => setModal(null)} game={game} entry={entry} />
      <LibraryModal open={modal === 'library'} onClose={() => setModal(null)} game={game} entry={entry} />
    </div>
  );
}
