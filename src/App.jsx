import { useState, useEffect, useRef } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import Sidebar from './components/layout/Sidebar';
import BottomNav from './components/layout/BottomNav';
import QuickAddModal from './components/QuickAddModal';
import AIChatbotDrawer from './components/AIChatbotDrawer';
import { ToastProvider, useToast } from './components/ui/Toast';
import { useFinance } from './hooks/useFinance';
import { getBudgetStatus } from './utils/budget';
import { formatCurrency } from './utils/formatters';
import DashboardPage from './pages/DashboardPage';
import TransactionsPage from './pages/TransactionsPage';
import BudgetsPage from './pages/BudgetsPage';
import GoalsPage from './pages/GoalsPage';
import AboutPage from './pages/AboutPage';
import InstallmentsPage from './pages/InstallmentsPage';
import RoutineExpensePlanner from './components/RoutineExpensePlanner';
import ProfileBankManager from './components/ProfileBankManager';

function BudgetAlertWatcher() {
  const { transactions = [], budgets = {} } = useFinance();
  const { showToast } = useToast();
  const prevSpentRef = useRef(null);

  useEffect(() => {
    const now = new Date();
    const statuses = getBudgetStatus(transactions, budgets, now.getFullYear(), now.getMonth() + 1);
    const currentMap = {};
    statuses.forEach((s) => {
      currentMap[s.category] = { spent: s.spent, limit: s.limit };
    });

    if (prevSpentRef.current !== null) {
      statuses.forEach((s) => {
        const prev = prevSpentRef.current[s.category];
        const prevSpent = prev ? prev.spent : 0;
        if (s.limit > 0 && s.spent > s.limit && s.spent > prevSpent) {
          showToast(
            `Budget exceeded for ${s.category}! Spent ${formatCurrency(s.spent)} of ${formatCurrency(s.limit)} limit.`,
            'error'
          );
        }
      });
    }
    prevSpentRef.current = currentMap;
  }, [transactions, budgets, showToast]);

  return null;
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('smartspend:theme');
      if (saved) return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
    } catch {
      return 'light';
    }
  });

  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('smartspend:theme', theme);
    } catch {
      // ignore
    }
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    document.documentElement.classList.add('ss-theme-switching');
    window.clearTimeout(window.__ssThemeTimer);
    window.__ssThemeTimer = window.setTimeout(() => {
      document.documentElement.classList.remove('ss-theme-switching');
    }, 420);
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ToastProvider>
      <BudgetAlertWatcher />
      <div className="min-h-screen flex bg-[var(--bg-page)] text-[var(--text-main)] transition-colors duration-200">
        {/* Desktop Sidebar Navigation */}
        <Sidebar
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenQuickAdd={() => setIsQuickAddOpen(true)}
          onOpenChat={() => setIsChatOpen(true)}
        />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
            <Routes>
              <Route path="/" element={<Navigate to="/transactions" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/transactions" element={<TransactionsPage />} />
              <Route path="/routine" element={<RoutineExpensePlanner />} />
              <Route path="/budgets" element={<BudgetsPage />} />
              <Route path="/goals" element={<GoalsPage />} />
              <Route path="/installments" element={<InstallmentsPage />} />
              <Route path="/profile" element={<ProfileBankManager />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="*" element={<Navigate to="/transactions" replace />} />
            </Routes>
          </main>
        </div>

        {/* Mobile Bottom Navigation Bar */}
        <BottomNav onOpenQuickAdd={() => setIsQuickAddOpen(true)} />

        {/* Floating AI Assistant Trigger Button (Bottom Right) */}
        <button
          type="button"
          onClick={() => setIsChatOpen(true)}
          aria-label="Open SmartSpend AI Chatbot"
          className="fixed bottom-20 md:bottom-6 right-6 z-40 flex items-center gap-2 px-4 py-3 rounded-full bg-brand-gradient text-white shadow-xl shadow-[#8C52FF]/30 hover:scale-105 active:scale-95 transition-all cursor-pointer font-bold text-xs sm:text-sm"
        >
          <Sparkles className="w-4 h-4 text-amber-300 animate-spin-slow" />
          <span>Ask SmartSpend AI</span>
        </button>

        {/* Global Quick Add Transaction Modal */}
        <QuickAddModal
          isOpen={isQuickAddOpen}
          onClose={() => setIsQuickAddOpen(false)}
        />

        {/* Global AI Chatbot Drawer */}
        <AIChatbotDrawer
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
        />
      </div>
    </ToastProvider>
  );
}
