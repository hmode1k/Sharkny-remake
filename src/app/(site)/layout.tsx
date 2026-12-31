import { PageShell } from '@/components/layout/PageShell';

// Pages with the normal frame (nav, footer, tab bar). Auth and onboarding pages live outside this group.
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <PageShell>{children}</PageShell>;
}
