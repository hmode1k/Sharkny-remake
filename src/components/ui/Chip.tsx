import { cn } from '@/lib/utils';

type Props = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className'> & {
  selected?: boolean;
  className?: string;
};

/** Selectable filter chip (fully rounded). Selected = orange border and soft orange fill. */
export function Chip({ selected = false, className, children, ...rest }: Props) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors',
        selected ? 'border-accent bg-accent-soft text-text' : 'border-line-strong text-[#d4d4d8] hover:bg-surface-2',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
