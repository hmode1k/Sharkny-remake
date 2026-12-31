'use client';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Pill, StatusPill } from '@/components/ui/Pill';
import { Avatar } from '@/components/ui/Avatar';
import { Switch } from '@/components/ui/Switch';
import { Input } from '@/components/ui/Input';
import { Tabs } from '@/components/ui/Tabs';
import { Modal } from '@/components/ui/Modal';
import { StarRating } from '@/components/ui/StarRating';
import { CoverImage } from '@/components/ui/CoverImage';
import { AdSlot } from '@/components/ads/AdSlot';
import type { LibraryStatus } from '@/lib/types';

const statuses: LibraryStatus[] = ['playing', 'completed', 'backlog', 'on_hold', 'dropped'];
const swatches = ['bg', 'surface-1', 'surface-2', 'surface-3', 'line', 'line-strong', 'muted', 'accent', 'accent-light', 'danger'];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10 rounded-card border border-line bg-surface-1 p-5">
      <h2 className="mb-4 text-lg font-bold">{title}</h2>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

export function Gallery() {
  const [chip, setChip] = useState('PC');
  const [sw, setSw] = useState(true);
  const [rating, setRating] = useState<number | null>(9);
  const [tab, setTab] = useState('overview');
  const [open, setOpen] = useState(false);

  return (
    <>
      <Section title="Colors">
        {swatches.map((s) => (
          <div key={s} className="w-28 text-xs text-muted">
            <div className={`h-12 rounded-lg border border-line-strong bg-${s}`} style={{ background: `var(--color-${s})` }} />
            {s}
          </div>
        ))}
      </Section>
      <Section title="Buttons (min height 44px)">
        <Button variant="primary">Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">+ Add</Button>
        <Button variant="danger">Remove</Button>
        <Button variant="ghost">Cancel</Button>
        <Button variant="primary" disabled>Disabled</Button>
        <Button href="/games" variant="secondary"><Plus size={16} aria-hidden /> Link button</Button>
      </Section>
      <Section title="Status pills and pills">
        {statuses.map((s) => <StatusPill key={s} status={s} />)}
        <Pill>PC</Pill><Pill>Roguelike</Pill><Pill>Follows you</Pill>
      </Section>
      <Section title="Chips">
        {['PC', 'PlayStation', 'Xbox', 'Switch'].map((c) => <Chip key={c} selected={chip === c} onClick={() => setChip(c)}>{c}</Chip>)}
      </Section>
      <Section title="Star rating (half stars; value stored 1..10)">
        <StarRating value={rating} onChange={setRating} size={32} />
        <span className="font-display text-xl font-bold">{rating ? rating / 2 : '–'}</span>
        <span className="text-sm text-muted">read-only:</span>
        <StarRating value={7} size={16} />
      </Section>
      <Section title="Avatar, switch, input">
        <Avatar name="Yazan" size={48} ring />
        <Avatar name="Mira" size={48} />
        <Avatar name="Sam" size={48} />
        <Switch checked={sw} onChange={setSw} label="Show on profile" />
        <Input label="Username" defaultValue="nyx.plays" hint="3-20 letters, numbers, dots or underscores" className="w-64" />
        <Input label="Email" defaultValue="not-an-email" error="Enter a valid email" className="w-64" />
      </Section>
      <Section title="Tabs">
        <div className="w-full">
          <Tabs label="Demo tabs" active={tab} onChange={setTab} items={[{ id: 'overview', label: 'Overview' }, { id: 'library', label: 'Library', count: 86 }, { id: 'reviews', label: 'Reviews', count: 24 }]} />
        </div>
      </Section>
      <Section title="Covers">
        <CoverImage alt="Hades" className="w-28" />
        <CoverImage alt="Celeste" className="w-20" />
      </Section>
      <Section title="Modal (bottom sheet on phone)">
        <Button variant="primary" onClick={() => setOpen(true)}>Open modal</Button>
        <Modal open={open} onClose={() => setOpen(false)} title="Remove from library?">
          <p className="text-muted">Hades will be removed from your library. Your rating and play time for it will be lost.</p>
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => setOpen(false)}>Remove game</Button>
          </div>
        </Modal>
      </Section>
      <Section title="Ad slots">
        <AdSlot name="game-sidebar" />
        <AdSlot name="feed" />
      </Section>
    </>
  );
}
