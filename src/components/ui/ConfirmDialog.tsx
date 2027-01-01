'use client';
import { Button } from './Button';
import { Modal } from './Modal';

type Props = { open: boolean; onClose: () => void; onConfirm: () => void; title: string; body: React.ReactNode; confirmLabel: string; pending?: boolean; danger?: boolean; children?: React.ReactNode };

/** Small confirm popup for destructive or lossy actions. */
export function ConfirmDialog({ open, onClose, onConfirm, title, body, confirmLabel, pending, danger = true, children }: Props) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="text-[15px] text-muted">{body}</div>
      {children}
      <div className="mt-6 flex justify-end gap-3">
        <Button type="button" onClick={onClose}>Cancel</Button>
        <Button type="button" variant={danger ? 'danger' : 'primary'} disabled={pending} onClick={onConfirm}>{pending ? 'Working…' : confirmLabel}</Button>
      </div>
    </Modal>
  );
}
