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

/** Server-side profile lookup, cached (public fields only). */
export async function getProfileCached(username: string) {
  'use cache';
  cacheLife('minutes');
  const p = await getApi().getProfile(username);
  return p ? { username: p.username, displayName: p.displayName, bio: p.bio } : null;
}

/** Server-side list lookup for metadata, cached. Unknown ids (for example lists made in this session) give null. */
export async function getListCached(id: string) {
  'use cache';
  cacheLife('minutes');
  const r = await getApi().getList(id);
  return r ? { title: r.list.title, description: r.list.description, owner: r.list.owner.username } : null;
}
