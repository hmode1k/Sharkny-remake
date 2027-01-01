'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Camera } from 'lucide-react';
import { getApi } from '@/lib/api/client';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Input } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/Avatar';
import { CoverImage } from '@/components/ui/CoverImage';
import { Logo } from '@/components/layout/Logo';
import { useSession } from './hooks';
import { usernameRule } from './strings';
import type { Profile } from '@/lib/types';

const platforms = ['PC', 'PS5', 'PS4', 'Switch', 'Xbox Series X|S', 'Android', 'iOS'];
const genreChips = ['Roguelike', 'RPG', 'Platformer', 'Shooter', 'Strategy', 'Co-op', 'Puzzle', 'Adventure'];
const MIN_GAMES = 3;

function Footer({ back, skip, next, nextLabel = 'Continue', disabled, pending }: { back?: () => void; skip?: () => void; next: () => void; nextLabel?: string; disabled?: boolean; pending?: boolean }) {
  return (
    <div className="mt-10 flex items-center justify-between border-t border-line pt-6">
      {back ? <Button variant="ghost" onClick={back}>Back</Button> : <span />}
      <div className="flex items-center gap-3">
        {skip && <Button variant="ghost" onClick={skip}>Skip for now</Button>}
        <Button variant="primary" onClick={next} disabled={disabled || pending} className="min-w-32">{pending ? 'Saving...' : nextLabel}</Button>
      </div>
    </div>
  );
}

function StepProfile({ me, onDone }: { me: Profile; onDone: () => void }) {
  const qc = useQueryClient();
  const file = useRef<HTMLInputElement>(null);
  const [v, setV] = useState({ displayName: me.displayName === me.username ? '' : me.displayName, username: me.username, bio: me.bio ?? '', platforms: me.platforms, avatarUrl: me.avatarUrl });
  const [err, setErr] = useState<Record<string, string>>({});
  const save = useMutation({
    mutationFn: async () => {
      const e: Record<string, string> = {};
      const name = v.displayName.trim();
      const u = v.username.trim().toLowerCase();
      if (!name) e.displayName = 'Add a display name';
      if (!usernameRule.test(u)) e.username = '3-20 characters: letters, numbers, underscore';
      else if (u !== me.username && !(await getApi().checkUsername(u)).available) e.username = 'That username is taken';
      if (Object.keys(e).length) { setErr(e); throw new Error('invalid'); }
      setErr({});
      await getApi().updateProfile({ displayName: name, username: u, bio: v.bio.trim(), platforms: v.platforms, avatarUrl: v.avatarUrl });
    },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['session'] }); onDone(); },
  });
  const pick = async (f?: File) => { if (f) { const url = await getApi().uploadImage('avatar', f); setV((x) => ({ ...x, avatarUrl: url })); } };
  const toggle = (p: string) => setV((x) => ({ ...x, platforms: x.platforms.includes(p) ? x.platforms.filter((y) => y !== p) : [...x.platforms, p] }));
  return (
    <>
      <h1 className="font-display text-[32px] font-bold">Set up your profile</h1>
      <p className="mt-2 text-muted">This is how people will see you on Sharkny.</p>
      <div className="mt-8 flex items-center gap-5">
        <Avatar name={v.displayName || v.username} src={v.avatarUrl} size={88} />
        <div>
          <Button onClick={() => file.current?.click()}><Camera size={16} aria-hidden />Upload photo</Button>
          <input ref={file} type="file" accept="image/*" hidden aria-label="Profile photo" onChange={(e) => pick(e.target.files?.[0])} />
          <p className="mt-2 text-xs text-muted">Optional. You can change it later.</p>
        </div>
      </div>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <Input label="Display name" value={v.displayName} onChange={(e) => setV({ ...v, displayName: e.target.value })} error={err.displayName} maxLength={40} />
        <Input label="Username" value={v.username} onChange={(e) => setV({ ...v, username: e.target.value })} error={err.username} hint="Your public @handle" />
      </div>
      <div className="mt-5">
        <label htmlFor="ob-bio" className="text-[13px] font-semibold text-muted">Bio <span className="font-normal">(optional)</span></label>
        <textarea id="ob-bio" value={v.bio} maxLength={160} rows={3} onChange={(e) => setV({ ...v, bio: e.target.value })} placeholder="What do you like to play?" className="mt-2 w-full rounded-btn border border-line-strong bg-surface-2 p-3.5 text-text placeholder:text-[#71717a] focus:border-accent focus:outline-none" />
        <p className="text-right text-xs text-muted">{v.bio.length}/160</p>
      </div>
      <fieldset className="mt-4">
        <legend className="text-[13px] font-semibold text-muted">Where do you play?</legend>
        <div className="mt-3 flex flex-wrap gap-2">{platforms.map((p) => <Chip key={p} selected={v.platforms.includes(p)} onClick={() => toggle(p)}>{p}</Chip>)}</div>
      </fieldset>
      <Footer next={() => save.mutate()} pending={save.isPending} />
    </>
  );
}

function StepGames({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const qc = useQueryClient();
  const [genres, setGenres] = useState<string[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const q = useQuery({ queryKey: ['onboarding-games', genres], queryFn: () => getApi().searchGames({ genres, sort: 'popular' }) });
  const save = useMutation({
    mutationFn: () => Promise.all(picked.map((id) => getApi().upsertLibraryEntry(id, { status: 'completed' }))),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['library'] }); onDone(); },
  });
  const toggle = (id: number) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const items = q.data?.items.slice(0, 10) ?? [];
  return (
    <>
      <h1 className="font-display text-[32px] font-bold">Pick games you have played</h1>
      <p className="mt-2 text-muted">Choose at least {MIN_GAMES}. This helps us suggest games and people.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        {genreChips.map((g) => <Chip key={g} selected={genres.includes(g)} onClick={() => setGenres((x) => (x.includes(g) ? x.filter((y) => y !== g) : [...x, g]))}>{g}</Chip>)}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-5" aria-busy={q.isLoading}>
        {q.isLoading && Array.from({ length: 10 }, (_, i) => <div key={i} className="aspect-[2/3] animate-pulse rounded-xl bg-surface-2" />)}
        {items.map((g) => {
          const on = picked.includes(g.id);
          return (
            <button key={g.id} type="button" aria-pressed={on} onClick={() => toggle(g.id)} className="group text-left">
              <div className="relative">
                <CoverImage src={g.coverUrl} alt="" sizes="200px" className={on ? 'border-2 border-accent' : 'group-hover:border-line-strong'} />
                {on && <span className="absolute right-2 top-2 inline-flex size-7 items-center justify-center rounded-full bg-accent text-accent-ink"><Check size={16} aria-hidden /></span>}
              </div>
              <span className="mt-2 block truncate text-sm font-medium">{g.name}</span>
            </button>
          );
        })}
        {!q.isLoading && items.length === 0 && <p className="col-span-full rounded-card border border-line bg-surface-1 p-8 text-center text-muted">No games match those genres. Try removing one.</p>}
      </div>
      <p className="mt-5 text-sm text-muted" aria-live="polite">{picked.length} selected · they go to your library as Completed. You can change the status later.</p>
      <Footer back={onBack} skip={onDone} next={() => save.mutate()} disabled={picked.length < MIN_GAMES} pending={save.isPending} />
    </>
  );
}

function StepFollow({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const qc = useQueryClient();
  const [on, setOn] = useState<string[]>([]);
  const people = useQuery({ queryKey: ['onboarding-people'], queryFn: () => getApi().suggestPeople(6) });
  const finish = useMutation({
    mutationFn: async () => { await Promise.all(on.map((id) => getApi().follow(id))); await getApi().updateProfile({ onboarded: true }); },
    onSuccess: async () => { await qc.invalidateQueries(); onDone(); },
  });
  const skip = useMutation({ mutationFn: () => getApi().updateProfile({ onboarded: true }), onSuccess: async () => { await qc.invalidateQueries(); onDone(); } });
  return (
    <>
      <h1 className="font-display text-[32px] font-bold">Follow some players</h1>
      <p className="mt-2 text-muted">Their reviews and activity will fill your home feed.</p>
      <ul className="mt-6 grid gap-3 md:grid-cols-2">
        {people.isLoading && Array.from({ length: 6 }, (_, i) => <li key={i} className="h-20 animate-pulse rounded-card bg-surface-2" />)}
        {people.data?.map((p) => {
          const f = on.includes(p.id);
          return (
            <li key={p.id} className="flex items-center gap-4 rounded-card border border-line bg-surface-1 p-4">
              <Avatar name={p.displayName} src={p.avatarUrl} size={52} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{p.displayName}</div>
                <div className="truncate text-sm text-muted">@{p.username}</div>
              </div>
              <Button variant={f ? 'secondary' : 'outline'} aria-pressed={f} aria-label={`${f ? 'Unfollow' : 'Follow'} ${p.displayName}`} className="min-h-10 px-4 text-sm" onClick={() => setOn((x) => (f ? x.filter((y) => y !== p.id) : [...x, p.id]))}>{f ? 'Following' : 'Follow'}</Button>
            </li>
          );
        })}
      </ul>
      <Footer back={onBack} skip={() => skip.mutate()} next={() => finish.mutate()} nextLabel="Finish" pending={finish.isPending || skip.isPending} />
    </>
  );
}

export function Onboarding() {
  const router = useRouter();
  const session = useSession();
  const [step, setStep] = useState(1);
  const me = session.data?.profile;
  const home = () => router.push('/');
  return (
    <div className="mx-auto min-h-dvh w-full max-w-[1100px] px-5 py-8 md:px-10">
      <header className="flex items-center justify-between"><Logo /><span className="text-sm text-muted">Step {step} of 3</span></header>
      <div className="mt-6 grid grid-cols-3 gap-3" role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step} aria-label="Onboarding progress">
        {[1, 2, 3].map((n) => <span key={n} className={`h-1 rounded-full ${n <= step ? 'bg-accent' : 'bg-surface-3'}`} />)}
      </div>
      <div className="mt-10">
        {session.isLoading ? <div className="h-64 animate-pulse rounded-card bg-surface-1" />
          : !me ? <p className="rounded-card border border-line bg-surface-1 p-8 text-center text-muted">Log in first. <a href="/login" className="text-accent underline">Log in</a></p>
          : step === 1 ? <StepProfile me={me} onDone={() => setStep(2)} />
          : step === 2 ? <StepGames onBack={() => setStep(1)} onDone={() => setStep(3)} />
          : <StepFollow onBack={() => setStep(2)} onDone={home} />}
      </div>
    </div>
  );
}
