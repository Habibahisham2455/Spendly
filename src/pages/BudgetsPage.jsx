import { useState } from 'react';
import { Plus, Trash2, PiggyBank } from 'lucide-react';
import { useFinance } from '../hooks/useFinance';
import { useToast } from '../components/ui/Toast';
import { CATEGORIES } from '../data/categories';
import { getBudgetStatus, getCategoryAlerts } from '../utils/budget';
import { formatCurrency } from '../utils/formatters';
import PageHeader from '../components/layout/PageHeader';
import AlertBanner from '../components/AlertBanner';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import ProgressBar from '../components/ui/ProgressBar';

export default function BudgetsPage() {
  const { transactions = [], budgets = {}, dispatch } = useFinance();
  const { showToast } = useToast();

  const [category, setCategory] = useState(CATEGORIES[0]?.name || 'Food');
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
    showToast(`Saved ${category} budget: ${formatCurrency(numeric)}`, 'success');
    setLimit('');
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Budgets"
        subtitle="Set monthly spending limits per category and track usage"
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
                  <option key={c.name} value={c.name}>
                    {c.name}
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
              No category budgets configured yet. Add one on the left to start tracking.
            </Card>
          ) : (
            statuses.map((item) => (
              <Card key={item.category} padding="md" className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-[var(--text-main)]">{item.category}</h4>
                    <p className="text-xs text-slate-400">
                      {formatCurrency(item.spent)} spent of {formatCurrency(item.limit)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold">{item.percentage}%</span>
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
                <ProgressBar value={item.percentage} />
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
