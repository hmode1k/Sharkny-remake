'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Camera, Lock, Pencil, Settings, Share2 } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ActionMenu } from '@/components/ui/ActionMenu';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { getApi } from '@/lib/api/client';
import { ReportDialog } from '@/features/safety/ReportDialog';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { Tabs } from '@/components/ui/Tabs';
import { formatCount } from '@/lib/utils';
import { FollowButton } from './FollowButton';
import { useIsOwn, useProfile } from './hooks';

export function ProfileHeader({ username, children }: { username: string; children: React.ReactNode }) {
  const { data: p, isLoading } = useProfile(username);
  const own = useIsOwn(username);
  const path = usePathname();
  const [copied, setCopied] = useState(false);
  const [dialog, setDialog] = useState<'block' | 'report' | null>(null);
  const qc = useQueryClient();
  const block = useMutation({ mutationFn: (id: string) => getApi().block(id), onSuccess: () => { setDialog(null); qc.invalidateQueries(); } });
  const base = `/u/${username}`;
  const active = ['library', 'reviews', 'lists', 'activity'].find((t) => path.startsWith(`${base}/${t}`)) ?? 'overview';

  if (isLoading) return <div className="h-[420px] animate-pulse bg-surface-1" aria-busy />;
  if (!p) {
    return (
      <div className="mx-auto max-w-page px-4 py-24 text-center md:px-10">
        <h1 className="text-3xl font-bold">Profile not found</h1>
        <p className="mt-2 text-muted">There is no one called @{username}.</p>
        <Button href="/games" className="mt-6">Browse games</Button>
      </div>
    );
  }

  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.origin + base); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked: nothing to do */ }
  };
  const locked = p.isPrivate && own === false && !p.viewer?.follows;

  return (
    <>
      <header>
        <div className="relative h-[120px] border-b border-line md:h-[200px]" style={{ background: p.bannerUrl ? `center / cover url(${p.bannerUrl})` : 'repeating-linear-gradient(135deg,#131315 0 14px,#17171a 14px 28px)' }}>
          {!p.bannerUrl && <span className="absolute inset-0 flex items-center justify-center text-[11px] font-semibold tracking-[0.1em] text-[#3f3f46]">BANNER IMAGE</span>}
          {own && <Button href="/settings/profile" className="absolute right-4 bottom-4 hidden min-h-10 bg-bg/80 backdrop-blur md:inline-flex md:right-10"><Camera size={16} aria-hidden />Edit banner</Button>}
        </div>
        <div className="relative mx-auto w-full max-w-page px-4 md:px-10">
          <div className="-mt-10 flex flex-wrap items-end gap-x-5 gap-y-3 md:-mt-14">
            <Avatar name={p.displayName} src={p.avatarUrl} size={112} className="border-4 border-bg text-5xl max-md:!size-20 max-md:!text-3xl" ring={!!own} />
            <div className="ml-auto flex items-center gap-2 pb-1 md:order-last">
              {own ? (
                <Button href="/settings/profile"><Pencil size={16} aria-hidden />Edit profile</Button>
              ) : (
                <FollowButton profile={p} />
              )}
              <Button aria-label="Copy profile link" onClick={share} className="px-3"><Share2 size={18} aria-hidden />{copied && <span className="text-sm">Copied</span>}</Button>
              {own ? <Button href="/settings" aria-label="Settings" className="px-3"><Settings size={18} aria-hidden /></Button>
                : <ActionMenu label={`More actions for @${p.username}`} items={[{ label: `Block @${p.username}`, danger: true, onSelect: () => setDialog('block') }, { label: 'Report profile', onSelect: () => setDialog('report') }]} />}
            </div>
            <div className="min-w-0 basis-full md:basis-0 md:flex-1 md:pb-2">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h1 className="text-3xl font-bold md:text-4xl">{p.displayName}</h1>
                <span className="text-muted">@{p.username}</span>
                {p.viewer?.followedBy && <Pill>Follows you</Pill>}
                {p.isPrivate && <Pill><Lock size={12} className="mr-1" aria-hidden />Private</Pill>}
              </div>
            </div>
          </div>
          {p.bio && <p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed text-[#d4d4d8]">{p.bio}</p>}
          {p.tags.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{p.tags.map((t) => <Pill key={t} className="px-3 py-1 text-[13px]">#{t}</Pill>)}</div>}
          <dl className="mt-6 flex justify-between gap-x-3 border-t border-line py-5 md:justify-start md:gap-x-8">
            {[
              ['Games', p.gamesCount, `${base}/library`], ['Reviews', p.reviewsCount, `${base}/reviews`], ['Lists', p.listsCount, `${base}/lists`],
              ['Followers', p.followersCount, `${base}/followers`], ['Following', p.followingCount, `${base}/following`],
            ].map(([label, n, href]) => (
              <Link key={label as string} href={href as string} className="group block">
                <dd className="font-display text-xl font-bold group-hover:text-accent md:text-2xl">{formatCount(n as number)}</dd>
                <dt className="text-[13px] text-muted">{label}</dt>
              </Link>
            ))}
          </dl>
          <Tabs label="Profile sections" active={active} className="-mx-1 px-1"
            items={[
              { id: 'overview', label: 'Overview', href: base }, { id: 'library', label: 'Library', href: `${base}/library` },
              { id: 'reviews', label: 'Reviews', href: `${base}/reviews` }, { id: 'lists', label: 'Lists', href: `${base}/lists` },
              { id: 'activity', label: 'Activity', href: `${base}/activity` },
            ]} />
        </div>
      </header>
      <ConfirmDialog open={dialog === 'block'} onClose={() => setDialog(null)} title={`Block @${p.username}?`} confirmLabel="Block" pending={block.isPending}
        body="They will not be able to follow you or see your profile. You will stop following each other." onConfirm={() => block.mutate(p.id)} />
      <ReportDialog open={dialog === 'report'} onClose={() => setDialog(null)} target={{ type: 'profile', id: p.id }} title="Report profile" />
      <div className="mx-auto w-full max-w-page px-4 py-8 md:px-10">
        {locked ? (
          <div className="rounded-card border border-line bg-surface-1 p-10 text-center">
            <Lock className="mx-auto text-muted" aria-hidden />
            <h2 className="mt-3 text-xl font-bold">This profile is private</h2>
            <p className="mt-1 text-muted">Follow @{p.username} to see their library, reviews and lists.</p>
          </div>
        ) : children}
      </div>
    </>
  );
}
