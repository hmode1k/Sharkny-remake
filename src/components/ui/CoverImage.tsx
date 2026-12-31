import Image from 'next/image';
import { cn } from '@/lib/utils';

type Props = { src?: string | null; alt: string; className?: string; sizes?: string; priority?: boolean };

/** Game cover, 2:3. Shows the striped COVER placeholder when there is no image. Parent sets the width. */
export function CoverImage({ src, alt, className, sizes = '200px', priority }: Props) {
  return (
    <div className={cn('relative aspect-[2/3] overflow-hidden rounded-xl border border-line bg-surface-2', className)}>
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <div
          role="img"
          aria-label={alt}
          className="flex size-full items-center justify-center text-[11px] font-semibold tracking-[0.1em] text-[#52525b]"
          style={{ background: 'repeating-linear-gradient(135deg,#1b1b1e 0 10px,#222226 10px 20px)' }}
        >
          COVER
        </div>
      )}
    </div>
  );
}
