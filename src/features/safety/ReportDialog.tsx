'use client';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { getApi } from '@/lib/api/client';
import type { ReportReason, TargetType } from '@/lib/types';

const reasons: { id: ReportReason; label: string }[] = [
  { id: 'spam', label: 'Spam or ads' }, { id: 'harassment', label: 'Harassment or hate' }, { id: 'inappropriate', label: 'Inappropriate content' },
  { id: 'impersonation', label: 'Fake or impersonation' }, { id: 'other', label: 'Something else' },
];

function Form({ target, onClose }: { target: { type: TargetType | 'profile'; id: string }; onClose: () => void }) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const send = useMutation({ mutationFn: () => getApi().report({ targetType: target.type, targetId: target.id, reason: reason!, details: details.trim() || undefined }) });
  if (send.isSuccess) {
    return (
      <div>
        <p className="text-[15px] text-muted">Thanks. Our team will review this report. You will not see a reply, but we read every one.</p>
        <div className="mt-6 flex justify-end"><Button variant="primary" onClick={onClose}>Done</Button></div>
      </div>
    );
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (reason) send.mutate(); }}>
      <p className="-mt-2 mb-4 text-sm text-muted">Tell us what is wrong. Reports are private and reviewed by our team.</p>
      <div role="radiogroup" aria-label="Reason" className="flex flex-col gap-2">
        {reasons.map((r) => (
          <label key={r.id} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-btn border px-4 ${reason === r.id ? 'border-accent bg-accent-soft' : 'border-line-strong'}`}>
            <input type="radio" name="reason" className="accent-[#ff6b2c]" checked={reason === r.id} onChange={() => setReason(r.id)} />{r.label}
          </label>
        ))}
      </div>
      <label htmlFor="rp-details" className="sr-only">Details</label>
      <textarea id="rp-details" rows={3} maxLength={500} placeholder="Add details (optional)" value={details} onChange={(e) => setDetails(e.target.value)}
        className="mt-3 w-full resize-y rounded-btn border border-line-strong bg-surface-2 p-3.5 text-text placeholder:text-[#71717a] focus:border-accent focus:outline-none" />
      {send.isError && <p role="alert" className="mt-2 text-sm text-danger">Could not send the report. Try again.</p>}
      <div className="mt-5 flex justify-end gap-3">
        <Button type="button" onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={!reason || send.isPending}>{send.isPending ? 'Sending…' : 'Send report'}</Button>
      </div>
    </form>
  );
}

export function ReportDialog({ open, onClose, target, title }: { open: boolean; onClose: () => void; target: { type: TargetType | 'profile'; id: string }; title: string }) {
  return <Modal open={open} onClose={onClose} title={title}>{open && <Form target={target} onClose={onClose} />}</Modal>;
}
