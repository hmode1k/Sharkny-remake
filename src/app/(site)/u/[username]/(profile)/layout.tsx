import { ProfileHeader } from '@/features/profile/ProfileHeader';

export default async function ProfileLayout({ children, params }: { children: React.ReactNode; params: Promise<{ username: string }> }) {
  const { username } = await params;
  return <ProfileHeader username={username}>{children}</ProfileHeader>;
}
