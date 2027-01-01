import { clsx, type ClassValue } from 'clsx';

export const cn = (...inputs: ClassValue[]) => clsx(inputs);

/** Rating is stored as 1..10 (half stars). Display value 0..5. */
export const ratingToStars = (rating: number | null | undefined) => (rating ? rating / 2 : 0);

export const formatCount = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  : n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`
  : String(n);

/** "3h ago", "2d ago", "3 weeks ago". Client-side only (uses the current time). */
export function timeAgo(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  const m = s / 60; if (m < 60) return `${Math.floor(m)}m ago`;
  const h = m / 60; if (h < 24) return `${Math.floor(h)}h ago`;
  const d = h / 24; if (d < 7) return `${Math.floor(d)}d ago`;
  if (d < 30) { const w = Math.floor(d / 7); return `${w} ${w === 1 ? 'week' : 'weeks'} ago`; }
  if (d < 365) { const mo = Math.floor(d / 30); return `${mo} ${mo === 1 ? 'month' : 'months'} ago`; }
  const y = Math.floor(d / 365); return `${y} ${y === 1 ? 'year' : 'years'} ago`;
}
