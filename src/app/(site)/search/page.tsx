import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SearchView } from '@/features/search/SearchView';

export const metadata: Metadata = { title: 'Search', robots: { index: false } };

export default function SearchPage() {
  return <Suspense><SearchView /></Suspense>;
}
