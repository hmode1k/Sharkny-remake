import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/layout/Logo';

// Shown for any unknown address. No ads on this page.
export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <Logo />
      <p className="font-display text-7xl font-bold text-accent md:text-8xl">404</p>
      <h1 className="text-2xl font-bold md:text-3xl">This page is out of range</h1>
      <p className="max-w-md text-muted">The page you are looking for does not exist or has moved. Try searching for a game instead.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button href="/" variant="primary">Go home</Button>
        <Button href="/games">Browse games</Button>
        <Link href="/search" className="inline-flex min-h-11 items-center px-3 font-semibold text-accent">Search</Link>
      </div>
    </main>
  );
}
