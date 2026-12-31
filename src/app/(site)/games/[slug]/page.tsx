import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Container } from '@/components/layout/PageShell';
import { Tabs } from '@/components/ui/Tabs';
import { getGameCached } from '@/lib/api/server';
import { games } from '@/lib/api/mock-data';
import { formatCount } from '@/lib/utils';
import { GameHero, formatDate } from '@/features/games/GameHero';
import { LibraryCard } from '@/features/games/LibraryCard';
import { ReviewList } from '@/features/games/ReviewList';
import { Sidebar } from '@/features/games/Sidebar';

type Props = { params: Promise<{ slug: string }> };

// Mock slugs only. With the real backend this becomes a Suspense boundary (see AGENTS.md).
export const generateStaticParams = () => games.map((g) => ({ slug: g.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const game = await getGameCached(slug);
  if (!game) return { title: 'Game not found' };
  return {
    title: game.name,
    description: game.summary ?? `${game.name} on Sharkny`,
    openGraph: { title: `${game.name} on Sharkny`, description: game.summary ?? undefined, images: game.coverUrl ? [game.coverUrl] : undefined },
  };
}

const Detail = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dt className="text-[13px] text-muted">{label}</dt>
    <dd className="mt-1 font-semibold">{value}</dd>
  </div>
);

export default async function GamePage({ params }: Props) {
  const { slug } = await params;
  const game = await getGameCached(slug);
  if (!game) notFound();

  return (
    <>
      <GameHero game={game}>
        <LibraryCard game={game} />
      </GameHero>
      <Container className="pb-12">
        <Tabs
          label="Game sections" active="overview" className="sticky top-16 z-10 bg-bg"
          items={[
            { id: 'overview', label: 'Overview', href: '#about' },
            { id: 'reviews', label: 'Reviews', count: undefined, href: '#reviews' },
            { id: 'screenshots', label: 'Screenshots', href: '#screenshots' },
          ]}
        />
        <div className="mt-8 grid gap-10 md:grid-cols-[1fr_340px]">
          <div className="flex min-w-0 flex-col gap-10">
            <section id="about" className="scroll-mt-32">
              <h2 className="text-2xl font-bold">About</h2>
              {game.summary && <p className="mt-4 max-w-[70ch] leading-relaxed text-[#d4d4d8]">{game.summary}</p>}
              <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 rounded-card border border-line bg-surface-1 p-5 md:grid-cols-3">
                <Detail label="Developer" value={game.developers.join(', ')} />
                <Detail label="Publisher" value={game.publishers.join(', ')} />
                <Detail label="Released" value={formatDate(game.releaseDate)} />
                <Detail label="Genres" value={game.genres.join(', ')} />
                <Detail label="Modes" value={game.modes.join(', ')} />
                <Detail label="Platforms" value={game.platforms.join(', ')} />
              </dl>
            </section>
            <section id="screenshots" className="scroll-mt-32">
              <h2 className="text-2xl font-bold">Screenshots</h2>
              <ul className="mt-4 flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none]">
                {game.screenshots.map((s, i) => (
                  <li key={i} className="w-[260px] shrink-0 md:w-[300px]">
                    <div className="relative aspect-video overflow-hidden rounded-xl border border-line" role="img" aria-label={`${game.name} screenshot ${i + 1}`}
                      style={{ background: 'repeating-linear-gradient(135deg,#1b1b1e 0 10px,#222226 10px 20px)' }}>
                      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-semibold tracking-[0.1em] text-[#52525b]">SCREENSHOT</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
            <section id="reviews" className="scroll-mt-32">
              <h2 className="mb-4 text-2xl font-bold">Reviews <span className="text-base font-normal text-muted">{formatCount(game.ratingCount)} ratings</span></h2>
              <ReviewList gameId={game.id} />
            </section>
          </div>
          <Sidebar gameId={game.id} />
        </div>
      </Container>
    </>
  );
}
