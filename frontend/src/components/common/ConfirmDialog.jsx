import Modal from './Modal';

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      maxWidth="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg border cursor-pointer"
            style={{
              backgroundColor: 'var(--lwd-surface)',
              borderColor: 'var(--lwd-border)',
              color: 'var(--lwd-text)',
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm?.();
              onClose?.();
            }}
            className="px-4 py-2 text-xs font-bold rounded-lg text-white cursor-pointer"
            style={{
              backgroundColor: danger ? 'var(--lwd-danger)' : 'var(--lwd-primary)',
            }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm leading-relaxed" style={{ color: 'var(--lwd-text-secondary)' }}>
        {message}
      </p>
    </Modal>
  );
}
