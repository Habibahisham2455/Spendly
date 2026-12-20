import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, PiggyBank, Target, Calendar, Landmark, Briefcase, Sun, ArrowUpRight } from 'lucide-react';
import { useFinance } from '../hooks/useFinance';
import {
  getMonthlyTotals,
  getByCategory,
  getMonthCalendarStats,
  calculateRoutineMonthlyExpense,
} from '../utils/calculations';
import { getCategoryAlerts, getBudgetStatus } from '../utils/budget';
import { getInsights } from '../utils/insights';
import { getGoalProgress } from '../utils/goals';
import { formatCurrency } from '../utils/formatters';
import PageHeader from '../components/layout/PageHeader';
import DashboardHero from '../components/DashboardHero';
import CategoryChart from '../components/CategoryChart';
import MonthlyBarChart from '../components/MonthlyBarChart';
import AlertBanner from '../components/AlertBanner';
import InsightList from '../components/InsightList';
import RecentTransactions from '../components/RecentTransactions';
import QuickAddModal from '../components/QuickAddModal';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import ProgressBar from '../components/ui/ProgressBar';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { transactions, budgets, goals, routineExpenses = [], bankAccounts = [] } = useFinance();
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);

  // Compute for current active month (e.g. Nov 2026)
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  const { income, expenses, balance } = getMonthlyTotals(transactions, year, month);

  // Month stats & 5-day work vs 2-day vacation calculation
  const stats = getMonthCalendarStats(year, month);
  const dailyWorkCost = routineExpenses
    .filter((r) => r.days?.length === 5 && r.days?.every((d) => d >= 1 && d <= 5))
    .reduce((sum, r) => sum + r.cost, 0);
  const dailyVacationCost = routineExpenses
    .filter((r) => r.days?.length === 2 && r.days?.every((d) => d === 0 || d === 6))
    .reduce((sum, r) => sum + r.cost, 0);

  const routineProjection = calculateRoutineMonthlyExpense({
    workdayDailyCost: dailyWorkCost,
    weekendDailyCost: dailyVacationCost,
    year,
    month,
  });

  // Current month transactions
  const currentMonthTx = transactions.filter((tx) => {
    const d = new Date(tx.date);
    return d.getFullYear() === year && d.getMonth() + 1 === month;
  });

  const byCategory = getByCategory(currentMonthTx);
  const alerts = getCategoryAlerts(transactions, budgets, year, month);
  const insights = getInsights({ transactions, budgets, goals, year, month });
  const budgetStatuses = getBudgetStatus(transactions, budgets, year, month);

  // Multi-month comparison for the bar chart (last 3 months)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const trendData = [];
  for (let i = 2; i >= 0; i--) {
    const d = new Date(year, month - 1 - i, 1);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const totals = getMonthlyTotals(transactions, y, m);
    trendData.push({
      month: `${monthNames[m - 1]} ${y}`,
      income: totals.income,
      expenses: totals.expenses,
    });
  }

  const handleSelectCategory = (categoryName) => {
    navigate(`/transactions?category=${encodeURIComponent(categoryName)}`);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <PageHeader
        title="Dashboard"
        subtitle={`Summary for ${monthNames[month - 1]} ${year}`}
        actions={
          <Button
            variant="primary"
            size="md"
            icon={Plus}
            onClick={() => setIsQuickAddOpen(true)}
          >
            Add Transaction
          </Button>
        }
      />

      {/* Over-budget alerts */}
      {alerts.length > 0 && <AlertBanner alerts={alerts} />}

      {/* Hero Balance Card */}
      <DashboardHero
        income={income}
        expenses={expenses}
        balance={balance}
        onQuickAdd={() => setIsQuickAddOpen(true)}
      />

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Charts & Analytics */}
        <div className="lg:col-span-2 space-y-6">
          {/* Spending by Category Donut Chart */}
          <Card padding="md">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--border-subtle)]">
              <div>
                <h3 className="text-base font-bold text-[var(--text-main)]">
                  Spending by Category
                </h3>
                <p className="text-xs text-slate-400">
                  Click a category slice to inspect transactions
                </p>
              </div>
            </div>
            <CategoryChart data={byCategory} onSelectCategory={handleSelectCategory} />
          </Card>

          {/* Monthly Comparison Cashflow Bar Chart */}
          <Card padding="md">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--border-subtle)]">
              <div>
                <h3 className="text-base font-bold text-[var(--text-main)]">
                  Cashflow Trend
                </h3>
                <p className="text-xs text-slate-400">
                  Monthly income vs expense comparison
                </p>
              </div>
            </div>
            <MonthlyBarChart data={trendData} />
          </Card>
        </div>

        {/* Right Column: Tips, Recent Activity, and Mini Widgets */}
        <div className="space-y-6">
          {/* Rule-Based Smart Tips */}
          <InsightList insights={insights} />

          {/* Recent Transactions Preview */}
          <RecentTransactions transactions={transactions} />

          {/* Top Budgets Widget */}
          {budgetStatuses.length > 0 && (
            <Card padding="md">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                    <PiggyBank className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[var(--text-main)]">Active Budgets</h3>
                  </div>
                </div>
                <button
                  onClick={() => navigate('/budgets')}
                  className="text-xs font-bold text-[#8C52FF] hover:underline cursor-pointer"
                >
                  Manage
                </button>
              </div>

              <div className="space-y-3.5">
                {budgetStatuses.slice(0, 3).map((item) => (
                  <div key={item.category} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-[var(--text-main)]">{item.category}</span>
                      <span className="text-slate-500">
                        {formatCurrency(item.spent)} / {formatCurrency(item.limit)}
                      </span>
                    </div>
                    <ProgressBar
                      value={item.percent}
                      colorClass={
                        item.status === 'danger'
                          ? 'bg-rose-500'
                          : item.status === 'warning'
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }
                      height="sm"
                    />
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Goals Widget */}
          {goals && goals.length > 0 && (
            <Card padding="md">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
                    <Target className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[var(--text-main)]">Savings Goals</h3>
                  </div>
                </div>
                <button
                  onClick={() => navigate('/goals')}
                  className="text-xs font-bold text-[#8C52FF] hover:underline cursor-pointer"
                >
                  View all
                </button>
              </div>

              <div className="space-y-3">
                {goals.slice(0, 2).map((goal) => {
                  const progress = getGoalProgress(goal);
                  return (
                    <div key={goal.id} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-[var(--text-main)]">{goal.name}</span>
                        <span className="text-slate-500">{progress}%</span>
                      </div>
                      <ProgressBar value={progress} colorClass="bg-brand-gradient" height="sm" />
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          {/* 5-Day Work vs 2-Day Vacation Routine Projection Widget */}
          <Card padding="md">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--text-main)]">
                    Work & Vacation Routine
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    {stats.totalDays} days in {monthNames[month - 1]}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/routine')}
                className="inline-flex items-center gap-0.5 text-xs font-bold text-[#8C52FF] hover:underline cursor-pointer"
              >
                <span>Edit</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded-xl bg-blue-50/50 dark:bg-blue-950/20">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-blue-500" />
                  <span>5-Day Workdays ({stats.workdays}d)</span>
                </div>
                <span className="font-bold text-blue-700 dark:text-blue-300">
                  {formatCurrency(routineProjection.workdayTotal)}
                </span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-amber-50/50 dark:bg-amber-950/20">
                <div className="flex items-center gap-2">
                  <Sun className="w-4 h-4 text-amber-500" />
                  <span>2-Day Vacation ({stats.weekendDays}d)</span>
                </div>
                <span className="font-bold text-amber-700 dark:text-amber-300">
                  {formatCurrency(routineProjection.weekendTotal)}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] font-bold">
                <span className="text-slate-500">Month Projected Total:</span>
                <span className="text-sm font-black text-[#8C52FF]">
                  {formatCurrency(routineProjection.monthlyProjectedTotal)}
                </span>
              </div>
            </div>
          </Card>

          {/* Active Bank Accounts Widget */}
          {bankAccounts && bankAccounts.length > 0 && (
            <Card padding="md">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
                    <Landmark className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[var(--text-main)]">Bank Accounts</h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/profile')}
                  className="text-xs font-bold text-[#8C52FF] hover:underline cursor-pointer"
                >
                  Manage
                </button>
              </div>

              <div className="space-y-2 text-xs">
                {bankAccounts.map((account) => (
                  <div
                    key={account.id}
                    className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div>
                      <span className="font-bold text-[var(--text-main)] block">{account.bankName}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{account.accountNumber}</span>
                    </div>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(account.balance)}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Quick Add Modal */}
      <QuickAddModal
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
      />
    </div>
  );
}
