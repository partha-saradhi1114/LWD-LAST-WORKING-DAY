import { useEffect } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { modalBackdropVariants, modalPanelVariants } from '../motion/motionTokens';

export default function Modal({ open, onClose, title, subtitle, maxWidth = 'max-w-2xl', children, footer }) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          variants={modalBackdropVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose?.();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overscroll-contain"
        >
          <motion.div
            variants={modalPanelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className={`w-full ${maxWidth} lwd-card overflow-hidden flex flex-col max-h-[88vh]`}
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
              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                onClick={onClose}
                className="p-1.5 rounded-lg hover:opacity-80 cursor-pointer"
                style={{ backgroundColor: 'var(--lwd-surface-muted)', color: 'var(--lwd-text-secondary)' }}
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 min-h-0 overscroll-contain">{children}</div>

            {footer && (
              <div
                className="px-5 py-3.5 border-t flex items-center justify-end gap-2.5"
                style={{ borderColor: 'var(--lwd-border)', backgroundColor: 'var(--lwd-surface-muted)' }}
              >
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
