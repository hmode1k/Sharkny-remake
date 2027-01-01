import type { Metadata } from 'next';
import { store } from '@/lib/api/mock-lists';
import { ListEditor } from '@/features/lists/ListEditor';

export const metadata: Metadata = { title: 'Edit list', robots: { index: false } };

// Mock ids only. With the real backend this becomes a Suspense boundary (see AGENTS.md).
export const generateStaticParams = () => [...store.keys()].map((id) => ({ id }));

export default async function EditListPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <div className="mx-auto w-full max-w-[760px] px-4 py-8 md:px-10"><ListEditor listId={id} /></div>;
}
