import type { Metadata } from 'next';
import { getProfileCached } from '@/lib/api/server';
import { people } from '@/lib/api/mock-data';

type Props = { children: React.ReactNode; params: Promise<{ username: string }> };

// Mock usernames only. With the real backend this becomes a Suspense boundary (see AGENTS.md).
export const generateStaticParams = () => [{ username: 'yazan' }, ...people.map((p) => ({ username: p.username }))];

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { username } = await params;
  const p = await getProfileCached(username);
  if (!p) return { title: 'Profile not found' };
  return { title: `${p.displayName} (@${p.username})`, description: p.bio || `${p.displayName} on Sharkny`, openGraph: { title: `${p.displayName} on Sharkny`, description: p.bio || undefined } };
}

export default function UserLayout({ children }: Props) {
  return children;
}
