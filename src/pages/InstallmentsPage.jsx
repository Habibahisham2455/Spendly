import { useState, useContext, useMemo, useRef } from 'react';
import { CreditCard, AlertTriangle, Bell } from 'lucide-react';
import { FinanceContext } from '../context/FinanceContext';
import PageHeader from '../components/layout/PageHeader';
import InstallmentCalendar from '../components/InstallmentCalendar';
import InstallmentCard from '../components/InstallmentCard';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';

const ALERT_OPTIONS = [
  { value: 1, label: '1 day before' },
  { value: 3, label: '3 days before' },
  { value: 7, label: '1 week before' },
  { value: 14, label: '2 weeks before' },
  { value: 30, label: '1 month before' },
];

const EMPTY_FORM = { title: '', amount: '', endDate: '', alertDays: 7 };

function daysRemaining(endDate) {
  const now = new Date();
  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const due = new Date(endDate + 'T00:00:00Z');
  return Math.ceil((due - today) / (1000 * 60 * 60 * 24));
}

function InstallmentFormFields({ form, onChange }) {
  const inputClass =
    'w-full px-3 py-2 rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm text-[var(--text-main)] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#8C52FF]/40';

  return (
    <>
      <div>
        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
          Title
        </label>
        <input
          type="text"
          value={form.title}
          onChange={(e) => onChange({ ...form, title: e.target.value })}
          placeholder="e.g. Car loan"
          required
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
          Amount (EGP)
        </label>
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={form.amount}
          onChange={(e) => onChange({ ...form, amount: e.target.value })}
          placeholder="0.00"
          required
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
          Due Date
        </label>
        <input
          type="date"
          value={form.endDate}
          onChange={(e) => onChange({ ...form, endDate: e.target.value })}
          required
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
          Alert Duration (Before Due Date)
        </label>
        <select
          value={form.alertDays}
          onChange={(e) => onChange({ ...form, alertDays: Number(e.target.value) })}
          className={inputClass}
        >
          {ALERT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}

export default function InstallmentsPage() {
  const { installments, dispatch } = useContext(FinanceContext);
  const calendarRef = useRef(null);

  // ── Add form state ────────────────────────────────────────
  const [addForm, setAddForm] = useState(EMPTY_FORM);

  // ── Edit modal state ──────────────────────────────────────
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);

  // ── Controlled calendar month & selected date ─────────────
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth() + 1);
  const [selectedDate, setSelectedDate] = useState(null);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!addForm.title.trim() || !addForm.amount || !addForm.endDate) return;
    dispatch({
      type: 'ADD_INSTALLMENT',
      payload: {
        title: addForm.title.trim(),
        amount: Number(addForm.amount),
        endDate: addForm.endDate,
        alertDays: Number(addForm.alertDays) || 7,
      },
    });
    setAddForm(EMPTY_FORM);
  };

  const handleOpenEdit = (inst) => {
    setEditingId(inst.id);
    setEditForm({
      title: inst.title,
      amount: String(inst.amount),
      endDate: inst.endDate,
      alertDays: Number(inst.alertDays) || 7,
    });
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editingId || !editForm.title.trim() || !editForm.amount || !editForm.endDate) return;
    dispatch({
      type: 'UPDATE_INSTALLMENT',
      payload: {
        id: editingId,
        title: editForm.title.trim(),
        amount: Number(editForm.amount),
        endDate: editForm.endDate,
        alertDays: Number(editForm.alertDays) || 7,
      },
    });
    // If calendar is currently inspecting the old date, jump to the updated date
    if (selectedDate) {
      const [y, m] = editForm.endDate.split('-').map(Number);
      setViewYear(y);
      setViewMonth(m);
      setSelectedDate(editForm.endDate);
    }
    setEditingId(null);
  };

  const handleMarkPaid = (id) => {
    dispatch({ type: 'MARK_INSTALLMENT_PAID', payload: id });
  };

  const handleDelete = (id) => {
    dispatch({ type: 'DELETE_INSTALLMENT', payload: id });
  };

  // Jump calendar to the clicked installment's month/year and select its date
  const handleShowOnCalendar = (inst) => {
    if (!inst.endDate) return;
    const [year, month] = inst.endDate.split('-').map(Number);
    setViewYear(year);
    setViewMonth(month);
    setSelectedDate(inst.endDate);
    calendarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  // ── Alerts respecting each installment's configured alertDays ──
  const alerts = useMemo(() => {
    const result = [];
    for (const inst of installments) {
      if (inst.status === 'paid') continue;
      const days = daysRemaining(inst.endDate);
      const alertWindow = Number(inst.alertDays) || 7;

      if (days < 0) {
        result.push({
          id: inst.id,
          days,
          severity: 'urgent',
          message: `"${inst.title}" is ${Math.abs(days)} day(s) overdue!`,
        });
      } else if (days <= alertWindow) {
        const severity = days <= 7 ? 'urgent' : 'warning';
        const dueText =
          days === 0
            ? 'due today!'
            : `due in ${days} day(s)${severity === 'urgent' ? '!' : '.'}`;
        result.push({
          id: inst.id,
          days,
          severity,
          message: `"${inst.title}" is ${dueText}`,
        });
      }
    }
    return result.sort((a, b) => a.days - b.days);
  }, [installments]);

  const unpaid = installments.filter((inst) => inst.status !== 'paid');
  const paid = installments.filter((inst) => inst.status === 'paid');

  return (
    <div className="space-y-6 pb-24 md:pb-6">
      <PageHeader
        icon={CreditCard}
        title="Installments"
        subtitle="Track installment payments, due dates, and get alerts before deadlines."
      />

      {/* ── Alert banners ───────────────────────────────────── */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold ${
                alert.severity === 'urgent'
                  ? 'bg-red-500/10 text-red-500 border border-red-500/20'
                  : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
              }`}
            >
              {alert.severity === 'urgent' ? (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              ) : (
                <Bell className="w-4 h-4 shrink-0" />
              )}
              {alert.message}
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Left: Add form ────────────────────────────────── */}
        <Card className="lg:col-span-1">
          <h2 className="text-sm font-bold text-[var(--text-main)] mb-4">
            Add Installment
          </h2>
          <form onSubmit={handleAdd} className="space-y-3">
            <InstallmentFormFields form={addForm} onChange={setAddForm} />
            <Button type="submit" variant="primary" size="md" className="w-full justify-center mt-2">
              Add Installment
            </Button>
          </form>
        </Card>

        {/* ── Right: Calendar + list ────────────────────────── */}
        <div className="lg:col-span-2 space-y-6">
          <div ref={calendarRef}>
            <InstallmentCalendar
              installments={installments}
              viewYear={viewYear}
              viewMonth={viewMonth}
              selectedDate={selectedDate}
              onChangeMonth={(y, m) => {
                setViewYear(y);
                setViewMonth(m);
              }}
              onSelectDate={setSelectedDate}
              onMarkPaid={handleMarkPaid}
              onEdit={handleOpenEdit}
            />
          </div>

          {/* Upcoming unpaid installments (click any card to jump to it on the calendar) */}
          {unpaid.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[var(--text-main)]">
                  Upcoming ({unpaid.length})
                </h2>
                <span className="text-[11px] text-slate-400">
                  Click an installment to view it on the calendar
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {unpaid.map((inst) => (
                  <InstallmentCard
                    key={inst.id}
                    installment={inst}
                    onMarkPaid={handleMarkPaid}
                    onEdit={handleOpenEdit}
                    onDelete={handleDelete}
                    onSelectOnCalendar={handleShowOnCalendar}
                    isSelectedOnCalendar={selectedDate === inst.endDate}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Paid installments */}
          {paid.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-emerald-500">
                Paid ({paid.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {paid.map((inst) => (
                  <InstallmentCard
                    key={inst.id}
                    installment={inst}
                    onMarkPaid={handleMarkPaid}
                    onEdit={handleOpenEdit}
                    onDelete={handleDelete}
                    onSelectOnCalendar={handleShowOnCalendar}
                    isSelectedOnCalendar={selectedDate === inst.endDate}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Empty state */}
          {installments.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <CreditCard className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p className="text-sm font-semibold">No installments yet</p>
              <p className="text-xs mt-1">Add your first installment to start tracking.</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Edit Installment Modal ──────────────────────────── */}
      <Modal
        isOpen={Boolean(editingId)}
        onClose={() => setEditingId(null)}
        title="Edit Installment"
        maxWidth="sm"
      >
        <form onSubmit={handleSaveEdit} className="space-y-3">
          <InstallmentFormFields form={editForm} onChange={setEditForm} />
          <div className="flex items-center gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setEditingId(null)}
              className="flex-1 justify-center"
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="md" className="flex-1 justify-center">
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
