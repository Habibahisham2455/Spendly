import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, PiggyBank, AlertCircle, AlertTriangle, CheckCircle2, ArrowUpRight } from 'lucide-react';
import { useFinance } from '../hooks/useFinance';
import { useToast } from '../components/ui/Toast';
import { CATEGORIES, getCategoryMeta } from '../data/categories';
import { getBudgetStatus, getCategoryAlerts, getSpentByCategory } from '../utils/budget';
import { formatCurrency } from '../utils/formatters';
import PageHeader from '../components/layout/PageHeader';
import AlertBanner from '../components/AlertBanner';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import ProgressBar from '../components/ui/ProgressBar';

export default function BudgetsPage() {
  const navigate = useNavigate();
  const { transactions = [], budgets = {}, dispatch } = useFinance();
  const { showToast } = useToast();

  const [category, setCategory] = useState(CATEGORIES[0]?.label || 'Food');
  const [limit, setLimit] = useState('');

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  const statuses = getBudgetStatus(transactions, budgets, year, month);
  const alerts = getCategoryAlerts(transactions, budgets, year, month);

  const handleAddBudget = (e) => {
    e.preventDefault();
    const numeric = parseFloat(limit);
    if (!category || isNaN(numeric) || numeric <= 0) {
      showToast('Enter a valid monthly budget limit.', 'warning');
      return;
    }
    dispatch({ type: 'ADD_BUDGET', payload: { category, limit: numeric } });
    const spentNow = getSpentByCategory(transactions, category, year, month);
    if (spentNow > numeric) {
      showToast(
        `Budget exceeded! ${category} already spent ${formatCurrency(spentNow)} of ${formatCurrency(numeric)} limit.`,
        'error'
      );
    } else if (spentNow >= numeric * 0.8) {
      showToast(
        `Saved ${category} budget (${formatCurrency(numeric)}). Warning: already at ${Math.round((spentNow / numeric) * 100)}%.`,
        'warning'
      );
    } else {
      showToast(`Saved ${category} budget: ${formatCurrency(numeric)}`, 'success');
    }
    setLimit('');
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Budgets"
        subtitle="Track monthly category limits directly from your transactions"
      />

      {alerts.length > 0 && <AlertBanner alerts={alerts} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card padding="md" className="lg:col-span-1">
          <h3 className="text-base font-bold text-[var(--text-main)] mb-4">Set Category Budget</h3>
          <form onSubmit={handleAddBudget} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.label}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Monthly Limit (EGP)
              </label>
              <input
                type="number"
                min="0"
                step="50"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
                placeholder="e.g. 2500"
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)]"
              />
            </div>

            <Button variant="primary" size="md" type="submit" icon={Plus} className="w-full justify-center">
              Save Budget
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-2 space-y-4">
          {statuses.length === 0 ? (
            <Card padding="lg" className="text-center text-sm text-slate-400">
              <PiggyBank className="w-8 h-8 mx-auto mb-2 opacity-60" />
              No category budgets configured yet. Add one on the left to start tracking from Transactions.
            </Card>
          ) : (
            statuses.map((item) => {
              const meta = getCategoryMeta(item.category);
              const CatIcon = meta.icon;
              const pct = Math.round(item.percent || 0);
              const isExceeded = item.spent > item.limit || item.status === 'danger';
              const isWarning = !isExceeded && item.status === 'warning';
              const diff = item.limit - item.spent;
              const txCount = transactions.filter((tx) => {
                if (tx.type !== 'expense' || tx.category !== item.category) return false;
                const d = new Date(tx.date);
                return d.getUTCFullYear() === year && d.getUTCMonth() + 1 === month;
              }).length;

              return (
                <Card
                  key={item.category}
                  padding="md"
                  className={`space-y-3 ${
                    isExceeded
                      ? 'border-rose-300 dark:border-rose-800/60'
                      : isWarning
                      ? 'border-amber-300 dark:border-amber-800/60'
                      : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                        style={{ backgroundColor: meta.bg, color: meta.color }}
                      >
                        <CatIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-bold text-[var(--text-main)]">
                            {item.category}
                          </h4>
                          {isExceeded ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                              <AlertCircle className="w-3 h-3" />
                              Exceeded by {formatCurrency(Math.max(0, item.spent - item.limit))}
                            </span>
                          ) : isWarning ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
                              <AlertTriangle className="w-3 h-3" />
                              Nearing limit
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                              <CheckCircle2 className="w-3 h-3" />
                              On track
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {formatCurrency(item.spent)} spent of {formatCurrency(item.limit)} &middot; {txCount} {txCount === 1 ? 'transaction' : 'transactions'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-xs font-bold ${
                          isExceeded
                            ? 'text-rose-600 dark:text-rose-400'
                            : isWarning
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {pct}%
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(`/transactions?category=${encodeURIComponent(item.category)}`)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-[var(--text-main)] cursor-pointer"
                        title={`View ${item.category} transactions`}
                        aria-label={`View ${item.category} transactions`}
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => dispatch({ type: 'DELETE_BUDGET', payload: item.category })}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                        aria-label={`Delete ${item.category} budget`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <ProgressBar
                    value={Math.min(100, item.percent || 0)}
                    variant={isExceeded ? 'danger' : isWarning ? 'warning' : 'success'}
                  />

                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      {diff >= 0
                        ? `${formatCurrency(diff)} remaining this month`
                        : `Over monthly limit by ${formatCurrency(Math.abs(diff))}`}
                    </span>
                    <span>Tracked from Transactions</span>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
