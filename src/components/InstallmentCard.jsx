import { Check, Trash2, AlertTriangle, Clock, Bell, Pencil, Calendar } from 'lucide-react';

function fmtEGP(amount) {
  return `EGP ${Number(amount).toLocaleString('en-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function daysRemaining(endDate) {
  const now = new Date();
  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const due = new Date(endDate + 'T00:00:00Z');
  return Math.ceil((due - today) / (1000 * 60 * 60 * 24));
}

function formatSingleAlert(alertDays) {
  const days = Number(alertDays) || 7;
  if (days === 7) return '1 week';
  if (days === 14) return '2 weeks';
  if (days === 30) return '1 month';
  return `${days} day${days === 1 ? '' : 's'}`;
}

function formatAlertsLabel(alertDaysList, fallbackAlertDays) {
  const list =
    Array.isArray(alertDaysList) && alertDaysList.length > 0
      ? [...alertDaysList].sort((a, b) => b - a)
      : [Number(fallbackAlertDays) || 7];
  return `${list.map(formatSingleAlert).join(', ')} before`;
}

export default function InstallmentCard({
  installment,
  onMarkPaid,
  onMarkUnpaid,
  onEdit,
  onDelete,
  onSelectOnCalendar,
  isSelectedOnCalendar = false,
}) {
  const { id, title, amount, endDate, status, alertDays = 7, alertDaysList } = installment;
  const isPaid = status === 'paid';
  const days = daysRemaining(endDate);
  const alertWindow =
    Array.isArray(alertDaysList) && alertDaysList.length > 0
      ? Math.max(...alertDaysList)
      : Number(alertDays) || 7;
  const isOverdue = !isPaid && days < 0;
  const isDueToday = !isPaid && days === 0;
  const isNearToPay = !isPaid && days > 0 && days <= Math.max(alertWindow, 7);

  let borderColor = 'border-[#8C52FF]/35';
  if (isSelectedOnCalendar) borderColor = 'border-[#8C52FF] ring-2 ring-[#8C52FF]/20';
  else if (isPaid) borderColor = 'border-emerald-500/50 bg-emerald-500/[0.03]';
  else if (isOverdue || isDueToday) borderColor = 'border-red-500/50 bg-red-500/[0.03]';
  else if (isNearToPay) borderColor = 'border-amber-500/50 bg-amber-500/[0.03]';

  return (
    <div
      onClick={() => onSelectOnCalendar?.(installment)}
      role={onSelectOnCalendar ? 'button' : undefined}
      tabIndex={onSelectOnCalendar ? 0 : undefined}
      onKeyDown={(e) => {
        if (onSelectOnCalendar && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onSelectOnCalendar(installment);
        }
      }}
      className={`bg-[var(--surface-card)] rounded-xl border-2 ${borderColor} p-4 flex flex-col gap-3 transition-all ${
        onSelectOnCalendar ? 'cursor-pointer hover:border-[#8C52FF]/60' : ''
      }`}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-[var(--text-main)] truncate">{title}</h3>
          <p className="text-xs text-slate-400 mt-0.5">{fmtEGP(amount)}</p>
        </div>

        {/* Status badge */}
        {isPaid ? (
          <span className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Check className="w-3 h-3" />
            PAID
          </span>
        ) : isOverdue ? (
          <span className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold bg-red-500/15 text-red-600 dark:text-red-400">
            <AlertTriangle className="w-3 h-3" />
            OVERDUE ({Math.abs(days)}d)
          </span>
        ) : isDueToday ? (
          <span className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold bg-red-500/15 text-red-600 dark:text-red-400">
            <AlertTriangle className="w-3 h-3" />
            DUE TODAY
          </span>
        ) : isNearToPay ? (
          <span className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
            <Bell className="w-3 h-3" />
            NEAR TO PAY ({days}d left)
          </span>
        ) : (
          <span className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold bg-[#8C52FF]/15 text-[#7038E8] dark:text-[#B794FF]">
            <Clock className="w-3 h-3" />
            UPCOMING ({days}d left)
          </span>
        )}
      </div>

      {/* Due date & alert duration */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1">
          <Calendar className="w-3 h-3 text-[#8C52FF]" />
          Due: <span className="font-semibold text-[var(--text-main)]">{endDate}</span>
          {installment.paidDate && (
            <span className="ml-1 text-emerald-500">• Paid {installment.paidDate}</span>
          )}
        </span>
        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400">
          <Bell className="w-3 h-3 text-[#8C52FF]" />
          Alert: {formatAlertsLabel(alertDaysList, alertWindow)}
        </span>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1">
        {!isPaid ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onMarkPaid(id);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25 transition-colors cursor-pointer"
          >
            <Check className="w-3 h-3" />
            Mark as Paid
          </button>
        ) : onMarkUnpaid ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onMarkUnpaid(id);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 transition-colors cursor-pointer"
          >
            Mark Unpaid
          </button>
        ) : null}
        {onEdit && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(installment);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-[#8C52FF]/10 text-[#8C52FF] hover:bg-[#8C52FF]/20 transition-colors cursor-pointer"
          >
            <Pencil className="w-3 h-3" />
            Edit
          </button>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(id);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors cursor-pointer ml-auto"
        >
          <Trash2 className="w-3 h-3" />
          Delete
        </button>
      </div>
    </div>
  );
}
