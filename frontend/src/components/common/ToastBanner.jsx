import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { toastVariants } from '../motion/motionTokens';

export default function ToastBanner() {
  const { toast } = useWorkspace();
  const isErr = toast?.type === 'error';
  const isInfo = toast?.type === 'info';

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          variants={toastVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed bottom-5 right-5 z-[60] max-w-sm"
        >
          <div
            className="px-4 py-3 rounded-xl shadow-xl border flex items-center gap-2.5"
            style={{
              backgroundColor: 'var(--lwd-surface-elevated)',
              borderColor: isErr
                ? 'var(--lwd-danger)'
                : isInfo
                  ? 'var(--lwd-primary)'
                  : 'var(--lwd-success)',
              color: 'var(--lwd-text)',
            }}
          >
            {isErr ? (
              <AlertCircle className="w-4 h-4 shrink-0" style={{ color: 'var(--lwd-danger)' }} />
            ) : isInfo ? (
              <Info className="w-4 h-4 shrink-0" style={{ color: 'var(--lwd-primary)' }} />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--lwd-success)' }} />
            )}
            <p className="text-xs font-semibold">{toast.message}</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
