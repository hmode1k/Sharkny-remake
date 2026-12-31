import Link from 'next/link';
import { Container } from '@/components/layout/PageShell';

export default function HomePage() {
  return (
    <Container className="py-16">
      <h1 className="text-4xl font-bold">Sharkny</h1>
      <p className="mt-3 max-w-xl text-muted">Foundation is in place. Pages come next, starting with the game page.</p>
      <Link href="/styleguide" className="mt-6 inline-flex min-h-11 items-center rounded-btn border border-accent bg-accent px-4 font-bold text-accent-ink">
        Open the style guide
      </Link>
    </Container>
  );
}
