'use client';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { getApi } from '@/lib/api/client';

const schema = z.object({ name: z.string().trim().min(2, 'Enter the game name').max(120), link: z.string().trim().refine((v) => !v || /^https?:\/\/\S+\.\S+/.test(v), 'Enter a full link starting with https://') });
const field = 'min-h-[46px] w-full rounded-btn border bg-surface-2 px-3.5 text-text placeholder:text-[#71717a] focus:border-accent focus:outline-none';

function Form({ initialName, onClose }: { initialName: string; onClose: () => void }) {
  const [name, setName] = useState(initialName);
  const [link, setLink] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const send = useMutation({ mutationFn: () => getApi().requestGame({ name: name.trim(), link: link.trim() || undefined }) });
  if (send.isSuccess) return <div><p className="text-[15px] text-muted">Thanks. We will try to add it and let you know in your notifications.</p><div className="mt-6 flex justify-end"><Button variant="primary" onClick={onClose}>Done</Button></div></div>;
  return (
    <form noValidate onSubmit={(e) => {
      e.preventDefault();
      const r = schema.safeParse({ name, link });
      if (!r.success) return setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])));
      setErrors({}); send.mutate();
    }}>
      <p className="-mt-2 mb-4 text-sm text-muted">Could not find it? Tell us and we will try to add it.</p>
      <label htmlFor="rg-name" className="text-[13px] font-semibold text-muted">Game name</label>
      <input id="rg-name" autoFocus className={`${field} mt-2 ${errors.name ? 'border-danger' : 'border-line-strong'}`} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} />
      {errors.name && <p role="alert" className="mt-1 text-sm text-danger">{errors.name}</p>}
      <label htmlFor="rg-link" className="mt-4 block text-[13px] font-semibold text-muted">Link (Steam, store page)</label>
      <input id="rg-link" inputMode="url" placeholder="https://" className={`${field} mt-2 ${errors.link ? 'border-danger' : 'border-line-strong'}`} value={link} onChange={(e) => setLink(e.target.value)} aria-invalid={!!errors.link} />
      {errors.link && <p role="alert" className="mt-1 text-sm text-danger">{errors.link}</p>}
      {send.isError && <p role="alert" className="mt-2 text-sm text-danger">Could not send the request. Try again.</p>}
      <div className="mt-5 flex justify-end gap-3"><Button type="button" onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" disabled={send.isPending}>{send.isPending ? 'Sending…' : 'Send request'}</Button></div>
    </form>
  );
}

export function RequestGameDialog({ open, onClose, initialName = '' }: { open: boolean; onClose: () => void; initialName?: string }) {
  return <Modal open={open} onClose={onClose} title="Request a game">{open && <Form initialName={initialName} onClose={onClose} />}</Modal>;
}
