// Shared in-memory state of the mock API (resets on reload). Not used outside src/lib/api.
import type { LibraryEntry, Profile } from '../types';
import { games, initialLibrary } from './mock-data';

export const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));

export const demoProfile: Profile = {
  id: 'u-demo', username: 'yazan', displayName: 'Yazan',
  bio: 'Roguelikes, co-op and late night ranked.', avatarUrl: null, bannerUrl: null,
  tags: ['Roguelike fan', 'Co-op'], platforms: ['PC', 'Switch'],
  isPrivate: false, libraryAudience: 'everyone', showPlayingNow: true, onboarded: true,
  followersCount: 312, followingCount: 148, gamesCount: 86, reviewsCount: 24, listsCount: 5,
};

export const library = new Map<number, LibraryEntry>(initialLibrary.map((e) => [e.gameId, e]));
export const likes = new Set<string>();
export const byId = (id: number) => games.find((x) => x.id === id);
