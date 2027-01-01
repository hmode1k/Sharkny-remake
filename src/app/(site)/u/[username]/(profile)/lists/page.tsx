import { ListsTab } from '@/features/profile/ListsTab';

export default async function Page({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  return <ListsTab username={username} />;
}
