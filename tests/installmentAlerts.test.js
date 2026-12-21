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
