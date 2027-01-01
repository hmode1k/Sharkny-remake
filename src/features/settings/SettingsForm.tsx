'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { Switch } from '@/components/ui/Switch';
import { getApi } from '@/lib/api/client';
import type { Audience, Profile } from '@/lib/types';
import { useSession } from '@/features/auth/hooks';

type NotifKey = 'follows' | 'likes_comments' | 'product_news';
type Notif = Record<NotifKey, { inApp: boolean; email: boolean }>;
const notifRows: { key: NotifKey; label: string }[] = [{ key: 'follows', label: 'New followers' }, { key: 'likes_comments', label: 'Likes and comments' }, { key: 'product_news', label: 'Product news' }];
const sections = [['account', 'Account'], ['privacy', 'Privacy'], ['notifications', 'Notifications'], ['linked', 'Linked accounts'], ['blocked', 'Blocked users'], ['delete', 'Delete account']] as const;
const box = 'rounded-card border border-line bg-surface-1 p-5 md:p-6';
const row = 'flex items-center justify-between gap-4 border-t border-line py-4 first:border-t-0';
const select = 'min-h-11 rounded-btn border border-line-strong bg-surface-2 px-3 text-sm font-medium text-text focus:border-accent focus:outline-none';
const field = 'min-h-[46px] w-full rounded-btn border bg-surface-2 px-3.5 text-text placeholder:text-[#71717a] focus:border-accent focus:outline-none';

function Row({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return <div className={row}><div className="min-w-0"><div className="font-semibold">{title}</div>{hint && <div className="text-[13px] text-muted">{hint}</div>}</div>{children}</div>;
}

function ChangeEmail({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const save = useMutation({ mutationFn: () => getApi().changeEmail(email.trim()), onSuccess: onClose });
  return (
    <Modal open={open} onClose={onClose} title="Change email">
      {open && (
        <form noValidate onSubmit={(e) => { e.preventDefault(); if (!z.string().email().safeParse(email.trim()).success) return setError('Enter a valid email address'); setError(''); save.mutate(); }}>
          <p className="-mt-2 mb-4 text-sm text-muted">We will send a confirmation link to the new address.</p>
          <label htmlFor="ce-email" className="text-[13px] font-semibold text-muted">New email</label>
          <input id="ce-email" type="email" autoFocus className={`${field} mt-2 ${error ? 'border-danger' : 'border-line-strong'}`} value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} />
          {error && <p role="alert" className="mt-1 text-sm text-danger">{error}</p>}
          <div className="mt-5 flex justify-end gap-3"><Button type="button" onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" disabled={save.isPending}>{save.isPending ? 'Sending…' : 'Send link'}</Button></div>
        </form>
      )}
    </Modal>
  );
}

function ChangePassword({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [pw, setPw] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState('');
  const save = useMutation({ mutationFn: () => getApi().changePassword(pw), onSuccess: onClose });
  return (
    <Modal open={open} onClose={onClose} title="Change password">
      {open && (
        <form noValidate onSubmit={(e) => { e.preventDefault(); if (pw.length < 8) return setError('Use at least 8 characters'); if (pw !== again) return setError('The passwords do not match'); setError(''); save.mutate(); }}>
          <label htmlFor="cp-new" className="text-[13px] font-semibold text-muted">New password</label>
          <input id="cp-new" type="password" autoComplete="new-password" autoFocus className={`${field} mt-2 border-line-strong`} value={pw} onChange={(e) => setPw(e.target.value)} />
          <label htmlFor="cp-again" className="mt-4 block text-[13px] font-semibold text-muted">Repeat new password</label>
          <input id="cp-again" type="password" autoComplete="new-password" className={`${field} mt-2 ${error ? 'border-danger' : 'border-line-strong'}`} value={again} onChange={(e) => setAgain(e.target.value)} aria-invalid={!!error} />
          {error && <p role="alert" className="mt-1 text-sm text-danger">{error}</p>}
          <div className="mt-5 flex justify-end gap-3"><Button type="button" onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Change password'}</Button></div>
        </form>
      )}
    </Modal>
  );
}

function Blocked() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['blocked'], queryFn: () => getApi().getBlockedUsers() });
  const unblock = useMutation({ mutationFn: (id: string) => getApi().unblock(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['blocked'] }); qc.invalidateQueries({ queryKey: ['profile'] }); } });
  return (
    <section id="blocked" className={`${box} scroll-mt-24`}>
      <h2 className="text-lg font-bold">Blocked users</h2>
      <p className="mt-1 text-sm text-muted">Blocked people cannot follow you or see your profile.</p>
      {isLoading && <div className="mt-4 h-16 animate-pulse rounded-btn bg-surface-2" />}
      {data?.length === 0 && <p className="mt-4 text-muted">You have not blocked anyone.</p>}
      <ul className="mt-2 divide-y divide-line">
        {data?.map((u) => (
          <li key={u.id} className="flex items-center gap-3 py-3">
            <Avatar name={u.displayName} src={u.avatarUrl} size={40} />
            <div className="min-w-0 flex-1"><div className="font-semibold">@{u.username}</div><div className="text-[13px] text-muted">{u.displayName}</div></div>
            <Button className="min-h-10 px-4 text-sm" disabled={unblock.isPending} onClick={() => unblock.mutate(u.id)} aria-label={`Unblock @${u.username}`}>Unblock</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Form({ profile }: { profile: Profile }) {
  const qc = useQueryClient();
  const router = useRouter();
  const saved = useQuery({ queryKey: ['notification-settings'], queryFn: () => getApi().getNotificationSettings() });
  const base = { isPrivate: profile.isPrivate, libraryAudience: profile.libraryAudience, showPlayingNow: profile.showPlayingNow };
  const [priv, setPriv] = useState(base);
  const [notif, setNotif] = useState<Notif | null>(null);
  const [dialog, setDialog] = useState<'email' | 'password' | 'discard' | 'delete' | null>(null);
  const [confirmName, setConfirmName] = useState('');
  const [done, setDone] = useState(false);

  const current = notif ?? saved.data ?? null;
  const dirty = JSON.stringify(priv) !== JSON.stringify(base) || (notif !== null && JSON.stringify(notif) !== JSON.stringify(saved.data));
  const toggle = (k: NotifKey, ch: 'inApp' | 'email', v: boolean) => { if (current) setNotif({ ...current, [k]: { ...current[k], [ch]: v } }); setDone(false); };
  const set = (patch: Partial<typeof priv>) => { setPriv({ ...priv, ...patch }); setDone(false); };

  const save = useMutation({
    mutationFn: async () => { const api = getApi(); await api.updateProfile(priv); if (notif) await api.setNotificationSettings(notif); },
    onSuccess: async () => { await qc.invalidateQueries(); setNotif(null); setDone(true); },
  });
  const logout = useMutation({ mutationFn: () => getApi().signOut(), onSuccess: async () => { await qc.invalidateQueries(); router.push('/login'); } });
  const del = useMutation({ mutationFn: () => getApi().deleteAccount(), onSuccess: () => router.push('/') });
  const reset = () => { setPriv(base); setNotif(null); setDialog(null); };

  return (
    <div className="grid gap-8 md:grid-cols-[220px_1fr]">
      <nav aria-label="Settings sections" className="hidden h-fit rounded-card border border-line bg-surface-1 p-2 md:sticky md:top-24 md:block">
        {sections.map(([id, label]) => (
          <a key={id} href={`#${id}`} className={`flex min-h-11 items-center rounded-lg px-3 font-medium hover:bg-surface-2 ${id === 'delete' ? 'text-danger' : ''}`}>{label}</a>
        ))}
      </nav>
      <div className="flex min-w-0 flex-col gap-5">
        <section id="account" className={`${box} scroll-mt-24`}>
          <h2 className="text-lg font-bold">Account</h2>
          <div className="mt-2">
            <Row title="Email" hint="yazan@email.com · verified"><Button className="min-h-10 px-4 text-sm" onClick={() => setDialog('email')}>Change</Button></Row>
            <Row title="Password" hint="Choose a new password"><Button className="min-h-10 px-4 text-sm" onClick={() => setDialog('password')}>Change</Button></Row>
            <Row title="Log out" hint="Sign out on this device"><Button className="min-h-10 px-4 text-sm" onClick={() => logout.mutate()}>Log out</Button></Row>
          </div>
        </section>

        <section id="privacy" className={`${box} scroll-mt-24`}>
          <h2 className="text-lg font-bold">Privacy</h2>
          <div className="mt-2">
            <Row title="Private profile" hint="Only approved followers can see your library, reviews and activity"><Switch checked={priv.isPrivate} onChange={(v) => set({ isPrivate: v })} label="Private profile" /></Row>
            <Row title="Show my library to" hint="Who can see the games you track">
              <select aria-label="Show my library to" className={select} value={priv.libraryAudience} onChange={(e) => set({ libraryAudience: e.target.value as Audience })}>
                <option value="everyone">Everyone</option><option value="followers">Followers</option><option value="me">Only me</option>
              </select>
            </Row>
            <Row title="Show when I am playing" hint="Shows a “Playing now” badge on your profile"><Switch checked={priv.showPlayingNow} onChange={(v) => set({ showPlayingNow: v })} label="Show when I am playing" /></Row>
          </div>
        </section>

        <section id="notifications" className={`${box} scroll-mt-24`}>
          <h2 className="text-lg font-bold">Notifications</h2>
          <p className="mt-1 text-sm text-muted">Choose what shows up in your notifications and what we email you.</p>
          <table className="mt-3 w-full">
            <thead><tr className="text-[13px] text-muted"><th className="sr-only text-left">Type</th><th className="w-20 py-2 text-center font-semibold">In app</th><th className="w-20 py-2 text-center font-semibold">Email</th></tr></thead>
            <tbody>
              {notifRows.map((r) => (
                <tr key={r.key} className="border-t border-line">
                  <th scope="row" className="py-3.5 text-left font-semibold">{r.label}</th>
                  {(['inApp', 'email'] as const).map((ch) => (
                    <td key={ch} className="text-center"><span className="inline-flex"><Switch checked={!!current?.[r.key][ch]} onChange={(v) => toggle(r.key, ch, v)} label={`${r.label}, ${ch === 'inApp' ? 'in app' : 'email'}`} /></span></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section id="linked" className={`${box} scroll-mt-24`}>
          <h2 className="text-lg font-bold">Linked accounts</h2>
          <p className="mt-1 text-sm text-muted">Steam, PlayStation, Xbox, Nintendo and Discord handles are managed on your profile.</p>
          <Button href="/settings/profile#linked" className="mt-4">Manage linked accounts</Button>
        </section>

        <Blocked />

        <section id="delete" className={`${box} scroll-mt-24 border-danger/40`}>
          <h2 className="text-lg font-bold text-danger">Delete account</h2>
          <p className="mt-1 text-sm text-muted">This permanently removes your profile, library, reviews and lists. It cannot be undone.</p>
          <Button variant="danger" className="mt-4" onClick={() => { setConfirmName(''); setDialog('delete'); }}>Delete my account</Button>
        </section>

        <div className="sticky bottom-16 z-10 flex items-center gap-3 rounded-card border border-line-strong bg-surface-1/95 p-4 backdrop-blur md:bottom-4">
          <span role="status" className="text-sm text-muted">{save.isError ? 'Could not save. Try again.' : done ? 'Saved' : dirty ? 'You have unsaved changes' : ''}</span>
          <div className="ml-auto flex gap-3">
            <Button onClick={() => (dirty ? setDialog('discard') : router.push(`/u/${profile.username}`))}>{dirty ? 'Cancel' : 'Back to profile'}</Button>
            <Button variant="primary" disabled={!dirty || save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'Saving…' : 'Save settings'}</Button>
          </div>
        </div>
      </div>

      <ChangeEmail open={dialog === 'email'} onClose={() => setDialog(null)} />
      <ChangePassword open={dialog === 'password'} onClose={() => setDialog(null)} />
      <ConfirmDialog open={dialog === 'discard'} onClose={() => setDialog(null)} title="Leave without saving?" confirmLabel="Discard changes" body="You have unsaved changes that will be lost." onConfirm={reset} />
      <ConfirmDialog open={dialog === 'delete'} onClose={() => setDialog(null)} title="Delete your account?" confirmLabel="Delete account" pending={del.isPending}
        body={<>Type <b className="text-text">{profile.username}</b> to confirm. Everything you made on Sharkny will be removed.</>} onConfirm={() => { if (confirmName === profile.username) del.mutate(); }}>
        <label htmlFor="del-name" className="sr-only">Type your username</label>
        <input id="del-name" autoComplete="off" value={confirmName} onChange={(e) => setConfirmName(e.target.value)} className={`${field} mt-4 border-line-strong`} placeholder={profile.username} />
        {confirmName !== '' && confirmName !== profile.username && <p className="mt-1 text-sm text-muted">Keep typing, it has to match exactly.</p>}
      </ConfirmDialog>
    </div>
  );
}

export function Settings() {
  const { data: session, isLoading } = useSession();
  if (isLoading) return <div className="h-96 animate-pulse rounded-card bg-surface-1" aria-busy />;
  if (!session) return <p className="rounded-card border border-line bg-surface-1 p-8 text-center">Log in to change your settings. <Link href="/login" className="text-accent underline">Log in</Link></p>;
  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">Settings</h1>
      <Form key={session.profile.id} profile={session.profile} />
    </>
  );
}
