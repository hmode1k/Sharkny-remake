import type { Metadata } from 'next';
import { Container } from '@/components/layout/PageShell';
import { store } from '@/lib/api/mock-lists';
import { getListCached } from '@/lib/api/server';
import { ListView } from '@/features/lists/ListView';

type Props = { params: Promise<{ id: string }> };

// Mock ids only. With the real backend this becomes a Suspense boundary (see AGENTS.md).
export const generateStaticParams = () => [...store.keys()].map((id) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const l = await getListCached(id);
  if (!l) return { title: 'List' };
  return { title: `${l.title} by @${l.owner}`, description: l.description || `A list by @${l.owner} on Sharkny`, openGraph: { title: `${l.title} on Sharkny`, description: l.description || undefined } };
}

// The list itself loads in the browser, so lists made in this session also work with the mock data.
export default async function ListPage({ params }: Props) {
  const { id } = await params;
  return <Container className="py-8"><ListView id={id} /></Container>;
}
