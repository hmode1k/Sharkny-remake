import { ReviewsTab } from '@/features/profile/ReviewsTab';

export default async function Page({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  return <ReviewsTab username={username} />;
}
