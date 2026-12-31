import type { Metadata } from 'next';
import { Container } from '@/components/layout/PageShell';
import { Gallery } from './Gallery';

export const metadata: Metadata = { title: 'Style guide', robots: { index: false } };

export default function StyleGuidePage() {
  return (
    <Container className="py-10">
      <h1 className="text-3xl font-bold">Style guide</h1>
      <p className="mt-2 text-muted">Every base component in one place. Internal page; not indexed.</p>
      <Gallery />
    </Container>
  );
}
