export default function LwdLogo({
  size = 'md',
  showText = true,
  onDark = false,
  className = '',
}) {
  const dims = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-10 h-10';

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <div
        className={`${dims} rounded-xl overflow-hidden shrink-0 shadow-lg ring-1 ring-white/20 flex items-center justify-center`}
        style={{ backgroundColor: '#0A1E4A' }}
      >
        <img
          src="/lwd-logo.jpg"
          alt="LWD Logo"
          className="w-full h-full object-contain scale-105"
        />
      </div>

      {showText && (
        <div className="leading-tight text-left">
          <span
            className="text-lg font-extrabold font-display tracking-tight block"
            style={{ color: onDark ? '#ffffff' : 'var(--lwd-text)' }}
          >
            LWD
          </span>
          <span
            className="text-[11px] font-medium block -mt-0.5"
            style={{ color: onDark ? 'var(--lwd-sidebar-text-muted)' : 'var(--lwd-text-muted)' }}
          >
            Last Working Day
          </span>
        </div>
      )}
    </div>
  );
}
