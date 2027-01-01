'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, Eye, Search, X } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { CoverImage } from '@/components/ui/CoverImage';
import { Modal } from '@/components/ui/Modal';
import { Switch } from '@/components/ui/Switch';
import { getApi } from '@/lib/api/client';
import type { Game, ListVisibility } from '@/lib/types';
import { useSession } from '@/features/auth/hooks';
import { useBrowseGames } from '@/features/games/hooks';
import { useInvalidateLists, useList } from './hooks';

type Item = { game: Pick<Game, 'id' | 'name' | 'releaseDate' | 'genres' | 'coverUrl'>; note: string };
const schema = z.object({ title: z.string().trim().min(1, 'Give your list a title').max(80, 'At most 80 characters'), description: z.string().max(300, 'At most 300 characters') });
const visibilities: { id: ListVisibility; label: string; hint: string }[] = [
  { id: 'public', label: 'Public', hint: 'Anyone, shows in search' }, { id: 'unlisted', label: 'Unlisted', hint: 'Only people with the link' }, { id: 'private', label: 'Private', hint: 'Only you' },
];
const box = 'rounded-card border border-line bg-surface-1 p-5 md:p-6';
const field = 'min-h-[46px] w-full rounded-btn border bg-surface-2 px-3.5 text-text placeholder:text-[#71717a] focus:border-accent focus:outline-none';

function Form({ listId, initial }: { listId?: string; initial?: { title: string; description: string; visibility: ListVisibility; isRanked: boolean; items: Item[] } }) {
  const router = useRouter();
  const inv = useInvalidateLists();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [visibility, setVisibility] = useState<ListVisibility>(initial?.visibility ?? 'public');
  const [isRanked, setRanked] = useState(initial?.isRanked ?? false);
  const [items, setItems] = useState<Item[]>(initial?.items ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  useEffect(() => { const t = setTimeout(() => setTerm(q.trim()), 250); return () => clearTimeout(t); }, [q]);

  const results = useBrowseGames({ q: term, sort: 'popular' });
  const found = term ? results.data?.pages[0]?.items.slice(0, 5) ?? [] : [];

  const save = useMutation({
    mutationFn: () => getApi().saveList({ id: listId, title: title.trim(), description, visibility, isRanked, items: items.map((i) => ({ gameId: i.game.id, note: i.note.trim() })) }),
    onSuccess: async (l) => { await inv(); router.push(`/lists/${l.id}`); },
  });
  const del = useMutation({
    mutationFn: () => getApi().deleteList(listId!),
    onSuccess: async () => { await inv(); router.push('/lists'); },
  });

  const move = (i: number, d: number) => setItems((a) => { const n = [...a]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = schema.safeParse({ title, description });
    if (!r.success) return setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])));
    setErrors({}); save.mutate();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <section className={box}>
        <h2 className="text-lg font-bold">Details</h2>
        <p className="mt-1 text-sm text-muted">Give your list a name and a short description.</p>
        <div className="mt-4 flex flex-col gap-2">
          <label htmlFor="ls-title" className="text-[13px] font-semibold text-muted">Title</label>
          <input id="ls-title" value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!errors.title} className={`${field} ${errors.title ? 'border-danger' : 'border-line-strong'}`} />
          {errors.title && <p role="alert" className="text-sm text-danger">{errors.title}</p>}
        </div>
        <div className="mt-4 flex items-center justify-between"><label htmlFor="ls-desc" className="text-[13px] font-semibold text-muted">Description</label><span className={`text-[13px] ${description.length > 300 ? 'text-danger' : 'text-muted'}`}>{description.length} / 300</span></div>
        <textarea id="ls-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={`${field} mt-2 resize-y py-3 ${errors.description ? 'border-danger' : 'border-line-strong'}`} />
        {errors.description && <p role="alert" className="mt-1 text-sm text-danger">{errors.description}</p>}
        <fieldset className="mt-4"><legend className="text-[13px] font-semibold text-muted">Who can see this list</legend>
          <div className="mt-2 grid gap-2 md:grid-cols-3">
            {visibilities.map((v) => (
              <label key={v.id} className={`cursor-pointer rounded-btn border p-3 ${visibility === v.id ? 'border-accent bg-accent-soft' : 'border-line-strong'}`}>
                <input type="radio" name="visibility" className="sr-only" checked={visibility === v.id} onChange={() => setVisibility(v.id)} />
                <span className="block font-semibold">{v.label}</span><span className="text-[13px] text-muted">{v.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section className={box}>
        <div className="flex items-start justify-between gap-3">
          <div><h2 className="text-lg font-bold">Games</h2><p className="mt-1 text-sm text-muted">{items.length} games · use the arrows to reorder</p></div>
          <label className="flex items-center gap-2 text-sm"><span>Ranked list</span><Switch checked={isRanked} onChange={setRanked} label="Ranked list" /></label>
        </div>
        <div className="relative mt-4">
          <Search size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" aria-label="Search games to add" placeholder="Search games to add…" value={q} onChange={(e) => setQ(e.target.value)} className={`${field} border-line-strong pl-11`} />
        </div>
        {term && (
          <ul className="mt-2 divide-y divide-line rounded-btn border border-line-strong bg-surface-2" aria-label="Search results">
            {found.map((g) => {
              const has = items.some((i) => i.game.id === g.id);
              return (
                <li key={g.id} className="flex items-center gap-3 p-2.5">
                  <CoverImage src={g.coverUrl} alt="" className="w-9 rounded-md" sizes="36px" />
                  <div className="min-w-0 flex-1"><div className="truncate font-semibold">{g.name}</div><div className="truncate text-[13px] text-muted">{[g.releaseDate?.slice(0, 4), g.developers[0]].filter(Boolean).join(' · ')}</div></div>
                  <Button type="button" variant="outline" className="min-h-10 px-3 text-sm" disabled={has} onClick={() => { setItems([...items, { game: g, note: '' }]); setQ(''); }} aria-label={`Add ${g.name}`}>{has ? 'Added' : '+ Add'}</Button>
                </li>
              );
            })}
            {!results.isLoading && found.length === 0 && <li className="p-4 text-center text-sm text-muted">No games found for “{term}”.</li>}
          </ul>
        )}
        <ol className="mt-4 flex flex-col gap-3">
          {items.map((it, i) => (
            <li key={it.game.id} className="flex items-start gap-3 rounded-btn border border-line p-3">
              <div className="flex flex-col">
                <button type="button" aria-label={`Move ${it.game.name} up`} disabled={i === 0} onClick={() => move(i, -1)} className="inline-flex size-9 items-center justify-center rounded-lg hover:bg-surface-2 disabled:opacity-30"><ArrowUp size={16} aria-hidden /></button>
                <button type="button" aria-label={`Move ${it.game.name} down`} disabled={i === items.length - 1} onClick={() => move(i, 1)} className="inline-flex size-9 items-center justify-center rounded-lg hover:bg-surface-2 disabled:opacity-30"><ArrowDown size={16} aria-hidden /></button>
              </div>
              <CoverImage src={it.game.coverUrl} alt="" className="w-12 shrink-0" sizes="48px" />
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{isRanked ? `${i + 1}. ` : ''}{it.game.name}</div>
                <div className="text-[13px] text-muted">{[it.game.releaseDate?.slice(0, 4), it.game.genres[0]].filter(Boolean).join(' · ')}</div>
                <input aria-label={`Note for ${it.game.name}`} placeholder="Add a note (optional)" maxLength={140} value={it.note} onChange={(e) => setItems(items.map((x, k) => (k === i ? { ...x, note: e.target.value } : x)))}
                  className={`${field} mt-2 min-h-10 border-line-strong text-sm`} />
              </div>
              <button type="button" aria-label={`Remove ${it.game.name}`} onClick={() => setItems(items.filter((_, k) => k !== i))} className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-text"><X size={16} aria-hidden /></button>
            </li>
          ))}
        </ol>
        {items.length === 0 && <p className="mt-4 rounded-btn border border-dashed border-line-strong p-6 text-center text-muted">Search above to add your first game.</p>}
      </section>

      <div className="sticky bottom-16 z-10 flex flex-wrap items-center gap-3 rounded-card border border-line-strong bg-surface-1/95 p-4 backdrop-blur md:bottom-4">
        {listId && <Button type="button" variant="danger" onClick={() => setConfirmDelete(true)}>Delete list</Button>}
        {save.isError && <span role="alert" className="text-sm text-danger">Could not save. Try again.</span>}
        <div className="ml-auto flex gap-3">
          <Button href={listId ? `/lists/${listId}` : '/lists'}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>{save.isPending ? 'Saving…' : listId ? 'Save changes' : 'Create list'}</Button>
        </div>
      </div>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete this list?">
        <p className="text-muted">“{title}” and its notes will be removed. This cannot be undone.</p>
        <div className="mt-5 flex justify-end gap-3">
          <Button type="button" onClick={() => setConfirmDelete(false)}>Cancel</Button>
          <Button type="button" variant="danger" disabled={del.isPending} onClick={() => del.mutate()}>{del.isPending ? 'Deleting…' : 'Delete list'}</Button>
        </div>
      </Modal>
    </form>
  );
}

export function ListEditor({ listId }: { listId?: string }) {
  const session = useSession();
  const existing = useList(listId ?? '');
  if (session.isLoading || (listId && existing.isLoading)) return <div className="h-96 animate-pulse rounded-card bg-surface-1" aria-busy />;
  if (!session.data) return <p className="rounded-card border border-line bg-surface-1 p-8 text-center">Log in to make lists. <a href="/login" className="text-accent underline">Log in</a></p>;
  if (listId && (!existing.data || existing.data.list.owner.id !== session.data.profile.id)) return <p className="rounded-card border border-line bg-surface-1 p-8 text-center">You can only edit your own lists.</p>;
  const d = existing.data;
  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">{listId ? 'Edit list' : 'New list'}</h1>
        {listId && <Button href={`/lists/${listId}`}><Eye size={16} aria-hidden />View list</Button>}
      </div>
      <Form key={listId ?? 'new'} listId={listId} initial={d ? { title: d.list.title, description: d.list.description, visibility: d.list.visibility, isRanked: d.list.isRanked, items: d.items.map((x) => ({ game: x.game, note: x.note })) } : undefined} />
    </>
  );
}
