import type { Metadata } from 'next';
import { Container } from '@/components/layout/PageShell';
import { BrowseView } from '@/features/games/BrowseView';

export const metadata: Metadata = { title: 'Browse games', description: 'Find games by platform, genre, mode and rating.' };

export default function GamesPage() {
  return (
    <Container className="py-8">
      <BrowseView />
    </Container>
  );
}
