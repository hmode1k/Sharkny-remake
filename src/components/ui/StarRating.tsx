'use client';
import { useState } from 'react';
import { cn } from '@/lib/utils';

type Props = {
  /** 0..10 (half stars). null or 0 = no rating. */
  value: number | null;
  onChange?: (value: number | null) => void;
  size?: number;
  className?: string;
  label?: string;
};

const STAR = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z';

function Star({ fill, size }: { fill: 0 | 0.5 | 1; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="shrink-0">
      <defs>
        <clipPath id="half"><rect x="0" y="0" width="12" height="24" /></clipPath>
      </defs>
      <path d={STAR} fill="#3a3a41" />
      {fill === 1 && <path d={STAR} fill="#ff6b2c" />}
      {fill === 0.5 && <path d={STAR} fill="#ff6b2c" clipPath="url(#half)" />}
    </svg>
  );
}

/**
 * 5 stars with halves. Data value is 1..10 (rating / 2 = stars).
 * Read-only by default. With `onChange` it is editable: click the left or right half of a star,
 * or use arrow keys (Left/Right change by half a star, Home/Delete clear).
 */
export function StarRating({ value, onChange, size = 20, className, label = 'Rating' }: Props) {
  const v = value ?? 0;
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? v;
  const editable = !!onChange;

  const stars = Array.from({ length: 5 }, (_, i) => {
    const fill = shown >= (i + 1) * 2 ? 1 : shown >= i * 2 + 1 ? 0.5 : 0;
    return <Star key={i} fill={fill} size={size} />;
  });

  if (!editable) {
    return (
      <span role="img" aria-label={v ? `${v / 2} out of 5 stars` : 'Not rated'} className={cn('inline-flex gap-0.5', className)}>
        {stars}
      </span>
    );
  }

  const pick = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const slot = Math.min(4, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * 5)));
    const within = ((e.clientX - rect.left) / rect.width) * 5 - slot;
    return slot * 2 + (within < 0.5 ? 1 : 2);
  };

  return (
    <span
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={10}
      aria-valuenow={v}
      aria-valuetext={v ? `${v / 2} out of 5 stars` : 'Not rated'}
      className={cn('inline-flex cursor-pointer gap-0.5 rounded-md', className)}
      onMouseMove={(e) => setHover(pick(e))}
      onMouseLeave={() => setHover(null)}
      onClick={(e) => { const n = pick(e); onChange(n === v ? null : n); }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); onChange(Math.min(10, v + 1)); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); onChange(v <= 1 ? null : v - 1); }
        else if (e.key === 'Home' || e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); onChange(null); }
      }}
    >
      {stars}
    </span>
  );
}
