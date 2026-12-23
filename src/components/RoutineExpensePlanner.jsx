import { useState, useRef, useMemo } from 'react';
import {
  Calendar,
  Plus,
  Minus,
  Trash2,
  Pencil,
  Check,
  Sun,
  Briefcase,
  Sparkles,
  CalendarClock,
  AlertTriangle,
  Bell,
  Clock,
  Banknote,
  CreditCard,
} from 'lucide-react';
import { useFinance } from '../hooks/useFinance';
import { useToast } from './ui/Toast';
import { CATEGORIES, getCategoryMeta } from '../data/categories';
import {
  getRoutinesForMonth,
  getRoutineMonthSummary,
  getMonthDayCountsFromStart,
  getRoutineStartDay,
} from '../utils/calculations';
import { formatCurrency } from '../utils/formatters';
import Card from './ui/Card';
import Button from './ui/Button';
import IconBadge from './ui/IconBadge';
import Badge from './ui/Badge';

const WEEKDAYS = [
  { day: 0, label: 'S', name: 'Sunday', isWeekend: false },
  { day: 1, label: 'M', name: 'Monday', isWeekend: false },
  { day: 2, label: 'T', name: 'Tuesday', isWeekend: false },
  { day: 3, label: 'W', name: 'Wednesday', isWeekend: false },
  { day: 4, label: 'T', name: 'Thursday', isWeekend: false },
  { day: 5, label: 'F', name: 'Friday', isWeekend: true },
  { day: 6, label: 'S', name: 'Saturday', isWeekend: true },
];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DEFAULT_DAYS = [1, 2, 3, 4, 5];
const MUST_PAY_CATEGORIES = new Set(['Bills', 'Housing', 'Healthcare', 'Education']);

function getRoutineStatusMeta(routine, selectedYear, selectedMonth, now = new Date()) {
  if (routine.status === 'paid') {
    return {
      key: 'paid',
      label: 'Paid',
      badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
      cardClass: 'border-emerald-500/50 bg-emerald-500/[0.03]',
      icon: Check,
    };
  }

  const curYear = now.getFullYear();
  const curMonth = now.getMonth() + 1;
  const selectedYm = Number(selectedYear) * 12 + Number(selectedMonth);
  const currentYm = curYear * 12 + curMonth;
  const isMustPay = MUST_PAY_CATEGORIES.has(routine.category);

  if (isMustPay) {
    if (selectedYm < currentYm) {
      return {
        key: 'overdue',
        label: 'Overdue',
        badgeClass: 'bg-red-500/15 text-red-600 dark:text-red-400',
        cardClass: 'border-red-500/50 bg-red-500/[0.03]',
        icon: AlertTriangle,
      };
    }

    if (selectedYm === currentYm) {
      return {
        key: 'due',
        label: 'Due This Month',
        badgeClass: 'bg-red-500/15 text-red-600 dark:text-red-400',
        cardClass: 'border-red-500/50 bg-red-500/[0.03]',
        icon: AlertTriangle,
      };
    }

    if (selectedYm === currentYm + 1) {
      const daysInCurrentMonth = new Date(curYear, curMonth, 0).getDate();
      if (daysInCurrentMonth - now.getDate() <= 7) {
        return {
          key: 'near',
          label: 'Near to Pay',
          badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
          cardClass: 'border-amber-500/50 bg-amber-500/[0.03]',
          icon: Bell,
        };
      }
    }
  } else {
    if (selectedYm < currentYm) {
      return {
        key: 'past',
        label: 'Past Month',
        badgeClass: 'bg-slate-500/15 text-slate-600 dark:text-slate-400',
        cardClass: 'border-[var(--border-subtle)]',
        icon: Clock,
      };
    }

    if (selectedYm === currentYm) {
      return {
        key: 'active',
        label: 'Active',
        badgeClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
        cardClass: 'border-blue-500/40 bg-blue-500/[0.02]',
        icon: Bell,
      };
    }
  }

  return {
    key: 'upcoming',
    label: 'Upcoming',
    badgeClass: 'bg-[#8C52FF]/15 text-[#7038E8] dark:text-[#B794FF]',
    cardClass: 'border-[#8C52FF]/35',
    icon: Clock,
  };
}

function CounterField({
  id,
  label,
  value,
  parsedValue,
  onChange,
  decreaseLabel,
  increaseLabel,
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1"
      >
        {label}
      </label>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(String(Math.max(0, parsedValue - 1)))}
          disabled={parsedValue <= 0}
          aria-label={decreaseLabel}
          className="w-8 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <input
          id={id}
          type="number"
          min="0"
          step="1"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full text-center text-xs sm:text-sm px-1.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)] font-bold focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
        />
        <button
          type="button"
          onClick={() => onChange(String(parsedValue + 1))}
          aria-label={increaseLabel}
          className="w-8 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export default function RoutineExpensePlanner() {
  const { routineExpenses, bankAccounts = [], dispatch } = useFinance();
  const { showToast } = useToast();

  const now = useMemo(() => new Date(), []);
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  // Add / Edit form state
  const [editingId, setEditingId] = useState(null);
  const [editingOrigin, setEditingOrigin] = useState(null);
  const [editScope, setEditScope] = useState('single'); // 'single' | 'upcoming'
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0].label);
  const [cost, setCost] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash'); // 'cash' | 'card'
  const [bankAccountId, setBankAccountId] = useState('');
  const [times, setTimes] = useState('1');
  const [timesPerMonth, setTimesPerMonth] = useState('0');
  const [selectedDays, setSelectedDays] = useState(DEFAULT_DAYS);
  const [targetMonths, setTargetMonths] = useState([currentMonth]);
  const [error, setError] = useState('');

  const formRef = useRef(null);
  const titleInputRef = useRef(null);

  // Month-scoped calculations
  const {
    monthRoutines,
    stats,
    dailyWorkdaySum,
    dailyWeekendSum,
    routineSummary,
    scheduleTotals,
  } = useMemo(
    () =>
      getRoutineMonthSummary(
        routineExpenses,
        selectedYear,
        selectedMonth,
        currentYear,
        currentMonth
      ),
    [routineExpenses, selectedYear, selectedMonth, currentYear, currentMonth]
  );

  // Count expenses per month for the selected year (shown in month dropdown)
  const monthExpenseCounts = useMemo(() => {
    return MONTH_NAMES.map((_, idx) =>
      getRoutinesForMonth(
        routineExpenses,
        selectedYear,
        idx + 1,
        currentYear,
        currentMonth
      ).length
    );
  }, [routineExpenses, selectedYear, currentYear, currentMonth]);

  // Dynamic year list including current range and any year with saved routines
  const yearOptions = useMemo(() => {
    const years = new Set([currentYear - 1, currentYear, currentYear + 1]);
    for (const r of routineExpenses) {
      if (r.year != null) years.add(Number(r.year));
    }
    return Array.from(years).sort((a, b) => a - b);
  }, [routineExpenses, currentYear]);

  const resetForm = () => {
    setEditingId(null);
    setEditingOrigin(null);
    setEditScope('single');
    setTitle('');
    setCategory(CATEGORIES[0].label);
    setCost('');
    setPaymentMethod('cash');
    setBankAccountId('');
    setTimes('1');
    setTimesPerMonth('0');
    setSelectedDays(DEFAULT_DAYS);
    setTargetMonths([selectedMonth]);
    setError('');
  };

  const handleMonthChange = (newMonth) => {
    setSelectedMonth(newMonth);
    setTargetMonths([newMonth]);
    if (editingId) resetForm();
  };

  const handleYearChange = (newYear) => {
    setSelectedYear(newYear);
    if (editingId) resetForm();
  };

  const toggleTargetMonth = (monthNum) => {
    if (targetMonths.includes(monthNum)) {
      if (targetMonths.length === 1) return; // keep at least 1 month
      setTargetMonths(targetMonths.filter((m) => m !== monthNum));
    } else {
      setTargetMonths([...targetMonths, monthNum].sort((a, b) => a - b));
    }
  };

  const setMonthPreset = (preset) => {
    if (preset === 'current') setTargetMonths([selectedMonth]);
    if (preset === 'remaining') {
      setTargetMonths(
        Array.from({ length: 12 - selectedMonth + 1 }, (_, i) => selectedMonth + i)
      );
    }
    if (preset === 'all') {
      setTargetMonths([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    }
  };

  const toggleDay = (dayIndex) => {
    if (selectedDays.includes(dayIndex)) {
      if (selectedDays.length === 1) return; // keep at least 1
      setSelectedDays(selectedDays.filter((d) => d !== dayIndex));
    } else {
      setSelectedDays([...selectedDays, dayIndex].sort());
    }
  };

  const setPreset = (type) => {
    if (type === 'work') setSelectedDays([1, 2, 3, 4, 5]);
    if (type === 'vacation') setSelectedDays([0, 6]);
    if (type === 'all') setSelectedDays([0, 1, 2, 3, 4, 5, 6]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a routine title.');
      return;
    }
    const costNum = parseFloat(cost);
    if (!cost || isNaN(costNum) || costNum <= 0) {
      setError('Please enter a valid cost greater than 0.');
      return;
    }
    const parsedDayTimes = parseInt(times === '' ? '0' : times, 10);
    const parsedMonthTimes = parseInt(timesPerMonth === '' ? '0' : timesPerMonth, 10);
    if (isNaN(parsedDayTimes) || parsedDayTimes < 0 || isNaN(parsedMonthTimes) || parsedMonthTimes < 0) {
      setError('Number of times must be 0 or greater.');
      return;
    }
    if (parsedDayTimes === 0 && parsedMonthTimes === 0) {
      setError('Please set at least 1 time per day or 1 time per month.');
      return;
    }
    if (parsedDayTimes > 0 && selectedDays.length === 0) {
      setError('Please select at least one day of the week.');
      return;
    }
    setError('');

    const basePayload = {
      title: title.trim(),
      category,
      cost: costNum,
      paymentMethod,
      bankAccountId: paymentMethod === 'card' ? bankAccountId || null : null,
      frequency: 'weekly',
      times: parsedDayTimes,
      timesPerMonth: parsedMonthTimes,
      days: parsedDayTimes > 0 ? selectedDays : [],
      year: selectedYear,
    };

    const summaryTag =
      parsedDayTimes > 0 && parsedMonthTimes > 0
        ? `${parsedDayTimes}×/day + ${parsedMonthTimes}×/mo`
        : parsedMonthTimes > 0
          ? `${parsedMonthTimes}×/month`
          : `${parsedDayTimes}×/day`;

    if (editingId) {
      if (editScope === 'upcoming') {
        dispatch({
          type: 'UPDATE_ROUTINE_EXPENSES_UPCOMING',
          payload: {
            id: editingId,
            fromYear: selectedYear,
            fromMonth: selectedMonth,
            seriesId: editingOrigin?.seriesId ?? null,
            matchTitle: editingOrigin?.title ?? basePayload.title,
            matchCategory: editingOrigin?.category ?? basePayload.category,
            updates: {
              title: basePayload.title,
              category: basePayload.category,
              cost: basePayload.cost,
              paymentMethod: basePayload.paymentMethod,
              bankAccountId: basePayload.bankAccountId,
              frequency: basePayload.frequency,
              times: basePayload.times,
              timesPerMonth: basePayload.timesPerMonth,
              days: basePayload.days,
            },
          },
        });
        showToast(
          `Updated "${basePayload.title}" for ${MONTH_NAMES[selectedMonth - 1]} & all upcoming months (${formatCurrency(costNum)} • ${summaryTag})`,
          'success'
        );
      } else {
        dispatch({
          type: 'UPDATE_ROUTINE_EXPENSE',
          payload: { id: editingId, ...basePayload, month: selectedMonth },
        });
        showToast(
          `Updated routine expense: ${basePayload.title} (${formatCurrency(costNum)} • ${summaryTag})`,
          'success'
        );
      }
      resetForm();
      return;
    }

    const monthsToCreate =
      targetMonths.length > 0
        ? [...targetMonths].sort((a, b) => a - b)
        : [selectedMonth];

    if (monthsToCreate.length === 1) {
      dispatch({
        type: 'ADD_ROUTINE_EXPENSE',
        payload: { ...basePayload, month: monthsToCreate[0] },
      });
      showToast(
        `Added routine expense for ${MONTH_NAMES[monthsToCreate[0] - 1]}: ${basePayload.title} (${formatCurrency(costNum)} • ${summaryTag})`,
        'success'
      );
    } else {
      const seriesId = crypto.randomUUID();
      dispatch({
        type: 'ADD_ROUTINE_EXPENSES',
        payload: monthsToCreate.map((m) => ({ ...basePayload, month: m, seriesId })),
      });
      const monthLabelList = monthsToCreate
        .map((m) => MONTH_NAMES[m - 1].slice(0, 3))
        .join(', ');
      showToast(
        `Added routine expense to ${monthsToCreate.length} months (${monthLabelList}): ${basePayload.title} (${formatCurrency(costNum)} • ${summaryTag})`,
        'success'
      );
    }

    const nextActiveMonth = monthsToCreate.includes(selectedMonth)
      ? selectedMonth
      : monthsToCreate[0];
    if (nextActiveMonth !== selectedMonth) {
      setSelectedMonth(nextActiveMonth);
    }

    setTitle('');
    setCost('');
    setPaymentMethod('cash');
    setBankAccountId('');
    setTimes('1');
    setTimesPerMonth('0');
    setTargetMonths([nextActiveMonth]);
  };

  const handleStartEdit = (routine) => {
    const isLegacyMonthly = routine.frequency === 'monthly';
    const dayTimes = isLegacyMonthly
      ? 0
      : routine.times !== undefined && routine.times !== null
        ? Math.max(0, parseInt(routine.times, 10) || 0)
        : 1;
    const monthTimes = isLegacyMonthly
      ? Math.max(1, parseInt(routine.timesPerMonth ?? routine.times, 10) || 1)
      : Math.max(0, parseInt(routine.timesPerMonth, 10) || 0);

    setEditingId(routine.id);
    setEditingOrigin({
      title: routine.title,
      category: routine.category || CATEGORIES[0].label,
      seriesId: routine.seriesId ?? null,
    });
    setEditScope('single');
    setTitle(routine.title);
    setCategory(routine.category || CATEGORIES[0].label);
    setCost(String(routine.cost));
    setPaymentMethod(routine.paymentMethod === 'card' ? 'card' : 'cash');
    setBankAccountId(routine.bankAccountId || '');
    setTimes(String(dayTimes));
    setTimesPerMonth(String(monthTimes));
    setSelectedDays(
      routine.days && routine.days.length > 0 ? [...routine.days].sort() : DEFAULT_DAYS
    );
    setError('');
    formRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    titleInputRef.current?.focus();
  };

  const parsedTimes = Math.max(0, parseInt(times, 10) || 0);
  const parsedTimesPerMonth = Math.max(0, parseInt(timesPerMonth, 10) || 0);
  const parsedCost = parseFloat(cost) || 0;
  const previewStartDay =
    selectedYear === currentYear && selectedMonth === currentMonth ? now.getDate() : 1;
  const previewDayCounts = getMonthDayCountsFromStart(
    selectedYear,
    selectedMonth,
    previewStartDay
  );
  const selectedDayCount =
    parsedTimes > 0
      ? selectedDays.reduce((sum, d) => sum + (previewDayCounts[d] || 0), 0)
      : 0;
  const previewOccurrences = selectedDayCount * parsedTimes + parsedTimesPerMonth;
  const previewTotal = Math.round(previewOccurrences * parsedCost * 100) / 100;

  const handleUndoDelete = (routineToRestore, index) => {
    if (!routineToRestore) return;
    dispatch({
      type: 'RESTORE_ROUTINE_EXPENSE',
      payload: { routine: routineToRestore, index },
    });
    const targetYear = routineToRestore.year ?? currentYear;
    const targetMonth = routineToRestore.month ?? currentMonth;
    setSelectedYear(targetYear);
    setSelectedMonth(targetMonth);
    showToast(`Restored routine expense: ${routineToRestore.title}`, 'success');
  };

  const handleDelete = (routine) => {
    const originalIndex = routineExpenses.findIndex((r) => r.id === routine.id);
    const removedRoutine = {
      ...routine,
      year: routine.year ?? currentYear,
      month: routine.month ?? currentMonth,
    };

    if (editingId === routine.id) {
      resetForm();
    }

    dispatch({ type: 'DELETE_ROUTINE_EXPENSE', payload: routine.id });

    showToast(
      `Deleted routine expense: ${routine.title} (${formatCurrency(routine.cost)})`,
      'info',
      {
        label: 'Undo',
        onUndo: () => handleUndoDelete(removedRoutine, originalIndex),
      }
    );
  };

  return (
    <div className="space-y-6">
      {/* Month & Calendar Days Inspector Header */}
      <Card
        padding="md"
        className="bg-gradient-to-r from-violet-500/5 via-indigo-500/5 to-transparent border-[var(--border-subtle)]"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-gradient text-white flex items-center justify-center shrink-0 shadow-md">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--text-main)]">
                Routine Expense Estimator (Workdays vs Vacation)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Manage weekly and monthly recurring expenses separately for each month ({stats.totalDays} days in{' '}
                {MONTH_NAMES[selectedMonth - 1]} {selectedYear})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Select month"
              value={selectedMonth}
              onChange={(e) => handleMonthChange(Number(e.target.value))}
              className="text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[var(--surface-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
            >
              {MONTH_NAMES.map((name, idx) => {
                const count = monthExpenseCounts[idx];
                return (
                  <option key={name} value={idx + 1}>
                    {count > 0 ? `${name} (${count})` : name}
                  </option>
                );
              })}
            </select>
            <select
              aria-label="Select year"
              value={selectedYear}
              onChange={(e) => handleYearChange(Number(e.target.value))}
              className="text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[var(--surface-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Calendar Math Breakdown Chips */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-[var(--border-subtle)]">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
            <span className="text-[11px] font-bold text-slate-400 block uppercase">Month Duration</span>
            <span className="text-base font-black text-[var(--text-main)]">{stats.totalDays} Days</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              {stats.totalDays === 31 ? '31-day long month' : stats.totalDays === 30 ? '30-day month' : 'February'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/50 dark:border-blue-800/30">
            <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 text-xs font-bold">
              <Briefcase className="w-3.5 h-3.5" />
              <span>5-Day Workdays</span>
            </div>
            <span className="text-base font-black text-blue-700 dark:text-blue-300 block mt-1">
              {selectedYear === currentYear && selectedMonth === currentMonth
                ? `${[1, 2, 3, 4, 5].reduce((s, d) => s + (previewDayCounts[d] || 0), 0)} Left / ${stats.workdays} Days`
                : `${stats.workdays} Days`}
            </span>
            <span className="text-[10px] text-blue-600/70 block">
              {formatCurrency(dailyWorkdaySum)}/day = {formatCurrency(routineSummary.workdayTotal)}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-800/30">
            <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 text-xs font-bold">
              <Sun className="w-3.5 h-3.5" />
              <span>2-Day Vacation/Weekend</span>
            </div>
            <span className="text-base font-black text-amber-700 dark:text-amber-300 block mt-1">
              {selectedYear === currentYear && selectedMonth === currentMonth
                ? `${[0, 6].reduce((s, d) => s + (previewDayCounts[d] || 0), 0)} Left / ${stats.weekendDays} Days`
                : `${stats.weekendDays} Days`}
            </span>
            <span className="text-[10px] text-amber-600/70 block">
              {formatCurrency(dailyWeekendSum)}/day = {formatCurrency(routineSummary.weekendTotal)}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#8C52FF]/10 border border-[#8C52FF]/20">
            <div className="flex items-center gap-1.5 text-[#8C52FF] text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Total Projected</span>
            </div>
            <span className="text-base font-black text-[#8C52FF] block mt-1">
              {formatCurrency(scheduleTotals.grandTotal)}
            </span>
            <span className="text-[10px] text-slate-500 block">
              For {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
            </span>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Add / Edit Routine Expense Form */}
        <div className="lg:col-span-1" ref={formRef}>
          <Card
            padding="md"
            className={editingId ? 'border-[#8C52FF] ring-2 ring-[#8C52FF]/20' : ''}
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border-subtle)]">
              <div>
                <h4 className="text-sm font-bold text-[var(--text-main)]">
                  {editingId ? 'Edit Routine Expense' : 'Add Routine Expense'}
                </h4>
                <span className="text-[11px] text-slate-400">
                  For {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
                </span>
              </div>
              {editingId && (
                <Badge variant="brand" size="sm">
                  Editing
                </Badge>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Title */}
              <div>
                <label
                  htmlFor="routine-title"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1"
                >
                  Expense Title
                </label>
                <input
                  ref={titleInputRef}
                  id="routine-title"
                  type="text"
                  placeholder="e.g. Workday Lunch, Daily Commute"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (error) setError('');
                  }}
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
                />
              </div>

              {/* Category */}
              <div>
                <label
                  htmlFor="routine-category"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1"
                >
                  Category
                </label>
                <select
                  id="routine-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.label}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Cost per Time */}
              <div>
                <label
                  htmlFor="routine-cost"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1"
                >
                  Cost per Time (EGP)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    EGP
                  </span>
                  <input
                    id="routine-cost"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="0.00"
                    value={cost}
                    onChange={(e) => {
                      setCost(e.target.value);
                      if (error) setError('');
                    }}
                    className="w-full text-xs sm:text-sm pl-12 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
                  />
                </div>
              </div>

              {/* Payment Method (Cash / Card) */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('cash');
                      setBankAccountId('');
                    }}
                    className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${paymentMethod === 'cash'
                        ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[var(--text-main)]'
                      }`}
                  >
                    <Banknote className="w-4 h-4" />
                    <span>Cash</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${paymentMethod === 'card'
                        ? 'bg-[#8C52FF]/15 border-[#8C52FF] text-[#7038E8] dark:text-[#B794FF]'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[var(--text-main)]'
                      }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Card</span>
                  </button>
                </div>

                {paymentMethod === 'card' && (
                  <div className="mt-2.5 space-y-1.5">
                    <label
                      htmlFor="routine-bank-card"
                      className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider"
                    >
                      Select Card / Bank Account
                    </label>
                    <select
                      id="routine-bank-card"
                      value={bankAccountId}
                      onChange={(e) => setBankAccountId(e.target.value)}
                      className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
                    >
                      <option value="">Select a card...</option>
                      {bankAccounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.bankName} ({acc.accountNumber})
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-amber-600 dark:text-amber-400">
                      Card balance deduction applies after mobile SMS verification (not done yet).
                    </p>
                  </div>
                )}
              </div>

              {/* Times per Day & Times Per Month side-by-side counters */}
              <div className="grid grid-cols-2 gap-3">
                <CounterField
                  id="routine-times"
                  label="Times per Day"
                  value={times}
                  parsedValue={parsedTimes}
                  onChange={(val) => {
                    setTimes(val);
                    if (error) setError('');
                  }}
                  decreaseLabel="Decrease times per day"
                  increaseLabel="Increase times per day"
                />
                <CounterField
                  id="routine-times-month"
                  label="Times Per Month"
                  value={timesPerMonth}
                  parsedValue={parsedTimesPerMonth}
                  onChange={(val) => {
                    setTimesPerMonth(val);
                    if (error) setError('');
                  }}
                  decreaseLabel="Decrease times per month"
                  increaseLabel="Increase times per month"
                />
              </div>

              {/* Days of Week Calendar Badges */}
              <div className={parsedTimes === 0 ? 'opacity-50 transition-opacity' : ''}>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Days of the Week
                  </label>
                  <span className="text-[11px] text-[#8C52FF] font-semibold">
                    {parsedTimes === 0
                      ? 'Using Times Per Month'
                      : `${selectedDays.length} days selected`}
                  </span>
                </div>

                {/* Day Letters Badges (S M T W T F S) */}
                <div className="flex items-center justify-between gap-1 p-2 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-[var(--border-subtle)]">
                  {WEEKDAYS.map((w) => {
                    const isSelected = selectedDays.includes(w.day);
                    return (
                      <button
                        key={w.day + w.name}
                        type="button"
                        onClick={() => toggleDay(w.day)}
                        title={w.name}
                        className={`w-9 h-9 rounded-xl font-bold text-xs flex flex-col items-center justify-center transition-all cursor-pointer ${isSelected
                          ? w.isWeekend
                            ? 'bg-amber-500 text-white shadow-sm ring-2 ring-amber-300'
                            : 'bg-brand-gradient text-white shadow-sm ring-2 ring-[#8C52FF]/30'
                          : 'bg-white dark:bg-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white'
                          }`}
                      >
                        <span>{w.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Quick Presets */}
                <div className="flex items-center gap-1.5 mt-2">
                  <button
                    type="button"
                    onClick={() => setPreset('work')}
                    className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    5-Day Work
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreset('vacation')}
                    className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    2-Day Weekend
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreset('all')}
                    className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Daily
                  </button>
                </div>
              </div>

              {/* Edit Scope Selector (This Month Only vs Every Upcoming Month) */}
              {editingId && (
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Apply Changes To
                  </label>
                  <div
                    role="group"
                    aria-label="Apply changes to"
                    className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl gap-1"
                  >
                    <button
                      type="button"
                      onClick={() => setEditScope('single')}
                      aria-pressed={editScope === 'single'}
                      className={`py-2 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer ${editScope === 'single'
                        ? 'bg-brand-gradient text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                      This Month Only
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditScope('upcoming')}
                      aria-pressed={editScope === 'upcoming'}
                      className={`py-2 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer ${editScope === 'upcoming'
                        ? 'bg-brand-gradient text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                      Every Upcoming Month
                    </button>
                  </div>
                </div>
              )}

              {/* Apply to Multiple Months (Add mode) */}
              {!editingId && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Apply to Months ({selectedYear})
                    </label>
                    <span className="text-[11px] text-[#8C52FF] font-semibold">
                      {targetMonths.length === 12
                        ? 'All 12 months'
                        : `${targetMonths.length} ${targetMonths.length === 1 ? 'month' : 'months'} selected`}
                    </span>
                  </div>

                  <div
                    role="group"
                    aria-label="Apply to months"
                    className="grid grid-cols-6 gap-1.5 p-2 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-[var(--border-subtle)]"
                  >
                    {MONTH_NAMES.map((name, idx) => {
                      const monthNum = idx + 1;
                      const isSelected = targetMonths.includes(monthNum);
                      return (
                        <button
                          key={name}
                          type="button"
                          onClick={() => toggleTargetMonth(monthNum)}
                          aria-pressed={isSelected}
                          title={`${name} ${selectedYear}`}
                          className={`py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${isSelected
                            ? 'bg-brand-gradient text-white shadow-sm ring-1 ring-[#8C52FF]/30'
                            : 'bg-white dark:bg-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white'
                            }`}
                        >
                          {name.slice(0, 3)}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setMonthPreset('current')}
                      className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      This Month
                    </button>
                    <button
                      type="button"
                      onClick={() => setMonthPreset('remaining')}
                      className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      Rest of Year
                    </button>
                    <button
                      type="button"
                      onClick={() => setMonthPreset('all')}
                      className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      All 12 Months
                    </button>
                  </div>
                </div>
              )}

              {parsedCost > 0 && previewOccurrences > 0 && (
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#8C52FF]/10 border border-[#8C52FF]/20 text-xs">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">
                    {parsedTimes > 0 && parsedTimesPerMonth > 0
                      ? `${selectedDayCount}d × ${parsedTimes}/day + ${parsedTimesPerMonth}/mo (${previewOccurrences}×)`
                      : parsedTimesPerMonth > 0
                        ? `${parsedTimesPerMonth}× / month`
                        : `${selectedDayCount}d × ${parsedTimes}/day (${previewOccurrences}×)`}
                  </span>
                  <span className="font-black text-[#8C52FF]">{formatCurrency(previewTotal)}</span>
                </div>
              )}

              {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}

              <div className="flex items-center gap-2">
                {editingId && (
                  <Button
                    variant="secondary"
                    size="md"
                    type="button"
                    onClick={resetForm}
                    className="justify-center"
                  >
                    Cancel
                  </Button>
                )}
                <Button
                  variant="primary"
                  size="md"
                  type="submit"
                  icon={editingId ? Check : Plus}
                  className="flex-1 justify-center"
                >
                  {editingId ? 'Save Changes' : 'Save Routine'}
                </Button>
              </div>
            </form>
          </Card>
        </div>

        {/* Right 2 Columns: Month-Specific Saved Routine Expenses */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h4 className="text-base font-bold text-[var(--text-main)]">
              Saved Routine Expenses ({monthRoutines.length})
            </h4>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2.5 text-[10px] text-slate-400 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                  Due / Overdue (Bills &amp; Must-Pay)
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  Near to Pay
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                  Active
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#8C52FF]" />
                  Upcoming
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Paid
                </span>
              </div>
              <Badge variant="brand" size="sm">
                {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
              </Badge>
            </div>
          </div>

          {monthRoutines.length === 0 ? (
            <Card padding="lg" className="text-center text-slate-400 text-sm">
              <p>
                No routine expenses configured for {MONTH_NAMES[selectedMonth - 1]}{' '}
                {selectedYear} yet.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Add weekly patterns or once-per-month bills on the left to track this month&apos;s projected spend.
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              {monthRoutines.map((routine) => {
                const meta = getCategoryMeta(routine.category);
                const isLegacyMonthly = routine.frequency === 'monthly';
                const routineTimes = isLegacyMonthly
                  ? 0
                  : routine.times !== undefined && routine.times !== null
                    ? Math.max(0, parseInt(routine.times, 10) || 0)
                    : 1;
                const routineTimesPerMonth = isLegacyMonthly
                  ? Math.max(1, parseInt(routine.timesPerMonth ?? routine.times, 10) || 1)
                  : Math.max(0, parseInt(routine.timesPerMonth, 10) || 0);
                const routineDays = routine.days || [];
                const isWorkday =
                  routineTimes > 0 &&
                  routineDays.length === 5 &&
                  routineDays.every((d) => d >= 1 && d <= 5);
                const isWeekend =
                  routineTimes > 0 &&
                  routineDays.length === 2 &&
                  routineDays.every((d) => d === 0 || d === 6);

                const routineStartDay = getRoutineStartDay(
                  routine,
                  selectedYear,
                  selectedMonth
                );
                const routineDayCounts = getMonthDayCountsFromStart(
                  selectedYear,
                  selectedMonth,
                  routineStartDay
                );
                const dayCount =
                  routineTimes > 0
                    ? routineDays.reduce((sum, d) => sum + (routineDayCounts[d] || 0), 0)
                    : 0;
                const occurrences = dayCount * routineTimes + routineTimesPerMonth;
                const monthlyTotal = Math.round(occurrences * routine.cost * 100) / 100;
                const isEditingThis = editingId === routine.id;
                const statusMeta = getRoutineStatusMeta(
                  routine,
                  selectedYear,
                  selectedMonth,
                  now
                );
                const StatusIcon = statusMeta.icon;

                return (
                  <Card
                    key={routine.id}
                    padding="md"
                    className={`flex items-center justify-between gap-4 border-2 transition-all ${isEditingThis
                      ? 'border-[#8C52FF] ring-2 ring-[#8C52FF]/20'
                      : statusMeta.cardClass
                      }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <IconBadge
                        icon={meta.icon}
                        color={meta.color}
                        bgColor={meta.bg}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h5 className="text-sm font-bold text-[var(--text-main)] truncate">
                            {routine.title}
                          </h5>
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${statusMeta.badgeClass}`}
                          >
                            <StatusIcon className="w-3 h-3" />
                            {statusMeta.label}
                          </span>
                          {routineTimes > 1 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                              {routineTimes}× / Day
                            </span>
                          )}
                          {routineTimesPerMonth > 0 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                              {routineTimesPerMonth}× / Month
                            </span>
                          )}
                          {isWorkday && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                              5-Day Work
                            </span>
                          )}
                          {isWeekend && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                              2-Day Vacation
                            </span>
                          )}
                        </div>

                        {routineTimes === 0 && routineTimesPerMonth > 0 ? (
                          <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-400">
                            <CalendarClock className="w-3.5 h-3.5 text-[#8C52FF]" />
                            <span>
                              {routineTimesPerMonth} {routineTimesPerMonth === 1 ? 'time' : 'times'} in{' '}
                              {MONTH_NAMES[selectedMonth - 1]} • {formatCurrency(routine.cost)}/time
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 mt-1 flex-wrap">
                            {WEEKDAYS.map((w) => {
                              const active = routineDays.includes(w.day);
                              return (
                                <span
                                  key={w.day + w.name}
                                  className={`w-4 h-4 rounded text-[9px] font-bold flex items-center justify-center ${active
                                    ? 'bg-[#8C52FF] text-white'
                                    : 'text-slate-300 dark:text-slate-600'
                                    }`}
                                >
                                  {w.label}
                                </span>
                              );
                            })}
                            <span className="text-xs text-slate-400 ml-2">
                              • {formatCurrency(routine.cost)}/time
                              {routineTimesPerMonth > 0 ? ` (+${routineTimesPerMonth}×/mo)` : ''}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Calculated monthly projection + Edit & Delete buttons */}
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <span className="text-xs font-bold text-slate-400 block">
                          {routineTimes === 0 && routineTimesPerMonth > 0
                            ? `${routineTimesPerMonth} × ${formatCurrency(routine.cost)}`
                            : routineTimesPerMonth > 0
                              ? `${dayCount * routineTimes}d + ${routineTimesPerMonth}mo × ${formatCurrency(routine.cost)}`
                              : routineTimes > 1
                                ? `${dayCount}d × ${routineTimes} × ${formatCurrency(routine.cost)}`
                                : `${occurrences} days × ${formatCurrency(routine.cost)}`}
                        </span>
                        <span className="text-base font-black text-[var(--text-main)]">
                          {formatCurrency(monthlyTotal)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            dispatch({ type: 'TOGGLE_ROUTINE_PAID', payload: routine.id });
                            showToast(
                              routine.status === 'paid'
                                ? `Marked "${routine.title}" as unpaid`
                                : `Marked "${routine.title}" as paid`,
                              routine.status === 'paid' ? 'info' : 'success'
                            );
                          }}
                          className={`p-1.5 rounded-lg transition cursor-pointer ${routine.status === 'paid'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-500/10'
                            }`}
                          aria-label={
                            routine.status === 'paid'
                              ? `Mark ${routine.title} as unpaid`
                              : `Mark ${routine.title} as paid`
                          }
                          title={
                            routine.status === 'paid' ? 'Marked as Paid' : 'Mark as Paid'
                          }
                        >
                          <Check className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleStartEdit(routine)}
                          className={`p-1.5 rounded-lg transition cursor-pointer ${isEditingThis
                            ? 'bg-[#8C52FF]/15 text-[#8C52FF]'
                            : 'text-slate-400 hover:text-[#8C52FF] hover:bg-[#8C52FF]/10'
                            }`}
                          aria-label={`Edit ${routine.title}`}
                          title="Edit routine expense"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(routine)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
                          aria-label={`Delete ${routine.title}`}
                          title="Delete routine expense"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
