'use client';
import Link from 'next/link';
import { GameCard } from './GameCard';
import { useTrendingGames } from './hooks';

export function TrendingRow() {
  const { data, isLoading } = useTrendingGames();
  return (
    <section aria-label="Trending games">
      <div className="flex items-baseline justify-between">
        <h2 className="text-2xl font-bold">Trending now</h2>
        <Link href="/games" className="text-sm font-semibold text-accent hover:text-accent-light">Browse all games</Link>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {isLoading && Array.from({ length: 6 }, (_, i) => <li key={i} className="aspect-[2/3] animate-pulse rounded-xl bg-surface-1" />)}
        {data?.map((g) => <li key={g.id} className="min-w-0"><GameCard game={g} /></li>)}
      </ul>
    </section>
  );
}
