'use client';
import { useQuery } from '@tanstack/react-query';
import { getApi } from '@/lib/api/client';

export const useSession = () =>
  useQuery({ queryKey: ['session'], queryFn: () => getApi().getSession(), staleTime: 60_000 });

export const useUnreadCount = (enabled: boolean) =>
  useQuery({ queryKey: ['unread-count'], queryFn: () => getApi().getUnreadCount(), enabled, refetchInterval: 60_000 });
