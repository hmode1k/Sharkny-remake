'use client';
import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { Profile } from '@/lib/types';
import { useFollow } from './hooks';

/** Follow / Follow back / Following. Clicking "Following" unfollows. Hidden for yourself. */
export function FollowButton({ profile, size = 'md' }: { profile: Profile; size?: 'sm' | 'md' }) {
  const f = useFollow();
  const v = profile.viewer;
  if (!v) return null;
  const label = v.follows ? 'Following' : v.followedBy ? 'Follow back' : 'Follow';
  return (
    <Button
      variant={v.follows ? 'outline' : 'primary'}
      disabled={f.isPending}
      aria-pressed={v.follows}
      aria-label={`${label} @${profile.username}`}
      className={size === 'sm' ? 'min-h-10 px-4' : undefined}
      onClick={() => f.mutate({ userId: profile.id, follow: !v.follows })}
    >
      {!v.follows && <UserPlus size={16} aria-hidden />}{label}
    </Button>
  );
}
