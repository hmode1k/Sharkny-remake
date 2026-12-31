'use client';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export type TabItem = { id: string; label: string; count?: number; href?: string };
type Props = { items: TabItem[]; active: string; onChange?: (id: string) => void; label: string; className?: string };

/** Underline tabs. Pass `href` on items for route tabs, or `onChange` for in-page tabs. Scrolls sideways on phone. */
export function Tabs({ items, active, onChange, label, className }: Props) {
  return (
    <nav aria-label={label} className={cn('flex gap-6 overflow-x-auto border-b border-line [scrollbar-width:none]', className)}>
      {items.map((t) => {
        const on = t.id === active;
        const cls = cn(
          '-mb-px inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-0.5 text-[15px] font-semibold whitespace-nowrap',
          on ? 'border-accent text-text' : 'border-transparent text-muted hover:text-text',
        );
        const inner = (<>{t.label}{t.count !== undefined && <span className="text-sm font-normal text-muted">{t.count}</span>}</>);
        return t.href ? (
          <Link key={t.id} href={t.href} aria-current={on ? 'page' : undefined} className={cls}>{inner}</Link>
        ) : (
          <button key={t.id} type="button" aria-current={on ? 'page' : undefined} onClick={() => onChange?.(t.id)} className={cls}>{inner}</button>
        );
      })}
    </nav>
  );
}
