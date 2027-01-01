import { Overview } from '@/features/profile/Overview';

export default async function ProfileOverviewPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  return <Overview username={username} />;
}
