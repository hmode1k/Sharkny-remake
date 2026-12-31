import { clsx, type ClassValue } from 'clsx';

export const cn = (...inputs: ClassValue[]) => clsx(inputs);

/** Rating is stored as 1..10 (half stars). Display value 0..5. */
export const ratingToStars = (rating: number | null | undefined) => (rating ? rating / 2 : 0);

export const formatCount = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  : n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`
  : String(n);
