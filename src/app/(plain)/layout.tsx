import { PageShell } from '@/components/layout/PageShell';

/** Pages that never show ads: settings, edit pages, login, onboarding, notifications. */
export default function PlainLayout({ children }: { children: React.ReactNode }) {
  return <PageShell showFooterAd={false}>{children}</PageShell>;
}
