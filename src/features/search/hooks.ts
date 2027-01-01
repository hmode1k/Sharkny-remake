'use client';
import { useEffect, useState } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getApi } from '@/lib/api/client';

/** The value after it stops changing for `ms` milliseconds. */
export function useDebounced<T>(value: T, ms = 250): T {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

export const useSearchTop = (q: string) => useQuery({ queryKey: ['search-top', q], queryFn: () => getApi().search(q), enabled: q.length > 0 });
export const useRecentSearches = () => useQuery({ queryKey: ['recent-searches'], queryFn: () => getApi().getRecentSearches() });
export const useTrendingSearches = () => useQuery({ queryKey: ['trending-searches'], queryFn: () => getApi().getTrendingSearches(), staleTime: 5 * 60_000 });
export const useSearchPeople = (q: string) =>
  useInfiniteQuery({
    queryKey: ['search-people', q], enabled: q.length > 0,
    queryFn: ({ pageParam }) => getApi().searchPeople(q, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (l) => l.nextCursor ?? undefined,
  });

export function useRecentMutations() {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: ['recent-searches'] });
  return {
    add: useMutation({ mutationFn: (q: string) => getApi().addRecentSearch(q), onSuccess: done }),
    remove: useMutation({ mutationFn: (q: string) => getApi().removeRecentSearch(q), onSuccess: done }),
  };
}

/** Where a typed search like "@noor" or "hades" goes. */
export const searchHref = (q: string, tab?: string) => `/search?q=${encodeURIComponent(q)}${tab ? `&tab=${tab}` : ''}`;
