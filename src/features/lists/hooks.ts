'use client';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getApi } from '@/lib/api/client';
import type { TargetType } from '@/lib/types';

export const useList = (id: string) => useQuery({ queryKey: ['list', id], queryFn: () => getApi().getList(id) });
export const useSimilarLists = (id: string) => useQuery({ queryKey: ['similar-lists', id], queryFn: () => getApi().getSimilarLists(id) });
export const useListsSearch = (q: string) =>
  useInfiniteQuery({
    queryKey: ['lists-search', q],
    queryFn: ({ pageParam }) => getApi().searchLists(q, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (l) => l.nextCursor ?? undefined,
  });
export const useComments = (type: TargetType, id: string) => useQuery({ queryKey: ['comments', type, id], queryFn: () => getApi().getComments({ type, id }) });

/** Refresh everything that shows lists. */
export const useInvalidateLists = () => {
  const qc = useQueryClient();
  return () => Promise.all(['list', 'user-lists', 'lists-search', 'similar-lists', 'pins', 'profile'].map((k) => qc.invalidateQueries({ queryKey: [k] })));
};

export function useToggleLike(id: string) {
  const inv = useInvalidateLists();
  return useMutation({ mutationFn: (liked: boolean) => getApi().setLike({ type: 'list', id }, liked), onSuccess: inv });
}
export function useAddComment(type: TargetType, id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => getApi().addComment({ type, id }, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['comments', type, id] }); qc.invalidateQueries({ queryKey: ['list', id] }); },
  });
}
export function useAddGameToList() {
  const inv = useInvalidateLists();
  return useMutation({ mutationFn: ({ listId, gameId }: { listId: string; gameId: number }) => getApi().addGameToList(listId, gameId), onSuccess: inv });
}
