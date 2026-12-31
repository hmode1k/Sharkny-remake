// Mock implementation of SharknyApi. FOUNDATION SKELETON: only a few methods exist.
// Any method not implemented yet throws a clear error so missing work is obvious.
// Build 2 in AGENTS.md ("Mock data and API") fills this in.
import type { SharknyApi } from './index';
import type { Profile } from '../types';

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
});
