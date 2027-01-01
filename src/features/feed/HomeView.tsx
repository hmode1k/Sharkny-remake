'use client';
import { Button } from '@/components/ui/Button';
import { useSession } from '@/features/auth/hooks';
import { TrendingRow } from '@/features/games/TrendingRow';
import { HomeFeed } from './HomeFeed';

/** Signed in: the activity feed. Signed out: a short intro and trending games. */
export function HomeView() {
  const { data: session, isLoading } = useSession();
  if (isLoading) return <div className="h-96 animate-pulse rounded-card bg-surface-1" aria-busy />;
  if (session) return <HomeFeed />;
  return (
    <div className="flex flex-col gap-12 py-2">
      <section>
        <h1 className="max-w-2xl text-4xl leading-tight font-bold md:text-5xl">Track every game. Share what you think.</h1>
        <p className="mt-3 max-w-xl text-muted">Keep a library, rate games, write reviews and follow friends.</p>
        <div className="mt-6 flex gap-3"><Button href="/signup" variant="primary">Sign up</Button><Button href="/games">Browse games</Button></div>
      </section>
      <TrendingRow />
    </div>
  );
}
