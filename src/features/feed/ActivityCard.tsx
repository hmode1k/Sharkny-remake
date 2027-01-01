'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Heart, MessageCircle, Plus, Star } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { CoverImage } from '@/components/ui/CoverImage';
import { StatusPill } from '@/components/ui/Pill';
import { getApi } from '@/lib/api/client';
import { formatCount, timeAgo } from '@/lib/utils';
import type { Activity } from '@/lib/types';
import { useActivityLike } from './hooks';

function Like({ a }: { a: Activity }) {
  const m = useActivityLike(a.id);
  const [liked, setLiked] = useState(a.likedByMe);
  const count = a.likeCount + (liked === a.likedByMe ? 0 : liked ? 1 : -1);
  return (
    <button type="button" aria-pressed={liked} aria-label={`Like, ${count} likes`} onClick={() => { const n = !liked; setLiked(n); m.mutate(n, { onError: () => setLiked(!n) }); }}
      className={`inline-flex min-h-10 items-center gap-1.5 text-sm ${liked ? 'text-accent' : 'text-muted hover:text-text'}`}>
      <Heart size={17} className={liked ? 'fill-accent' : ''} aria-hidden />{formatCount(count)}
    </button>
  );
}

function AddToLibrary({ gameId, name }: { gameId: number; name: string }) {
  const add = useMutation({ mutationFn: () => getApi().upsertLibraryEntry(gameId, { status: 'backlog' }) });
  if (add.isSuccess) return <span className="inline-flex min-h-10 items-center text-sm font-semibold text-status-completed">Added to library</span>;
  return <Button variant="outline" className="mt-3 min-h-10 px-3 text-sm" disabled={add.isPending} onClick={() => add.mutate()} aria-label={`Add ${name} to library`}><Plus size={16} aria-hidden />Add to library</Button>;
}

const verbs: Record<string, string> = { started: 'started playing', finished: 'finished', reviewed: 'reviewed', list_created: 'created the list' };

export function ActivityCard({ a }: { a: Activity }) {
  const subject = a.list ? { label: a.list.title, href: `/lists/${a.list.id}` } : a.game ? { label: a.game.name, href: `/games/${a.game.slug}` } : null;
  const rating = a.type === 'reviewed' ? a.review?.rating : a.payload.rating;
  return (
    <article className="rounded-card border border-line bg-surface-1 p-4 md:p-5">
      <header className="flex items-center gap-3">
        <Link href={`/u/${a.actor.username}`} aria-label={a.actor.displayName}><Avatar name={a.actor.displayName} src={a.actor.avatarUrl} size={40} /></Link>
        <div className="min-w-0 text-[15px]">
          <Link href={`/u/${a.actor.username}`} className="font-bold hover:text-accent">@{a.actor.username}</Link>{' '}
          <span className="text-muted">{verbs[a.type]}</span>{' '}
          {subject && <Link href={subject.href} className="font-bold hover:text-accent">{subject.label}</Link>}
          <div className="text-[13px] text-muted">{timeAgo(a.createdAt)}</div>
        </div>
      </header>

      {a.game && a.type !== 'list_created' && (
        <div className="mt-4 flex gap-4 rounded-xl border border-line bg-surface-2/60 p-3 md:p-4">
          <Link href={`/games/${a.game.slug}`} className="w-16 shrink-0 md:w-20" aria-label={a.game.name}><CoverImage src={a.game.coverUrl} alt="" className="w-full" sizes="80px" /></Link>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <Link href={`/games/${a.game.slug}`} className="text-lg font-bold hover:text-accent">{a.game.name}</Link>
              {rating != null && <span className="flex items-center gap-1 font-display font-bold"><Star size={15} className="fill-accent text-accent" aria-hidden />{rating / 2}</span>}
            </div>
            {a.type === 'started' && <p className="text-sm text-muted">{a.payload.platform ? `Playing on ${a.payload.platform}` : 'Just started'}</p>}
            {a.type === 'finished' && (
              <>
                <p className="text-sm text-muted">{[a.payload.platform, a.payload.hours != null ? `${a.payload.hours}h played` : null].filter(Boolean).join(' · ')}</p>
                <div className="mt-1.5"><StatusPill status="completed" /></div>
                <AddToLibrary gameId={a.game.id} name={a.game.name} />
              </>
            )}
            {a.type === 'reviewed' && a.review && (
              <>
                <div className="mt-1 flex flex-wrap items-center gap-2">{a.review.status && <StatusPill status={a.review.status} />}{a.review.hours != null && <span className="text-xs text-muted">{a.review.hours}h</span>}</div>
                <p className="mt-2 line-clamp-4 text-[15px] leading-relaxed text-[#d4d4d8]">{a.review.body}</p>
              </>
            )}
          </div>
        </div>
      )}
      {a.type === 'list_created' && a.list && (
        <Link href={`/lists/${a.list.id}`} className="mt-4 block rounded-xl border border-line bg-surface-2/60 p-3 hover:bg-surface-2 md:p-4">
          <div className="grid grid-cols-4 gap-1.5">{a.list.coverGames.map((g, k) => <CoverImage key={k} src={g.coverUrl} alt="" className="w-full rounded-md" sizes="80px" />)}</div>
          <div className="mt-3 font-bold">{a.list.title}</div>
          <div className="text-sm text-muted">{a.list.itemCount} games{a.list.description ? ` · ${a.list.description}` : ''}</div>
        </Link>
      )}

      <footer className="mt-2 flex items-center gap-5 border-t border-line pt-2">
        <Like a={a} />
        {subject && <Link href={subject.href} className="inline-flex min-h-10 items-center gap-1.5 text-sm text-muted hover:text-text" aria-label={`${a.commentCount} comments`}><MessageCircle size={17} aria-hidden />{formatCount(a.commentCount)}</Link>}
      </footer>
    </article>
  );
}
