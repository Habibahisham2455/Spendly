import { createContext, useReducer, useEffect } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import { calculateRecurringScheduleExpense } from '../utils/calculations';

function buildRoutineTransaction(routine) {
  const now = new Date();
  const year = Number(routine.year ?? now.getFullYear());
  const month = Number(routine.month ?? now.getMonth() + 1);
  const { grandTotal } = calculateRecurringScheduleExpense([routine], year, month);
  if (!grandTotal || grandTotal <= 0) return null;

  const defaultDate =
    year === now.getFullYear() && month === now.getMonth() + 1
      ? now.toISOString().slice(0, 10)
      : `${year}-${String(month).padStart(2, '0')}-01`;

  return {
    id: crypto.randomUUID(),
    type: 'expense',
    amount: grandTotal,
    category: routine.category || 'Other',
    note: `Routine: ${routine.title}`,
    date: routine.paidDate || defaultDate,
    paymentMethod: routine.paymentMethod || 'cash',
    bankAccountId: routine.bankAccountId || null,
    routineId: routine.id,
  };
}

function syncRoutineTransactions(transactions, updatedRoutines) {
  const map = new Map(updatedRoutines.map((r) => [r.id, r]));
  const remaining = (transactions || []).filter((tx) => !tx.routineId || !map.has(tx.routineId));
  const rebuilt = updatedRoutines
    .filter((r) => r.status === 'paid')
    .map(buildRoutineTransaction)
    .filter(Boolean);
  return [...rebuilt, ...remaining];
}

// ─── Context ────────────────────────────────────────────────────────────────
export const FinanceContext = createContext(undefined);

// ─── Initial state helper (empty by default so user enters their own data) ──
const DEFAULT_STATE = {
  transactions: [],
  budgets: {},
  goals: [],
  routineExpenses: [],
  bankAccounts: [],
  installments: [],
  profile: {
    name: '',
    monthlyIncome: 0,
    currency: 'EGP',
  },
};

// ─── Reducer ────────────────────────────────────────────────────────────────
function financeReducer(state, action) {
  switch (action.type) {
    case 'ADD_TRANSACTION': {
      const newTx = {
        ...action.payload,
        id: crypto.randomUUID(),
      };
      return { ...state, transactions: [newTx, ...state.transactions] };
    }

    case 'DELETE_TRANSACTION': {
      return {
        ...state,
        transactions: state.transactions.filter((tx) => tx.id !== action.payload),
      };
    }

    case 'ADD_BUDGET': {
      const { category, limit } = action.payload;
      return {
        ...state,
        budgets: { ...state.budgets, [category]: limit },
      };
    }

    case 'DELETE_BUDGET': {
      const rest = { ...state.budgets };
      delete rest[action.payload];
      return { ...state, budgets: rest };
    }

    case 'ADD_GOAL': {
      const newGoal = {
        ...action.payload,
        id: crypto.randomUUID(),
        createdAt: action.payload.createdAt ?? new Date().toISOString().slice(0, 10),
        savedAmount: action.payload.savedAmount ?? 0,
      };
      return { ...state, goals: [...state.goals, newGoal] };
    }

    case 'UPDATE_GOAL': {
      const { id, savedAmount } = action.payload;
      return {
        ...state,
        goals: state.goals.map((g) =>
          g.id === id ? { ...g, savedAmount } : g
        ),
      };
    }

    case 'DELETE_GOAL': {
      return {
        ...state,
        goals: state.goals.filter((g) => g.id !== action.payload),
      };
    }

    case 'ADD_ROUTINE_EXPENSE': {
<<<<<<< HEAD
      const todayStr = new Date().toISOString().slice(0, 10);
=======
      const now = new Date();
      const isCurrentMonth =
        (action.payload.year == null || Number(action.payload.year) === now.getFullYear()) &&
        (action.payload.month == null || Number(action.payload.month) === now.getMonth() + 1);
>>>>>>> da715c5c82a01f6d6a7bbaa90c070ed03531cdb2
      const newRoutine = {
        id: action.payload.id ?? crypto.randomUUID(),
        frequency: 'weekly',
        times: 1,
        timesPerMonth: 0,
        days: [],
<<<<<<< HEAD
        createdAt: todayStr,
=======
        ...(isCurrentMonth && action.payload.startDay == null ? { startDay: now.getDate() } : {}),
>>>>>>> da715c5c82a01f6d6a7bbaa90c070ed03531cdb2
        ...action.payload,
      };
      const today = new Date().toISOString().slice(0, 10);
      const linkedTx = {
        id: `routine-${newRoutine.id}`,
        routineId: newRoutine.id,
        type: 'expense',
        amount: Number(newRoutine.cost) || 0,
        category: newRoutine.category || 'Other',
        description: `[Routine] ${newRoutine.title || 'Routine Expense'}`,
        date:
          newRoutine.year && newRoutine.month
            ? `${newRoutine.year}-${String(newRoutine.month).padStart(2, '0')}-${String(newRoutine.startDay || new Date().getDate()).padStart(2, '0')}`
            : today,
        paymentMethod: newRoutine.paymentMethod || 'cash',
        bankAccountId: newRoutine.bankAccountId || null,
      };
      return {
        ...state,
        routineExpenses: [...(state.routineExpenses || []), newRoutine],
        transactions: [linkedTx, ...(state.transactions || [])],
      };
    }

    case 'ADD_ROUTINE_EXPENSES': {
      const todayStr = new Date().toISOString().slice(0, 10);
      const items = Array.isArray(action.payload) ? action.payload : [];
      const newRoutines = items.map((item) => ({
        id: item.id ?? crypto.randomUUID(),
        frequency: 'weekly',
        times: 1,
        timesPerMonth: 0,
        days: [],
        createdAt: todayStr,
        ...item,
      }));
      const today = new Date().toISOString().slice(0, 10);
      const linkedTxs = newRoutines.map((r) => ({
        id: `routine-${r.id}`,
        routineId: r.id,
        type: 'expense',
        amount: Number(r.cost) || 0,
        category: r.category || 'Other',
        description: `[Routine] ${r.title || 'Routine Expense'}`,
        date:
          r.year && r.month
            ? `${r.year}-${String(r.month).padStart(2, '0')}-${String(r.startDay || new Date().getDate()).padStart(2, '0')}`
            : today,
        paymentMethod: r.paymentMethod || 'cash',
        bankAccountId: r.bankAccountId || null,
      }));
      return {
        ...state,
        routineExpenses: [...(state.routineExpenses || []), ...newRoutines],
        transactions: [...linkedTxs, ...(state.transactions || [])],
      };
    }

    case 'UPDATE_ROUTINE_EXPENSE': {
      const { id, ...updates } = action.payload;
      let updatedItem = null;
      const nextRoutines = (state.routineExpenses || []).map((r) => {
        if (r.id !== id) return r;
        updatedItem = { ...r, ...updates };
        return updatedItem;
      });
      return {
        ...state,
        routineExpenses: nextRoutines,
        transactions: updatedItem
          ? syncRoutineTransactions(state.transactions, [updatedItem])
          : state.transactions || [],
      };
    }

    case 'UPDATE_ROUTINE_EXPENSES_UPCOMING': {
      const {
        id,
        fromYear,
        fromMonth,
        seriesId,
        matchTitle,
        matchCategory,
        updates,
      } = action.payload || {};
      const fromYm = Number(fromYear) * 12 + Number(fromMonth);
      const changed = [];

      const nextRoutines = (state.routineExpenses || []).map((r) => {
        if (r.id === id) {
          const next = { ...r, ...updates };
          changed.push(next);
          return next;
        }
        const rYear = Number(r.year ?? fromYear);
        const rMonth = Number(r.month ?? fromMonth);
        const rYm = rYear * 12 + rMonth;
        if (rYm < fromYm) return r;

        const matchesSeries = Boolean(seriesId && r.seriesId === seriesId);
        const matchesFallback =
          !seriesId &&
          r.title === matchTitle &&
          r.category === matchCategory;

        if (matchesSeries || matchesFallback) {
          const next = { ...r, ...updates };
          changed.push(next);
          return next;
        }
        return r;
      });

      return {
        ...state,
        routineExpenses: nextRoutines,
        transactions:
          changed.length > 0
            ? syncRoutineTransactions(state.transactions, changed)
            : state.transactions || [],
      };
    }

    case 'TOGGLE_ROUTINE_PAID': {
      let toggled = null;
      const nextRoutines = (state.routineExpenses || []).map((r) => {
        if (r.id !== action.payload) return r;
        const nextPaid = r.status !== 'paid';
        toggled = {
          ...r,
          status: nextPaid ? 'paid' : 'unpaid',
          paidDate: nextPaid ? new Date().toISOString().slice(0, 10) : null,
        };
        return toggled;
      });
      if (!toggled) return state;

      const withoutOld = (state.transactions || []).filter((tx) => tx.routineId !== toggled.id);
      const paidTx = toggled.status === 'paid' ? buildRoutineTransaction(toggled) : null;
      return {
        ...state,
        routineExpenses: nextRoutines,
        transactions: paidTx ? [paidTx, ...withoutOld] : withoutOld,
      };
    }

    case 'DELETE_ROUTINE_EXPENSE': {
      return {
        ...state,
        routineExpenses: (state.routineExpenses || []).filter((r) => r.id !== action.payload),
        transactions: (state.transactions || []).filter((tx) => tx.routineId !== action.payload),
      };
    }

    case 'RESTORE_ROUTINE_EXPENSE': {
      const { routine, index } = action.payload || {};
      const list = [...(state.routineExpenses || [])];
      if (!routine || list.some((r) => r.id === routine.id)) {
        return state;
      }
      const insertAt =
        typeof index === 'number' && index >= 0 && index <= list.length
          ? index
          : list.length;
      list.splice(insertAt, 0, routine);
      const restoredTx = routine.status === 'paid' ? buildRoutineTransaction(routine) : null;
      return {
        ...state,
        routineExpenses: list,
        transactions: restoredTx
          ? [restoredTx, ...(state.transactions || [])]
          : state.transactions || [],
      };
    }

    case 'ADD_BANK_ACCOUNT': {
      const newAccount = {
        id: crypto.randomUUID(),
        ...action.payload,
      };
      return {
        ...state,
        bankAccounts: [...(state.bankAccounts || []), newAccount],
      };
    }

    case 'DELETE_BANK_ACCOUNT': {
      return {
        ...state,
        bankAccounts: (state.bankAccounts || []).filter((b) => b.id !== action.payload),
      };
    }

    case 'CARD_TRANSFER': {
      const { bankId, direction, amount, note, category, date, salaryJobId } = action.payload || {};
      const amt = Number(amount) || 0;
      const delta = direction === 'receive' ? amt : -amt;
      const bank = (state.bankAccounts || []).find((b) => b.id === bankId);
      const last4 = (bank?.accountNumber || '').replace(/\D/g, '').slice(-4);
      const tag = bank ? `[${bank.bankName.split('(')[0].trim()}${last4 ? ` ••${last4}` : ''}] ` : '';
      const tx = {
        id: crypto.randomUUID(),
        type: direction === 'receive' ? 'income' : 'expense',
        amount: amt,
        category: category || 'Other',
        note: `${tag}${direction === 'receive' ? 'Received' : 'Sent'}: ${note || 'Transfer'}`,
        date: date || new Date().toISOString().slice(0, 10),
        bankAccountId: bankId || null,
        bankSynced: Boolean(bank),
        direction,
        salaryJobId: salaryJobId || null,
      };
      return {
        ...state,
        bankAccounts: (state.bankAccounts || []).map((b) =>
          b.id === bankId
            ? { ...b, balance: Math.round(((Number(b.balance) || 0) + delta) * 100) / 100 }
            : b
        ),
        transactions: [tx, ...(state.transactions || [])],
      };
    }

    case 'SALARY_JOB_ADD': {
      const { jobId, title, salary, bankId, date } = action.payload || {};
      const amt = Number(salary) || 0;
      if (!jobId || amt <= 0) return state;
      const bank = bankId ? (state.bankAccounts || []).find((b) => b.id === bankId) : null;
      const last4 = (bank?.accountNumber || '').replace(/\D/g, '').slice(-4);
      const tag = bank ? `[${bank.bankName.split('(')[0].trim()}${last4 ? ` ••${last4}` : ''}] Received: ` : '';
      const tx = {
        id: crypto.randomUUID(),
        type: 'income',
        amount: amt,
        category: 'Salary',
        note: `${tag}Salary: ${title}`,
        date: date || new Date().toISOString().slice(0, 10),
        bankAccountId: bank ? bank.id : null,
        bankSynced: Boolean(bank),
        direction: 'receive',
        salaryJobId: jobId,
      };
      return {
        ...state,
        bankAccounts: (state.bankAccounts || []).map((b) =>
          bank && b.id === bank.id
            ? { ...b, balance: Math.round(((Number(b.balance) || 0) + amt) * 100) / 100 }
            : b
        ),
        transactions: [tx, ...(state.transactions || [])],
      };
    }

    case 'SALARY_JOB_REMOVE':
    case 'REVERT_CARD_SALARY': {
      const jobId = action.payload?.jobId;
      if (!jobId) return state;
      const linkedTxs = (state.transactions || []).filter((tx) => tx.salaryJobId === jobId);
      const balanceDeltas = {};
      linkedTxs.forEach((tx) => {
        if (tx.bankSynced && tx.bankAccountId) {
          const signed = tx.type === 'income' ? -Number(tx.amount) : Number(tx.amount);
          balanceDeltas[tx.bankAccountId] = (balanceDeltas[tx.bankAccountId] || 0) + (signed || 0);
        }
      });
      return {
        ...state,
        bankAccounts: (state.bankAccounts || []).map((b) =>
          balanceDeltas[b.id]
            ? { ...b, balance: Math.round(((Number(b.balance) || 0) + balanceDeltas[b.id]) * 100) / 100 }
            : b
        ),
        transactions: (state.transactions || []).filter((tx) => tx.salaryJobId !== jobId),
      };
    }

    case 'ADD_INSTALLMENT': {
      const alertDaysList = Array.isArray(action.payload.alertDaysList) && action.payload.alertDaysList.length > 0
        ? action.payload.alertDaysList
        : [Number(action.payload.alertDays) || 7];
      const newInstallment = {
        id: crypto.randomUUID(),
        status: 'unpaid',
        paidDate: null,
        alertDays: Math.max(...alertDaysList),
        alertDaysList,
        ...action.payload,
      };
      return {
        ...state,
        installments: [...(state.installments || []), newInstallment],
      };
    }

    case 'MARK_INSTALLMENT_PAID': {
      const todayStr = new Date().toISOString().slice(0, 10);
      const target = (state.installments || []).find((inst) => inst.id === action.payload);
      if (!target || target.status === 'paid') {
        return state;
      }

      const paidTx = {
        id: crypto.randomUUID(),
        type: 'expense',
        amount: Number(target.amount),
        category: 'Bills',
        note: `Installment: ${target.title}`,
        date: todayStr,
        installmentId: target.id,
      };

      return {
        ...state,
        installments: (state.installments || []).map((inst) =>
          inst.id === action.payload
            ? { ...inst, status: 'paid', paidDate: todayStr }
            : inst
        ),
        transactions: [paidTx, ...(state.transactions || [])],
      };
    }

    case 'MARK_INSTALLMENT_UNPAID': {
      return {
        ...state,
        installments: (state.installments || []).map((inst) =>
          inst.id === action.payload
            ? { ...inst, status: 'unpaid', paidDate: null }
            : inst
        ),
        transactions: (state.transactions || []).filter(
          (tx) => tx.installmentId !== action.payload
        ),
      };
    }

    case 'UPDATE_INSTALLMENT': {
      const { id, ...updates } = action.payload;
      let updatedInst = null;
      const nextInstallments = (state.installments || []).map((inst) => {
        if (inst.id !== id) return inst;
        updatedInst = { ...inst, ...updates };
        return updatedInst;
      });
      const nextTransactions =
        updatedInst && updatedInst.status === 'paid'
          ? (state.transactions || []).map((tx) =>
              tx.installmentId === id
                ? {
                    ...tx,
                    amount: Number(updatedInst.amount),
                    note: `Installment: ${updatedInst.title}`,
                  }
                : tx
            )
          : state.transactions || [];
      return {
        ...state,
        installments: nextInstallments,
        transactions: nextTransactions,
      };
    }

    case 'DELETE_INSTALLMENT': {
      return {
        ...state,
        installments: (state.installments || []).filter((inst) => inst.id !== action.payload),
        transactions: (state.transactions || []).filter(
          (tx) => tx.installmentId !== action.payload
        ),
      };
    }

    case 'UPDATE_PROFILE': {
      return {
        ...state,
        profile: { ...(state.profile || DEFAULT_STATE.profile), ...action.payload },
      };
    }

    case 'RESET_ALL': {
      return DEFAULT_STATE;
    }

    default:
      return state;
  }
}

// ─── Provider ───────────────────────────────────────────────────────────────
export function FinanceProvider({ children }) {
  const [persisted, setPersisted] = useLocalStorage('smartspend:v2', null);

  // Seed on first load; otherwise restore from localStorage.
  const [state, dispatch] = useReducer(
    financeReducer,
    persisted
      ? {
          ...DEFAULT_STATE,
          ...persisted,
          routineExpenses: persisted.routineExpenses ?? DEFAULT_STATE.routineExpenses,
          bankAccounts: persisted.bankAccounts ?? DEFAULT_STATE.bankAccounts,
          installments: persisted.installments ?? DEFAULT_STATE.installments,
          profile: persisted.profile ?? DEFAULT_STATE.profile,
        }
      : DEFAULT_STATE
  );

<<<<<<< HEAD
  // Auto-apply recurring monthly income (and keep it in sync when it changes or is removed)
  useEffect(() => {
=======
  // Expose dispatch for ux-polish.js integration
  useEffect(() => {
    window.__ssDispatch = dispatch;
    return () => {
      if (window.__ssDispatch === dispatch) {
        delete window.__ssDispatch;
      }
    };
  }, [dispatch]);

  // Auto-apply or remove recurring monthly income for the current month
  useEffect(() => {
    const monthlyIncome = Number(state.profile?.monthlyIncome || 0);
>>>>>>> da715c5c82a01f6d6a7bbaa90c070ed03531cdb2
    const now = new Date();
    const currentMonthPrefix = now.toISOString().slice(0, 7); // 'YYYY-MM'
    const income = Number(state.profile?.monthlyIncome) || 0;

<<<<<<< HEAD
    const existing = state.transactions.find(
=======
    const autoTx = state.transactions.find(
>>>>>>> da715c5c82a01f6d6a7bbaa90c070ed03531cdb2
      (tx) =>
        tx.type === 'income' &&
        (tx.date || '').startsWith(currentMonthPrefix) &&
        tx.note?.toLowerCase().includes('recurring monthly income')
    );

<<<<<<< HEAD
    if (income <= 0) {
      if (existing) dispatch({ type: 'DELETE_TRANSACTION', payload: existing.id });
      return;
=======
    if (monthlyIncome <= 0) {
      if (autoTx) {
        dispatch({ type: 'DELETE_TRANSACTION', payload: autoTx.id });
      }
      return;
    }

    if (!autoTx) {
      dispatch({
        type: 'ADD_TRANSACTION',
        payload: {
          type: 'income',
          amount: monthlyIncome,
          category: 'Other',
          note: 'Recurring Monthly Income (Auto)',
          date: `${currentMonthPrefix}-01`,
        },
      });
>>>>>>> da715c5c82a01f6d6a7bbaa90c070ed03531cdb2
    }

    if (existing && Number(existing.amount) === income) return;
    if (existing) dispatch({ type: 'DELETE_TRANSACTION', payload: existing.id });

    dispatch({
      type: 'ADD_TRANSACTION',
      payload: {
        type: 'income',
        amount: income,
        category: 'Other',
        note: 'Recurring Monthly Income (Auto)',
        date: `${currentMonthPrefix}-01`,
      },
    });
  }, [state.profile?.monthlyIncome, state.transactions]);

  // Expose dispatch so the Banks & Profile salary panel can add/remove linked transactions
  useEffect(() => {
    window.__ssDispatch = dispatch;
    return () => {
      if (window.__ssDispatch === dispatch) delete window.__ssDispatch;
    };
  }, []);

  // Persist to localStorage after every state change.
  useEffect(() => {
    setPersisted(state);
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = {
    state,
    dispatch,
    transactions: state.transactions,
    budgets: state.budgets,
    goals: state.goals,
    routineExpenses: state.routineExpenses || [],
    bankAccounts: state.bankAccounts || [],
    installments: state.installments || [],
    profile: state.profile || DEFAULT_STATE.profile,
  };

  return (
    <FinanceContext.Provider value={value}>
      {children}
    </FinanceContext.Provider>
  );
}
