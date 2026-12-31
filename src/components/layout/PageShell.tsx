import { TopNav } from './TopNav';
import { BottomTabBar } from './BottomTabBar';
import { Footer } from './Footer';

/** Standard page frame: top nav, content, footer, and the phone tab bar. */
export function PageShell({ children, showFooterAd = true }: { children: React.ReactNode; showFooterAd?: boolean }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <TopNav />
      <main className="flex-1">{children}</main>
      <Footer showAd={showFooterAd} />
      <BottomTabBar />
    </div>
  );
}

/** Centered content column: max width 1280px, 40px side padding (16px on phone). */
export function Container({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-page px-4 md:px-10 ${className}`}>{children}</div>;
}
