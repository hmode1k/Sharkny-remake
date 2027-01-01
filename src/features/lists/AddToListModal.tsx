'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Check, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useSession } from '@/features/auth/hooks';
import { useListsWithGame } from '@/features/games/hooks';
import { useUserLists } from '@/features/profile/hooks';
import { useAddGameToList } from './hooks';

function Body({ game, onClose }: { game: { id: number; name: string }; onClose: () => void }) {
  const username = useSession().data?.profile.username ?? '';
  const mine = useUserLists(username);
  const inLists = useListsWithGame(game.id).data;
  const add = useAddGameToList();
  const [added, setAdded] = useState<string[]>([]);
  const lists = mine.data ?? [];
  return (
    <>
      <p className="-mt-2 mb-4 text-sm text-muted">Choose a list for {game.name}.</p>
      <ul className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto" aria-busy={mine.isLoading}>
        {lists.map((l) => {
          const has = added.includes(l.id) || !!inLists?.some((x) => x.id === l.id);
          return (
            <li key={l.id} className="flex items-center gap-3 rounded-btn border border-line-strong p-3">
              <div className="min-w-0 flex-1"><div className="truncate font-semibold">{l.title}</div><div className="text-[13px] text-muted">{l.itemCount + (added.includes(l.id) ? 1 : 0)} games</div></div>
              {has
                ? <span className="inline-flex min-h-10 items-center gap-1.5 px-3 text-sm font-semibold text-status-completed"><Check size={16} aria-hidden />Added</span>
                : <Button variant="outline" className="min-h-10 px-3 text-sm" disabled={add.isPending} aria-label={`Add to ${l.title}`}
                    onClick={() => add.mutate({ listId: l.id, gameId: game.id }, { onSuccess: () => setAdded((a) => [...a, l.id]) })}>Add</Button>}
            </li>
          );
        })}
        {!mine.isLoading && lists.length === 0 && <li className="py-6 text-center text-muted">You have no lists yet.</li>}
      </ul>
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-5">
        <Link href="/lists/new" className="inline-flex min-h-11 items-center gap-2 font-semibold text-accent"><Plus size={16} aria-hidden />New list</Link>
        <Button variant="primary" onClick={onClose}>Done</Button>
      </div>
    </>
  );
}

export function AddToListModal({ open, onClose, game }: { open: boolean; onClose: () => void; game: { id: number; name: string } }) {
  return <Modal open={open} onClose={onClose} title="Add to list">{open && <Body game={game} onClose={onClose} />}</Modal>;
}
