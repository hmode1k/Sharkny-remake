import type { Metadata } from 'next';
import { AuthForm } from '@/features/auth/AuthForm';

export const metadata: Metadata = { title: 'Sign up' };
export default function Page() {
  return <AuthForm mode="signup" />;
}
