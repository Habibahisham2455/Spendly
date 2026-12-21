import { describe, it, expect } from 'vitest';
import {
  getTotalIncome,
  getTotalExpenses,
  getBalance,
  getByCategory,
  getMonthlyTotals,
  getTopCategory,
  getDaysInMonth,
  getMonthCalendarStats,
  calculateRoutineMonthlyExpense,
  calculateRecurringScheduleExpense,
  getRoutinesForMonth,
  getRoutineMonthSummary,
} from '../src/utils/calculations.js';

const TX = [
  { id: '1', type: 'income',  amount: 2000, category: 'Salary',          note: 'Paycheck',  date: '2026-11-01' },
  { id: '2', type: 'income',  amount:  500, category: 'Freelance',        note: 'Side gig',  date: '2026-11-05' },
  { id: '3', type: 'expense', amount:  300, category: 'Food',    note: 'Groceries', date: '2026-11-10' },
  { id: '4', type: 'expense', amount:  150, category: 'Transport',        note: 'Uber',      date: '2026-11-12' },
  { id: '5', type: 'expense', amount:  400, category: 'Food',    note: 'Dining',    date: '2026-11-20' },
  { id: '6', type: 'expense', amount:   80, category: 'Entertainment',    note: 'Movies',    date: '2026-10-15' }, // Oct
];

describe('getTotalIncome', () => {
  it('sums all income transactions', () => {
    expect(getTotalIncome(TX)).toBe(2500);
  });

  it('returns 0 for empty array', () => {
    expect(getTotalIncome([])).toBe(0);
  });

  it('returns 0 when no income transactions', () => {
    const expensesOnly = TX.filter((t) => t.type === 'expense');
    expect(getTotalIncome(expensesOnly)).toBe(0);
  });
});

describe('getTotalExpenses', () => {
  it('sums all expense transactions', () => {
    expect(getTotalExpenses(TX)).toBe(930);
  });

  it('returns 0 for empty array', () => {
    expect(getTotalExpenses([])).toBe(0);
  });

  it('returns 0 when no expense transactions', () => {
    const incomeOnly = TX.filter((t) => t.type === 'income');
    expect(getTotalExpenses(incomeOnly)).toBe(0);
  });
});

describe('getBalance', () => {
  it('returns income minus expenses', () => {
    expect(getBalance(TX)).toBe(2500 - 930);
  });

  it('returns 0 for empty array', () => {
    expect(getBalance([])).toBe(0);
  });

  it('returns negative when expenses exceed income', () => {
    const overspent = [
      { id: 'a', type: 'income',  amount: 100, category: 'X', note: '', date: '2026-11-01' },
      { id: 'b', type: 'expense', amount: 200, category: 'Y', note: '', date: '2026-11-02' },
    ];
    expect(getBalance(overspent)).toBe(-100);
  });
});

describe('getByCategory', () => {
  it('groups expenses by category sorted descending', () => {
    const result = getByCategory(TX);
    expect(result[0].category).toBe('Food');
    expect(result[0].total).toBe(700);
    expect(result[1].category).toBe('Transport');
    expect(result[1].total).toBe(150);
    expect(result[2].category).toBe('Entertainment');
    expect(result[2].total).toBe(80);
  });

  it('excludes income transactions', () => {
    const result = getByCategory(TX);
    const categories = result.map((r) => r.category);
    expect(categories).not.toContain('Salary');
    expect(categories).not.toContain('Freelance');
  });

  it('returns empty array for empty input', () => {
    expect(getByCategory([])).toEqual([]);
  });

  it('returns empty array when only income exists', () => {
    const incomeOnly = TX.filter((t) => t.type === 'income');
    expect(getByCategory(incomeOnly)).toEqual([]);
  });
});

describe('getMonthlyTotals', () => {
  it('filters to the correct month', () => {
    const result = getMonthlyTotals(TX, 2026, 11);
    expect(result.income).toBe(2500);
    // Nov expenses only: 300 + 150 + 400 = 850 (Oct's 80 excluded)
    expect(result.expenses).toBe(850);
    expect(result.balance).toBe(1650);
  });

  it('returns zeros for a month with no transactions', () => {
    const result = getMonthlyTotals(TX, 2025, 1);
    expect(result).toEqual({ income: 0, expenses: 0, balance: 0 });
  });

  it('handles October data correctly', () => {
    const result = getMonthlyTotals(TX, 2026, 10);
    expect(result.income).toBe(0);
    expect(result.expenses).toBe(80);
    expect(result.balance).toBe(-80);
  });
});

describe('getTopCategory', () => {
  it('returns the category with highest spend', () => {
    expect(getTopCategory(TX)).toBe('Food');
  });

  it('returns null for empty array', () => {
    expect(getTopCategory([])).toBeNull();
  });

  it('returns null when only income exists', () => {
    const incomeOnly = TX.filter((t) => t.type === 'income');
    expect(getTopCategory(incomeOnly)).toBeNull();
  });

  it('returns single category when only one expense', () => {
    const single = [{ id: 'z', type: 'expense', amount: 50, category: 'Transport', note: '', date: '2026-11-01' }];
    expect(getTopCategory(single)).toBe('Transport');
  });
});

describe('getDaysInMonth', () => {
  it('returns 31 days for January, March, May, July, August, October, December', () => {
    expect(getDaysInMonth(2026, 1)).toBe(31);
    expect(getDaysInMonth(2026, 12)).toBe(31);
  });

  it('returns 30 days for April, June, September, November', () => {
    expect(getDaysInMonth(2026, 4)).toBe(30);
    expect(getDaysInMonth(2026, 11)).toBe(30);
  });

  it('handles February leap year vs non-leap year', () => {
    expect(getDaysInMonth(2024, 2)).toBe(29); // Leap year
    expect(getDaysInMonth(2025, 2)).toBe(28); // Standard year
  });
});

describe('getMonthCalendarStats', () => {
  it('correctly calculates workdays (5 days) and weekend days (2 days) summing to total days', () => {
    // November 2026 has 30 days (Nov 1 is Sunday)
    const stats = getMonthCalendarStats(2026, 11);
    expect(stats.totalDays).toBe(30);
    expect(stats.workdays + stats.weekendDays).toBe(30);
    expect(stats.workdays).toBe(21);
    expect(stats.weekendDays).toBe(9);
  });

  it('handles 31-day month correctly (e.g. December 2026)', () => {
    const stats = getMonthCalendarStats(2026, 12);
    expect(stats.totalDays).toBe(31);
    expect(stats.workdays + stats.weekendDays).toBe(31);
  });
});

describe('calculateRoutineMonthlyExpense', () => {
  it('multiplies 5-day work cost and 2-day vacation cost by exact days in the month', () => {
    // Nov 2026: 21 workdays, 9 weekend days
    const result = calculateRoutineMonthlyExpense({
      workdayDailyCost: 20, // $20/day on workdays (lunch, transit)
      weekendDailyCost: 50, // $50/day on vacation/weekends
      year: 2026,
      month: 11,
    });

    expect(result.workdays).toBe(21);
    expect(result.weekendDays).toBe(9);
    expect(result.workdayTotal).toBe(21 * 20); // 420
    expect(result.weekendTotal).toBe(9 * 50); // 450
    expect(result.monthlyProjectedTotal).toBe(870);
  });

  it('handles 0 costs and empty inputs safely', () => {
    const result = calculateRoutineMonthlyExpense({
      year: 2026,
      month: 11,
    });
    expect(result.monthlyProjectedTotal).toBe(0);
  });
});

describe('calculateRecurringScheduleExpense', () => {
  it('multiplies day-of-week scheduled expenses by their exact count in the month', () => {
    // Schedule gym on Mon (1), Wed (3), Fri (5) at $10 each
    const schedule = [
      { title: 'Gym & Shake', category: 'Health', cost: 10, days: [1, 3, 5] },
    ];
    const stats = getMonthCalendarStats(2026, 11);
    const expectedOccurrences =
      stats.dayOfWeekCounts[1] + stats.dayOfWeekCounts[3] + stats.dayOfWeekCounts[5];

    const result = calculateRecurringScheduleExpense(schedule, 2026, 11);
    expect(result.itemTotals[0].occurrences).toBe(expectedOccurrences);
    expect(result.grandTotal).toBe(expectedOccurrences * 10);
  });

  it('counts monthly-frequency items once per month alongside weekly items', () => {
    const schedule = [
      { title: 'Internet', category: 'Bills', cost: 400, frequency: 'monthly', days: [] },
      { title: 'Lunch', category: 'Food', cost: 50, frequency: 'weekly', days: [1, 3] },
    ];
    const stats = getMonthCalendarStats(2026, 11);
    const lunchCount = stats.dayOfWeekCounts[1] + stats.dayOfWeekCounts[3];

    const result = calculateRecurringScheduleExpense(schedule, 2026, 11);
    expect(result.itemTotals[0].occurrences).toBe(1);
    expect(result.itemTotals[0].total).toBe(400);
    expect(result.itemTotals[1].occurrences).toBe(lunchCount);
    expect(result.grandTotal).toBe(400 + lunchCount * 50);
  });

  it('multiplies by number of times per day for weekly items and times per month for monthly items', () => {
    const schedule = [
      { title: 'Haircut', category: 'Other', cost: 150, frequency: 'monthly', times: 2, days: [] },
      { title: 'Metro', category: 'Transport', cost: 10, frequency: 'weekly', times: 2, days: [1, 3, 5] },
    ];
    const stats = getMonthCalendarStats(2026, 11);
    const metroDays = stats.dayOfWeekCounts[1] + stats.dayOfWeekCounts[3] + stats.dayOfWeekCounts[5];

    const result = calculateRecurringScheduleExpense(schedule, 2026, 11);
    expect(result.itemTotals[0].occurrences).toBe(2);
    expect(result.itemTotals[0].total).toBe(300);
    expect(result.itemTotals[1].occurrences).toBe(metroDays * 2);
    expect(result.itemTotals[1].total).toBe(metroDays * 2 * 10);
    expect(result.grandTotal).toBe(300 + metroDays * 2 * 10);
  });

  it('supports timesPerMonth alongside or independent of times per day', () => {
    const schedule = [
      { title: 'Car Wash', category: 'Transport', cost: 100, times: 0, timesPerMonth: 3, days: [] },
      { title: 'Coffee', category: 'Drinks', cost: 20, times: 2, timesPerMonth: 4, days: [1, 3] },
    ];
    const stats = getMonthCalendarStats(2026, 11);
    const coffeeDays = stats.dayOfWeekCounts[1] + stats.dayOfWeekCounts[3];

    const result = calculateRecurringScheduleExpense(schedule, 2026, 11);
    expect(result.itemTotals[0].occurrences).toBe(3);
    expect(result.itemTotals[0].total).toBe(300);
    expect(result.itemTotals[1].occurrences).toBe(coffeeDays * 2 + 4);
    expect(result.grandTotal).toBe(300 + (coffeeDays * 2 + 4) * 20);
  });
});

describe('getRoutinesForMonth and getRoutineMonthSummary', () => {
  it('separates routine expenses by month and year while falling back for legacy items', () => {
    const routines = [
      { id: 'r1', title: 'Nov Rent', category: 'Housing', cost: 3000, frequency: 'monthly', days: [], year: 2026, month: 11 },
      { id: 'r2', title: 'Dec Bus', category: 'Transport', cost: 20, frequency: 'weekly', days: [1, 2, 3, 4, 5], year: 2026, month: 12 },
      { id: 'r3', title: 'Legacy Coffee', category: 'Drinks', cost: 10, days: [0, 6] },
    ];

    const nov = getRoutinesForMonth(routines, 2026, 11, 2026, 12);
    expect(nov.map((r) => r.id)).toEqual(['r1']);

    const decSummary = getRoutineMonthSummary(routines, 2026, 12, 2026, 12);
    expect(decSummary.monthRoutines.map((r) => r.id)).toEqual(['r2', 'r3']);
    expect(decSummary.scheduleTotals.grandTotal).toBe(
      decSummary.routineSummary.monthlyProjectedTotal
    );
  });
});
