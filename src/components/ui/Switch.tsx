'use client';
import { cn } from '@/lib/utils';

type Props = { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean };

/** Toggle. Orange when on. `label` is the accessible name (visible text is rendered by the caller). */
export function Switch({ checked, onChange, label, disabled }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn('relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors disabled:opacity-50', checked ? 'bg-accent' : 'bg-surface-3')}
    >
      <span className={cn('absolute top-[3px] size-4 rounded-full transition-all', checked ? 'left-[19px] bg-accent-ink' : 'left-[3px] bg-muted')} />
    </button>
  );
}
