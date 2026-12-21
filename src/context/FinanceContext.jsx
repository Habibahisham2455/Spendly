import { createContext, useReducer, useEffect } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';

// ─── Context ────────────────────────────────────────────────────────────────
// eslint-disable-next-line react-refresh/only-export-components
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
      const newRoutine = {
        id: action.payload.id ?? crypto.randomUUID(),
        frequency: 'weekly',
        times: 1,
        timesPerMonth: 0,
        days: [],
        ...action.payload,
      };
      return {
        ...state,
        routineExpenses: [...(state.routineExpenses || []), newRoutine],
      };
    }

    case 'ADD_ROUTINE_EXPENSES': {
      const items = Array.isArray(action.payload) ? action.payload : [];
      const newRoutines = items.map((item) => ({
        id: item.id ?? crypto.randomUUID(),
        frequency: 'weekly',
        times: 1,
        timesPerMonth: 0,
        days: [],
        ...item,
      }));
      return {
        ...state,
        routineExpenses: [...(state.routineExpenses || []), ...newRoutines],
      };
    }

    case 'UPDATE_ROUTINE_EXPENSE': {
      const { id, ...updates } = action.payload;
      return {
        ...state,
        routineExpenses: (state.routineExpenses || []).map((r) =>
          r.id === id ? { ...r, ...updates } : r
        ),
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

      return {
        ...state,
        routineExpenses: (state.routineExpenses || []).map((r) => {
          if (r.id === id) {
            return { ...r, ...updates };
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
            return { ...r, ...updates };
          }
          return r;
        }),
      };
    }

    case 'TOGGLE_ROUTINE_PAID': {
      return {
        ...state,
        routineExpenses: (state.routineExpenses || []).map((r) => {
          if (r.id !== action.payload) return r;
          const nextPaid = r.status !== 'paid';
          return {
            ...r,
            status: nextPaid ? 'paid' : 'unpaid',
            paidDate: nextPaid ? new Date().toISOString().slice(0, 10) : null,
          };
        }),
      };
    }

    case 'DELETE_ROUTINE_EXPENSE': {
      return {
        ...state,
        routineExpenses: (state.routineExpenses || []).filter((r) => r.id !== action.payload),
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
      return {
        ...state,
        routineExpenses: list,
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
      return {
        ...state,
        installments: (state.installments || []).map((inst) =>
          inst.id === id ? { ...inst, ...updates } : inst
        ),
      };
    }

    case 'DELETE_INSTALLMENT': {
      return {
        ...state,
        installments: (state.installments || []).filter((inst) => inst.id !== action.payload),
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

  // Auto-apply recurring monthly income once per month if configured
  useEffect(() => {
    if (!state.profile?.monthlyIncome) return;
    const now = new Date();
    const currentMonthPrefix = now.toISOString().slice(0, 7); // 'YYYY-MM'

    const hasRecurringIncome = state.transactions.some(
      (tx) =>
        tx.type === 'income' &&
        tx.date.startsWith(currentMonthPrefix) &&
        tx.note?.toLowerCase().includes('recurring monthly income')
    );

    if (!hasRecurringIncome) {
      dispatch({
        type: 'ADD_TRANSACTION',
        payload: {
          type: 'income',
          amount: Number(state.profile.monthlyIncome),
          category: 'Other',
          note: 'Recurring Monthly Income (Auto)',
          date: `${currentMonthPrefix}-01`,
        },
      });
    }
  }, [state.profile?.monthlyIncome, state.transactions]);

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
