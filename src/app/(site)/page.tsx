import { Container } from '@/components/layout/PageShell';
import { HomeView } from '@/features/feed/HomeView';

export default function HomePage() {
  return <Container className="py-8"><HomeView /></Container>;
}
