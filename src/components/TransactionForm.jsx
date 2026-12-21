import { useState } from 'react';
import { CATEGORIES } from '../data/categories';

const today = () => new Date().toISOString().split('T')[0];

const INITIAL = {
  type: 'expense',
  amount: '',
  category: '',
  note: '',
  date: today(),
};

export default function TransactionForm({ onSubmit }) {
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const isIncome = form.type === 'income';

  const validate = () => {
    const errs = {};
    if (!form.amount || Number(form.amount) <= 0) {
      errs.amount = 'Amount must be greater than 0.';
    }
    if (!isIncome && !form.category) {
      errs.category = 'Please select a category.';
    }
    return errs;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    onSubmit({
      type: form.type,
      amount: parseFloat(form.amount),
      category: isIncome ? 'Salary' : form.category,
      note: isIncome ? 'Salary' : form.note.trim(),
      date: isIncome ? today() : form.date,
    });
    setForm({ ...INITIAL, type: form.type, date: today() });
    setErrors({});
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="fintech-card rounded-2xl p-5 sm:p-6 space-y-4"
    >
      <h2 className="text-lg font-bold text-[var(--text-main)]">Enter Income or Expense</h2>

      {/* Type toggle */}
      <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl gap-1">
        {['expense', 'income'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => set('type', t)}
            className={`py-2 rounded-lg text-sm font-bold transition cursor-pointer ${
              form.type === t
                ? t === 'income'
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'bg-rose-500 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      <div className={`grid grid-cols-1 ${isIncome ? '' : 'sm:grid-cols-2 lg:grid-cols-4'} gap-3`}>
        {/* Amount */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            {isIncome ? 'Salary Amount (EGP)' : 'Amount (EGP)'}
          </label>
          <input
            type="number"
            min="0.01"
            step="0.01"
            value={form.amount}
            onChange={(e) => set('amount', e.target.value)}
            placeholder="0.00"
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-[var(--text-main)] text-sm focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
          />
          {errors.amount && <p className="text-rose-500 text-xs mt-1">{errors.amount}</p>}
        </div>

        {/* Category, Title/Note, and Date — only for expenses */}
        {!isIncome && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => set('category', e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-[var(--text-main)] text-sm focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
              >
                <option value="">Select category…</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.label}>
                    {c.label}
                  </option>
                ))}
              </select>
              {errors.category && <p className="text-rose-500 text-xs mt-1">{errors.category}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Title / Note
              </label>
              <input
                type="text"
                value={form.note}
                onChange={(e) => set('note', e.target.value)}
                placeholder="e.g. Lunch, Coffee, Shopping"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-[var(--text-main)] text-sm focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Date
              </label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => set('date', e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-[var(--text-main)] text-sm focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
              />
            </div>
          </>
        )}
      </div>

      <button
        type="submit"
        className="w-full sm:w-auto px-6 py-2.5 bg-brand-gradient hover:opacity-95 text-white font-bold rounded-xl transition text-sm shadow-md shadow-[#8C52FF]/20 cursor-pointer"
      >
        Save Entry
      </button>
    </form>
  );
}
