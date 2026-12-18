import { useEffect, useRef } from 'react';
import { LottieLight } from 'lottie-react';
import { useInView, useReducedMotion } from 'motion/react';

// Lightweight vector Lottie JSON: concentric expanding radar pulse in LWD Cobalt & Sky
const RADAR_PULSE_ANIMATION = {
  v: '5.7.4',
  fr: 30,
  ip: 0,
  op: 90,
  w: 120,
  h: 120,
  nm: 'LwdRadarPulse',
  ddd: 0,
  assets: [],
  layers: [
    {
      ddd: 0,
      ind: 1,
      ty: 4,
      nm: 'OuterRing',
      sr: 1,
      ks: {
        o: {
          a: 1,
          k: [
            { t: 0, s: [80], e: [0] },
            { t: 75, s: [0] },
          ],
        },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [60, 60, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: {
          a: 1,
          k: [
            { t: 0, s: [35, 35, 100], e: [100, 100, 100] },
            { t: 75, s: [100, 100, 100] },
          ],
        },
      },
      shapes: [
        {
          ty: 'el',
          p: { a: 0, k: [0, 0] },
          s: { a: 0, k: [92, 92] },
          nm: 'Ellipse1',
        },
        {
          ty: 'st',
          c: { a: 0, k: [0.082, 0.369, 0.937, 1] },
          o: { a: 0, k: 100 },
          w: { a: 0, k: 3 },
          nm: 'Stroke1',
        },
      ],
      ip: 0,
      op: 90,
      st: 0,
    },
    {
      ddd: 0,
      ind: 2,
      ty: 4,
      nm: 'InnerRing',
      sr: 1,
      ks: {
        o: {
          a: 1,
          k: [
            { t: 15, s: [85], e: [0] },
            { t: 90, s: [0] },
          ],
        },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [60, 60, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: {
          a: 1,
          k: [
            { t: 15, s: [30, 30, 100], e: [95, 95, 100] },
            { t: 90, s: [95, 95, 100] },
          ],
        },
      },
      shapes: [
        {
          ty: 'el',
          p: { a: 0, k: [0, 0] },
          s: { a: 0, k: [78, 78] },
          nm: 'Ellipse2',
        },
        {
          ty: 'st',
          c: { a: 0, k: [0.055, 0.647, 0.914, 1] },
          o: { a: 0, k: 100 },
          w: { a: 0, k: 2.5 },
          nm: 'Stroke2',
        },
      ],
      ip: 0,
      op: 90,
      st: 0,
    },
    {
      ddd: 0,
      ind: 3,
      ty: 4,
      nm: 'CoreBeacon',
      sr: 1,
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [60, 60, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: {
          a: 1,
          k: [
            { t: 0, s: [92, 92, 100], e: [108, 108, 100] },
            { t: 45, s: [108, 108, 100], e: [92, 92, 100] },
            { t: 90, s: [92, 92, 100] },
          ],
        },
      },
      shapes: [
        {
          ty: 'el',
          p: { a: 0, k: [0, 0] },
          s: { a: 0, k: [22, 22] },
          nm: 'CoreDot',
        },
        {
          ty: 'fl',
          c: { a: 0, k: [0.082, 0.369, 0.937, 1] },
          o: { a: 0, k: 100 },
          nm: 'FillCore',
        },
      ],
      ip: 0,
      op: 90,
      st: 0,
    },
  ],
};

/**
 * Viewport-paused Lottie wrapper for empty states and live beacons.
 */
export function LottieEmptyBeacon({ size = 84, children }) {
  const containerRef = useRef(null);
  const lottieRef = useRef(null);
  const isInView = useInView(containerRef, { amount: 0.2 });
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!lottieRef.current) return;
    if (prefersReduced || !isInView) {
      lottieRef.current.pause();
    } else {
      lottieRef.current.play();
    }
  }, [isInView, prefersReduced]);

  return (
    <div
      ref={containerRef}
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <LottieLight
        lottieRef={lottieRef}
        src={RADAR_PULSE_ANIMATION}
        loop={!prefersReduced}
        autoplay={!prefersReduced}
        style={{ width: size, height: size, opacity: 0.9 }}
      />
      {children && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          {children}
        </div>
      )}
    </div>
  );
}

export function LottieStatusBeacon({ size = 22 }) {
  const ref = useRef(null);
  const lottieRef = useRef(null);
  const isInView = useInView(ref, { amount: 0.2 });
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!lottieRef.current) return;
    if (prefersReduced || !isInView) {
      lottieRef.current.pause();
    } else {
      lottieRef.current.play();
    }
  }, [isInView, prefersReduced]);

  return (
    <span ref={ref} className="inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <LottieLight
        as="span"
        lottieRef={lottieRef}
        src={RADAR_PULSE_ANIMATION}
        loop={!prefersReduced}
        autoplay={!prefersReduced}
        style={{ width: size, height: size }}
      />
    </span>
  );
}
