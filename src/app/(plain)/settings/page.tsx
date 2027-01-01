import type { Metadata } from 'next';
import { Settings } from '@/features/settings/SettingsForm';

export const metadata: Metadata = { title: 'Settings', robots: { index: false } };

// No ads on settings.
export default function SettingsPage() {
  return <div className="mx-auto w-full max-w-[980px] px-4 py-8 md:px-10"><Settings /></div>;
}
