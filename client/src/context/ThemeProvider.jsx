import { useEffect, useState } from 'react';
import { ThemeContext } from './ThemeContext.jsx';

const STORAGE_KEY = 'studysync_theme';

function getResolvedTheme(mode) {
  if (mode === 'dark' || mode === 'light') return mode;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    if (typeof window === 'undefined') return 'light';
    try {
      const value = window.localStorage.getItem(STORAGE_KEY);
      return ['light', 'dark', 'system'].includes(value) ? value : 'light';
    } catch {
      return 'light';
    }
  });

  const [systemTheme, setSystemTheme] = useState(() => getResolvedTheme('system'));
  const resolvedTheme = theme === 'system' ? systemTheme : theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Private browsing can disable storage. Keep the in-memory selection.
    }
  }, [theme, resolvedTheme]);

  useEffect(() => {
    if (theme !== 'system' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => setSystemTheme(mq.matches ? 'dark' : 'light');
    handler();
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [theme]);

  const setTheme = setThemeState;

  const toggleTheme = () => {
    setThemeState((prev) => (getResolvedTheme(prev) === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
