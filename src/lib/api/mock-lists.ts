// In-memory lists for the mock API: one store, used by profiles, list pages and the list editor.
import type { Comment, GameList, Profile } from '../types';
import { demoUser, games, listsByUser, people, users } from './mock-data';

export type StoredList = { list: GameList; items: { gameId: number; note: string }[] };
const notes = ['Easy to pick up with friends.', 'Worth every hour.', 'Every chapter surprises you.', 'Rock and Stone!', 'Will end friendships. Worth it.'];

const build = (list: GameList, offset: number): StoredList => {
  const n = Math.min(list.itemCount, games.length);
  const items = Array.from({ length: n }, (_, i) => ({ gameId: games[(offset + i) % games.length].id, note: i < 5 ? notes[(offset + i) % notes.length] : '' }));
  return { list: { ...list, itemCount: n, coverGames: items.slice(0, 4).map((x) => ({ id: x.gameId, coverUrl: null })) }, items };
};

export const store = new Map<string, StoredList>();
Object.values(listsByUser).flat().forEach((l, i) => store.set(l.id, build(l, i * 3)));
people.forEach((p, pi) => {
  if (listsByUser[p.username]) return;
  [1, 2].forEach((n) => {
    const owner = users[pi];
    const id = `g-${p.username}-${n}`;
    store.set(id, build({
      id, owner, title: n === 1 ? `${p.displayName}'s favorites` : 'Games to revisit', description: n === 1 ? 'The ones I keep coming back to.' : '', visibility: 'public',
      isRanked: false, itemCount: 5 + n * 2, likeCount: 20 * n + pi, commentCount: 0, likedByMe: false, coverGames: [], updatedAt: new Date(Date.UTC(2026, 10, 25 - pi)).toISOString(),
    }, pi + n));
  });
});

export const listsOfUser = (username: string): GameList[] =>
  [...store.values()].map((s) => s.list).filter((l) => l.owner.username === username).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

export const ownerOf = (p: Pick<Profile, 'id' | 'username' | 'displayName' | 'avatarUrl'>) => ({ id: p.id, username: p.username, displayName: p.displayName, avatarUrl: p.avatarUrl });
export const me = demoUser;

export const comments = new Map<string, Comment[]>();
