'use client';
import { Search, User, X } from 'lucide-react';
import { useRecentSearches, useRecentMutations, useTrendingSearches } from './hooks';

const Head = ({ children }: { children: React.ReactNode }) => <div className="px-4 pt-4 pb-1 text-xs font-bold tracking-[0.08em] text-muted uppercase">{children}</div>;

/** Recent and trending searches. `optionId` gives each row an id for keyboard navigation. */
export function Suggestions({ onPick, active = -1, optionId }: { onPick: (q: string) => void; active?: number; optionId?: (i: number) => string }) {
  const recent = useRecentSearches().data ?? [];
  const trending = useTrendingSearches().data ?? [];
  const { remove } = useRecentMutations();
  const row = 'flex min-h-12 items-center gap-3 px-4 text-left';
  return (
    <div>
      {recent.length > 0 && <Head>Recent</Head>}
      <ul role="presentation">
        {recent.map((r, i) => (
          <li key={r} id={optionId?.(i)} role="option" aria-selected={active === i} className={`${row} hover:bg-surface-2 ${active === i ? 'bg-surface-2' : ''}`}>
            <button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => onPick(r)} className="flex min-h-12 flex-1 items-center gap-3 text-left">
              {r.startsWith('@') ? <User size={18} className="text-muted" aria-hidden /> : <Search size={18} className="text-muted" aria-hidden />}{r}
            </button>
            <button type="button" tabIndex={-1} aria-label={`Remove ${r} from recent searches`} onMouseDown={(e) => e.preventDefault()} onClick={() => remove.mutate(r)} className="inline-flex size-9 items-center justify-center rounded-lg text-muted hover:bg-surface-3"><X size={16} aria-hidden /></button>
          </li>
        ))}
      </ul>
      {trending.length > 0 && <Head>Trending searches</Head>}
      <ul role="presentation" className="pb-2">
        {trending.map((t, k) => {
          const i = recent.length + k;
          return (
            <li key={t} id={optionId?.(i)} role="option" aria-selected={active === i} className={`hover:bg-surface-2 ${active === i ? 'bg-surface-2' : ''}`}>
              <button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => onPick(t)} className={`${row} w-full`}><Search size={18} className="text-muted" aria-hidden />{t}</button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
