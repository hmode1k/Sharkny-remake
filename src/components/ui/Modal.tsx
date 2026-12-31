'use client';
import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = { open: boolean; onClose: () => void; title: string; children: React.ReactNode; className?: string };

/**
 * Accessible modal built on the native <dialog> (focus trap, Esc to close, backdrop).
 * Desktop: centered card. Phone (<700px): bottom sheet. No ads inside modals.
 */
export function Modal({ open, onClose, title, children, className }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className={cn(
        'sk-modal m-0 w-full max-w-none bg-transparent p-0 text-text backdrop:bg-black/70',
        'fixed inset-x-0 bottom-0 top-auto max-h-[92vh] md:inset-0 md:m-auto md:h-fit md:max-w-[560px]',
      )}
    >
      <div className={cn('max-h-[92vh] overflow-y-auto rounded-t-[20px] border border-line-strong bg-surface-1 p-5 shadow-2xl md:rounded-[20px] md:p-7', className)}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-[22px] font-bold">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="-mr-2 -mt-1 inline-flex size-11 items-center justify-center rounded-btn text-muted hover:bg-surface-2 hover:text-text">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
