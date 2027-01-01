'use client';
import { Fragment, useState } from 'react';
import Link from 'next/link';
import { Heart, Pencil, Share2, Star } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AdSlot } from '@/components/ads/AdSlot';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { CoverImage } from '@/components/ui/CoverImage';
import { getApi } from '@/lib/api/client';
import { timeAgo } from '@/lib/utils';
import { useSession } from '@/features/auth/hooks';
import { useUserLists } from '@/features/profile/hooks';
import { useAddComment, useComments, useList, useSimilarLists, useToggleLike } from './hooks';

function Comments({ id }: { id: string }) {
  const { data: session } = useSession();
  const comments = useComments('list', id);
  const add = useAddComment('list', id);
  const [body, setBody] = useState('');
  const items = comments.data?.items ?? [];
  return (
    <section aria-label="Comments" className="rounded-card border border-line bg-surface-1 p-5">
      <h2 className="text-lg font-bold">Comments <span className="text-sm font-normal text-muted">{items.length}</span></h2>
      {session ? (
        <form className="mt-4" onSubmit={(e) => { e.preventDefault(); const t = body.trim(); if (t) add.mutate(t, { onSuccess: () => setBody('') }); }}>
          <label htmlFor="cm-body" className="sr-only">Add a comment</label>
          <textarea id="cm-body" rows={2} maxLength={1000} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Add a comment…"
            className="w-full resize-y rounded-btn border border-line-strong bg-surface-2 p-3.5 text-text placeholder:text-[#71717a] focus:border-accent focus:outline-none" />
          <div className="mt-2 flex justify-end"><Button type="submit" variant="primary" disabled={add.isPending || !body.trim()}>Comment</Button></div>
        </form>
      ) : <p className="mt-3 text-muted"><Link href="/login" className="text-accent underline">Log in</Link> to comment.</p>}
      <ul className="mt-4 flex flex-col gap-4">
        {items.map((c) => (
          <li key={c.id} className="flex gap-3">
            <Avatar name={c.user.displayName} src={c.user.avatarUrl} size={36} />
            <div className="min-w-0"><p className="text-sm"><Link href={`/u/${c.user.username}`} className="font-semibold hover:text-accent">@{c.user.username}</Link> <span className="text-muted">· {timeAgo(c.createdAt)}</span></p>
              <p className="mt-0.5 break-words text-[15px] text-[#d4d4d8]">{c.body}</p></div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ListView({ id }: { id: string }) {
  const { data, isLoading } = useList(id);
  const { data: session } = useSession();
  const like = useToggleLike(id);
  const similar = useSimilarLists(id).data;
  const more = useUserLists(data?.list.owner.username ?? '').data?.filter((l) => l.id !== id).slice(0, 2);
  const qc = useQueryClient();
  const addToLibrary = useMutation({
    mutationFn: (gameId: number) => getApi().upsertLibraryEntry(gameId, { status: 'backlog' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['list', id] }),
  });
  const [all, setAll] = useState(false);
  const [copied, setCopied] = useState(false);

  if (isLoading) return <div className="h-96 animate-pulse rounded-card bg-surface-1" aria-busy />;
  if (!data) {
    return (
      <div className="py-20 text-center"><h1 className="text-3xl font-bold">List not found</h1><p className="mt-2 text-muted">It may have been deleted or made private.</p><Button href="/lists" className="mt-6">Browse lists</Button></div>
    );
  }
  const { list, items } = data;
  const own = session?.profile.id === list.owner.id;
  const shown = all ? items : items.slice(0, 5);
  const share = async () => { try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ } };

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_340px]">
      <div className="flex min-w-0 flex-col gap-6">
        <header className="flex flex-col gap-5 rounded-card border border-line bg-surface-1 p-5 md:flex-row md:p-6">
          <div className="grid w-32 shrink-0 grid-cols-2 gap-1.5 md:w-44">{list.coverGames.map((g, k) => <CoverImage key={k} src={g.coverUrl} alt="" className="w-full rounded-md" sizes="80px" />)}</div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold tracking-[0.08em] text-muted">{list.visibility === 'public' ? 'LIST' : list.visibility === 'unlisted' ? 'UNLISTED LIST' : 'PRIVATE LIST'}</p>
            <h1 className="mt-1 text-3xl font-bold md:text-4xl">{list.title}</h1>
            {list.description && <p className="mt-2 max-w-[60ch] text-[#d4d4d8]">{list.description}</p>}
            <p className="mt-3 text-sm text-muted">by <Link href={`/u/${list.owner.username}`} className="font-semibold text-accent">@{list.owner.username}</Link> · <b className="text-text">{list.itemCount}</b> games · <b className="text-text">{list.likeCount}</b> likes · Updated {timeAgo(list.updatedAt)}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {session && !own && <Button variant={list.likedByMe ? 'outline' : 'primary'} aria-pressed={list.likedByMe} disabled={like.isPending} onClick={() => like.mutate(!list.likedByMe)}><Heart size={16} className={list.likedByMe ? 'fill-accent' : ''} aria-hidden />{list.likedByMe ? 'Liked' : 'Like'}</Button>}
              <Button onClick={share}><Share2 size={16} aria-hidden />{copied ? 'Link copied' : 'Share'}</Button>
              {own && <Button href={`/lists/${list.id}/edit`}><Pencil size={16} aria-hidden />Edit list</Button>}
            </div>
          </div>
        </header>

        <section aria-label="Games" className="rounded-card border border-line bg-surface-1 p-5 md:p-6">
          <div className="flex items-baseline justify-between"><h2 className="text-xl font-bold">Games <span className="text-sm font-normal text-muted">{items.length}</span></h2><span className="text-sm text-muted">{list.isRanked ? 'Ranked list' : 'Unranked'} · List order</span></div>
          {items.length === 0 && <p className="mt-6 text-center text-muted">No games in this list yet.</p>}
          <ol className="mt-2 divide-y divide-line">
            {shown.map((it, i) => (
              <Fragment key={it.game.id}>
                <li className="flex items-center gap-4 py-4">
                  {list.isRanked && <span className="w-7 shrink-0 text-center font-display text-2xl font-bold text-accent">{it.position}</span>}
                  <Link href={`/games/${it.game.slug}`} className="w-14 shrink-0" aria-label={it.game.name}><CoverImage src={it.game.coverUrl} alt="" className="w-full" sizes="56px" /></Link>
                  <div className="min-w-0 flex-1">
                    <Link href={`/games/${it.game.slug}`} className="font-bold hover:text-accent">{it.game.name}</Link>
                    <p className="text-[13px] text-muted">{[it.game.releaseDate?.slice(0, 4), it.game.genres[0]].filter(Boolean).join(' · ')}</p>
                    {it.note && <p className="mt-1.5 border-l-2 border-line-strong pl-3 text-sm text-[#d4d4d8]">{it.note}</p>}
                  </div>
                  <span className="hidden items-center gap-1 text-sm font-bold sm:flex"><Star size={14} className="fill-accent text-accent" aria-hidden />{it.game.ratingAvg.toFixed(1)}</span>
                  {session && (it.inMyLibrary
                    ? <span className="inline-flex min-h-10 items-center rounded-btn border border-line-strong px-3 text-sm font-semibold text-muted">In library</span>
                    : <Button variant="outline" className="min-h-10 px-3 text-sm" disabled={addToLibrary.isPending} onClick={() => addToLibrary.mutate(it.game.id)} aria-label={`Add ${it.game.name} to library`}>+ Add</Button>)}
                </li>
                {i === 2 && items.length > 4 && <li className="py-4"><AdSlot name="list-games" /></li>}
              </Fragment>
            ))}
          </ol>
          {items.length > 5 && (
            <p className="mt-2 text-center text-sm text-muted">Showing {shown.length} of {items.length} · <button type="button" className="text-accent underline" onClick={() => setAll(!all)}>{all ? 'Show fewer' : 'Show all'}</button></p>
          )}
        </section>
        <Comments id={id} />
      </div>
      <aside className="flex flex-col gap-5" aria-label="More lists">
        <AdSlot name="list-sidebar" />
        {!!more?.length && <Side title={`More from @${list.owner.username}`}>{more.map((l) => <Mini key={l.id} l={l} sub={`${l.itemCount} games`} />)}</Side>}
        {!!similar?.length && <Side title="Similar lists">{similar.map((l) => <Mini key={l.id} l={l} sub={`by @${l.owner.username}`} />)}</Side>}
      </aside>
    </div>
  );
}

const Side = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="rounded-card border border-line bg-surface-1 p-5"><h2 className="font-bold">{title}</h2><ul className="mt-3 flex flex-col gap-3">{children}</ul></section>
);
const Mini = ({ l, sub }: { l: { id: string; title: string; coverGames: { coverUrl: string | null }[] }; sub: string }) => (
  <li><Link href={`/lists/${l.id}`} className="flex items-center gap-3 rounded-lg hover:bg-surface-2">
    <div className="grid w-14 shrink-0 grid-cols-2 gap-0.5">{l.coverGames.slice(0, 4).map((g, k) => <span key={k} aria-hidden className="block aspect-[2/3] rounded-sm bg-surface-3" style={g.coverUrl ? { background: `center / cover url(${g.coverUrl})` } : undefined} />)}</div>
    <div className="min-w-0"><div className="truncate font-semibold">{l.title}</div><div className="text-[13px] text-muted">{sub}</div></div>
  </Link></li>
);
