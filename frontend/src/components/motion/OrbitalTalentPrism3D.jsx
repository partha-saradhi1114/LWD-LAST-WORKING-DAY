import { useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';

/**
 * Lazy-loaded interactive 3D Orbital Talent Prism (Spline/Rive-inspired motion).
 * Pauses continuous orbital motion when off-screen or when prefers-reduced-motion is set.
 */
export default function OrbitalTalentPrism3D({ syncedCount = 0, activeJobs = 0 }) {
  const boxRef = useRef(null);
  const isInView = useInView(boxRef, { amount: 0.2 });
  const prefersReduced = useReducedMotion();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [pulsed, setPulsed] = useState(false);

  const handlePointerMove = (e) => {
    if (prefersReduced || !boxRef.current) return;
    const rect = boxRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 16, ry: px * 18 });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });
  const shouldAnimate = !prefersReduced && isInView;

  return (
    <div
      ref={boxRef}
      onMouseMove={handlePointerMove}
      onMouseLeave={resetTilt}
      onClick={() => {
        setPulsed(true);
        setTimeout(() => setPulsed(false), 450);
      }}
      className="relative w-28 h-28 hidden lg:flex items-center justify-center cursor-pointer select-none shrink-0"
      style={{ perspective: '700px' }}
      title="Interactive Talent Telemetry Orb"
    >
      <motion.div
        animate={{
          rotateX: tilt.rx,
          rotateY: tilt.ry,
          scale: pulsed ? 1.08 : 1,
        }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        className="relative w-24 h-24 rounded-full flex items-center justify-center"
        style={{
          transformStyle: 'preserve-3d',
          background:
            'radial-gradient(circle at 32% 30%, rgba(56, 189, 248, 0.34), rgba(21, 94, 239, 0.24) 52%, rgba(10, 30, 74, 0.85) 90%)',
          border: '1px solid rgba(96, 165, 250, 0.42)',
          boxShadow:
            'inset 0 2px 12px rgba(255, 255, 255, 0.28), 0 12px 26px -8px rgba(21, 94, 239, 0.42)',
        }}
      >
        {/* Outer rotating orbital ring */}
        <motion.div
          animate={shouldAnimate ? { rotate: 360 } : undefined}
          transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-1 rounded-full border border-dashed"
          style={{ borderColor: 'rgba(147, 197, 253, 0.65)' }}
        >
          <span
            className="w-2 h-2 rounded-full absolute -top-1 left-1/2 -translate-x-1/2"
            style={{ backgroundColor: '#38BDF8', boxShadow: '0 0 8px #38BDF8' }}
          />
        </motion.div>

        {/* Inner counter-rotating orbital ring */}
        <motion.div
          animate={shouldAnimate ? { rotate: -360 } : undefined}
          transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-3.5 rounded-full border"
          style={{ borderColor: 'rgba(255, 255, 255, 0.28)' }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full absolute -bottom-0.5 left-1/2 -translate-x-1/2"
            style={{ backgroundColor: '#10B981' }}
          />
        </motion.div>

        {/* Center 3D core badge */}
        <div
          className="relative z-10 text-center leading-none"
          style={{ transform: 'translateZ(18px)' }}
        >
          <span className="text-sm font-extrabold font-mono-code text-white tabular-nums block">
            {syncedCount}
          </span>
          <span className="text-[8px] uppercase tracking-widest text-blue-100/90 font-bold">
            {activeJobs} Jobs
          </span>
        </div>
      </motion.div>
    </div>
  );
}
