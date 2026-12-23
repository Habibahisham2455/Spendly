import { useState } from 'react';
import { Target, Plus, Trash2 } from 'lucide-react';
import { useFinance } from '../hooks/useFinance';
import { useToast } from '../components/ui/Toast';
import { getGoalProgress } from '../utils/goals';
import { formatCurrency } from '../utils/formatters';
import PageHeader from '../components/layout/PageHeader';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import ProgressBar from '../components/ui/ProgressBar';

export default function GoalsPage() {
  const { goals = [], dispatch } = useFinance();
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [depositMap, setDepositMap] = useState({});

  const totalTarget = goals.reduce((s, g) => s + (Number(g.targetAmount) || 0), 0);
  const totalSaved = goals.reduce((s, g) => s + (Number(g.savedAmount) || 0), 0);

  const handleAddGoal = (e) => {
    e.preventDefault();
    const target = parseFloat(targetAmount);
    if (!title.trim() || isNaN(target) || target <= 0) {
      showToast('Enter a goal name and valid target amount.', 'warning');
      return;
    }
    dispatch({
      type: 'ADD_GOAL',
      payload: { name: title.trim(), title: title.trim(), targetAmount: target, savedAmount: 0 },
    });
    showToast(`Created savings goal: ${title.trim()}`, 'success');
    setTitle('');
    setTargetAmount('');
  };

  const handleDeposit = (goal) => {
    const add = parseFloat(depositMap[goal.id]);
    if (isNaN(add) || add <= 0) return;
    dispatch({
      type: 'UPDATE_GOAL',
      payload: { id: goal.id, savedAmount: (Number(goal.savedAmount) || 0) + add },
    });
    setDepositMap((prev) => ({ ...prev, [goal.id]: '' }));
    showToast(`Deposited ${formatCurrency(add)} to ${goal.name || goal.title}`, 'success');
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Savings Goals"
        subtitle="Track milestones and allocate savings toward your targets"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card padding="md">
          <p className="text-xs text-slate-400 uppercase font-semibold">Total Saved</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{formatCurrency(totalSaved)}</p>
        </Card>
        <Card padding="md">
          <p className="text-xs text-slate-400 uppercase font-semibold">Total Target</p>
          <p className="text-2xl font-bold text-[var(--text-main)] mt-1">{formatCurrency(totalTarget)}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card padding="md" className="lg:col-span-1">
          <h3 className="text-base font-bold text-[var(--text-main)] mb-4">Create New Goal</h3>
          <form onSubmit={handleAddGoal} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Goal Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Emergency Fund"
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Target Amount (EGP)
              </label>
              <input
                type="number"
                min="0"
                step="100"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="e.g. 15000"
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)]"
              />
            </div>

            <Button variant="primary" size="md" type="submit" icon={Plus} className="w-full justify-center">
              Create Goal
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-2 space-y-4">
          {goals.length === 0 ? (
            <Card padding="lg" className="text-center text-sm text-slate-400">
              <Target className="w-8 h-8 mx-auto mb-2 opacity-60" />
              No savings goals yet. Create your first goal on the left.
            </Card>
          ) : (
            goals.map((g) => {
              const progress = getGoalProgress(g);
              const pct = typeof progress === 'number' ? progress : progress.percent;
              const label = g.name || g.title || 'Savings Goal';
              return (
                <Card key={g.id} padding="md" className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-[var(--text-main)]">{label}</h4>
                      <p className="text-xs text-slate-400">
                        {formatCurrency(g.savedAmount)} of {formatCurrency(g.targetAmount)} ({pct}%)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'DELETE_GOAL', payload: g.id })}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                      aria-label={`Delete goal ${label}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <ProgressBar value={pct} variant={pct >= 100 ? 'success' : 'brand'} />
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="number"
                      min="0"
                      step="50"
                      value={depositMap[g.id] || ''}
                      onChange={(e) => setDepositMap((prev) => ({ ...prev, [g.id]: e.target.value }))}
                      placeholder="Deposit EGP"
                      className="flex-1 text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)]"
                    />
                    <Button variant="primary" size="sm" type="button" onClick={() => handleDeposit(g)}>
                      Deposit
                    </Button>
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
