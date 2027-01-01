'use client';
import { Fragment } from 'react';
import { Plus } from 'lucide-react';
import { AdSlot } from '@/components/ads/AdSlot';
import { Button } from '@/components/ui/Button';
import { ListCard } from '@/features/lists/ListCard';
import { useIsOwn, usePins, useUserLists } from './hooks';

export function ListsTab({ username }: { username: string }) {
  const own = useIsOwn(username);
  const lists = useUserLists(username);
  const pinnedId = usePins(username).data?.list?.id;
  const items = [...(lists.data ?? [])].sort((a, b) => Number(b.id === pinnedId) - Number(a.id === pinnedId) || b.updatedAt.localeCompare(a.updatedAt));
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">{lists.data ? `${items.length} ${items.length === 1 ? 'list' : 'lists'}` : 'Lists'}</h2>
        {own && <Button href="/lists/new" variant="primary"><Plus size={18} aria-hidden />New list</Button>}
      </div>
      <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy={lists.isLoading}>
        {lists.isLoading && Array.from({ length: 3 }, (_, i) => <li key={i} className="h-64 animate-pulse rounded-card bg-surface-1" />)}
        {items.map((l, i) => (
          <Fragment key={l.id}>
            <li>
              <ListCard list={l} pinned={l.id === pinnedId} />
            </li>
            {i === 4 && items.length > 5 && <li><AdSlot name="profile-lists" className="h-full" /></li>}
          </Fragment>
        ))}
      </ul>
      {!lists.isLoading && items.length === 0 && (
        <div className="rounded-card border border-line bg-surface-1 p-10 text-center">
          <p className="font-semibold">No lists yet</p>
          <p className="mt-1 text-muted">{own ? 'Make a list to share your favorites.' : 'Nothing here yet.'}</p>
        </div>
      )}
    </div>
  );
}
