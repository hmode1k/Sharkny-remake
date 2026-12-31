'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Gamepad2, Home, ListChecks, User } from 'lucide-react';
import { useSession } from '@/features/auth/hooks';
import { cn } from '@/lib/utils';

/** Phone only. Home, Games, Lists, Profile. (Search is the icon in the top bar.) */
export function BottomTabBar() {
  const path = usePathname();
  const { data: session } = useSession();
  const profileHref = session ? `/u/${session.profile.username}` : '/login';
  const tabs = [
    { href: '/', label: 'Home', icon: Home, on: path === '/' },
    { href: '/games', label: 'Games', icon: Gamepad2, on: path.startsWith('/games') },
    { href: '/lists', label: 'Lists', icon: ListChecks, on: path.startsWith('/lists') },
    { href: profileHref, label: 'Profile', icon: User, on: path.startsWith('/u/') },
  ];
  return (
    <nav aria-label="Tabs" className="sticky bottom-0 z-30 flex justify-around border-t border-line bg-[#0f0f11] px-2 pb-[max(10px,env(safe-area-inset-bottom))] pt-1.5 md:hidden">
      {tabs.map(({ href, label, icon: Icon, on }) => (
        <Link key={label} href={href} aria-current={on ? 'page' : undefined}
          className={cn('flex min-h-11 min-w-16 flex-col items-center justify-center gap-0.5 text-xs', on ? 'font-semibold text-accent' : 'text-muted')}>
          <Icon size={22} aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  );
}
