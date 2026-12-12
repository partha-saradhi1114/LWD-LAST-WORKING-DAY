export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="lwd-card p-10 text-center flex flex-col items-center justify-center">
      {Icon && (
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
          style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-primary)' }}
        >
          <Icon className="w-7 h-7" />
        </div>
      )}
      <h3 className="text-lg font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
        {title}
      </h3>
      <p className="text-sm mt-1.5 max-w-md" style={{ color: 'var(--lwd-text-muted)' }}>
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
