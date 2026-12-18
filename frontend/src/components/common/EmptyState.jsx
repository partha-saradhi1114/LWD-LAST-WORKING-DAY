import { motion } from 'motion/react';
import { LottieEmptyBeacon } from '../motion/LottieWidgets';
import { LWD_EASE } from '../motion/motionTokens';

export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: LWD_EASE }}
      className="lwd-card p-10 text-center flex flex-col items-center justify-center"
    >
      {Icon && (
        <div className="mb-3">
          <LottieEmptyBeacon size={84}>
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center border shadow-sm"
              style={{
                backgroundColor: 'var(--lwd-surface-elevated)',
                borderColor: 'var(--lwd-border)',
                color: 'var(--lwd-primary)',
              }}
            >
              <Icon className="w-6 h-6" />
            </div>
          </LottieEmptyBeacon>
        </div>
      )}
      <h3 className="text-lg font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
        {title}
      </h3>
      <p className="text-sm mt-1.5 max-w-md" style={{ color: 'var(--lwd-text-muted)' }}>
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  );
}
