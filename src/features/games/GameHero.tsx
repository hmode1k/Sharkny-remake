import { Users, Star } from 'lucide-react';
import { CoverImage } from '@/components/ui/CoverImage';
import { Pill } from '@/components/ui/Pill';
import { formatCount } from '@/lib/utils';
import type { Game } from '@/lib/types';
import Link from 'next/link';

const dateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export const formatDate = (d: string | null) => (d ? dateFmt.format(new Date(d)) : 'TBA');

export function GameHero({ game, children }: { game: Game; children: React.ReactNode }) {
  const shown = game.platforms.slice(0, 3);
  const more = game.platforms.length - shown.length;
  return (
    <section className="border-b border-line" style={{ background: 'linear-gradient(180deg, rgba(255,107,44,.07), transparent 70%)' }}>
      <div className="mx-auto grid w-full max-w-page gap-6 px-4 py-6 md:grid-cols-[auto_1fr_380px] md:gap-8 md:px-10 md:py-10">
        <div className="grid grid-cols-[112px_1fr] gap-4 md:contents">
          <CoverImage src={game.coverUrl} alt={`${game.name} cover`} className="w-28 md:w-[220px]" sizes="220px" priority />
          <div className="min-w-0 md:py-1">
            <nav aria-label="Breadcrumb" className="text-sm text-muted">
              <Link href="/games" className="hover:text-text">Games</Link>
              {game.genres[0] && <> <span className="mx-1.5">/</span> <span className="text-accent">{game.genres[0]}</span></>}
            </nav>
            <h1 className="mt-2 text-[28px] leading-tight font-bold md:text-5xl">{game.name}</h1>
            <p className="mt-2 text-[15px] text-muted">
              {game.developers[0]} <span className="mx-1">·</span> {game.publishers[0]} <span className="mx-1">·</span> {formatDate(game.releaseDate)}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {shown.map((p) => <Pill key={p} className="px-3 py-1 text-[13px]">{p}</Pill>)}
              {more > 0 && <Pill className="px-3 py-1 text-[13px]">+{more}</Pill>}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
              <span className="flex items-center gap-2 font-display text-[32px] font-bold">
                <Star size={24} className="fill-accent text-accent" aria-hidden />
                {game.ratingAvg.toFixed(1)}
              </span>
              <span className="text-sm text-muted">{formatCount(game.ratingCount)} ratings</span>
              <span className="flex items-center gap-1.5 text-sm text-muted"><Users size={16} aria-hidden />{formatCount(game.playingCount)} playing now</span>
            </div>
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}
