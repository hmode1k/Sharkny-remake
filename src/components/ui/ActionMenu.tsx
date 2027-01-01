'use client';
import { useEffect, useRef, useState } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';

export type MenuItem = { label: string; onSelect: () => void; danger?: boolean };

/** "⋯" button with a small menu. Closes on outside click, Escape and selection. */
export function ActionMenu({ label, items, className }: { label: string; items: MenuItem[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', out); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div ref={ref} className={cn('relative', className)}>
      <button type="button" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}
        className="inline-flex size-11 items-center justify-center rounded-btn border border-line-strong text-muted hover:bg-surface-2 hover:text-text"><MoreHorizontal size={18} aria-hidden /></button>
      {open && (
        <ul role="menu" className="absolute right-0 z-30 mt-2 min-w-44 overflow-hidden rounded-xl border border-line-strong bg-surface-1 py-1 shadow-2xl">
          {items.map((it) => (
            <li key={it.label} role="none"><button role="menuitem" type="button" onClick={() => { setOpen(false); it.onSelect(); }}
              className={cn('flex min-h-11 w-full items-center px-4 text-left text-[15px] hover:bg-surface-2', it.danger ? 'text-danger' : '')}>{it.label}</button></li>
          ))}
        </ul>
      )}
    </div>
  );
}
