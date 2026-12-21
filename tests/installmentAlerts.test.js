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
