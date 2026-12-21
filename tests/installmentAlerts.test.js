import { describe, it, expect } from 'vitest';
import {
  daysUntil,
  toDateKey,
  getDueInstallmentAlerts,
} from '../src/utils/installmentAlerts';

// Fixed "today" so the tests never depend on the real date: 20 Dec 2026.
const TODAY = new Date(2026, 11, 20);

const make = (overrides = {}) => ({
  id: 'a1',
  title: 'Rent',
  amount: 2000,
  endDate: '2026-12-25',
  status: 'unpaid',
  alertDaysList: [7],
  ...overrides,
});

describe('daysUntil', () => {
  it('returns 0 for today, positive for future, negative for past', () => {
    expect(daysUntil('2026-12-20', TODAY)).toBe(0);
    expect(daysUntil('2026-12-25', TODAY)).toBe(5);
    expect(daysUntil('2026-12-18', TODAY)).toBe(-2);
  });

  it('returns null for missing or invalid dates', () => {
    expect(daysUntil('', TODAY)).toBeNull();
    expect(daysUntil(undefined, TODAY)).toBeNull();
    expect(daysUntil('not-a-date', TODAY)).toBeNull();
  });
});

describe('toDateKey', () => {
  it('formats a date as YYYY-MM-DD', () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});


describe('getDueInstallmentAlerts', () => {
  it('returns an empty list for bad input', () => {
    expect(getDueInstallmentAlerts(undefined, { today: TODAY })).toEqual([]);
    expect(getDueInstallmentAlerts([], { today: TODAY })).toEqual([]);
  });

  it('skips paid installments', () => {
    const result = getDueInstallmentAlerts([make({ status: 'paid' })], { today: TODAY });
    expect(result).toEqual([]);
  });

  it('skips installments with a missing or invalid due date', () => {
    const result = getDueInstallmentAlerts(
      [make({ endDate: '' }), make({ id: 'a2', endDate: 'oops' })],
      { today: TODAY }
    );
    expect(result).toEqual([]);
  });
});


  it('does not alert when the due date is outside every window', () => {
    const result = getDueInstallmentAlerts([make({ endDate: '2027-01-20' })], { today: TODAY });
    expect(result).toEqual([]);
  });

  it('creates an upcoming alert inside the window', () => {
    const [alert] = getDueInstallmentAlerts([make()], { today: TODAY });
    expect(alert.type).toBe('upcoming');
    expect(alert.daysLeft).toBe(5);
    expect(alert.installmentId).toBe('a1');
    expect(alert.message).toBe('"Rent" is due in 5 days (2,000 EGP)');
  });

  it('says "due tomorrow" for one day left', () => {
    const [alert] = getDueInstallmentAlerts([make({ endDate: '2026-12-21' })], { today: TODAY });
    expect(alert.message).toBe('"Rent" is due tomorrow (2,000 EGP)');
  });


  it('creates a due-today alert', () => {
    const [alert] = getDueInstallmentAlerts([make({ endDate: '2026-12-20' })], { today: TODAY });
    expect(alert.type).toBe('due-today');
    expect(alert.severity).toBe('urgent');
    expect(alert.message).toBe('"Rent" is due today (2,000 EGP)');
  });

  it('creates an overdue alert with days late', () => {
    const [alert] = getDueInstallmentAlerts([make({ endDate: '2026-12-17' })], { today: TODAY });
    expect(alert.type).toBe('overdue');
    expect(alert.daysLate).toBe(3);
    expect(alert.message).toBe('"Rent" is 3 days overdue (2,000 EGP)');
  });

  it('uses the singular for one day overdue', () => {
    const [alert] = getDueInstallmentAlerts([make({ endDate: '2026-12-19' })], { today: TODAY });
    expect(alert.message).toBe('"Rent" is 1 day overdue (2,000 EGP)');
  });


  it('does not repeat an alert that was already shown', () => {
    const first = getDueInstallmentAlerts([make()], { today: TODAY });
    const again = getDueInstallmentAlerts([make()], {
      today: TODAY,
      alreadyAlerted: first.map((a) => a.key),
    });
    expect(again).toEqual([]);
  });

  it('repeats the overdue reminder on a new day but not twice on the same day', () => {
    const inst = make({ endDate: '2026-12-17' });
    const day1 = getDueInstallmentAlerts([inst], { today: TODAY });
    const sameDay = getDueInstallmentAlerts([inst], {
      today: TODAY,
      alreadyAlerted: day1.map((a) => a.key),
    });
    const nextDay = getDueInstallmentAlerts([inst], {
      today: new Date(2026, 11, 21),
      alreadyAlerted: day1.map((a) => a.key),
    });
    expect(sameDay).toEqual([]);
    expect(nextDay).toHaveLength(1);
    expect(nextDay[0].daysLate).toBe(4);
  });

  it('fires upcoming alerts once per window, not every day', () => {
    const inst = make({ alertDaysList: [7, 3, 1], endDate: '2026-12-26' });
    const sixLeft = getDueInstallmentAlerts([inst], { today: TODAY })[0];
    const fiveLeft = getDueInstallmentAlerts([inst], { today: new Date(2026, 11, 21) })[0];
    const threeLeft = getDueInstallmentAlerts([inst], { today: new Date(2026, 11, 23) })[0];
    expect(sixLeft.key).toBe(fiveLeft.key);
    expect(threeLeft.key).not.toBe(sixLeft.key);
  });

  it('falls back to alertDays when alertDaysList is missing', () => {
    const inst = make({ alertDaysList: undefined, alertDays: 3, endDate: '2026-12-22' });
    expect(getDueInstallmentAlerts([inst], { today: TODAY })).toHaveLength(1);
    const far = make({ alertDaysList: undefined, alertDays: 3, endDate: '2026-12-28' });
    expect(getDueInstallmentAlerts([far], { today: TODAY })).toEqual([]);
  });

  it('sorts overdue first, then due today, then upcoming', () => {
    const list = [
      make({ id: 'up', endDate: '2026-12-24' }),
      make({ id: 'late', endDate: '2026-12-15' }),
      make({ id: 'now', endDate: '2026-12-20' }),
    ];
    const ids = getDueInstallmentAlerts(list, { today: TODAY }).map((a) => a.installmentId);
    expect(ids).toEqual(['late', 'now', 'up']);
  });

  it('uses the currency option in messages', () => {
    const [alert] = getDueInstallmentAlerts([make()], { today: TODAY, currency: 'USD' });
    expect(alert.message).toContain('2,000 USD');
  });

