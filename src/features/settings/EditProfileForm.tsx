'use client';
import { useEffect, useRef, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, Eye, Plus, X } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { CoverImage } from '@/components/ui/CoverImage';
import { Switch } from '@/components/ui/Switch';
import { getApi } from '@/lib/api/client';
import type { LinkedAccount, Profile, Provider } from '@/lib/types';
import { useSession } from '@/features/auth/hooks';
import { useLinkedAccounts, usePins, useProfile, useUserLibrary, useUserLists } from '@/features/profile/hooks';

const schema = z.object({
  displayName: z.string().trim().min(1, 'Enter a display name').max(40, 'At most 40 characters'),
  username: z.string().regex(/^[a-z0-9_]{3,20}$/, '3 to 20 characters: lowercase letters, numbers and underscores'),
  bio: z.string().max(160, 'At most 160 characters'),
});
const providers: { id: Provider; name: string }[] = [
  { id: 'steam', name: 'Steam' }, { id: 'playstation', name: 'PlayStation' }, { id: 'xbox', name: 'Xbox' }, { id: 'nintendo', name: 'Nintendo' }, { id: 'discord', name: 'Discord' },
];
const box = 'rounded-card border border-line bg-surface-1 p-5 md:p-6';
const field = 'min-h-[46px] w-full rounded-btn border bg-surface-2 px-3.5 text-text placeholder:text-[#71717a] focus:border-accent focus:outline-none';

function Section({ title, hint, id, children }: { title: string; hint?: string; id?: string; children: React.ReactNode }) {
  return <section id={id} className={box}><h2 className="text-lg font-bold">{title}</h2>{hint && <p className="mt-1 text-sm text-muted">{hint}</p>}<div className="mt-4">{children}</div></section>;
}

function Form({ profile }: { profile: Profile }) {
  const qc = useQueryClient();
  const pins = usePins(profile.username).data;
  const lists = useUserLists(profile.username).data ?? [];
  const linked = useLinkedAccounts(profile.username).data;
  const lib = useUserLibrary(profile.username, {});
  useEffect(() => { if (lib.hasNextPage && !lib.isFetchingNextPage) lib.fetchNextPage(); }, [lib]);
  const library = lib.data?.pages.flatMap((p) => p.items) ?? [];

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [tags, setTags] = useState(profile.tags);
  const [tagDraft, setTagDraft] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const [bannerUrl, setBannerUrl] = useState(profile.bannerUrl);
  const [pinIds, setPinIds] = useState<number[] | null>(null);
  const [pinList, setPinList] = useState<string | null | undefined>(undefined);
  const [accounts, setAccounts] = useState<Record<string, LinkedAccount> | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const avatarInput = useRef<HTMLInputElement>(null);
  const bannerInput = useRef<HTMLInputElement>(null);

  const ids = pinIds ?? pins?.games.map((g) => g.id) ?? [];
  const list = pinList === undefined ? pins?.list?.id ?? null : pinList;
  const acc = accounts ?? Object.fromEntries((linked ?? []).map((a) => [a.provider, a]));
  const gameName = (id: number) => library.find((e) => e.gameId === id)?.game?.name ?? pins?.games.find((g) => g.id === id)?.name ?? 'Game';

  const uniq = useQuery({
    queryKey: ['username-check', username], enabled: username !== profile.username && /^[a-z0-9_]{3,20}$/.test(username),
    queryFn: () => getApi().checkUsername(username), staleTime: 10_000,
  });
  const usernameNote = username === profile.username ? '' : !/^[a-z0-9_]{3,20}$/.test(username) ? '' : uniq.isFetching ? 'Checking…' : uniq.data?.available ? 'Available' : uniq.data ? 'Taken' : '';

  const upload = async (kind: 'avatar' | 'banner', file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) return setErrors((e) => ({ ...e, [kind]: 'Choose an image under 5 MB.' }));
    setErrors((e) => ({ ...e, [kind]: '' }));
    const url = await getApi().uploadImage(kind, file);
    if (kind === 'avatar') setAvatarUrl(url); else setBannerUrl(url);
  };
  const addTag = () => {
    const t = tagDraft.trim().replace(/^#/, '').toLowerCase();
    if (!t || tags.includes(t) || tags.length >= 6) return;
    setTags([...tags, t]); setTagDraft('');
  };
  const move = (i: number, d: number) => { const a = [...ids]; [a[i], a[i + d]] = [a[i + d], a[i]]; setPinIds(a); };

  const save = useMutation({
    mutationFn: async () => {
      const api = getApi();
      await api.updateProfile({ displayName: displayName.trim(), username, bio, tags, avatarUrl, bannerUrl });
      await api.setPins({ gameIds: ids, listId: list });
      for (const { id } of providers) {
        const a = acc[id];
        if (a?.handle.trim()) await api.setLinkedAccount({ ...a, handle: a.handle.trim() });
        else if ((linked ?? []).some((x) => x.provider === id)) await api.removeLinkedAccount(id);
      }
    },
    onSuccess: () => { qc.invalidateQueries(); setSaved(true); },
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setSaved(false);
    const r = schema.safeParse({ displayName, username, bio });
    if (!r.success) return setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])));
    if (usernameNote === 'Taken') return setErrors({ username: 'That username is taken' });
    setErrors({}); save.mutate();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <Section title="Banner and avatar" hint="Banner is 1500 × 400 recommended. Avatar is cropped to a circle.">
        <div className="relative h-36 overflow-hidden rounded-xl border border-line md:h-44" style={{ background: bannerUrl ? `center / cover url(${bannerUrl})` : 'repeating-linear-gradient(135deg,#1b1b1e 0 14px,#202024 14px 28px)' }}>
          <Button type="button" className="absolute right-3 bottom-3 min-h-10 bg-bg/80" onClick={() => bannerInput.current?.click()}><Camera size={16} aria-hidden />Change banner</Button>
          <div className="absolute bottom-3 left-4">
            <Avatar name={displayName || '?'} src={avatarUrl} size={72} className="border-4 border-surface-1" />
            <button type="button" aria-label="Change avatar" onClick={() => avatarInput.current?.click()} className="absolute -right-1 -bottom-1 inline-flex size-8 items-center justify-center rounded-full border border-line-strong bg-surface-2"><Camera size={14} aria-hidden /></button>
          </div>
        </div>
        <input ref={bannerInput} type="file" accept="image/*" hidden onChange={(e) => upload('banner', e.target.files?.[0])} />
        <input ref={avatarInput} type="file" accept="image/*" hidden onChange={(e) => upload('avatar', e.target.files?.[0])} />
        {(errors.avatar || errors.banner) && <p role="alert" className="mt-2 text-sm text-danger">{errors.avatar || errors.banner}</p>}
      </Section>

      <Section title="Basics" hint="What people see at the top of your profile.">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="ep-name" className="text-[13px] font-semibold text-muted">Display name</label>
            <input id="ep-name" className={`${field} ${errors.displayName ? 'border-danger' : 'border-line-strong'}`} value={displayName} maxLength={60} onChange={(e) => setDisplayName(e.target.value)} aria-invalid={!!errors.displayName} />
            {errors.displayName && <p role="alert" className="text-sm text-danger">{errors.displayName}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="ep-user" className="text-[13px] font-semibold text-muted">Username</label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted">@</span>
              <input id="ep-user" className={`${field} pr-24 pl-8 ${errors.username || usernameNote === 'Taken' ? 'border-danger' : 'border-line-strong'}`} value={username} maxLength={20} autoCapitalize="none"
                onChange={(e) => setUsername(e.target.value.toLowerCase())} aria-invalid={!!errors.username} aria-describedby="ep-user-note" />
              <span id="ep-user-note" className={`absolute top-1/2 right-3.5 -translate-y-1/2 text-sm ${usernameNote === 'Available' ? 'text-status-completed' : usernameNote === 'Taken' ? 'text-danger' : 'text-muted'}`}>{usernameNote}</span>
            </div>
            {errors.username && <p role="alert" className="text-sm text-danger">{errors.username}</p>}
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between"><label htmlFor="ep-bio" className="text-[13px] font-semibold text-muted">Bio</label><span className={`text-[13px] ${bio.length > 160 ? 'text-danger' : 'text-muted'}`}>{bio.length} / 160</span></div>
        <textarea id="ep-bio" rows={3} className={`${field} mt-2 resize-y py-3 ${errors.bio ? 'border-danger' : 'border-line-strong'}`} value={bio} onChange={(e) => setBio(e.target.value)} aria-invalid={!!errors.bio} />
        {errors.bio && <p role="alert" className="mt-1 text-sm text-danger">{errors.bio}</p>}
      </Section>

      <Section title="Tags" hint="Up to 6 short tags that describe how you play.">
        <div className="flex flex-wrap items-center gap-2">
          {tags.map((t) => (
            <span key={t} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line-strong bg-surface-2 pr-2 pl-4 text-sm">#{t}
              <button type="button" aria-label={`Remove tag ${t}`} onClick={() => setTags(tags.filter((x) => x !== t))} className="inline-flex size-7 items-center justify-center rounded-full hover:bg-surface-3"><X size={14} aria-hidden /></button>
            </span>
          ))}
          {tags.length < 6 && (
            <span className="inline-flex items-center gap-1">
              <input aria-label="New tag" placeholder="Add tag" maxLength={24} value={tagDraft} onChange={(e) => setTagDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }} className="min-h-10 w-32 rounded-full border border-dashed border-line-strong bg-transparent px-4 text-sm focus:border-accent focus:outline-none" />
              <Button type="button" aria-label="Add tag" onClick={addTag} className="min-h-10 px-3"><Plus size={16} aria-hidden /></Button>
            </span>
          )}
        </div>
      </Section>

      <Section title="Pinned games" hint={`${ids.length} of 4 · use the arrows to reorder`}>
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {ids.map((id, i) => (
            <li key={id} className="min-w-0">
              <div className="relative"><CoverImage alt="" className="w-full" sizes="160px" />
                <button type="button" aria-label={`Unpin ${gameName(id)}`} onClick={() => setPinIds(ids.filter((x) => x !== id))} className="absolute top-2 right-2 inline-flex size-8 items-center justify-center rounded-lg bg-bg/80"><X size={15} aria-hidden /></button>
              </div>
              <div className="mt-2 flex items-center gap-1">
                <button type="button" aria-label="Move left" disabled={i === 0} onClick={() => move(i, -1)} className="inline-flex size-9 items-center justify-center rounded-lg hover:bg-surface-2 disabled:opacity-30"><ChevronLeft size={16} aria-hidden /></button>
                <span className="min-w-0 flex-1 truncate text-center text-sm font-semibold">{gameName(id)}</span>
                <button type="button" aria-label="Move right" disabled={i === ids.length - 1} onClick={() => move(i, 1)} className="inline-flex size-9 items-center justify-center rounded-lg hover:bg-surface-2 disabled:opacity-30"><ChevronRight size={16} aria-hidden /></button>
              </div>
            </li>
          ))}
          {ids.length < 4 && (
            <li className="flex aspect-[2/3] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong p-3 text-muted">
              <Plus aria-hidden />
              <label className="sr-only" htmlFor="pin-add">Add a game from your library</label>
              <select id="pin-add" value="" onChange={(e) => e.target.value && setPinIds([...ids, Number(e.target.value)])} className="w-full rounded-btn border border-line-strong bg-surface-2 p-2 text-sm text-text">
                <option value="">Add game</option>
                {library.filter((e) => !ids.includes(e.gameId)).map((e) => <option key={e.gameId} value={e.gameId}>{e.game?.name}</option>)}
              </select>
            </li>
          )}
        </ul>
      </Section>

      <Section title="Pinned collection" hint="Feature one of your lists on your profile.">
        <div role="radiogroup" aria-label="Pinned collection" className="flex flex-col gap-2">
          {[{ id: null as string | null, title: 'None', itemCount: 0 }, ...lists].map((l) => (
            <label key={l.id ?? 'none'} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-btn border px-4 ${list === l.id ? 'border-accent bg-accent-soft' : 'border-line-strong'}`}>
              <input type="radio" name="pin-list" className="accent-[#ff6b2c]" checked={list === l.id} onChange={() => setPinList(l.id)} />
              <span className="flex-1 font-semibold">{l.title}</span>{l.itemCount > 0 && <span className="text-sm text-muted">{l.itemCount} games</span>}
            </label>
          ))}
        </div>
      </Section>

      <Section id="linked" title="Linked accounts" hint="Add your handles so friends can find you. Choose who sees each one.">
        <ul className="flex flex-col gap-3">
          {providers.map(({ id, name }) => {
            const a = acc[id] ?? { provider: id, handle: '', showOnProfile: true };
            const set = (patch: Partial<LinkedAccount>) => setAccounts({ ...acc, [id]: { ...a, ...patch } });
            return (
              <li key={id} className="grid items-center gap-3 md:grid-cols-[120px_1fr_auto]">
                <label htmlFor={`la-${id}`} className="font-semibold">{name}</label>
                <input id={`la-${id}`} className={`${field} border-line-strong`} placeholder="Handle" maxLength={40} value={a.handle} onChange={(e) => set({ handle: e.target.value })} />
                <div className="flex items-center gap-2 text-sm text-muted"><Switch checked={a.showOnProfile} onChange={(v) => set({ showOnProfile: v })} label={`Show ${name} on profile`} /><span>Show on profile</span></div>
              </li>
            );
          })}
        </ul>
      </Section>

      <div className="sticky bottom-16 z-10 flex items-center gap-3 rounded-card border border-line-strong bg-surface-1/95 p-4 backdrop-blur md:bottom-4">
        <span role="status" className="text-sm text-muted">{save.isError ? 'Could not save. Try again.' : saved ? 'Saved' : ''}</span>
        <div className="ml-auto flex gap-3">
          <Button href={`/u/${profile.username}`}>{saved ? 'Back to profile' : 'Cancel'}</Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save changes'}</Button>
        </div>
      </div>
    </form>
  );
}

export function EditProfile() {
  const session = useSession();
  const username = session.data?.profile.username ?? '';
  const { data: profile } = useProfile(username);
  if (session.isLoading) return <div className="h-96 animate-pulse rounded-card bg-surface-1" aria-busy />;
  if (!session.data) return <p className="rounded-card border border-line bg-surface-1 p-8 text-center">Log in to edit your profile. <a href="/login" className="text-accent underline">Log in</a></p>;
  if (!profile) return <div className="h-96 animate-pulse rounded-card bg-surface-1" aria-busy />;
  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Edit profile</h1>
        <Button href={`/u/${profile.username}`}><Eye size={16} aria-hidden />View profile</Button>
      </div>
      <Form profile={profile} />
    </>
  );
}
