// Mock API methods for profiles, follows, library views, user reviews/lists/activity.
import type { SharknyApi } from './index';
import type { Activity, Game, GameList, LibraryEntry, LibraryStatus, LinkedAccount, Page, Profile } from '../types';
import { delay, demoProfile, library } from './mock-state';
import { demoUser, games, listsByUser, people, pinsByUser, reviews, users } from './mock-data';

const myFollows = new Set(['u1', 'u2', 'u3', 'u6']);
const followsMe = new Set(['u1', 'u3', 'u4', 'u7', 'u8', 'u9', 'u10', 'u11', 'u12']);
const blocked = new Set<string>();
const linked: LinkedAccount[] = [
  { provider: 'steam', handle: 'yazan_plays', showOnProfile: true },
  { provider: 'discord', handle: 'yazan#0420', showOnProfile: false },
];
const miraLinked: LinkedAccount[] = [
  { provider: 'steam', handle: 'mira_plays', showOnProfile: true }, { provider: 'playstation', handle: 'mira_ps5', showOnProfile: true },
  { provider: 'xbox', handle: 'MiraXB', showOnProfile: true }, { provider: 'discord', handle: 'mira.plays', showOnProfile: true },
];

const find = (username: string): Profile | null =>
  username === demoProfile.username ? demoProfile : people.find((p) => p.username === username) ?? null;
const idx = (p: Profile) => Math.max(0, people.findIndex((x) => x.id === p.id));
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);

function withViewer(p: Profile): Profile {
  if (p.id === demoProfile.id) return p;
  const mutual = people.filter((x) => x.id !== p.id && myFollows.has(x.id) && followsMe.has(x.id)).slice(0, 3).map((x) => x.username);
  return { ...p, viewer: { follows: myFollows.has(p.id), followedBy: followsMe.has(p.id), blocked: blocked.has(p.id), mutualFollowers: mutual, gamesInCommon: 2 + (hash(p.username) % 14) } };
}

function entriesOf(p: Profile): LibraryEntry[] {
  if (p.id === demoProfile.id) return [...library.values()];
  const i = idx(p);
  const cycle: LibraryStatus[] = ['completed', 'completed', 'playing', 'backlog', 'completed', 'on_hold', 'dropped', 'playing', 'backlog', 'completed', 'playing', 'completed'];
  const n = p.username === 'mira_plays' ? 12 : 9;
  return Array.from({ length: n }, (_, k) => {
    const g = games[(i * 2 + k) % games.length];
    const status = cycle[k % cycle.length];
    const rated = status === 'completed' || status === 'playing' || status === 'dropped';
    return {
      gameId: g.id, game: { id: g.id, slug: g.slug, name: g.name, coverUrl: null }, status,
      rating: rated ? [10, 9, 9, 8, 10, 5][(k + i) % 6] : null, platform: g.platforms[0],
      hours: status === 'backlog' ? null : 8 + ((g.id * 17 + i * 13) % 200), startedOn: null, finishedOn: null, shareToFeed: true,
    };
  });
}

function page<T>(all: T[], cursor: string | undefined, size: number): Page<T> {
  const start = Number(cursor ?? 0);
  return { items: all.slice(start, start + size), nextCursor: start + size < all.length ? String(start + size) : null };
}

function listsOf(p: Profile): GameList[] {
  if (listsByUser[p.username]) return listsByUser[p.username];
  const owner = users.find((u) => u.id === p.id) ?? demoUser;
  return [1, 2].map((n) => ({
    id: `g-${p.username}-${n}`, owner, title: n === 1 ? `${p.displayName}'s favorites` : 'Games to revisit', description: '', visibility: 'public' as const, isRanked: false,
    itemCount: 6 + n * 4, likeCount: 20 * n, commentCount: 0, likedByMe: false, coverGames: games.slice(n, n + 4).map((g) => ({ id: g.id, coverUrl: null })), updatedAt: '2026-12-01T00:00:00Z',
  }));
}

function peopleList(p: Profile, kind: 'followers' | 'following' | 'mutual'): Profile[] {
  if (p.id === demoProfile.id) {
    const f = (x: Profile) => kind === 'followers' ? followsMe.has(x.id) : kind === 'following' ? myFollows.has(x.id) : followsMe.has(x.id) && myFollows.has(x.id);
    return people.filter(f);
  }
  const others = people.filter((x) => x.id !== p.id);
  const rot = idx(p) % others.length;
  const rotated = [...others.slice(rot), ...others.slice(0, rot)];
  return kind === 'mutual' ? rotated.filter((x) => myFollows.has(x.id)).slice(0, 4) : rotated.slice(0, kind === 'followers' ? 12 : 9);
}

export const profileApi: Partial<SharknyApi> = {
  async getProfile(username) {
    await delay();
    const p = find(username);
    return p ? withViewer(p) : null;
  },
  async updateProfile(patch) {
    await delay(300);
    Object.assign(demoProfile, patch);
    return demoProfile;
  },
  async uploadImage(_kind, file) {
    await delay(300);
    return URL.createObjectURL(file);
  },
  async checkUsername(username) {
    await delay(200);
    const taken = username !== demoProfile.username && (!!find(username) || ['admin', 'sharkny', 'support'].includes(username));
    return { available: !taken };
  },
  async getPins(username) {
    await delay();
    const p = find(username);
    if (!p) return { games: [], list: null };
    const pin = pinsByUser[username];
    const ids = pin?.games ?? entriesOf(p).slice(0, 3).map((e) => e.gameId);
    const list = pin ? listsOf(p).find((l) => l.id === pin.list) ?? null : null;
    return { games: ids.map((id) => games.find((g) => g.id === id)).filter((g): g is Game => !!g), list };
  },
  async setPins({ gameIds, listId }) {
    await delay(200);
    pinsByUser[demoProfile.username] = { games: gameIds.slice(0, 4), list: listId };
  },
  async getLinkedAccounts(username) {
    await delay();
    const all = username === demoProfile.username ? linked : username === 'mira_plays' ? miraLinked : [];
    return username === demoProfile.username ? all : all.filter((a) => a.showOnProfile);
  },
  async setLinkedAccount(a) {
    await delay(150);
    const i = linked.findIndex((x) => x.provider === a.provider);
    if (i >= 0) linked[i] = a; else linked.push(a);
  },
  async removeLinkedAccount(provider) {
    await delay(150);
    const i = linked.findIndex((x) => x.provider === provider);
    if (i >= 0) linked.splice(i, 1);
  },

  async follow(userId) {
    await delay(150);
    if (myFollows.has(userId)) return;
    myFollows.add(userId);
    const p = people.find((x) => x.id === userId);
    if (p) p.followersCount += 1;
    demoProfile.followingCount += 1;
  },
  async unfollow(userId) {
    await delay(150);
    if (!myFollows.delete(userId)) return;
    const p = people.find((x) => x.id === userId);
    if (p) p.followersCount -= 1;
    demoProfile.followingCount -= 1;
  },
  async removeFollower(userId) { await delay(150); followsMe.delete(userId); },
  async block(userId) { await delay(150); blocked.add(userId); myFollows.delete(userId); },
  async unblock(userId) { await delay(150); blocked.delete(userId); },
  async listFollowers(username, { q, cursor }) { return listPeople(username, 'followers', q, cursor); },
  async listFollowing(username, { q, cursor }) { return listPeople(username, 'following', q, cursor); },
  async listMutual(username, { cursor }) { return listPeople(username, 'mutual', undefined, cursor); },
  async suggestPeople(limit = 5) {
    await delay();
    return people.filter((x) => !myFollows.has(x.id)).slice(0, limit).map(withViewer);
  },

  async getLibrary(username, { status, platform, q, sort = 'updated', cursor }) {
    await delay();
    const p = find(username);
    const all = p ? entriesOf(p) : [];
    const counts = { playing: 0, completed: 0, backlog: 0, on_hold: 0, dropped: 0 } as Record<LibraryStatus, number>;
    all.forEach((e) => { counts[e.status] += 1; });
    let list = all.filter((e) => (!status || e.status === status) && (!platform || e.platform === platform) && (!q || e.game?.name.toLowerCase().includes(q.toLowerCase())));
    if (sort === 'rating') list = [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    if (sort === 'hours') list = [...list].sort((a, b) => (b.hours ?? 0) - (a.hours ?? 0));
    if (sort === 'name') list = [...list].sort((a, b) => (a.game?.name ?? '').localeCompare(b.game?.name ?? ''));
    return { ...page(list, cursor, 8), counts };
  },
  async getUserReviews(username, { sort, cursor }) {
    await delay();
    let list = reviews.filter((r) => r.user.username === username);
    if (sort === 'liked') list = [...list].sort((a, b) => b.likeCount - a.likeCount);
    else if (sort === 'rated') list = [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    else list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return page(list, cursor, 5);
  },
  async getUserLists(username) {
    await delay();
    const p = find(username);
    return p ? listsOf(p) : [];
  },
  async getUserActivity(username, { filter, cursor }) {
    await delay();
    const p = find(username);
    if (!p) return { items: [], nextCursor: null };
    const actor = { id: p.id, username: p.username, displayName: p.displayName, avatarUrl: p.avatarUrl };
    const hours = [3, 5, 48, 120, 144, 340, 500, 720, 900, 1300];
    const base: Omit<Activity, 'id' | 'createdAt'>[] = [];
    const lib = entriesOf(p);
    lib.filter((e) => e.status === 'playing').slice(0, 2).forEach((e) => base.push({ actor, type: 'started', game: e.game, payload: { platform: e.platform ?? undefined }, likeCount: 2, commentCount: 0, likedByMe: false }));
    listsOf(p).slice(0, 2).forEach((l) => base.push({ actor, type: 'list_created', list: l, payload: {}, likeCount: 5, commentCount: 1, likedByMe: false }));
    lib.filter((e) => e.status === 'completed').slice(0, 3).forEach((e) => base.push({ actor, type: 'finished', game: e.game, payload: { platform: e.platform ?? undefined, hours: e.hours ?? undefined, rating: e.rating ?? undefined }, likeCount: 9, commentCount: 2, likedByMe: false }));
    reviews.filter((r) => r.user.username === username).slice(0, 2).forEach((r) => base.push({ actor, type: 'reviewed', game: r.game, review: r, payload: {}, likeCount: r.likeCount, commentCount: r.commentCount, likedByMe: false }));
    const order = ['started', 'list_created', 'finished', 'reviewed'];
    base.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
    const now = Date.now();
    let items: Activity[] = base.map((b, i) => ({ ...b, id: `a-${username}-${i}`, createdAt: new Date(now - hours[i % hours.length] * 3600_000).toISOString() }));
    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (filter === 'library') items = items.filter((a) => a.type === 'started' || a.type === 'finished');
    if (filter === 'reviews') items = items.filter((a) => a.type === 'reviewed');
    if (filter === 'lists') items = items.filter((a) => a.type === 'list_created');
    return page(items, cursor, 10);
  },
  async getUserYearStats(username) {
    await delay(150);
    const p = find(username);
    const n = p ? hash(p.username) : 0;
    return { year: 2026, gamesFinished: 8 + (n % 30), hoursPlayed: 120 + (n % 500), reviewsWritten: p?.reviewsCount ?? 0, listsMade: p?.listsCount ?? 0 };
  },
};

async function listPeople(username: string, kind: 'followers' | 'following' | 'mutual', q: string | undefined, cursor: string | undefined) {
  await delay();
  const p = find(username);
  let list = p ? peopleList(p, kind) : [];
  if (q) list = list.filter((x) => (x.username + x.displayName).toLowerCase().includes(q.toLowerCase()));
  return page(list.map(withViewer), cursor, 6);
}
