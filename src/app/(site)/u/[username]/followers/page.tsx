import { PeopleList } from '@/features/profile/PeopleList';

export default async function Page({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  return <PeopleList username={username} kind="followers" />;
}
