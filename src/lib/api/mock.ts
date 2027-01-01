// Mock implementation of SharknyApi. FOUNDATION SKELETON: only a few methods exist.
// Any method not implemented yet throws a clear error so missing work is obvious.
// Build 2 in AGENTS.md ("Mock data and API") fills this in.
import type { SharknyApi } from './index';
import type { Comment, Game, GameList, LibraryEntry, Review } from '../types';
import { delay, demoProfile, library, likes, byId } from './mock-state';
import { profileApi } from './mock-profiles';
import { comments, me, ownerOf, store } from './mock-lists';
import { defaultDistribution, friendsByGame, games, ratingDistribution, reviews, similarByGame, users } from './mock-data';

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

export { demoProfile };

export const mockApi = createMockApi({
  ...profileApi,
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
    return [...store.values()].filter((x) => x.items.some((i) => i.gameId === gameId) && x.list.visibility === 'public').map((x) => x.list).sort((a, b) => b.likeCount - a.likeCount).slice(0, 5);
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
  async getList(id) {
    await delay();
    const s = store.get(id);
    if (!s) return null;
    if (s.list.visibility === 'private' && s.list.owner.id !== demoProfile.id) return null;
    const items = s.items.flatMap((it, i) => {
      const game = byId(it.gameId);
      return game ? [{ game, position: i + 1, note: it.note, inMyLibrary: library.has(game.id) }] : [];
    });
    return { list: withLike(s.list), items };
  },
  async getSimilarLists(listId) {
    await delay();
    return [...store.values()].map((s) => s.list).filter((l) => l.id !== listId && l.visibility === 'public').sort((a, b) => b.likeCount - a.likeCount).slice(0, 2);
  },
  async saveList(input) {
    await delay(300);
    const existing = input.id ? store.get(input.id) : undefined;
    const id = input.id ?? `l-${Date.now()}`;
    const items = input.items.filter((x) => byId(x.gameId));
    const list: GameList = {
      ...(existing?.list ?? { owner: ownerOf(me), likeCount: 0, commentCount: 0, likedByMe: false }),
      id, title: input.title, description: input.description, visibility: input.visibility, isRanked: input.isRanked,
      itemCount: items.length, coverGames: items.slice(0, 4).map((x) => ({ id: x.gameId, coverUrl: null })), updatedAt: new Date().toISOString(),
    };
    store.set(id, { list, items });
    if (!existing) demoProfile.listsCount += 1;
    return list;
  },
  async deleteList(id) {
    await delay(200);
    if (store.delete(id)) demoProfile.listsCount -= 1;
  },
  async addGameToList(listId, gameId) {
    await delay(150);
    const s = store.get(listId);
    if (!s || s.items.some((x) => x.gameId === gameId)) return;
    s.items.push({ gameId, note: '' });
    s.list = { ...s.list, itemCount: s.items.length, coverGames: s.items.slice(0, 4).map((x) => ({ id: x.gameId, coverUrl: null })), updatedAt: new Date().toISOString() };
  },
  async searchLists(q, cursor) {
    await delay();
    const term = q.trim().toLowerCase();
    const all = [...store.values()].map((s) => s.list).filter((l) => l.visibility === 'public' && (!term || l.title.toLowerCase().includes(term))).sort((a, b) => b.likeCount - a.likeCount);
    const start = Number(cursor ?? 0);
    return { items: all.slice(start, start + 9), nextCursor: start + 9 < all.length ? String(start + 9) : null };
  },
  async getComments(target) {
    await delay(150);
    return { items: [...(comments.get(target.id) ?? [])], nextCursor: null };
  },
  async addComment(target, body, parentId) {
    await delay(150);
    const c: Comment = { id: `c-${Date.now()}`, user: ownerOf(me), targetType: target.type, targetId: target.id, parentId: parentId ?? null, body, createdAt: new Date().toISOString() };
    comments.set(target.id, [...(comments.get(target.id) ?? []), c]);
    return c;
  },
  async deleteComment(id) {
    await delay(100);
    comments.forEach((v, k) => comments.set(k, v.filter((c) => c.id !== id)));
  },
});

function withLike(l: GameList): GameList {
  const liked = likes.has(l.id);
  return { ...l, likedByMe: liked, likeCount: l.likeCount + (liked ? 1 : 0), commentCount: comments.get(l.id)?.length ?? 0 };
}
