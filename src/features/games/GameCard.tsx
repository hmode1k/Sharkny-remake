import Link from 'next/link';
import { Star } from 'lucide-react';
import { CoverImage } from '@/components/ui/CoverImage';
import type { Game } from '@/lib/types';

/** Cover card with rating badge, name and a short meta line. Links to the game page. */
export function GameCard({ game }: { game: Game }) {
  const meta = [game.genres[0], ...game.platforms.slice(0, 2)].filter(Boolean).join(' · ');
  return (
    <Link href={`/games/${game.slug}`} className="group block min-w-0">
      <div className="relative">
        <CoverImage src={game.coverUrl} alt="" sizes="260px" className="w-full transition-colors group-hover:border-line-strong" />
        <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-bg/80 px-2 py-0.5 text-xs font-bold backdrop-blur">
          <Star size={12} className="fill-accent text-accent" aria-hidden />{game.ratingAvg.toFixed(1)}
        </span>
      </div>
      <div className="mt-2 truncate font-semibold group-hover:text-accent">{game.name}</div>
      <div className="truncate text-[13px] text-muted">{meta}</div>
    </Link>
  );
}
