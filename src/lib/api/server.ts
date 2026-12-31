import { cacheLife } from 'next/cache';
import { getApi } from './client';

/** Server-side game lookup, cached (public data only, no per-user fields). */
export async function getGameCached(slug: string) {
  'use cache';
  cacheLife('minutes');
  const game = await getApi().getGame(slug);
  if (!game) return null;
  const { myEntry: _ignored, ...publicGame } = game;
  void _ignored;
  return publicGame;
}
