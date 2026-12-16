import { ResponsiveContainer, AreaChart, Area } from 'recharts';

export default function StatSparkCard({
  icon: Icon,
  label,
  value,
  trend,
  sparkData = [18, 22, 19, 28, 26, 35, 42],
  accentColor = 'var(--lwd-primary)',
  onClick,
}) {
  const chartPoints = sparkData.map((v, i) => ({ i, v }));
  const gradientId = `spark-${label.replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <div
      onClick={onClick}
      className={`lwd-card-3d p-4 sm:p-5 flex items-center justify-between gap-3 ${
        onClick ? 'lwd-card-3d-interactive cursor-pointer' : ''
      }`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border lwd-icon-3d"
          style={{
            backgroundColor: 'var(--lwd-accent-soft)',
            borderColor: 'var(--lwd-border)',
            color: accentColor,
          }}
        >
          <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <span
              className="text-2xl font-extrabold font-display tracking-tight"
              style={{ color: 'var(--lwd-text)' }}
            >
              {value}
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
            className="text-[11px] font-bold px-2 py-0.5 rounded-full mb-1"
            style={{
              backgroundColor: 'var(--lwd-success-soft)',
              color: 'var(--lwd-success)',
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
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
