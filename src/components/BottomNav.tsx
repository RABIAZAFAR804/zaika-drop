import { Bike, Home, ReceiptText, ShieldCheck, Store } from 'lucide-react';
import { Screen } from '../types/app';

interface BottomNavProps {
  screen: Screen;
  isAdmin: boolean;
  userRole?: string;
  activeOrderCount: number;
  onNavigate: (screen: Screen) => void;
}

export function BottomNav({ screen, isAdmin, userRole, activeOrderCount, onNavigate }: BottomNavProps) {
  const navItems: { id: Screen; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'tracking', label: 'Orders', icon: ReceiptText },
    isAdmin
      ? { id: 'admin', label: 'Admin', icon: ShieldCheck }
      : userRole === 'rider'
        ? { id: 'rider', label: 'Rider', icon: Bike }
        : { id: 'partner', label: 'Partner', icon: Store },
  ];

  return (
    <nav
      aria-label="Main navigation"
      className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-3 items-center border-t border-light-outline-variant bg-light-surface/95 px-4 py-2 shadow-sm backdrop-blur-lg md:hidden"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = screen === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => onNavigate(item.id)}
            className={`relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              active
                ? 'text-brand-magenta'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <span className="relative">
              <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
              {item.id === 'tracking' && activeOrderCount > 0 && (
                <span className="absolute -right-2 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-magenta px-1 text-[10px] font-bold text-on-brand-magenta tabular-nums">
                  {activeOrderCount}
                </span>
              )}
            </span>
            <span className="text-xs font-semibold leading-none">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
