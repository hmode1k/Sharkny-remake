'use client';
import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutGrid, Search } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { CoverImage } from '@/components/ui/CoverImage';
import { formatCount } from '@/lib/utils';
import { searchHref, useDebounced, useRecentMutations, useRecentSearches, useSearchTop, useTrendingSearches } from './hooks';
import { Suggestions } from './Suggestions';

type Option = { id: string; href: string; save: string };

/** Desktop search box in the top bar with a live dropdown. Phones use the /search page instead. */
export function SearchBox() {
  const router = useRouter();
  const path = usePathname();
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState('');
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === path; // closes by itself when the page changes
  const setOpen = (v: boolean) => setOpenAt(v ? path : null);
  const [active, setActive] = useState(-1);
  const term = useDebounced(q.trim(), 200);
  const top = useSearchTop(term);
  const recent = useRecentSearches().data ?? [];
  const trending = useTrendingSearches().data ?? [];
  const { add } = useRecentMutations();

  useEffect(() => {
    const out = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpenAt(null); };
    document.addEventListener('mousedown', out);
    return () => document.removeEventListener('mousedown', out);
  }, []);

  const typing = q.trim().length > 0;
  const r = top.data;
  const options: Option[] = typing
    ? [
        ...(r?.games ?? []).map((g) => ({ id: `g${g.id}`, href: `/games/${g.slug}`, save: g.name })),
        ...(r?.people ?? []).map((p) => ({ id: `p${p.id}`, href: `/u/${p.username}`, save: `@${p.username}` })),
        ...(r?.lists ?? []).map((l) => ({ id: `l${l.id}`, href: `/lists/${l.id}`, save: l.title })),
      ]
    : [...recent, ...trending].map((t) => ({ id: `s${t}`, href: searchHref(t), save: t }));
  const seeAll = typing ? options.length : -1;

  const go = (href: string, save?: string) => { if (save) add.mutate(save); setOpen(false); router.push(href); };
  const submit = () => { const t = q.trim(); if (t) go(searchHref(t), t); };
  const onKey = (e: React.KeyboardEvent) => {
    const max = typing ? options.length : options.length - 1;
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => (a >= max ? 0 : a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a <= 0 ? max : a - 1)); }
    else if (e.key === 'Escape') { setOpen(false); setActive(-1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (active >= 0 && active < options.length) go(options[active].href, options[active].save);
      else submit();
    }
  };
  const optId = (i: number) => `${uid}-o${i}`;
  const rowCls = (i: number) => `flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-surface-2 ${active === i ? 'bg-surface-2' : ''}`;
  let n = 0;

  return (
    <div ref={box} className="relative ml-0 hidden w-full max-w-md flex-1 md:block">
      <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" aria-hidden />
      <input
        type="text" role="combobox" aria-label="Search games, people and lists" aria-expanded={open} aria-controls={`${uid}-list`} aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? optId(active) : undefined} autoComplete="off" placeholder="Search games, people, lists" value={q}
        onChange={(e) => { setQ(e.target.value); setActive(-1); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKey}
        className={`h-11 w-full rounded-btn border bg-surface-1 pr-3.5 pl-11 text-text placeholder:text-[#71717a] focus:outline-none ${open ? 'border-accent' : 'border-line-strong'}`}
      />
      {open && (
        <div id={`${uid}-list`} role="listbox" aria-label="Search suggestions" className="absolute top-[52px] left-0 z-40 w-[min(480px,90vw)] overflow-hidden rounded-card border border-line-strong bg-surface-1 shadow-2xl">
          {!typing && <Suggestions onPick={(t) => go(searchHref(t), t)} active={active} optionId={optId} />}
          {typing && top.isFetching && !r && <p className="p-4 text-sm text-muted">Searching…</p>}
          {typing && r && options.length === 0 && <p className="p-4 text-sm text-muted">No results for “{q.trim()}”.</p>}
          {typing && r && (
            <>
              {r.games.length > 0 && <Head>Games</Head>}
              {r.games.map((g) => { const i = n++; return (
                <Link key={g.id} id={optId(i)} role="option" aria-selected={active === i} href={`/games/${g.slug}`} onClick={() => add.mutate(g.name)} className={rowCls(i)}>
                  <CoverImage src={g.coverUrl} alt="" className="w-9 rounded-md" sizes="36px" />
                  <span className="min-w-0"><span className="block truncate font-semibold">{g.name}</span><span className="block truncate text-[13px] text-muted">{[g.releaseDate?.slice(0, 4), g.developers[0]].filter(Boolean).join(' · ')}</span></span>
                </Link>); })}
              {r.people.length > 0 && <Head>People</Head>}
              {r.people.map((p) => { const i = n++; return (
                <Link key={p.id} id={optId(i)} role="option" aria-selected={active === i} href={`/u/${p.username}`} onClick={() => add.mutate(`@${p.username}`)} className={rowCls(i)}>
                  <Avatar name={p.displayName} src={p.avatarUrl} size={36} />
                  <span className="min-w-0"><span className="block truncate font-semibold">@{p.username}</span><span className="block text-[13px] text-muted">{formatCount(p.followersCount)} followers</span></span>
                </Link>); })}
              {r.lists.length > 0 && <Head>Lists</Head>}
              {r.lists.map((l) => { const i = n++; return (
                <Link key={l.id} id={optId(i)} role="option" aria-selected={active === i} href={`/lists/${l.id}`} onClick={() => add.mutate(l.title)} className={rowCls(i)}>
                  <span className="inline-flex size-9 items-center justify-center rounded-md bg-surface-3 text-muted"><LayoutGrid size={18} aria-hidden /></span>
                  <span className="min-w-0"><span className="block truncate font-semibold">{l.title}</span><span className="block truncate text-[13px] text-muted">by @{l.owner.username} · {l.itemCount} games</span></span>
                </Link>); })}
              <div className="flex items-center justify-between border-t border-line px-4">
                <button type="button" id={optId(seeAll)} role="option" aria-selected={active === seeAll} onMouseDown={(e) => e.preventDefault()} onClick={submit} className="min-h-12 text-left font-semibold text-accent">See all results for “{q.trim()}”</button>
                <kbd className="text-xs text-muted">Enter ↵</kbd>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
const Head = ({ children }: { children: React.ReactNode }) => <div className="px-4 pt-3 pb-1 text-xs font-bold tracking-[0.08em] text-muted uppercase">{children}</div>;
