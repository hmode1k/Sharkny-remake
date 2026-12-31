import { Container } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';
import { TrendingRow } from '@/features/games/TrendingRow';

export default function HomePage() {
  return (
    <Container className="flex flex-col gap-12 py-10">
      <section>
        <h1 className="max-w-2xl text-4xl leading-tight font-bold md:text-5xl">Track every game. Share what you think.</h1>
        <p className="mt-3 max-w-xl text-muted">Keep a library, rate games, write reviews and follow friends. The activity feed lands here soon.</p>
        <Button href="/games" variant="primary" className="mt-6">Browse games</Button>
      </section>
      <TrendingRow />
    </Container>
  );
}
