import { cn } from '@/lib/utils';

export type AdSlotName =
  | 'game-sidebar' | 'profile-sidebar' | 'home-sidebar' | 'search-sidebar' | 'list-sidebar'
  | 'game-reviews' | 'feed' | 'profile-reviews' | 'profile-lists' | 'profile-activity' | 'search-results' | 'list-games'
  | 'library-inline' | 'browse-inline' | 'footer';

type Spec = { w: number; h: number; wPhone?: number; hPhone?: number };
const rect: Spec = { w: 300, h: 250 };
const specs: Record<AdSlotName, Spec> = {
  'game-sidebar': rect, 'profile-sidebar': rect, 'home-sidebar': rect, 'search-sidebar': rect, 'list-sidebar': rect,
  'game-reviews': { w: 0, h: 96 }, feed: { w: 0, h: 96 }, 'profile-reviews': { w: 0, h: 96 }, 'profile-lists': { w: 0, h: 96 },
  'profile-activity': { w: 0, h: 96 }, 'search-results': { w: 0, h: 96 }, 'list-games': { w: 0, h: 96 },
  'library-inline': { w: 728, h: 90, wPhone: 320, hPhone: 100 },
  'browse-inline': { w: 728, h: 90, wPhone: 320, hPhone: 100 },
  footer: { w: 728, h: 90, wPhone: 320, hPhone: 100 },
};

/**
 * Ad placeholder. Development: dashed box labeled ADVERTISEMENT with size and name.
 * Production: the Adsterra code is added later inside this component (one place).
 * The height is always reserved so ads never shift the layout.
 * NEVER render on: login, signup, onboarding, settings, edit pages, notifications, modals, 404.
 */
export function AdSlot({ name, className }: { name: AdSlotName; className?: string }) {
  const s = specs[name];
  const native = s.w === 0;
  const label = native ? 'Native ad' : `${s.w} × ${s.h}`;
  return (
    <aside
      aria-label="Advertisement"
      data-ad-slot={name}
      className={cn(
        'mx-auto flex w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line-strong bg-surface-1/60 text-center text-muted',
        native ? 'max-w-none' : '',
        className,
      )}
      style={{ maxWidth: native ? undefined : s.w, minHeight: s.hPhone ?? s.h }}
    >
      <span className="text-[11px] font-semibold tracking-[0.08em]">ADVERTISEMENT</span>
      <span className="text-xs">{label} · AdSlot name=&quot;{name}&quot;</span>
    </aside>
  );
}
