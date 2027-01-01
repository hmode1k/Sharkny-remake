'use client';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { getApi } from '@/lib/api/client';
import { CoverImage } from '@/components/ui/CoverImage';
import { Modal } from '@/components/ui/Modal';
import { StarRating } from '@/components/ui/StarRating';
import { Switch } from '@/components/ui/Switch';
import type { Game, LibraryEntry } from '@/lib/types';
import { formatDate } from './GameHero';
import { useLibraryMutations, useMyReview, useSaveReview } from './hooks';

const MAX = 2000;
type G = Pick<Game, 'id' | 'slug' | 'name' | 'coverUrl' | 'releaseDate' | 'developers' | 'platforms'>;

function Form({ game, entry, onClose }: { game: G; entry: LibraryEntry; onClose: () => void }) {
  const mine = useMyReview(game.id);
  const { save } = useLibraryMutations(game.slug, game.id);
  const post = useSaveReview(game.id);
  // Fields start from the existing review once it has loaded (the form remounts via key below).
  const [body, setBody] = useState(mine.data?.body ?? '');
  const [spoilers, setSpoilers] = useState(mine.data?.hasSpoilers ?? false);
  const [platform, setPlatform] = useState(mine.data?.platform ?? entry.platform ?? '');
  const [share, setShare] = useState(true);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const qc = useQueryClient();
  const del = useMutation({
    mutationFn: () => getApi().deleteReview(mine.data!.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['game-reviews', game.id] }); qc.invalidateQueries({ queryKey: ['my-review', game.id] }); onClose(); },
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = body.trim();
    if (!text) return setError('Write something before posting.');
    if (text.length > MAX) return setError(`Reviews are limited to ${MAX} characters.`);
    try {
      await post.mutateAsync({ body: text, hasSpoilers: spoilers, platform: platform || undefined, shareToFeed: share });
      onClose();
    } catch { setError('Could not post your review. Try again.'); }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div>
        <span className="text-[13px] font-semibold text-muted">Your rating</span>
        <div className="mt-2 flex items-center gap-3">
          <StarRating value={entry.rating} onChange={(r) => save.mutate({ status: entry.status, rating: r })} size={30} label="Your rating" />
          {entry.rating && <span className="font-display font-bold">{entry.rating / 2}</span>}
        </div>
      </div>
      <div>
        <label htmlFor="rv-body" className="text-[13px] font-semibold text-muted">Review</label>
        <textarea
          id="rv-body" rows={6} value={body} onChange={(e) => { setBody(e.target.value); setError(''); }} autoFocus
          placeholder="What did you think?" aria-invalid={!!error} aria-describedby="rv-count"
          className="mt-2 w-full resize-y rounded-btn border border-line-strong bg-surface-2 p-3.5 text-text placeholder:text-[#71717a] focus:border-accent focus:outline-none"
        />
        <div id="rv-count" className="mt-1 flex justify-between text-[13px] text-muted">
          <span>Markdown is not supported</span>
          <span className={body.length > MAX ? 'text-danger' : ''}>{body.length} / {MAX}</span>
        </div>
        {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      </div>
      <div className="grid items-center gap-4 md:grid-cols-2">
        <div className="flex items-center gap-3">
          <Switch checked={spoilers} onChange={setSpoilers} label="Contains spoilers" />
          <span className="text-[15px]">Contains spoilers</span>
        </div>
        <select aria-label="Played on" value={platform} onChange={(e) => setPlatform(e.target.value)}
          className="min-h-[46px] rounded-btn border border-line-strong bg-surface-2 px-3.5 text-text focus:border-accent focus:outline-none">
          <option value="">Played on…</option>
          {game.platforms.map((p) => <option key={p} value={p}>Played on {p}</option>)}
        </select>
      </div>
      <label className="flex cursor-pointer items-center gap-3 text-[15px]">
        <input type="checkbox" className="size-[18px] accent-[#ff6b2c]" checked={share} onChange={(e) => setShare(e.target.checked)} />
        Share to my activity feed
      </label>
      <div className="flex items-center gap-3 border-t border-line pt-5">
        {mine.data && <button type="button" onClick={() => setConfirm(true)} className="font-semibold text-danger">Delete review</button>}
        <div className="ml-auto flex gap-3">
        <Button type="button" onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={post.isPending}>{post.isPending ? 'Posting…' : mine.data ? 'Update review' : 'Post review'}</Button>
        </div>
      </div>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Delete this review?" confirmLabel="Delete review" pending={del.isPending}
        body="This removes your review and its likes and comments. This cannot be undone." onConfirm={() => del.mutate()} />
    </form>
  );
}

export function GameHeader({ game }: { game: G }) {
  return (
    <div className="mb-5 flex items-center gap-4 border-b border-line pb-5">
      <CoverImage src={game.coverUrl} alt="" className="w-14" sizes="56px" />
      <div className="text-sm text-muted">
        {game.name}<br />{formatDate(game.releaseDate).slice(-4)} · {game.developers[0]}
      </div>
    </div>
  );
}

export function ReviewModal({ open, onClose, game, entry }: { open: boolean; onClose: () => void; game: G; entry: LibraryEntry | null }) {
  const mine = useMyReview(game.id, open);
  return (
    <Modal open={open} onClose={onClose} title="Write a review">
      <GameHeader game={game} />
      {open && entry && (mine.isLoading
        ? <div className="h-64 animate-pulse rounded-btn bg-surface-2" aria-busy />
        : <Form key={mine.data?.id ?? 'new'} game={game} entry={entry} onClose={onClose} />)}
    </Modal>
  );
}
