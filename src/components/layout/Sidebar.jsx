import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ArrowLeftRight,
  PiggyBank,
  Target,
  Calendar,
  CalendarClock,
  Landmark,
  Info,
  Plus,
  Sparkles,
} from 'lucide-react';
import ThemeToggle from '../ui/ThemeToggle';
import Button from '../ui/Button';

// Sidebar: theme ('light'|'dark'), onToggleTheme (function), onOpenQuickAdd (function), onOpenChat (function)
export default function Sidebar({ theme, onToggleTheme, onOpenQuickAdd, onOpenChat }) {
  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
    { to: '/routine', label: 'Work & Vacation Routine', icon: Calendar },
    { to: '/budgets', label: 'Budgets', icon: PiggyBank },
    { to: '/goals', label: 'Savings Goals', icon: Target },
    { to: '/installments', label: 'Installments', icon: CalendarClock },
    { to: '/profile', label: 'Banks & Profile', icon: Landmark },
    { to: '/about', label: 'About & Pitch', icon: Info },
  ];

  return (
    <aside
      className="hidden md:flex flex-col w-64 bg-[var(--surface-card)] border-r border-[var(--border-subtle)] min-h-screen p-5 shrink-0 sticky top-0 transition-colors"
      aria-label="Main Navigation"
    >
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-2 py-3 mb-6">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-purple-600 shadow-md">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="SpendSmart logo" className="h-6 w-6 object-contain" />
        </div>
        <div>
          <span className="text-lg font-black tracking-tight text-[var(--text-main)]">
            SmartSpend <span className="text-brand-gradient">AI</span>
          </span>
          <span className="block text-[10px] font-semibold tracking-wider uppercase text-slate-400">
            Personal Finance
          </span>
        </div>
      </div>

      {/* Quick Add CTA Button */}
      <div className="mb-4 px-1 space-y-2">
        <Button
          variant="primary"
          size="md"
          icon={Plus}
          onClick={onOpenQuickAdd}
          className="w-full justify-center shadow-lg shadow-[#8C52FF]/20"
        >
          Add Transaction
        </Button>

        {onOpenChat && (
          <button
            type="button"
            onClick={onOpenChat}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[#8C52FF] bg-[#8C52FF]/10 hover:bg-[#8C52FF]/20 transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ask AI Assistant</span>
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto pr-1" aria-label="Sidebar Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-brand-gradient text-white shadow-md shadow-[#8C52FF]/25 translate-x-1'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Footer & Theme Toggle */}
      <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between px-2">
        <span className="text-xs text-slate-500 font-medium">Theme Mode</span>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
    </aside>
  );
}
