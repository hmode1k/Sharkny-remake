'use client';
import { useEffect, useState } from 'react';
import { Tabs } from '@/components/ui/Tabs';

const items = [
  { id: 'overview', label: 'Overview', href: '#about', section: 'about' },
  { id: 'screenshots', label: 'Screenshots', href: '#screenshots', section: 'screenshots' },
  { id: 'reviews', label: 'Reviews', href: '#reviews', section: 'reviews' },
];

/** Section tabs. The active tab follows the section that is under the sticky bar while scrolling. */
export function GameTabs() {
  const [active, setActive] = useState('overview');

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      // The section whose top has passed the sticky bar (nav 64px + tabs 44px + a little room), the lowest one wins.
      let current = items[0].id;
      let best = -Infinity;
      for (const it of items) {
        const el = document.getElementById(it.section);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        if (top <= 140 && top > best) { best = top; current = it.id; }
      }
      // At the very bottom of the page the last section is the one being read.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = 'reviews';
      setActive(current);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);

  return <Tabs label="Game sections" active={active} onChange={setActive} className="sticky top-16 z-10 bg-bg" items={items.map(({ id, label, href }) => ({ id, label, href }))} />;
}
