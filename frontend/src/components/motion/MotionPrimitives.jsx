import { useEffect, useRef, useState } from 'react';
import { animate, motion, useInView, useReducedMotion } from 'motion/react';
import { LWD_EASE, pageTransitionVariants } from './motionTokens';

/**
 * Smooth number count-up animation with intersection pause & reduced-motion support.
 */
export function AnimatedCounter({ value = 0, duration = 0.85, prefix = '', suffix = '' }) {
  const numericTarget = Number(value);
  const isNumeric = Number.isFinite(numericTarget);
  const prefersReduced = useReducedMotion();
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.2 });
  const [displayVal, setDisplayVal] = useState(isNumeric ? numericTarget : value);

  useEffect(() => {
    if (!isNumeric) {
      setDisplayVal(value);
      return;
    }
    if (prefersReduced || !isInView) {
      setDisplayVal(numericTarget);
      return;
    }

    const controls = animate(0, numericTarget, {
      duration,
      ease: LWD_EASE,
      onUpdate: (latest) => setDisplayVal(Math.round(latest)),
    });
    return () => controls.stop();
  }, [numericTarget, isNumeric, isInView, prefersReduced, duration, value]);

  if (!isNumeric) {
    return (
      <span ref={ref} className="tabular-nums">
        {prefix}
        {value}
        {suffix}
      </span>
    );
  }

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {displayVal}
      {suffix}
    </span>
  );
}

/**
 * Route-level entrance transition wrapper.
 */
export function MotionPage({ children, className = '' }) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="initial"
      animate="animate"
      exit="exit"
      variants={pageTransitionVariants}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Viewport-aware reveal container that only animates when visible.
 */
export function MotionSection({ children, delay = 0, className = '' }) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0.95, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.04 }}
      transition={{ duration: 0.32, delay, ease: LWD_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Lightweight skeleton loader card for async hydration states.
 */
export function SkeletonCard({ rows = 3, className = '' }) {
  return (
    <div className={`lwd-card p-5 space-y-3 ${className}`} aria-busy="true" aria-label="Loading content">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl lwd-skeleton shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3.5 w-1/3 rounded lwd-skeleton" />
          <div className="h-2.5 w-1/2 rounded lwd-skeleton" />
        </div>
      </div>
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="h-3 rounded lwd-skeleton"
          style={{ width: `${Math.max(45, 92 - idx * 14)}%` }}
        />
      ))}
    </div>
  );
}
