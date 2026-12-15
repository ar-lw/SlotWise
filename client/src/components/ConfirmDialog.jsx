import { useState } from 'react';
import Modal from './ui/Modal';
import Button from './ui/Button';
import Textarea from './ui/Textarea';

/**
 * Confirmation modal with an optional reason field.
 * onConfirm receives the reason string.
 */
export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  danger = true,
  withReason = false,
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await onConfirm(withReason ? reason.trim() : undefined);
      setReason('');
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Keep it
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={handleConfirm} loading={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {withReason ? (
        <Textarea
          label="Reason (optional)"
          name="reason"
          value={reason}
          maxLength={200}
          onChange={(event) => setReason(event.target.value)}
          placeholder="For example: department meeting moved to another hall"
        />
      ) : (
        <p className="text-sm text-ink-700">This action cannot be undone.</p>
      )}
    </Modal>
  );
}
