import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Check, Clock, AlertTriangle, Pencil } from 'lucide-react';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function getMonthGrid(year, month) {
  const firstDay = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const totalDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { firstDay, totalDays };
}

function getEventTone(inst, today) {
  if (inst.status === 'paid') return 'green';
  const dueDate = new Date(inst.endDate + 'T00:00:00Z');
  const diff = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
  const alertWindow =
    Array.isArray(inst.alertDaysList) && inst.alertDaysList.length > 0
      ? Math.max(...inst.alertDaysList)
      : Number(inst.alertDays) || 7;

  if (diff < 0 || diff <= 7) return 'red';
  if (diff <= alertWindow) return 'amber';
  return 'violet';
}

function getWeekDays(anchorIso) {
  const anchor = new Date(anchorIso + 'T00:00:00Z');
  const dow = anchor.getUTCDay();
  const start = new Date(anchor);
  start.setUTCDate(anchor.getUTCDate() - dow);

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    return {
      dateStr: d.toISOString().slice(0, 10),
      day: d.getUTCDate(),
      month: d.getUTCMonth() + 1,
      year: d.getUTCFullYear(),
      label: DAY_LABELS[i],
    };
  });
}

function shiftIsoDays(isoStr, deltaDays) {
  const d = new Date(isoStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

const EVENT_PILL_CLASSES = {
  green: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-l-2 border-emerald-500',
  red: 'bg-red-500/15 text-red-700 dark:text-red-300 border-l-2 border-red-500',
  amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-l-2 border-amber-500',
  violet: 'bg-[#8C52FF]/15 text-[#7038E8] dark:text-[#B794FF] border-l-2 border-[#8C52FF]',
};

function fmtEGP(amount) {
  return `EGP ${Number(amount).toLocaleString('en-EG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export default function InstallmentCalendar({
  installments = [],
  viewYear: controlledYear,
  viewMonth: controlledMonth,
  selectedDate: controlledSelectedDate,
  onChangeMonth,
  onSelectDate,
  onMarkPaid,
  onEdit,
}) {
  const now = new Date();
  const [internalYear, setInternalYear] = useState(now.getFullYear());
  const [internalMonth, setInternalMonth] = useState(now.getMonth() + 1);
  const [internalSelectedDate, setInternalSelectedDate] = useState(null);
  const [viewMode, setViewMode] = useState('month'); // 'week' | 'month' | 'year'
  const [weekAnchor, setWeekAnchor] = useState(() => {
    const d = new Date();
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10);
  });

  const viewYear = controlledYear ?? internalYear;
  const viewMonth = controlledMonth ?? internalMonth;
  const selectedDate = controlledSelectedDate !== undefined ? controlledSelectedDate : internalSelectedDate;

  const updateMonth = (nextYear, nextMonth) => {
    if (onChangeMonth) {
      onChangeMonth(nextYear, nextMonth);
    } else {
      setInternalYear(nextYear);
      setInternalMonth(nextMonth);
    }
  };

  const updateSelectedDate = (dateStr) => {
    if (dateStr) setWeekAnchor(dateStr);
    if (onSelectDate) {
      onSelectDate(dateStr);
    } else {
      setInternalSelectedDate(dateStr);
    }
  };

  const { firstDay, totalDays } = useMemo(
    () => getMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const todayDate = useMemo(() => {
    const d = new Date();
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  }, []);

  const todayStr = todayDate.toISOString().slice(0, 10);

  // Group installments by ISO date string for O(1) lookup per day cell
  const eventsByDate = useMemo(() => {
    const map = {};
    for (const inst of installments) {
      if (!inst.endDate) continue;
      if (!map[inst.endDate]) map[inst.endDate] = [];
      map[inst.endDate].push(inst);
    }
    return map;
  }, [installments]);

  const prevPeriod = () => {
    if (viewMode === 'week') {
      const next = shiftIsoDays(weekAnchor, -7);
      setWeekAnchor(next);
      const [y, m] = next.split('-').map(Number);
      updateMonth(y, m);
      return;
    }
    if (viewMode === 'year') {
      updateMonth(viewYear - 1, viewMonth);
      return;
    }
    if (viewMonth === 1) {
      updateMonth(viewYear - 1, 12);
    } else {
      updateMonth(viewYear, viewMonth - 1);
    }
  };

  const nextPeriod = () => {
    if (viewMode === 'week') {
      const next = shiftIsoDays(weekAnchor, 7);
      setWeekAnchor(next);
      const [y, m] = next.split('-').map(Number);
      updateMonth(y, m);
      return;
    }
    if (viewMode === 'year') {
      updateMonth(viewYear + 1, viewMonth);
      return;
    }
    if (viewMonth === 12) {
      updateMonth(viewYear + 1, 1);
    } else {
      updateMonth(viewYear, viewMonth + 1);
    }
  };

  const weekDays = useMemo(() => getWeekDays(weekAnchor), [weekAnchor]);

  const monthSummariesForYear = useMemo(() => {
    return MONTH_NAMES.map((name, idx) => {
      const m = idx + 1;
      const prefix = `${viewYear}-${String(m).padStart(2, '0')}`;
      const items = installments.filter((inst) => inst.endDate?.startsWith(prefix));
      const total = items.reduce((sum, inst) => sum + (Number(inst.amount) || 0), 0);
      const unpaidCount = items.filter((inst) => inst.status !== 'paid').length;
      return { name, month: m, count: items.length, unpaidCount, total };
    });
  }, [installments, viewYear]);

  const headerTitle =
    viewMode === 'year'
      ? `${viewYear}`
      : viewMode === 'week'
      ? `${MONTH_NAMES[weekDays[0].month - 1].slice(0, 3)} ${weekDays[0].day} – ${MONTH_NAMES[weekDays[6].month - 1].slice(0, 3)} ${weekDays[6].day}, ${weekDays[6].year}`
      : `${MONTH_NAMES[viewMonth - 1]} ${viewYear}`;

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= totalDays; d++) cells.push(d);

  const selectedEvents = selectedDate ? eventsByDate[selectedDate] || [] : [];

  return (
    <div className="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] p-4">
      {/* Navigation header + Week/Month/Year switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={prevPeriod}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label={`Previous ${viewMode}`}
          >
            <ChevronLeft className="w-4 h-4 text-[var(--text-main)]" />
          </button>
          <span className="text-sm font-bold text-[var(--text-main)] min-w-[140px] text-center">
            {headerTitle}
          </span>
          <button
            type="button"
            onClick={nextPeriod}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label={`Next ${viewMode}`}
          >
            <ChevronRight className="w-4 h-4 text-[var(--text-main)]" />
          </button>
        </div>

        <div
          role="group"
          aria-label="Calendar view mode"
          className="inline-flex p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-[var(--border-subtle)]"
        >
          {['week', 'month', 'year'].map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setViewMode(mode);
                if (mode === 'week' && selectedDate) {
                  setWeekAnchor(selectedDate);
                }
              }}
              aria-pressed={viewMode === mode}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition-all cursor-pointer ${
                viewMode === mode
                  ? 'bg-brand-gradient text-white shadow-sm'
                  : 'text-slate-500 hover:text-[var(--text-main)]'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {viewMode === 'year' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {monthSummariesForYear.map((m) => {
            const isCurrentView = m.month === viewMonth;
            return (
              <button
                key={m.name}
                type="button"
                onClick={() => {
                  updateMonth(viewYear, m.month);
                  setViewMode('month');
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  isCurrentView
                    ? 'border-[#8C52FF] bg-[#8C52FF]/5 ring-1 ring-[#8C52FF]/20'
                    : 'border-[var(--border-subtle)] hover:border-[#8C52FF]/50'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-[var(--text-main)]">{m.name}</span>
                  {m.count > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#8C52FF]/15 text-[#8C52FF]">
                      {m.count}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400">
                  {m.count === 0 ? 'No installments' : fmtEGP(m.total)}
                </p>
                {m.unpaidCount > 0 && (
                  <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 block mt-0.5">
                    {m.unpaidCount} unpaid
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ) : viewMode === 'week' ? (
        <>
          <div className="grid grid-cols-7 gap-1.5">
            {weekDays.map((wd) => {
              const dayEvents = eventsByDate[wd.dateStr] || [];
              const isToday = todayStr === wd.dateStr;
              const isSelected = selectedDate === wd.dateStr;
              return (
                <button
                  key={wd.dateStr}
                  type="button"
                  onClick={() => updateSelectedDate(isSelected ? null : wd.dateStr)}
                  className={`min-h-[120px] p-1.5 rounded-xl border text-left flex flex-col gap-1.5 transition-all cursor-pointer overflow-hidden ${
                    isSelected
                      ? 'border-[#8C52FF] bg-[#8C52FF]/5 ring-2 ring-[#8C52FF]/20'
                      : isToday
                        ? 'border-[#8C52FF]/40 bg-[#8C52FF]/5'
                        : 'border-[var(--border-subtle)]/70 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                      {wd.label}
                    </span>
                    <span
                      className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-semibold ${
                        isToday ? 'bg-[#8C52FF] text-white font-bold' : 'text-[var(--text-main)]'
                      }`}
                    >
                      {wd.day}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 w-full min-w-0">
                    {dayEvents.map((inst) => {
                      const tone = getEventTone(inst, todayDate);
                      return (
                        <div
                          key={inst.id}
                          title={`${inst.title} — ${fmtEGP(inst.amount)}`}
                          className={`px-1 py-0.5 rounded text-[9px] sm:text-[10px] font-semibold leading-tight truncate flex items-center gap-0.5 ${EVENT_PILL_CLASSES[tone]}`}
                        >
                          {inst.status === 'paid' && <Check className="w-2.5 h-2.5 shrink-0" />}
                          <span className="truncate">{inst.title}</span>
                        </div>
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <>
          {/* Day-of-week labels */}
          <div className="grid grid-cols-7 gap-1 mb-1.5">
            {DAY_LABELS.map((label) => (
              <div
                key={label}
                className="text-center text-[10px] font-bold text-slate-400 uppercase py-1"
              >
                {label}
              </div>
            ))}
          </div>

          {/* Mobile-calendar style grid with inline event chips */}
          <div className="grid grid-cols-7 gap-1">
        {cells.map((day, idx) => {
          if (day === null) {
            return (
              <div
                key={`empty-${idx}`}
                className="min-h-[68px] sm:min-h-[84px] rounded-xl bg-slate-50/40 dark:bg-slate-900/20"
              />
            );
          }

          const dateStr = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const dayEvents = eventsByDate[dateStr] || [];
          const isToday = todayStr === dateStr;
          const isSelected = selectedDate === dateStr;

          return (
            <button
              key={day}
              type="button"
              onClick={() => updateSelectedDate(isSelected ? null : dateStr)}
              className={`min-h-[68px] sm:min-h-[84px] p-1 sm:p-1.5 rounded-xl border text-left flex flex-col gap-1 transition-all cursor-pointer overflow-hidden ${
                isSelected
                  ? 'border-[#8C52FF] bg-[#8C52FF]/5 ring-2 ring-[#8C52FF]/20'
                  : isToday
                    ? 'border-[#8C52FF]/40 bg-[#8C52FF]/5'
                    : 'border-[var(--border-subtle)]/70 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {/* Day number */}
              <span
                className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-semibold shrink-0 ${
                  isToday
                    ? 'bg-[#8C52FF] text-white font-bold'
                    : 'text-[var(--text-main)]'
                }`}
              >
                {day}
              </span>

              {/* Event chips */}
              <div className="flex flex-col gap-0.5 w-full min-w-0">
                {dayEvents.slice(0, 2).map((inst) => {
                  const tone = getEventTone(inst, todayDate);
                  return (
                    <div
                      key={inst.id}
                      title={`${inst.title} — ${fmtEGP(inst.amount)}`}
                      className={`px-1 py-0.5 rounded text-[9px] sm:text-[10px] font-semibold leading-tight truncate flex items-center gap-0.5 ${EVENT_PILL_CLASSES[tone]}`}
                    >
                      {inst.status === 'paid' && <Check className="w-2.5 h-2.5 shrink-0" />}
                      <span className="truncate">{inst.title}</span>
                    </div>
                  );
                })}
                {dayEvents.length > 2 && (
                  <span className="text-[9px] font-bold text-slate-400 px-1">
                    +{dayEvents.length - 2} more
                  </span>
                )}
              </div>
            </button>
              );
            })}
          </div>
        </>
      )}

      {/* Selected day event details drawer (mobile-calendar style agenda) */}
      {selectedDate && (
        <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-main)]">
              Events on {selectedDate}
            </span>
            <button
              type="button"
              onClick={() => updateSelectedDate(null)}
              className="text-[11px] font-semibold text-slate-400 hover:text-[var(--text-main)] cursor-pointer"
            >
              Close
            </button>
          </div>
          {selectedEvents.length === 0 ? (
            <p className="text-xs text-slate-400">No installments scheduled for this day.</p>
          ) : (
            <div className="space-y-1.5">
              {selectedEvents.map((inst) => {
                const tone = getEventTone(inst, todayDate);
                return (
                  <div
                    key={inst.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs ${EVENT_PILL_CLASSES[tone]}`}
                  >
                    <div className="min-w-0">
                      <p className="font-bold truncate">{inst.title}</p>
                      <p className="text-[11px] opacity-80">
                        {fmtEGP(inst.amount)} • Alert {inst.alertDays || 7}d before
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {onEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(inst)}
                          aria-label={`Edit ${inst.title}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/60 dark:bg-slate-900/50 text-[var(--text-main)] text-[10px] font-bold hover:bg-white dark:hover:bg-slate-900 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                      )}
                      {inst.status === 'paid' ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold">
                          <Check className="w-3 h-3" /> Paid
                        </span>
                      ) : onMarkPaid ? (
                        <button
                          type="button"
                          onClick={() => onMarkPaid(inst.id)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500 text-white text-[10px] font-bold hover:bg-emerald-600 transition-colors cursor-pointer"
                        >
                          Mark Paid
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold">
                          {tone === 'red' ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                          Due
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 mt-4 pt-3 border-t border-[var(--border-subtle)]">
        {[
          { color: 'bg-red-500', label: 'Urgent (≤ 7d / Overdue)' },
          { color: 'bg-amber-500', label: 'Alert Window' },
          { color: 'bg-[#8C52FF]', label: 'Upcoming' },
          { color: 'bg-emerald-500', label: 'Paid' },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-1.5 text-[10px] text-slate-400">
            <span className={`w-2 h-2 rounded-full ${item.color}`} />
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
}
