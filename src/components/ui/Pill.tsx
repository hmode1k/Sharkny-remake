import type { LibraryStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

export const statusMeta: Record<LibraryStatus, { label: string; text: string; bg: string; dot: string }> = {
  playing:   { label: 'Playing',   text: 'text-status-playing',   bg: 'bg-status-playing/15',   dot: 'bg-status-playing' },
  completed: { label: 'Completed', text: 'text-status-completed', bg: 'bg-status-completed/15', dot: 'bg-status-completed' },
  backlog:   { label: 'Backlog',   text: 'text-status-backlog',   bg: 'bg-status-backlog/15',   dot: 'bg-status-backlog' },
  on_hold:   { label: 'On hold',   text: 'text-status-on-hold',   bg: 'bg-status-on-hold/15',   dot: 'bg-status-on-hold' },
  dropped:   { label: 'Dropped',   text: 'text-status-dropped',   bg: 'bg-status-dropped/15',   dot: 'bg-status-dropped' },
};

export function StatusDot({ status, className }: { status: LibraryStatus; className?: string }) {
  return <span aria-hidden className={cn('inline-block size-2 rounded-full', statusMeta[status].dot, className)} />;
}

/** Small status pill: status color at 15% fill, full color text. */
export function StatusPill({ status, className }: { status: LibraryStatus; className?: string }) {
  const m = statusMeta[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold', m.bg, m.text, className)}>
      <StatusDot status={status} />
      {m.label}
    </span>
  );
}

/** Neutral pill for platforms, genres, "Follows you", etc. */
export function Pill({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full border border-line-strong bg-surface-2 px-2.5 py-0.5 text-xs font-medium text-[#d4d4d8]', className)}>
      {children}
    </span>
  );
}
