
const DAY_MS = 24 * 60 * 60 * 1000;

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

const DEFAULT_WINDOW = 7;

/** The alert windows of one installment, smallest first, e.g. [1, 3, 7]. */
function getAlertWindows(inst) {
  const raw =
    Array.isArray(inst.alertDaysList) && inst.alertDaysList.length > 0
      ? inst.alertDaysList
      : [inst.alertDays];

  const windows = raw.map(Number).filter((n) => Number.isFinite(n) && n > 0);

  return windows.length > 0
    ? windows.sort((a, b) => a - b)
    : [DEFAULT_WINDOW];
}

const dayWord = (n) => (n === 1 ? 'day' : 'days');


/**
 * Returns the alerts that should fire now, most urgent first.
 *
 * Alert types:
 *   'upcoming'  - inside one of the alert windows
 *   'due-today' - due date is today
 *   'overdue'   - past the due date
 *
 * @param {Array} installments
 * @param {Object} [options]
 * @param {Date} [options.today]
 * @param {Array|Set} [options.alreadyAlerted]
 * @param {string} [options.currency]
 */
export function getDueInstallmentAlerts(installments, options = {}) {
  const {
    today = new Date(),
    alreadyAlerted = [],
    currency = 'EGP',
  } = options;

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

  return alerts;
}
