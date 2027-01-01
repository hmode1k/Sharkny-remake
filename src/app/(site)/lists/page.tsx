import type { Metadata } from 'next';
import { Container } from '@/components/layout/PageShell';
import { ListsIndex } from '@/features/lists/ListsIndex';

export const metadata: Metadata = { title: 'Lists', description: 'Collections of games made by the community.' };

export default function ListsPage() {
  return <Container className="py-8"><ListsIndex /></Container>;
}
