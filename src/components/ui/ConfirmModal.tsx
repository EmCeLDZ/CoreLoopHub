'use client';

import React, { useState } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  onConfirm: () => Promise<unknown> | unknown;
  onClose: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Potwierdź',
  cancelLabel = 'Anuluj',
  variant = 'danger',
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      closeOnBackdrop={false}
      title={title}
      maxWidth="md"
    >
      <div className="space-y-5">
        <div
          className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm leading-relaxed ${
            variant === 'danger'
              ? 'border-red-500/35 bg-red-950/20 text-red-100'
              : 'border-amber-500/35 bg-amber-950/20 text-amber-100'
          }`}
        >
          {variant === 'danger' ? (
            <Trash2 className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          )}
          <p>{description}</p>
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={variant === 'danger' ? 'danger' : 'primary'}
            onClick={handleConfirm}
            disabled={busy}
          >
            {busy ? 'Wykonywanie...' : confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
