import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

export type ThemeMode = 'light' | 'dark';
export type AccentTheme = 'forest' | 'magenta' | 'sunset' | 'plum';

export interface AccentOption {
  id: AccentTheme;
  label: string;
  swatch: string;
  darkSwatch: string;
}

export const ACCENT_THEMES: AccentOption[] = [
  { id: 'forest', label: 'Forest Green', swatch: '#14532D', darkSwatch: '#1F7A47' },
  { id: 'magenta', label: 'Berry Pink', swatch: '#C2185B', darkSwatch: '#BE185D' },
  { id: 'sunset', label: 'Sunset Spice', swatch: '#C2410C', darkSwatch: '#C2410C' },
  { id: 'plum', label: 'Royal Plum', swatch: '#6D28D9', darkSwatch: '#6D28D9' },
];

const THEME_STORAGE_KEY = 'zaikadrop_theme_v1';

interface ThemeContextValue {
  mode: ThemeMode;
  accent: AccentTheme;
  toggleMode: () => void;
  setMode: (mode: ThemeMode) => void;
  setAccent: (accent: AccentTheme) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function loadTheme(): { mode: ThemeMode; accent: AccentTheme } {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<{ mode: ThemeMode; accent: AccentTheme }>;
      return {
        mode: parsed.mode === 'dark' ? 'dark' : 'light',
        accent:
          parsed.accent === 'magenta' ||
          parsed.accent === 'sunset' ||
          parsed.accent === 'plum'
            ? parsed.accent
            : 'forest',
      };
    }
  } catch {
    // ignore storage errors
  }
  return { mode: 'light', accent: 'forest' };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<{ mode: ThemeMode; accent: AccentTheme }>(loadTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme.mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-accent', theme.accent);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(theme));
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleMode = () =>
    setTheme((prev) => ({ ...prev, mode: prev.mode === 'light' ? 'dark' : 'light' }));

  const setMode = (mode: ThemeMode) => setTheme((prev) => ({ ...prev, mode }));
  const setAccent = (accent: AccentTheme) => setTheme((prev) => ({ ...prev, accent }));

  return (
    <ThemeContext.Provider value={{ mode: theme.mode, accent: theme.accent, toggleMode, setMode, setAccent }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
