'use client';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getApi } from '@/lib/api/client';
import type { GameFilters, LibraryEntry, LibraryStatus } from '@/lib/types';

export type ReviewSort = 'popular' | 'recent' | 'friends';

/** The game, including the signed-in user's library entry (myEntry). */
export const useGame = (slug: string) =>
  useQuery({ queryKey: ['game', slug], queryFn: () => getApi().getGame(slug) });

export const useGameReviews = (gameId: number, sort: ReviewSort) =>
  useInfiniteQuery({
    queryKey: ['game-reviews', gameId, sort],
    queryFn: ({ pageParam }) => getApi().getGameReviews(gameId, { sort, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

export const useFriendsWhoPlay = (gameId: number) =>
  useQuery({ queryKey: ['game-friends', gameId], queryFn: () => getApi().getFriendsWhoPlay(gameId) });
export const useRatingDistribution = (gameId: number) =>
  useQuery({ queryKey: ['game-distribution', gameId], queryFn: () => getApi().getRatingDistribution(gameId) });
export const useListsWithGame = (gameId: number) =>
  useQuery({ queryKey: ['game-lists', gameId], queryFn: () => getApi().getListsWithGame(gameId) });
export const useSimilarGames = (gameId: number) =>
  useQuery({ queryKey: ['game-similar', gameId], queryFn: () => getApi().getSimilarGames(gameId) });

/** Save or remove the library entry for a game, then refresh the game. */
export function useLibraryMutations(slug: string, gameId: number) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ['game', slug] });
  const save = useMutation({
    mutationFn: (entry: Partial<Omit<LibraryEntry, 'gameId' | 'game'>> & { status: LibraryStatus }) => getApi().upsertLibraryEntry(gameId, entry),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: () => getApi().removeLibraryEntry(gameId), onSuccess: refresh });
  return { save, remove };
}

export function useLike(reviewId: string) {
  return useMutation({ mutationFn: (liked: boolean) => getApi().setLike({ type: 'review', id: reviewId }, liked) });
}

export const useBrowseGames = (filters: GameFilters) =>
  useInfiniteQuery({
    queryKey: ['browse-games', filters],
    queryFn: ({ pageParam }) => getApi().searchGames(filters, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

export const useTrendingGames = () => useQuery({ queryKey: ['trending-games'], queryFn: () => getApi().getTrendingGames() });

export const useMyReview = (gameId: number, enabled = true) =>
  useQuery({ queryKey: ['my-review', gameId], queryFn: () => getApi().getMyReview(gameId), enabled });

export function useSaveReview(gameId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Parameters<ReturnType<typeof getApi>['saveReview']>[1]) => getApi().saveReview(gameId, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['game-reviews', gameId] });
      qc.invalidateQueries({ queryKey: ['my-review', gameId] });
    },
  });
}
