// Mock implementation of SharknyApi. FOUNDATION SKELETON: only a few methods exist.
// Any method not implemented yet throws a clear error so missing work is obvious.
// Build 2 in AGENTS.md ("Mock data and API") fills this in.
import type { SharknyApi } from './index';
import type { Game, LibraryEntry, Profile, Review } from '../types';
import { defaultDistribution, friendsByGame, games, initialLibrary, listsByGame, ratingDistribution, reviews, similarByGame, users } from './mock-data';

const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));

export const demoProfile: Profile = {
  id: 'u-demo',
  username: 'yazan',
  displayName: 'Yazan',
  bio: 'Roguelikes, co-op and late night ranked.',
  avatarUrl: null,
  bannerUrl: null,
  tags: ['Roguelike fan', 'Co-op'],
  platforms: ['PC', 'Switch'],
  isPrivate: false,
  libraryAudience: 'everyone',
  showPlayingNow: true,
  onboarded: true,
  followersCount: 312,
  followingCount: 148,
  gamesCount: 86,
  reviewsCount: 24,
  listsCount: 5,
};

const library = new Map<number, LibraryEntry>(initialLibrary.map((e) => [e.gameId, e]));
const likes = new Set<string>();
const byId = (id: number) => games.find((x) => x.id === id);

function createMockApi(impl: Partial<SharknyApi>): SharknyApi {
  return new Proxy(impl as SharknyApi, {
    get(target, prop: string) {
      const fn = (target as unknown as Record<string, unknown>)[prop];
      if (fn) return fn;
      return async () => {
        throw new Error(`mockApi.${prop} is not implemented yet`);
      };
    },
  });
}

export const mockApi = createMockApi({
  async getSession() {
    await delay();
    return { userId: demoProfile.id, profile: demoProfile };
  },
  async getUnreadCount() {
    await delay(100);
    return 3;
  },
  async getGame(slug) {
    await delay();
    const game = games.find((x) => x.slug === slug);
    return game ? { ...game, myEntry: library.get(game.id) ?? null } : null;
  },
  async getSimilarGames(gameId) {
    await delay();
    return (similarByGame[gameId] ?? [4, 5, 3]).map(byId).filter((x): x is Game => !!x);
  },
  async getFriendsWhoPlay(gameId) {
    await delay();
    return (friendsByGame[gameId] ?? []).map((f) => ({ user: users[f.userIdx], status: f.status, rating: f.rating }));
  },
  async getListsWithGame(gameId) {
    await delay();
    return listsByGame[gameId] ?? [];
  },
  async getRatingDistribution(gameId) {
    await delay(150);
    return ratingDistribution[gameId] ?? defaultDistribution;
  },
  async getGameReviews(gameId, { sort, cursor }) {
    await delay();
    let list = reviews.filter((r) => r.game.id === gameId).map((r) => ({ ...r, likedByMe: likes.has(r.id) }));
    if (sort === 'popular') list = [...list].sort((a, b) => b.likeCount - a.likeCount);
    if (sort === 'recent') list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (sort === 'friends') list = list.filter((r) => ['u1', 'u2', 'u3'].includes(r.user.id));
    const size = 4;
    const start = Number(cursor ?? 0);
    const items = list.slice(start, start + size);
    return { items, nextCursor: start + size < list.length ? String(start + size) : null };
  },
  async upsertLibraryEntry(gameId, input) {
    await delay(150);
    const gm = byId(gameId);
    if (!gm) throw new Error('Game not found');
    const prev = library.get(gameId);
    const next: LibraryEntry = {
      gameId, game: { id: gm.id, slug: gm.slug, name: gm.name, coverUrl: gm.coverUrl },
      rating: null, platform: null, hours: null, startedOn: null, finishedOn: null, shareToFeed: true,
      ...prev, ...input,
    };
    library.set(gameId, next);
    return next;
  },
  async removeLibraryEntry(gameId) {
    await delay(150);
    library.delete(gameId);
  },
  async setLike(target, liked) {
    await delay(100);
    if (liked) likes.add(target.id); else likes.delete(target.id);
  },
  async searchGames(f, cursor) {
    await delay();
    const q = f.q?.trim().toLowerCase();
    let list = games.filter((x) =>
      (!q || x.name.toLowerCase().includes(q)) &&
      (!f.platforms?.length || f.platforms.some((p) => x.platforms.some((xp) => xp.startsWith(p === 'PlayStation' ? 'PS' : p)))) &&
      (!f.genres?.length || f.genres.some((gn) => x.genres.includes(gn))) &&
      (!f.modes?.length || f.modes.some((m) => x.modes.includes(m))) &&
      (!f.minRating || x.ratingAvg >= f.minRating));
    const sort = f.sort ?? 'popular';
    list = [...list].sort((a, b) =>
      sort === 'rating' ? b.ratingAvg - a.ratingAvg
      : sort === 'newest' ? (b.releaseDate ?? '').localeCompare(a.releaseDate ?? '')
      : sort === 'name' ? a.name.localeCompare(b.name)
      : b.ratingCount - a.ratingCount);
    const size = 8, start = Number(cursor ?? 0);
    return { items: list.slice(start, start + size), nextCursor: start + size < list.length ? String(start + size) : null, total: list.length };
  },
  async getTrendingGames() {
    await delay();
    return [...games].sort((a, b) => b.playingCount - a.playingCount).slice(0, 6);
  },
  async saveReview(gameId, input) {
    await delay();
    const gm = byId(gameId);
    if (!gm) throw new Error('Game not found');
    const mine = library.get(gameId);
    const existing = reviews.find((r) => r.game.id === gameId && r.user.id === demoProfile.id);
    const review: Review = {
      id: existing?.id ?? `r-${Date.now()}`,
      user: { id: demoProfile.id, username: demoProfile.username, displayName: demoProfile.displayName, avatarUrl: null },
      game: { id: gm.id, slug: gm.slug, name: gm.name, coverUrl: gm.coverUrl },
      body: input.body, hasSpoilers: input.hasSpoilers, platform: input.platform ?? mine?.platform ?? null,
      rating: mine?.rating ?? null, status: mine?.status ?? null, hours: mine?.hours ?? null,
      likeCount: existing?.likeCount ?? 0, commentCount: existing?.commentCount ?? 0, likedByMe: false,
      createdAt: new Date().toISOString(),
    };
    if (existing) reviews[reviews.indexOf(existing)] = review; else reviews.unshift(review);
    return review;
  },
  async getMyReview(gameId) {
    await delay(100);
    return reviews.find((r) => r.game.id === gameId && r.user.id === demoProfile.id) ?? null;
  },
});
