'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, Search } from 'lucide-react';
import { Logo } from './Logo';
import { Avatar } from '@/components/ui/Avatar';
import { useSession, useUnreadCount } from '@/features/auth/hooks';
import { cn } from '@/lib/utils';

const links = [
  { href: '/', label: 'Home' },
  { href: '/games', label: 'Games' },
  { href: '/lists', label: 'Lists' },
];

export function TopNav() {
  const path = usePathname();
  const { data: session } = useSession();
  const { data: unread } = useUnreadCount(!!session);
  const isOn = (href: string) => (href === '/' ? path === '/' : path.startsWith(href));

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-page items-center gap-4 px-4 md:gap-8 md:px-10">
        <Logo />
        <nav aria-label="Main" className="hidden gap-1 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={isOn(l.href) ? 'page' : undefined}
              className={cn('inline-flex min-h-11 items-center rounded-btn px-3 font-semibold', isOn(l.href) ? 'text-accent' : 'text-muted hover:text-text')}>
              {l.label}
            </Link>
          ))}
        </nav>

        {/* Desktop search box: opens the global search (dropdown comes in the search step). */}
        <Link href="/search" aria-label="Search games, people and lists"
          className="ml-auto hidden h-11 w-full max-w-md items-center gap-2 rounded-btn border border-line-strong bg-surface-1 px-3.5 text-[#71717a] md:ml-0 md:flex md:flex-1">
          <Search size={18} aria-hidden /> Search games, people, lists
        </Link>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <Link href="/search" aria-label="Search" className="inline-flex size-11 items-center justify-center rounded-btn text-text hover:bg-surface-2 md:hidden">
            <Search size={22} />
          </Link>
          {session ? (
            <>
              <Link href="/notifications" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
                className="relative inline-flex size-11 items-center justify-center rounded-btn hover:bg-surface-2">
                <Bell size={22} />
                {!!unread && <span className="absolute right-2.5 top-2.5 size-2.5 rounded-full bg-accent ring-2 ring-bg" />}
              </Link>
              <Link href={`/u/${session.profile.username}`} aria-label="Your profile" className="ml-1 hidden md:inline-flex">
                <Avatar name={session.profile.displayName} src={session.profile.avatarUrl} size={36} ring={path.startsWith(`/u/${session.profile.username}`)} />
              </Link>
            </>
          ) : (
            <Link href="/login" className="inline-flex min-h-11 items-center rounded-btn border border-accent bg-accent px-4 font-bold text-accent-ink">Log in</Link>
          )}
        </div>
      </div>
    </header>
  );
}
