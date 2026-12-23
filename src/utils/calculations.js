/**
 * calculations.js — Pure financial calculation functions for SmartSpend AI
 * Operates on transaction objects: { id, type: 'income'|'expense', amount, category, note, date }
 */

/**
 * Sum all income transaction amounts.
 * @param {Array} transactions
 * @returns {number}
 */
export function getTotalIncome(transactions) {
  return transactions
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + tx.amount, 0);
}

/**
 * Sum all expense transaction amounts.
 * @param {Array} transactions
 * @returns {number}
 */
export function getTotalExpenses(transactions) {
  return transactions
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);
}

/**
 * Calculate balance: total income minus total expenses.
 * @param {Array} transactions
 * @returns {number}
 */
export function getBalance(transactions) {
  return getTotalIncome(transactions) - getTotalExpenses(transactions);
}

/**
 * Group expense transactions by category, sorted descending by total.
 * @param {Array} transactions
 * @returns {Array<{category: string, total: number}>}
 */
export function getByCategory(transactions) {
  const expenses = transactions.filter((tx) => tx.type === 'expense');
  const map = {};
  for (const tx of expenses) {
    map[tx.category] = (map[tx.category] || 0) + tx.amount;
  }
  return Object.entries(map)
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
}

/**
 * Get income, expenses, and balance filtered to a specific year and month.
 * @param {Array} transactions
 * @param {number} year
 * @param {number} month  1-indexed (1 = January)
 * @returns {{ income: number, expenses: number, balance: number }}
 */
export function getMonthlyTotals(transactions, year, month) {
  const filtered = transactions.filter((tx) => {
    const d = new Date(tx.date);
    return d.getUTCFullYear() === year && d.getUTCMonth() + 1 === month;
  });
  const income = getTotalIncome(filtered);
  const expenses = getTotalExpenses(filtered);
  return { income, expenses, balance: income - expenses };
}

/**
 * Return the category string with the highest expense spend, or null if none.
 * @param {Array} transactions
 * @returns {string|null}
 */
export function getTopCategory(transactions) {
  const byCategory = getByCategory(transactions);
  return byCategory.length > 0 ? byCategory[0].category : null;
}

/**
 * Return total days in a month (correctly handles 28, 29, 30, and 31 days).
 * @param {number} year
 * @param {number} month 1-indexed (1 = January, 12 = December)
 * @returns {number}
 */
export function getDaysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Return breakdown of workdays (5 days: Mon-Fri), weekend/vacation days (2 days: Sat-Sun),
 * and exact distribution of each weekday in the month.
 * @param {number} year
 * @param {number} month 1-indexed
 * @returns {{
 *   totalDays: number,
 *   workdays: number,
 *   weekendDays: number,
 *   dayOfWeekCounts: Record<number, number> // 0 = Sun, 1 = Mon ... 6 = Sat
 * }}
 */
export function getMonthCalendarStats(year, month) {
  const totalDays = getDaysInMonth(year, month);
  const dayOfWeekCounts = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  let workdays = 0;
  let weekendDays = 0;

  for (let day = 1; day <= totalDays; day++) {
    // Note: months are 0-indexed in Date constructor (month - 1)
    const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    dayOfWeekCounts[dayOfWeek] = (dayOfWeekCounts[dayOfWeek] || 0) + 1;

    // 0 = Sunday, 6 = Saturday (2-day weekend/vacation), 1-5 = Monday-Friday (5-day work)
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      weekendDays++;
    } else {
      workdays++;
    }
  }

  return {
    totalDays,
    workdays,
    weekendDays,
    dayOfWeekCounts,
  };
}

/**
 * Calculate the projected monthly expense given a 5-day work daily cost and 2-day vacation daily cost,
 * multiplied by the exact count of workdays and weekend days in that specific month (handling 28-31 days).
 *
 * @param {{
 *   workdayDailyCost?: number,
 *   weekendDailyCost?: number,
 *   year: number,
 *   month: number
 * }} params
 * @returns {{
 *   totalDays: number,
 *   workdays: number,
 *   weekendDays: number,
 *   workdayTotal: number,
 *   weekendTotal: number,
 *   monthlyProjectedTotal: number
 * }}
 */
export function calculateRoutineMonthlyExpense({
  workdayDailyCost = 0,
  weekendDailyCost = 0,
  year,
  month,
}) {
  const { totalDays, workdays, weekendDays } = getMonthCalendarStats(year, month);
  const workdayTotal = Math.round(workdays * (Number(workdayDailyCost) || 0) * 100) / 100;
  const weekendTotal = Math.round(weekendDays * (Number(weekendDailyCost) || 0) * 100) / 100;
  const monthlyProjectedTotal = Math.round((workdayTotal + weekendTotal) * 100) / 100;

  return {
    totalDays,
    workdays,
    weekendDays,
    workdayTotal,
    weekendTotal,
    monthlyProjectedTotal,
  };
}

/**
 * Filter routine expenses belonging to a specific year and 1-indexed month.
 * Legacy routines without year/month fall back to (fallbackYear, fallbackMonth).
 *
 * @param {Array} routineExpenses
 * @param {number} year
 * @param {number} month 1-indexed
 * @param {number} [fallbackYear]
 * @param {number} [fallbackMonth]
 * @returns {Array}
 */
export function getRoutinesForMonth(
  routineExpenses = [],
  year,
  month,
  fallbackYear = new Date().getFullYear(),
  fallbackMonth = new Date().getMonth() + 1
) {
  return (routineExpenses || []).filter((item) => {
    const itemYear = item.year ?? fallbackYear;
    const itemMonth = item.month ?? fallbackMonth;
    return Number(itemYear) === Number(year) && Number(itemMonth) === Number(month);
  });
}

/**
 * Calculate monthly expense for recurring items:
 * - frequency === 'monthly': charged `timesPerMonth` (or `times`) times per month
 * - otherwise (weekly/routine): `dayCount * timesPerDay + timesPerMonth`
 *
 * @param {Array<{ title: string, category: string, cost: number, frequency?: 'weekly'|'monthly', times?: number, timesPerMonth?: number, days?: Array<number> }>} scheduleItems
 * @param {number} year
 * @param {number} month
 * @returns {{ itemTotals: Array<{ title: string, category: string, frequency: string, times: number, timesPerMonth: number, occurrences: number, cost: number, total: number }>, grandTotal: number }}
 */
export function getMonthDayCountsFromStart(year, month, startDay = 1) {
  const totalDays = getDaysInMonth(year, month);
  const dayOfWeekCounts = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  const start = Math.max(1, Math.min(totalDays, Number(startDay) || 1));

  for (let day = start; day <= totalDays; day++) {
    const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    dayOfWeekCounts[dayOfWeek] = (dayOfWeekCounts[dayOfWeek] || 0) + 1;
  }
  return dayOfWeekCounts;
}

export function getRoutineStartDay(item, year, month) {
  const raw = item?.startDate || item?.createdAt;
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw)) {
    const y = parseInt(raw.slice(0, 4), 10);
    const m = parseInt(raw.slice(5, 7), 10);
    const d = parseInt(raw.slice(8, 10), 10);
    if (y === Number(year) && m === Number(month)) {
      return d;
    }
  }
  return 1;
}

export function calculateRecurringScheduleExpense(scheduleItems = [], year, month) {
  let grandTotal = 0;

  const itemTotals = scheduleItems.map((item) => {
    const startDay = getRoutineStartDay(item, year, month);
    const dayOfWeekCounts = getMonthDayCountsFromStart(year, month, startDay);
    const cost = Number(item.cost) || 0;
    const frequency = item.frequency === 'monthly' ? 'monthly' : 'weekly';
    const rawTimesPerMonth = parseInt(item.timesPerMonth, 10);
    const hasTimes = item.times !== undefined && item.times !== null;
    const rawTimes = parseInt(item.times, 10);

    let times;
    let timesPerMonth;
    let occurrences;

    if (frequency === 'monthly') {
      times = 0;
      timesPerMonth = Math.max(
        1,
        !isNaN(rawTimesPerMonth) && rawTimesPerMonth > 0
          ? rawTimesPerMonth
          : !isNaN(rawTimes) && rawTimes > 0
          ? rawTimes
          : 1
      );
      occurrences = timesPerMonth;
    } else {
      times = hasTimes ? Math.max(0, isNaN(rawTimes) ? 0 : rawTimes) : 1;
      timesPerMonth = Math.max(0, isNaN(rawTimesPerMonth) ? 0 : rawTimesPerMonth);
      const days = item.days || [];
      const startDay = parseInt(item.startDay, 10);
      let dayCount = 0;
      if (!isNaN(startDay) && startDay > 1) {
        const totalDaysInMonth = new Date(year, month, 0).getDate();
        const counts = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
        for (let d = startDay; d <= totalDaysInMonth; d += 1) {
          counts[new Date(year, month - 1, d).getDay()] += 1;
        }
        for (const dayIndex of days) {
          dayCount += counts[dayIndex] || 0;
        }
      } else {
        for (const dayIndex of days) {
          dayCount += dayOfWeekCounts[dayIndex] || 0;
        }
      }
      occurrences = dayCount * times + timesPerMonth;
    }

    const total = Math.round(occurrences * cost * 100) / 100;
    grandTotal += total;

    return {
      title: item.title,
      category: item.category,
      frequency,
      times,
      timesPerMonth,
      occurrences,
      cost,
      total,
    };
  });

  return {
    itemTotals,
    grandTotal: Math.round(grandTotal * 100) / 100,
  };
}

/**
 * Compute all routine summaries for a specific month/year.
 *
 * @param {Array} routineExpenses
 * @param {number} year
 * @param {number} month
 * @param {number} [fallbackYear]
 * @param {number} [fallbackMonth]
 */
export function getRoutineMonthSummary(
  routineExpenses = [],
  year,
  month,
  fallbackYear = new Date().getFullYear(),
  fallbackMonth = new Date().getMonth() + 1
) {
  const monthRoutines = getRoutinesForMonth(
    routineExpenses,
    year,
    month,
    fallbackYear,
    fallbackMonth
  );

  const weeklyRoutines = monthRoutines.filter(
    (r) => (r.frequency || 'weekly') === 'weekly'
  );
  const workdayRoutines = weeklyRoutines.filter(
    (r) => r.days?.length === 5 && r.days?.every((d) => d >= 1 && d <= 5)
  );
  const weekendRoutines = weeklyRoutines.filter(
    (r) => r.days?.length === 2 && r.days?.every((d) => d === 0 || d === 6)
  );

  const getTimesPerDay = (r) =>
    r.times !== undefined && r.times !== null ? Math.max(0, parseInt(r.times, 10) || 0) : 1;

  const dailyWorkdaySum = workdayRoutines.reduce(
    (sum, r) => sum + (Number(r.cost) || 0) * getTimesPerDay(r),
    0
  );
  const dailyWeekendSum = weekendRoutines.reduce(
    (sum, r) => sum + (Number(r.cost) || 0) * getTimesPerDay(r),
    0
  );

  const stats = getMonthCalendarStats(year, month);
  const scheduleTotals = calculateRecurringScheduleExpense(monthRoutines, year, month);
  const workdayTotal = calculateRecurringScheduleExpense(workdayRoutines, year, month).grandTotal;
  const weekendTotal = calculateRecurringScheduleExpense(weekendRoutines, year, month).grandTotal;
  const routineSummary = {
    totalDays: stats.totalDays,
    workdays: stats.workdays,
    weekendDays: stats.weekendDays,
    workdayTotal,
    weekendTotal,
    monthlyProjectedTotal: Math.round((workdayTotal + weekendTotal) * 100) / 100,
  };

  return {
    monthRoutines,
    stats,
    dailyWorkdaySum,
    dailyWeekendSum,
    routineSummary,
    scheduleTotals,
  };
}
