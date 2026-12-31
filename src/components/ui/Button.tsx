import Link from 'next/link';
import { cn } from '@/lib/utils';

type Variant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
const variants: Record<Variant, string> = {
  primary: 'bg-accent text-accent-ink border-accent font-bold hover:bg-accent-light hover:border-accent-light',
  secondary: 'bg-surface-2 text-text border-line-strong font-semibold hover:bg-surface-3',
  outline: 'bg-transparent text-accent border-accent/60 font-semibold hover:bg-accent-soft',
  danger: 'bg-transparent text-danger border-danger/50 font-semibold hover:bg-danger/10',
  ghost: 'bg-transparent text-muted border-transparent font-semibold hover:bg-surface-2 hover:text-text',
};

type Common = { variant?: Variant; className?: string; children: React.ReactNode };
type AsButton = Common & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'> & { href?: undefined };
type AsLink = Common & { href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'children' | 'href'>;

/** Min height 44px (touch target), radius 10px. Use `href` for navigation, otherwise it is a <button>. */
export function Button(props: AsButton | AsLink) {
  const { variant = 'secondary', className, children, ...rest } = props;
  const cls = cn(
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-btn border px-4 text-[15px] transition-colors',
    'disabled:cursor-not-allowed disabled:opacity-50',
    variants[variant],
    className,
  );
  if ('href' in rest && rest.href !== undefined) {
    const { href, ...a } = rest as Omit<AsLink, keyof Common>;
    return <Link href={href} className={cls} {...a}>{children}</Link>;
  }
  const b = rest as Omit<AsButton, keyof Common>;
  return <button type="button" className={cls} {...b}>{children}</button>;
}
