import type { Metadata } from 'next';
import { Notifications } from '@/features/notifications/Notifications';

export const metadata: Metadata = { title: 'Notifications', robots: { index: false } };

// No ads on this page.
export default function NotificationsPage() {
  return <div className="mx-auto w-full max-w-[760px] px-4 py-8 md:px-10"><Notifications /></div>;
}
