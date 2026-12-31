import Link from 'next/link';

/** Orange shark-fin glyph over a wave line, plus the wordmark. */
export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" aria-label="Sharkny home" className={`inline-flex items-center gap-2 ${className ?? ''}`}>
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
        <path d="M6 22c3.5-1 6-5.5 7.5-14 1 1.5 9 6.5 13 14H6z" fill="#ff6b2c" />
        <path d="M3 26.5c2.5 0 2.5-1.5 5-1.5s2.5 1.5 5 1.5 2.5-1.5 5-1.5 2.5 1.5 5 1.5 2.5-1.5 4-1.5" fill="none" stroke="#ff6b2c" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span className="font-display text-xl font-bold tracking-tight">sharkny</span>
    </Link>
  );
}
