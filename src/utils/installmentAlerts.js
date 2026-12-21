// Decides which installments need an alert right now.
// Pure logic only: no React, no sound, no notifications. That keeps it easy to test.

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_WINDOW = 7;

/** Local date as 'YYYY-MM-DD' (used to make "once per day" keys). */
export function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Whole days from today until endDate ('YYYY-MM-DD').
 * 0 = due today, negative = overdue, null = missing or invalid date.
 */
export function daysUntil(endDate, today = new Date()) {
  if (typeof endDate !== 'string') return null;
  const due = new Date(`${endDate.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(due.getTime())) return null;
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((due.getTime() - todayUtc) / DAY_MS);
}

/** The alert windows of one installment, smallest first, e.g. [1, 3, 7]. */
function getAlertWindows(inst) {
  const raw =
    Array.isArray(inst.alertDaysList) && inst.alertDaysList.length > 0
      ? inst.alertDaysList
      : [inst.alertDays];
  const windows = raw.map(Number).filter((n) => Number.isFinite(n) && n > 0);
  return windows.length > 0 ? windows.sort((a, b) => a - b) : [DEFAULT_WINDOW];
}

const dayWord = (n) => (n === 1 ? 'day' : 'days');

/**
 * Returns the alerts that should fire now, most urgent first.
 *
 * Alert types:
 *   'upcoming'  - inside one of the alert windows (fires once per window)
 *   'due-today' - due date is today
 *   'overdue'   - past the due date (fires once per day until marked paid)
 *
 * @param {Array}  installments            list from FinanceContext
 * @param {Object} [options]
 * @param {Date}   [options.today]         override "now" (used in tests)
 * @param {Array|Set} [options.alreadyAlerted]  keys that were already shown
 * @param {string} [options.currency]      shown in messages, default 'EGP'
 */
export function getDueInstallmentAlerts(installments, options = {}) {
  const { today = new Date(), alreadyAlerted = [], currency = 'EGP' } = options;
  if (!Array.isArray(installments)) return [];

  const seen = new Set(alreadyAlerted);
  const todayKey = toDateKey(today);
  const alerts = [];

  for (const inst of installments) {
    if (!inst || inst.status === 'paid') continue;

    const daysLeft = daysUntil(inst.endDate, today);
    if (daysLeft === null) continue;

    const amountText = `${Number(inst.amount).toLocaleString('en-US')} ${currency}`;
    let alert = null;

    if (daysLeft < 0) {
      const daysLate = Math.abs(daysLeft);
      alert = {
        type: 'overdue',
        key: `overdue:${inst.id}:${todayKey}`,
        severity: 'urgent',
        daysLate,
        message: `"${inst.title}" is ${daysLate} ${dayWord(daysLate)} overdue (${amountText})`,
      };
    } else if (daysLeft === 0) {
      alert = {
        type: 'due-today',
        key: `due-today:${inst.id}:${inst.endDate}`,
        severity: 'urgent',
        daysLate: 0,
        message: `"${inst.title}" is due today (${amountText})`,
      };
    } else {
      // Smallest window that still covers the days left, e.g. windows [1,3,7]:
      // 6 days left -> 7, 3 days left -> 3, 2 days left -> 3.
      const windowDays = getAlertWindows(inst).find((w) => w >= daysLeft);
      if (windowDays !== undefined) {
        const when = daysLeft === 1 ? 'due tomorrow' : `due in ${daysLeft} days`;
        alert = {
          type: 'upcoming',
          key: `upcoming:${inst.id}:${windowDays}`,
          severity: daysLeft <= 7 ? 'urgent' : 'warning',
          daysLate: 0,
          message: `"${inst.title}" is ${when} (${amountText})`,
        };
      }
    }

    if (alert && !seen.has(alert.key)) {
      alerts.push({
        ...alert,
        installmentId: inst.id,
        title: inst.title,
        amount: Number(inst.amount),
        daysLeft,
      });
    }
  }

  // Overdue first (most late first), then due today, then soonest upcoming.
  return alerts.sort((a, b) => a.daysLeft - b.daysLeft);
}
