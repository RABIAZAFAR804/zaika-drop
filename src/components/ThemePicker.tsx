import { useEffect, useRef, useState } from 'react';
import { Check, Moon, Palette, Sun } from 'lucide-react';
import { ACCENT_THEMES, useTheme } from '../contexts/ThemeContext';

interface ThemePickerProps {
  variant?: 'default' | 'overlay';
}

export function ThemePicker({ variant = 'default' }: ThemePickerProps) {
  const { mode, accent, toggleMode, setAccent } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const btnClasses =
    variant === 'overlay'
      ? 'border-white/25 bg-black/35 text-white backdrop-blur-md hover:bg-black/50'
      : 'border-light-outline-variant bg-light-surface text-light-on-surface hover:border-brand-magenta hover:text-brand-magenta';

  return (
    <div ref={containerRef} className="relative flex items-center gap-1.5">
      <button
        type="button"
        onClick={toggleMode}
        aria-label={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        title={mode === 'dark' ? 'Light mode' : 'Dark mode'}
        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${btnClasses}`}
      >
        {mode === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Choose color theme"
        aria-expanded={open}
        title="Color theme"
        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${btnClasses}`}
      >
        <Palette className="h-4 w-4" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Color themes"
          className="absolute right-0 top-11 z-50 w-56 rounded-2xl border border-light-outline-variant bg-light-surface p-3 shadow-xl"
        >
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-light-on-surface-variant">
              Color Theme
            </span>
            <button
              type="button"
              onClick={toggleMode}
              className="text-xs font-semibold text-brand-magenta hover:underline cursor-pointer"
            >
              {mode === 'dark' ? 'Use Light' : 'Use Dark'}
            </button>
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {ACCENT_THEMES.map((option) => {
              const selected = accent === option.id;
              const swatch = mode === 'dark' ? option.darkSwatch : option.swatch;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => {
                    setAccent(option.id);
                    setOpen(false);
                  }}
                  className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm font-semibold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-light-secondary-container text-brand-magenta'
                      : 'text-light-on-surface hover:bg-light-surface-container'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className="h-4 w-4 rounded-full border border-black/15 shadow-inner"
                      style={{ backgroundColor: swatch }}
                    />
                    <span>{option.label}</span>
                  </span>
                  {selected && <Check className="h-4 w-4 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
