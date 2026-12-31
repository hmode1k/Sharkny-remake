import { cn } from '@/lib/utils';

const palette = ['#FF6B2C', '#D4D4D8', '#71717A', '#C084FC', '#60A5FA', '#4ADE80'];
const colorFor = (s: string) => palette[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length];

type Props = { name: string; src?: string | null; size?: number; ring?: boolean; className?: string };

/** Avatar with initials fallback. `ring` draws the orange ring used for the signed-in user. */
export function Avatar({ name, src, size = 40, ring = false, className }: Props) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.4) };
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-display font-bold text-[#0b0b0c]', ring && 'ring-2 ring-accent ring-offset-2 ring-offset-bg', className)}
      style={{ ...style, background: src ? undefined : colorFor(name) }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        name.trim().charAt(0).toUpperCase() || '?'
      )}
    </span>
  );
}
