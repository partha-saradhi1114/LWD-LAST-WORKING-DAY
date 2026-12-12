import { createContext, useContext, useEffect, useState } from 'react';

export const LWD_THEMES = [
  {
    id: 'light',
    name: 'Light',
    tagline: 'Deep Navy • Cobalt Blue • Crisp Mist',
    personality: 'Bright enterprise workspace with high-clarity cards',
    swatches: ['#0a1e4a', '#155eef', '#e1ecfe', '#f4f7fb'],
    isDark: false,
  },
  {
    id: 'dark',
    name: 'Dark',
    tagline: 'Midnight Navy • Slate • Luminous Cobalt',
    personality: 'Low-glare dark mode appearance for extended recruiting',
    swatches: ['#070d1a', '#0f172a', '#3b82f6', '#60a5fa'],
    isDark: true,
  },
];

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('lwd_theme');
    if (saved === 'dark') return 'dark';
    return 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('lwd_theme', theme);
  }, [theme]);

  const toggleAppearance = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const currentTheme = LWD_THEMES.find((t) => t.id === theme) || LWD_THEMES[0];

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        toggleAppearance,
        isDark: theme === 'dark',
        currentTheme,
        themes: LWD_THEMES,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
