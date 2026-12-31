'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { StarRating } from '@/components/ui/StarRating';
import { StatusDot, statusMeta } from '@/components/ui/Pill';
import { cn } from '@/lib/utils';
import type { LibraryEntry, LibraryStatus } from '@/lib/types';
import { GameHeader } from './ReviewModal';
import { useLibraryMutations } from './hooks';
import type { ComponentProps } from 'react';

type G = ComponentProps<typeof GameHeader>['game'];
const statuses = Object.keys(statusMeta) as LibraryStatus[];
const field = 'min-h-[46px] w-full rounded-btn border border-line-strong bg-surface-2 px-3.5 text-text focus:border-accent focus:outline-none';

function Form({ game, entry, onClose }: { game: G; entry: LibraryEntry | null; onClose: () => void }) {
  const { save, remove } = useLibraryMutations(game.slug, game.id);
  const [status, setStatus] = useState<LibraryStatus>(entry?.status ?? 'playing');
  const [rating, setRating] = useState<number | null>(entry?.rating ?? null);
  const [platform, setPlatform] = useState(entry?.platform ?? '');
  const [hours, setHours] = useState(entry?.hours?.toString() ?? '');
  const [startedOn, setStartedOn] = useState(entry?.startedOn ?? '');
  const [finishedOn, setFinishedOn] = useState(entry?.finishedOn ?? '');
  const [share, setShare] = useState(entry?.shareToFeed ?? true);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (startedOn && finishedOn && finishedOn < startedOn) return setError('The finish date cannot be before the start date.');
    const h = hours === '' ? null : Number(hours);
    if (h !== null && (!Number.isFinite(h) || h < 0 || h > 99999)) return setError('Enter a valid number of hours.');
    await save.mutateAsync({ status, rating, platform: platform || null, hours: h === null ? null : Math.round(h), startedOn: startedOn || null, finishedOn: finishedOn || null, shareToFeed: share });
    onClose();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div>
        <span className="text-[13px] font-semibold text-muted">Status</span>
        <div role="group" aria-label="Status" className="mt-2 flex flex-wrap gap-2">
          {statuses.map((s) => (
            <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)}
              className={cn('inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium', status === s ? 'border-accent bg-accent-soft' : 'border-line-strong text-[#d4d4d8] hover:bg-surface-2')}>
              <StatusDot status={s} />{statusMeta[s].label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <span className="text-[13px] font-semibold text-muted">Your rating</span>
        <div className="mt-2 flex items-center gap-3">
          <StarRating value={rating} onChange={setRating} size={30} label="Your rating" />
          {rating ? <><span className="font-display font-bold">{rating / 2}</span><button type="button" onClick={() => setRating(null)} className="text-sm text-muted underline">Clear</button></> : null}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <label htmlFor="lm-platform" className="text-[13px] font-semibold text-muted">Platform</label>
          <select id="lm-platform" className={field} value={platform} onChange={(e) => setPlatform(e.target.value)}>
            <option value="">Select</option>{game.platforms.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="lm-hours" className="text-[13px] font-semibold text-muted">Hours played</label>
          <input id="lm-hours" type="number" min={0} max={99999} className={field} value={hours} onChange={(e) => setHours(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="lm-start" className="text-[13px] font-semibold text-muted">Started</label>
          <input id="lm-start" type="date" className={field} value={startedOn} onChange={(e) => { setStartedOn(e.target.value); setError(''); }} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="lm-end" className="text-[13px] font-semibold text-muted">Finished</label>
          <input id="lm-end" type="date" className={field} value={finishedOn} onChange={(e) => { setFinishedOn(e.target.value); setError(''); }} />
        </div>
      </div>
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" className="mt-0.5 size-[18px] accent-[#ff6b2c]" checked={share} onChange={(e) => setShare(e.target.checked)} />
        <span><span className="block text-[15px]">Share to my activity feed</span><span className="text-[13px] text-muted">Followers will see that you added this game</span></span>
      </label>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex items-center gap-3 border-t border-line pt-5">
        {entry && <button type="button" onClick={async () => { await remove.mutateAsync(); onClose(); }} className="font-semibold text-danger">Remove</button>}
        <div className="ml-auto flex gap-3">
          <Button type="button" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save to library'}</Button>
        </div>
      </div>
    </form>
  );
}

export function LibraryModal({ open, onClose, game, entry }: { open: boolean; onClose: () => void; game: G; entry: LibraryEntry | null }) {
  return (
    <Modal open={open} onClose={onClose} title={entry ? 'Edit library entry' : 'Add to library'}>
      <GameHeader game={game} />
      {open && <Form game={game} entry={entry} onClose={onClose} />}
    </Modal>
  );
}
