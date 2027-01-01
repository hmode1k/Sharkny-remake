'use client';
import { Fragment, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, Star } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AdSlot } from '@/components/ads/AdSlot';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { CoverImage } from '@/components/ui/CoverImage';
import { Tabs } from '@/components/ui/Tabs';
import { getApi } from '@/lib/api/client';
import { formatCount } from '@/lib/utils';
import type { Game, Profile } from '@/lib/types';
import { useBrowseGames } from '@/features/games/hooks';
import { ListCard } from '@/features/lists/ListCard';
import { useListsSearch } from '@/features/lists/hooks';
import { FollowButton } from '@/features/profile/FollowButton';
import { searchHref, useDebounced, useRecentMutations, useSearchPeople } from './hooks';
import { RequestGameDialog } from '@/features/safety/RequestGameDialog';
import { Suggestions } from './Suggestions';

const tabs = ['top', 'games', 'people', 'lists'] as const;
type Tab = (typeof tabs)[number];

function GameRow({ g }: { g: Game }) {
  const qc = useQueryClient();
  const add = useMutation({ mutationFn: () => getApi().upsertLibraryEntry(g.id, { status: 'backlog' }), onSuccess: () => qc.invalidateQueries({ queryKey: ['browse-games'] }) });
  return (
    <li className="flex items-center gap-4 p-4">
      <Link href={`/games/${g.slug}`} className="w-14 shrink-0" aria-label={g.name}><CoverImage src={g.coverUrl} alt="" className="w-full" sizes="56px" /></Link>
      <div className="min-w-0 flex-1">
        <Link href={`/games/${g.slug}`} className="text-lg font-bold hover:text-accent">{g.name}</Link>
        <p className="truncate text-[13px] text-muted">{[g.releaseDate?.slice(0, 4), g.developers[0], g.genres[0]].filter(Boolean).join(' · ')}</p>
        <p className="hidden truncate text-[13px] text-muted sm:block">{g.platforms.slice(0, 4).join(', ')}</p>
      </div>
      <span className="flex items-center gap-1 font-bold"><Star size={14} className="fill-accent text-accent" aria-hidden />{g.ratingAvg.toFixed(1)}</span>
      {g.myEntry
        ? <span className="inline-flex min-h-10 items-center rounded-btn border border-line-strong px-3 text-sm font-semibold text-muted">In library</span>
        : <Button variant="outline" className="min-h-10 px-3 text-sm" disabled={add.isPending} onClick={() => add.mutate()} aria-label={`Add ${g.name} to library`}>+ Add</Button>}
    </li>
  );
}

function PersonRow({ p }: { p: Profile }) {
  return (
    <li className="flex items-center gap-3 p-4">
      <Link href={`/u/${p.username}`} aria-label={p.displayName}><Avatar name={p.displayName} src={p.avatarUrl} size={48} /></Link>
      <div className="min-w-0 flex-1">
        <Link href={`/u/${p.username}`} className="font-semibold hover:text-accent">@{p.username}</Link>
        <p className="truncate text-sm text-muted">{[p.bio, `${formatCount(p.followersCount)} followers`].filter(Boolean).join(' · ')}</p>
      </div>
      <FollowButton profile={p} size="sm" />
    </li>
  );
}

const Section = ({ title, count, href, children }: { title: string; count?: number; href: string; children: React.ReactNode }) => (
  <section className="rounded-card border border-line bg-surface-1">
    <div className="flex items-baseline justify-between px-5 pt-5"><h2 className="text-lg font-bold">{title} {count !== undefined && <span className="text-sm font-normal text-muted">{count}</span>}</h2><Link href={href} className="text-sm font-semibold text-accent">See all</Link></div>
    {children}
  </section>
);
const List = ({ children }: { children: React.ReactNode }) => <ul className="divide-y divide-line">{children}</ul>;

function Results({ q, tab }: { q: string; tab: Tab }) {
  const games = useBrowseGames({ q, sort: 'popular' });
  const people = useSearchPeople(q);
  const lists = useListsSearch(q);
  const g = games.data?.pages.flatMap((p) => p.items) ?? [];
  const pe = people.data?.pages.flatMap((p) => p.items) ?? [];
  const li = lists.data?.pages.flatMap((p) => p.items) ?? [];
  const gt = games.data?.pages[0]?.total, pt = people.data?.pages[0]?.total, lt = lists.data?.pages[0]?.total;
  const loading = games.isLoading || people.isLoading || lists.isLoading;
  const more = (x: { hasNextPage: boolean; isFetchingNextPage: boolean; fetchNextPage: () => unknown }) => x.hasNextPage && (
    <div className="p-4 text-center"><Button disabled={x.isFetchingNextPage} onClick={() => x.fetchNextPage()}>{x.isFetchingNextPage ? 'Loading…' : 'Load more'}</Button></div>
  );
  const none = !loading && !gt && !pt && !lt;

  return (
    <>
      <Tabs label="Result types" active={tab} className="mt-4"
        items={[
          { id: 'top', label: 'Top', href: searchHref(q) }, { id: 'games', label: 'Games', count: gt, href: searchHref(q, 'games') },
          { id: 'people', label: 'People', count: pt, href: searchHref(q, 'people') }, { id: 'lists', label: 'Lists', count: lt, href: searchHref(q, 'lists') },
        ]} />
      <div className="mt-6 flex flex-col gap-5" aria-busy={loading}>
        {loading && <div className="h-56 animate-pulse rounded-card bg-surface-1" />}
        {none && <div className="rounded-card border border-line bg-surface-1 p-10 text-center"><p className="font-semibold">No results for “{q}”</p><p className="mt-1 text-muted">Check the spelling or try a shorter search.</p></div>}
        {tab === 'top' && !loading && (
          <>
            {!!gt && <Section title="Games" count={gt} href={searchHref(q, 'games')}><List>{g.slice(0, 3).map((x) => <GameRow key={x.id} g={x} />)}</List></Section>}
            <AdSlot name="search-results" />
            {!!pt && <Section title="People" count={pt} href={searchHref(q, 'people')}><List>{pe.slice(0, 3).map((x) => <PersonRow key={x.id} p={x} />)}</List></Section>}
            {!!lt && (
              <Section title="Lists" count={lt} href={searchHref(q, 'lists')}>
                <ul className="grid gap-4 p-5 md:grid-cols-2">{li.slice(0, 2).map((l) => <li key={l.id}><ListCard list={l} showOwner /></li>)}</ul>
              </Section>
            )}
          </>
        )}
        {tab === 'games' && !loading && !!gt && <section className="rounded-card border border-line bg-surface-1"><List>{g.map((x, i) => <Fragment key={x.id}><GameRow g={x} />{i === 4 && g.length > 5 && <li className="p-4"><AdSlot name="search-results" /></li>}</Fragment>)}</List>{more(games)}</section>}
        {tab === 'people' && !loading && !!pt && <section className="rounded-card border border-line bg-surface-1"><List>{pe.map((x) => <PersonRow key={x.id} p={x} />)}</List>{more(people)}</section>}
        {tab === 'lists' && !loading && !!lt && <><ul className="grid gap-4 md:grid-cols-2">{li.map((l) => <li key={l.id}><ListCard list={l} showOwner /></li>)}</ul>{more(lists)}</>}
      </div>
    </>
  );
}

export function SearchView() {
  const router = useRouter();
  const params = useSearchParams();
  const q = (params.get('q') ?? '').trim();
  const tab = (tabs as readonly string[]).includes(params.get('tab') ?? '') ? (params.get('tab') as Tab) : 'top';
  const [text, setText] = useState(q);
  const [request, setRequest] = useState(false);
  const debounced = useDebounced(text.trim(), 300);
  const { add } = useRecentMutations();

  // Typing updates the address, so results are linkable and Back works.
  useEffect(() => {
    if (debounced !== q) router.replace(debounced ? searchHref(debounced, tab === 'top' ? undefined : tab) : '/search');
  }, [debounced, q, tab, router]);

  const submit = (e: React.FormEvent) => { e.preventDefault(); const t = text.trim(); if (t) { add.mutate(t); router.replace(searchHref(t)); } };
  const pick = (t: string) => { setText(t); add.mutate(t); router.replace(searchHref(t)); };

  return (
    <div className="mx-auto w-full max-w-page px-4 py-4 md:px-10 md:py-8">
      <form role="search" onSubmit={submit} className="flex items-center gap-3 md:max-w-xl">
        <div className="relative flex-1">
          <Search size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" aria-label="Search games, people and lists" placeholder="Search games, people, lists" value={text} autoFocus={!q} onChange={(e) => setText(e.target.value)}
            className="min-h-12 w-full rounded-btn border border-accent bg-surface-1 pr-4 pl-11 text-text placeholder:text-[#71717a] focus:outline-none" />
        </div>
        <button type="button" onClick={() => router.back()} className="min-h-11 font-bold text-accent md:hidden">Cancel</button>
      </form>
      {!q ? (
        <div className="mt-2 md:max-w-xl"><Suggestions onPick={pick} /></div>
      ) : (
        <div className="grid gap-8 md:grid-cols-[1fr_340px]">
          <div className="min-w-0">
            <h1 className="mt-6 text-2xl font-bold md:text-3xl">Results for “{q}”</h1>
            <Results q={q} tab={tab} />
          </div>
          <aside className="hidden flex-col gap-5 md:mt-6 md:flex" aria-label="Sponsored">
            <AdSlot name="search-sidebar" />
            <section className="rounded-card border border-line bg-surface-1 p-5"><h2 className="font-bold">Can’t find a game?</h2><p className="mt-1 text-sm text-muted">Tell us and we will try to add it to the database.</p><Button className="mt-4 w-full" onClick={() => setRequest(true)}>Request a game</Button></section>
          </aside>
        </div>
      )}
      <RequestGameDialog open={request} onClose={() => setRequest(false)} initialName={q} />
    </div>
  );
}
