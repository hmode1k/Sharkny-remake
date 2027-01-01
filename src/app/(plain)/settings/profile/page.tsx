import type { Metadata } from 'next';
import { EditProfile } from '@/features/settings/EditProfileForm';

export const metadata: Metadata = { title: 'Edit profile', robots: { index: false } };

// No ads on this page (settings and edit pages never show ads).
export default function EditProfilePage() {
  return (
    <div className="mx-auto w-full max-w-[760px] px-4 py-8 md:px-10">
      <EditProfile />
    </div>
  );
}
