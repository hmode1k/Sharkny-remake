import { LibraryTab } from '@/features/profile/LibraryTab';

export default async function Page({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  return <LibraryTab username={username} />;
}
