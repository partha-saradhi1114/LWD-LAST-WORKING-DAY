import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, subtitle, maxWidth = 'max-w-2xl', children, footer }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div
        className={`w-full ${maxWidth} lwd-card overflow-hidden flex flex-col max-h-[90vh]`}
        style={{ backgroundColor: 'var(--lwd-surface-elevated)' }}
      >
        <div
          className="px-5 py-4 border-b flex items-start justify-between gap-4"
          style={{ borderColor: 'var(--lwd-border)' }}
        >
          <div>
            <h3 className="text-lg font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:opacity-80 cursor-pointer"
            style={{ backgroundColor: 'var(--lwd-surface-muted)', color: 'var(--lwd-text-secondary)' }}
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">{children}</div>

        {footer && (
          <div
            className="px-5 py-3.5 border-t flex items-center justify-end gap-2.5"
            style={{ borderColor: 'var(--lwd-border)', backgroundColor: 'var(--lwd-surface-muted)' }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
