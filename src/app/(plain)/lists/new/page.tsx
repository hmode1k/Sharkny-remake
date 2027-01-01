import type { Metadata } from 'next';
import { ListEditor } from '@/features/lists/ListEditor';

export const metadata: Metadata = { title: 'New list', robots: { index: false } };

// No ads on edit pages.
export default function NewListPage() {
  return <div className="mx-auto w-full max-w-[760px] px-4 py-8 md:px-10"><ListEditor /></div>;
}
