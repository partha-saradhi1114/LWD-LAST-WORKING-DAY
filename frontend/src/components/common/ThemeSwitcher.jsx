import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export default function ThemeSwitcher() {
  const { isDark, toggleAppearance } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleAppearance}
      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full border transition cursor-pointer hover:opacity-90"
      style={{
        backgroundColor: 'var(--lwd-surface-muted)',
        borderColor: 'var(--lwd-border)',
        color: 'var(--lwd-text)',
      }}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
    >
      {isDark ? (
        <>
          <Sun className="w-3.5 h-3.5" style={{ color: 'var(--lwd-warning)' }} />
          <span className="hidden sm:inline">Light</span>
        </>
      ) : (
        <>
          <Moon className="w-3.5 h-3.5" style={{ color: 'var(--lwd-primary)' }} />
          <span className="hidden sm:inline">Dark</span>
        </>
      )}
    </button>
  );
}
