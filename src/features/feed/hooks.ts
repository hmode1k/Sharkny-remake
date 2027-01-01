'use client';
import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { getApi } from '@/lib/api/client';

export type FeedTab = 'following' | 'trending';
export type FeedFilter = 'all' | 'library' | 'reviews' | 'lists';

export const useFeed = (tab: FeedTab, filter: FeedFilter) =>
  useInfiniteQuery({
    queryKey: ['feed', tab, filter],
    queryFn: ({ pageParam }) => getApi().getFeed(tab, { filter, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (l) => l.nextCursor ?? undefined,
  });
export const useSuggestedPeople = () => useQuery({ queryKey: ['suggested-people'], queryFn: () => getApi().suggestPeople(3) });
export const useActivityLike = (id: string) => useMutation({ mutationFn: (liked: boolean) => getApi().setLike({ type: 'activity', id }, liked) });
