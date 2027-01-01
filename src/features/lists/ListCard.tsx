import Link from 'next/link';
import { Heart, Pin } from 'lucide-react';
import { CoverImage } from '@/components/ui/CoverImage';
import { cn, formatCount, timeAgo } from '@/lib/utils';
import type { GameList } from '@/lib/types';

/** List tile with a 4-cover collage. `pinned` adds the orange border and PINNED label. */
export function ListCard({ list, pinned, showOwner }: { list: GameList; pinned?: boolean; showOwner?: boolean }) {
  return (
    <Link href={`/lists/${list.id}`} className={cn('block h-full rounded-card border bg-surface-1 p-4 hover:bg-surface-2/40', pinned ? 'border-accent' : 'border-line')}>
      {pinned && <div className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-[0.08em] text-accent"><Pin size={13} aria-hidden />PINNED</div>}
      <div className="grid grid-cols-4 gap-1.5">{list.coverGames.map((g, k) => <CoverImage key={k} src={g.coverUrl} alt="" className="w-full rounded-md" sizes="80px" />)}</div>
      <h3 className="mt-4 text-lg font-bold">{list.title}</h3>
      {showOwner && <p className="text-sm text-muted">by @{list.owner.username}</p>}
      {list.description && <p className="mt-1 line-clamp-2 text-sm text-muted">{list.description}</p>}
      <p className="mt-3 flex items-center gap-3 text-[13px] text-muted">
        <span>{list.itemCount} games</span><span className="inline-flex items-center gap-1"><Heart size={13} aria-hidden />{formatCount(list.likeCount)}</span><span>{timeAgo(list.updatedAt)}</span>
      </p>
    </Link>
  );
}
