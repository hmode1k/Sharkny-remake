'use client';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getApi } from '@/lib/api/client';
import type { LibraryStatus } from '@/lib/types';
import { useSession } from '@/features/auth/hooks';

export const useProfile = (username: string) => useQuery({ queryKey: ['profile', username], queryFn: () => getApi().getProfile(username) });
export const usePins = (username: string) => useQuery({ queryKey: ['pins', username], queryFn: () => getApi().getPins(username) });
export const useLinkedAccounts = (username: string) => useQuery({ queryKey: ['linked', username], queryFn: () => getApi().getLinkedAccounts(username) });
export const useUserLists = (username: string) => useQuery({ queryKey: ['user-lists', username], queryFn: () => getApi().getUserLists(username) });
export const useYearStats = (username: string) => useQuery({ queryKey: ['year-stats', username], queryFn: () => getApi().getUserYearStats(username) });

/** True when the page belongs to the signed-in user. `null` while the session loads. */
export function useIsOwn(username: string): boolean | null {
  const s = useSession();
  if (s.isLoading) return null;
  return s.data?.profile.username === username;
}

type LibOpts = { status?: LibraryStatus; platform?: string; q?: string; sort?: 'updated' | 'rating' | 'name' | 'hours' };
export const useUserLibrary = (username: string, opts: LibOpts) =>
  useInfiniteQuery({
    queryKey: ['user-library', username, opts],
    queryFn: ({ pageParam }) => getApi().getLibrary(username, { ...opts, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (l) => l.nextCursor ?? undefined,
  });

export const useUserReviews = (username: string, sort: 'newest' | 'liked' | 'rated') =>
  useInfiniteQuery({
    queryKey: ['user-reviews', username, sort],
    queryFn: ({ pageParam }) => getApi().getUserReviews(username, { sort, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (l) => l.nextCursor ?? undefined,
  });

export const useUserActivity = (username: string, filter: string) =>
  useInfiniteQuery({
    queryKey: ['user-activity', username, filter],
    queryFn: ({ pageParam }) => getApi().getUserActivity(username, { filter, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (l) => l.nextCursor ?? undefined,
  });

export type PeopleKind = 'followers' | 'following' | 'mutual';
export const usePeople = (username: string, kind: PeopleKind, q: string) =>
  useInfiniteQuery({
    queryKey: ['people', username, kind, q],
    queryFn: ({ pageParam }) => {
      const api = getApi();
      const opts = { q: q || undefined, cursor: pageParam };
      return kind === 'followers' ? api.listFollowers(username, opts) : kind === 'following' ? api.listFollowing(username, opts) : api.listMutual(username, { cursor: pageParam });
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (l) => l.nextCursor ?? undefined,
  });

/** Follow or unfollow, then refresh everything that shows follow state or counts. */
export function useFollow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, follow }: { userId: string; follow: boolean }) => (follow ? getApi().follow(userId) : getApi().unfollow(userId)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['profile'] });
      qc.invalidateQueries({ queryKey: ['people'] });
      qc.invalidateQueries({ queryKey: ['search-people'] });
      qc.invalidateQueries({ queryKey: ['search-top'] });
      qc.invalidateQueries({ queryKey: ['session'] });
    },
  });
}
