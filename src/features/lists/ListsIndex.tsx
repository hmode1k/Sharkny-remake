'use client';
import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useSession } from '@/features/auth/hooks';
import { ListCard } from './ListCard';
import { useListsSearch } from './hooks';

export function ListsIndex() {
  const [q, setQ] = useState('');
  const query = useListsSearch(q.trim());
  const session = useSession();
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Lists</h1>
        {session.data && <Button href="/lists/new" variant="primary"><Plus size={18} aria-hidden />New list</Button>}
      </div>
      <p className="mt-1 text-muted">Collections of games made by the community.</p>
      <div className="relative mt-5 md:max-w-xl">
        <Search size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" aria-hidden />
        <input type="search" aria-label="Search lists" placeholder="Search lists…" value={q} onChange={(e) => setQ(e.target.value)}
          className="min-h-12 w-full rounded-btn border border-line-strong bg-surface-1 pr-4 pl-11 text-text placeholder:text-[#71717a] focus:border-accent focus:outline-none" />
      </div>
      <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy={query.isLoading}>
        {query.isLoading && Array.from({ length: 3 }, (_, i) => <li key={i} className="h-64 animate-pulse rounded-card bg-surface-1" />)}
        {items.map((l) => <li key={l.id}><ListCard list={l} showOwner /></li>)}
      </ul>
      {!query.isLoading && items.length === 0 && <p className="mt-6 rounded-card border border-line bg-surface-1 p-10 text-center text-muted">No lists match “{q}”.</p>}
      {query.hasNextPage && <div className="mt-8 text-center"><Button disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>{query.isFetchingNextPage ? 'Loading…' : 'Load more'}</Button></div>}
    </div>
  );
}
