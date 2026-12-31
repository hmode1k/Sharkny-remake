import { useId } from 'react';
import { cn } from '@/lib/utils';

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'className'> & {
  label: string;
  error?: string;
  hint?: string;
  className?: string;
};

/** Labeled text input. Min height 46px. Shows an inline error under the field. */
export function Input({ label, error, hint, className, id, ...rest }: Props) {
  const auto = useId();
  const inputId = id ?? auto;
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={inputId} className="text-[13px] font-semibold text-muted">{label}</label>
      <input
        id={inputId}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${inputId}-msg` : undefined}
        className={cn(
          'min-h-[46px] rounded-btn border bg-surface-2 px-3.5 text-text placeholder:text-[#71717a] focus:border-accent focus:outline-none',
          error ? 'border-danger' : 'border-line-strong',
        )}
        {...rest}
      />
      {(error || hint) && (
        <p id={`${inputId}-msg`} className={cn('text-xs', error ? 'text-danger' : 'text-muted')}>{error ?? hint}</p>
      )}
    </div>
  );
}
