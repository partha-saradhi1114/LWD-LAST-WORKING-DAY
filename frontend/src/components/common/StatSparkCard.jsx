import { ResponsiveContainer, AreaChart, Area } from 'recharts';
import { motion, useReducedMotion } from 'motion/react';
import { AnimatedCounter } from '../motion/MotionPrimitives';
import { LWD_EASE, LWD_SPRING_SNAPPY } from '../motion/motionTokens';

export default function StatSparkCard({
  icon: Icon,
  label,
  value,
  trend,
  sparkData = [18, 22, 19, 28, 26, 35, 42],
  accentColor = 'var(--lwd-primary)',
  index = 0,
  onClick,
}) {
  const prefersReduced = useReducedMotion();
  const chartPoints = sparkData.map((v, i) => ({ i, v }));
  const gradientId = `spark-${label.replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, delay: index * 0.06, ease: LWD_EASE }}
      whileHover={prefersReduced || !onClick ? undefined : { y: -3 }}
      whileTap={prefersReduced || !onClick ? undefined : { scale: 0.99 }}
      onClick={onClick}
      className={`lwd-card-3d relative overflow-hidden p-4 sm:p-5 flex items-center justify-between gap-3 group ${
        onClick ? 'lwd-card-3d-interactive cursor-pointer' : ''
      }`}
      style={{
        background: `linear-gradient(145deg, color-mix(in srgb, ${accentColor} 8%, var(--lwd-surface)) 0%, var(--lwd-surface) 78%)`,
        borderColor: `color-mix(in srgb, ${accentColor} 22%, var(--lwd-border))`,
      }}
    >
      <span
        className="absolute top-0 left-0 right-0 h-[3px]"
        style={{ background: `linear-gradient(90deg, ${accentColor}, color-mix(in srgb, ${accentColor} 45%, #38bdf8))` }}
      />
      <div className="flex items-center gap-3.5 min-w-0">
        <motion.div
          whileHover={prefersReduced ? undefined : { scale: 1.08, rotate: 4 }}
          transition={LWD_SPRING_SNAPPY}
          className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border lwd-icon-3d"
          style={{
            backgroundColor: `color-mix(in srgb, ${accentColor} 14%, var(--lwd-surface))`,
            borderColor: `color-mix(in srgb, ${accentColor} 28%, var(--lwd-border))`,
            color: accentColor,
          }}
        >
          <Icon className="w-5 h-5" />
        </motion.div>
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <span
              className="text-2xl font-extrabold font-display tracking-tight tabular-nums"
              style={{ color: 'var(--lwd-text)' }}
            >
              <AnimatedCounter value={value} />
            </span>
          </div>
          <p className="text-xs font-semibold truncate mt-0.5" style={{ color: 'var(--lwd-text-secondary)' }}>
            {label}
          </p>
        </div>
      </div>

      <div className="flex flex-col items-end shrink-0">
        {trend && (
          <span
            className="text-[11px] font-bold px-2 py-0.5 rounded-full mb-1 border"
            style={{
              backgroundColor: `color-mix(in srgb, ${accentColor} 14%, var(--lwd-surface))`,
              borderColor: `color-mix(in srgb, ${accentColor} 28%, transparent)`,
              color: accentColor,
            }}
          >
            {trend}
          </span>
        )}
        <div className="w-20 h-9">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartPoints}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={accentColor} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={accentColor} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke={accentColor}
                strokeWidth={2.2}
                fill={`url(#${gradientId})`}
                isAnimationActive={!prefersReduced}
                animationDuration={850}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
}
