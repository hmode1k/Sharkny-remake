import Link from 'next/link';
import { AdSlot } from '@/components/ads/AdSlot';
import { Logo } from './Logo';

/** Site footer with the footer ad (hide the ad on pages where ads are not allowed: pass showAd={false}). */
export function Footer({ showAd = true }: { showAd?: boolean }) {
  return (
    <footer className="mt-12 border-t border-line">
      <div className="mx-auto max-w-page px-4 py-8 md:px-10">
        {showAd && <AdSlot name="footer" className="mb-8" />}
        <div className="flex flex-col gap-4 text-sm text-muted md:flex-row md:items-center md:justify-between">
          <Logo />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/about" className="hover:text-text">About</Link>
            <Link href="/terms" className="hover:text-text">Terms</Link>
            <Link href="/privacy" className="hover:text-text">Privacy</Link>
            <Link href="/contact" className="hover:text-text">Contact</Link>
          </nav>
          <p>Game data from IGDB. © Sharkny</p>
        </div>
      </div>
    </footer>
  );
}
