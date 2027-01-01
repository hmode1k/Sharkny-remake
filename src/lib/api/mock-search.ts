// Mock search: games, people and lists, plus recent and trending searches.
import type { SharknyApi } from './index';
import type { Page } from '../types';
import { delay } from './mock-state';
import { games, people } from './mock-data';
import { store } from './mock-lists';
import { withViewer } from './mock-profiles';

const recent = ['hades', '@noor', 'co-op games'];
const trending = ['Hollow Knight: Silksong', 'Balatro', "Baldur's Gate 3", 'Elden Ring'];
const norm = (s: string) => s.trim().toLowerCase().replace(/^@/, '');

const findGames = (q: string) => games.filter((g) => g.name.toLowerCase().includes(norm(q))).sort((a, b) => b.ratingCount - a.ratingCount);
const findPeople = (q: string) => people.filter((p) => (p.username + ' ' + p.displayName).toLowerCase().includes(norm(q))).sort((a, b) => b.followersCount - a.followersCount);
const findLists = (q: string) => [...store.values()].map((s) => s.list).filter((l) => l.visibility === 'public' && (l.title + ' ' + l.owner.username).toLowerCase().includes(norm(q))).sort((a, b) => b.likeCount - a.likeCount);

function page<T>(all: T[], cursor: string | undefined, size: number): Page<T> & { total: number } {
  const start = Number(cursor ?? 0);
  return { items: all.slice(start, start + size), nextCursor: start + size < all.length ? String(start + size) : null, total: all.length };
}

export const searchApi: Partial<SharknyApi> = {
  async search(q) {
    await delay(150);
    return { games: findGames(q).slice(0, 3), people: findPeople(q).slice(0, 2).map(withViewer), lists: findLists(q).slice(0, 1) };
  },
  async searchPeople(q, cursor) {
    await delay();
    const r = page(findPeople(q), cursor, 8);
    return { ...r, items: r.items.map(withViewer) };
  },
  async searchLists(q, cursor) {
    await delay();
    return page(findLists(q), cursor, 9);
  },
  async getRecentSearches() { await delay(50); return [...recent]; },
  async getTrendingSearches() { await delay(50); return [...trending]; },
  async addRecentSearch(q) {
    const t = q.trim();
    if (!t) return;
    const i = recent.indexOf(t);
    if (i >= 0) recent.splice(i, 1);
    recent.unshift(t);
    recent.length = Math.min(recent.length, 6);
  },
  async removeRecentSearch(q) { const i = recent.indexOf(q); if (i >= 0) recent.splice(i, 1); },
};
