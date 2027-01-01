// Mock home feed and notifications.
import type { SharknyApi } from './index';
import type { Activity, AppNotification, Page } from '../types';
import { delay, likes } from './mock-state';
import { people, users } from './mock-data';
import { buildActivities, followedIds, isFollowing } from './mock-profiles';

function page<T>(all: T[], cursor: string | undefined, size: number): Page<T> {
  const start = Number(cursor ?? 0);
  return { items: all.slice(start, start + size), nextCursor: start + size < all.length ? String(start + size) : null };
}
const withLike = (a: Activity): Activity => ({ ...a, likedByMe: likes.has(a.id), likeCount: a.likeCount + (likes.has(a.id) ? 1 : 0) });

const ago = (mins: number) => new Date(Date.now() - mins * 60_000).toISOString();
const a = (i: number) => ({ id: users[i].id, username: users[i].username, displayName: users[i].displayName, avatarUrl: null });
const notifications: AppNotification[] = [
  { id: 'n1', type: 'follow', actor: a(7), targetType: null, targetId: null, payload: {}, readAt: null, createdAt: ago(12) },
  { id: 'n2', type: 'review_like', actor: a(8), targetType: 'review', targetId: 'r-demo-2', payload: { gameName: 'Hades', gameSlug: 'hades' }, readAt: null, createdAt: ago(60) },
  { id: 'n3', type: 'comment', actor: a(6), targetType: 'list', targetId: 'y1', payload: { listTitle: 'Roguelikes I keep coming back to', snippet: 'Hades at number 1 is criminal. Put Balatro higher.' }, readAt: null, createdAt: ago(180) },
  { id: 'n4', type: 'list_like', actor: a(10), targetType: 'list', targetId: 'y2', payload: { listTitle: 'Co-op night' }, readAt: ago(1300), createdAt: ago(1500) },
  { id: 'n5', type: 'game_request_approved', actor: null, targetType: null, targetId: null, payload: { gameName: 'Hadean Tactics', gameSlug: 'hades' }, readAt: ago(2800), createdAt: ago(2900) },
  { id: 'n6', type: 'reply', actor: a(9), targetType: 'comment', targetId: 'c1', payload: { listTitle: 'Co-op night', listId: 'y2' }, readAt: ago(4200), createdAt: ago(4300) },
  { id: 'n7', type: 'follow', actor: a(3), targetType: null, targetId: null, payload: {}, readAt: ago(6000), createdAt: ago(6100) },
  { id: 'n8', type: 'review_like', actor: a(1), targetType: 'review', targetId: 'r-demo-1', payload: { gameName: 'Elden Ring', gameSlug: 'elden-ring' }, readAt: ago(9000), createdAt: ago(9100) },
];
const kindOf = (n: AppNotification) => (n.type === 'follow' ? 'follows' : 'comments_likes');

export const feedApi: Partial<SharknyApi> = {
  async getFeed(tab, { filter, cursor }) {
    await delay();
    let items: Activity[];
    if (tab === 'following') {
      items = people.filter((p) => followedIds().has(p.id)).flatMap((p) => buildActivities(p)).sort((x, y) => y.createdAt.localeCompare(x.createdAt));
    } else {
      items = people.flatMap((p) => buildActivities(p)).sort((x, y) => y.likeCount + y.commentCount - (x.likeCount + x.commentCount));
    }
    if (filter === 'library') items = items.filter((i) => i.type === 'started' || i.type === 'finished');
    if (filter === 'reviews') items = items.filter((i) => i.type === 'reviewed');
    if (filter === 'lists') items = items.filter((i) => i.type === 'list_created');
    return page(items.map(withLike), cursor, 6);
  },
  async getUnreadCount() {
    await delay(100);
    return notifications.filter((n) => !n.readAt).length;
  },
  async getNotifications({ tab = 'all', cursor }) {
    await delay();
    const list = notifications.filter((n) => tab === 'all' || kindOf(n) === tab).map((n) => (n.type === 'follow' && n.actor ? { ...n, iFollowActor: isFollowing(n.actor.id) } : n));
    return page(list, cursor, 6);
  },
  async markNotificationsRead(ids) {
    await delay(100);
    const now = new Date().toISOString();
    notifications.forEach((n) => { if (!n.readAt && (!ids || ids.includes(n.id))) n.readAt = now; });
  },
  subscribeToNotifications() { return () => {}; },
};
