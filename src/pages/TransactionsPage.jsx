import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Trash2, ArrowUpRight, ArrowDownLeft, Filter } from 'lucide-react';
import { useFinance } from '../hooks/useFinance';
import { useToast } from '../components/ui/Toast';
import { CATEGORIES } from '../data/categories';
import { formatCurrency } from '../utils/formatters';
import PageHeader from '../components/layout/PageHeader';
import Card from '../components/ui/Card';

export default function TransactionsPage() {
  const { transactions = [], dispatch } = useFinance();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') || 'All');
  const [monthFilter, setMonthFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [pendingDelete, setPendingDelete] = useState(null);

  const months = useMemo(() => {
    const set = new Set();
    transactions.forEach((tx) => {
      if (tx.date) set.add(tx.date.slice(0, 7));
    });
    return Array.from(set).sort().reverse();
  }, [transactions]);

  const filtered = useMemo(() => {
    return transactions
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'All' && tx.category !== categoryFilter) return false;
        if (monthFilter !== 'all' && !(tx.date || '').startsWith(monthFilter)) return false;
        if (query.trim()) {
          const q = query.trim().toLowerCase();
          const hay = `${tx.note || ''} ${tx.category || ''} ${tx.amount || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'oldest') return (a.date || '').localeCompare(b.date || '');
        if (sortBy === 'highest') return Number(b.amount) - Number(a.amount);
        if (sortBy === 'lowest') return Number(a.amount) - Number(b.amount);
        return (b.date || '').localeCompare(a.date || '');
      });
  }, [transactions, typeFilter, categoryFilter, monthFilter, query, sortBy]);

  const handleCategoryClick = (cat) => {
    setCategoryFilter(cat);
    if (cat === 'All') searchParams.delete('category');
    else searchParams.set('category', cat);
    setSearchParams(searchParams, { replace: true });
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    dispatch({ type: 'DELETE_TRANSACTION', payload: pendingDelete.id });
    showToast(`Deleted transaction: ${formatCurrency(pendingDelete.amount)}`, 'info');
    setPendingDelete(null);
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Transactions"
        subtitle={`Showing ${filtered.length} of ${transactions.length} entries`}
      />

      {/* Search & Filters */}
      <Card padding="md" className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes, category, amount..."
              className="w-full text-xs sm:text-sm pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)]"
            />
          </div>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)]"
          >
            <option value="all">All Months</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)]"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="highest">Highest Amount</option>
            <option value="lowest">Lowest Amount</option>
          </select>
        </div>

        {/* Type Filter */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-slate-400 uppercase tracking-wider">Type:</span>
          {[
            { id: 'all', label: 'All Types' },
            { id: 'expense', label: 'Expenses' },
            { id: 'income', label: 'Incomes' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTypeFilter(item.id)}
              className={`px-3 py-1 rounded-full font-semibold transition-all cursor-pointer ${
                typeFilter === item.id
                  ? 'bg-[#14533c] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="inline-flex items-center gap-1 font-semibold text-slate-400 uppercase tracking-wider mr-1">
            <Filter className="w-3.5 h-3.5" /> Category:
          </span>
          {['All', ...CATEGORIES.map((c) => c.label)].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryClick(cat)}
              className={`px-3 py-1 rounded-full font-semibold transition-all cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#14533c] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </Card>

      {/* Transactions List */}
      <Card padding="md">
        {filtered.length === 0 ? (
          <p className="text-center text-sm text-slate-400 py-10">
            No transactions match the current filters.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {filtered.map((tx) => {
              const isIncome = tx.type === 'income';
              return (
                <div
                  key={tx.id}
                  className="py-3 flex items-center justify-between gap-4 hover:bg-[var(--surface-card-subtle)] px-2 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isIncome
                          ? 'bg-emerald-500/15 text-emerald-600'
                          : 'bg-rose-500/15 text-rose-600'
                      }`}
                    >
                      {isIncome ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--text-main)] truncate">
                        {tx.note || tx.category}
                      </p>
                      <p className="text-xs text-slate-400">
                        {tx.category} &middot; <span className="font-mono">{tx.date}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`text-sm font-bold ${
                        isIncome ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatCurrency(tx.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(tx)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                      aria-label={`Delete ${tx.note || tx.category}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Confirm Delete Modal */}
      {pendingDelete && (
        <div
          className="ss-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setPendingDelete(null)}
        >
          <div className="ss-modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold mb-2">Confirm Delete</h3>
            <p className="text-xs text-slate-500 mb-4">
              Delete <strong>{pendingDelete.note || pendingDelete.category}</strong> (
              {formatCurrency(pendingDelete.amount)})?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--border-subtle)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-red-600 text-white cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
