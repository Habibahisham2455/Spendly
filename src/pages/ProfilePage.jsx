import { useState, useMemo } from 'react';
import {
  User,
  Landmark,
  Trash2,
  Plus,
  MessageSquare,
  ArrowUpRight,
  ArrowDownLeft,
  X,
} from 'lucide-react';
import { useFinance } from '../hooks/useFinance';
import { useToast } from '../components/ui/Toast';
import { formatCurrency } from '../utils/formatters';
import { parseBankSms } from '../utils/bankSmsParser';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';

const EGYPTIAN_BANKS = [
  { id: 'cib', short: 'CIB', color: '#2563EB', name: 'CIB (Commercial International Bank)', network: 'visa', match: /\bcib\b|commercial international/i },
  { id: 'nbe', short: 'NBE', color: '#10B981', name: 'National Bank of Egypt (NBE / الأهلي)', network: 'mastercard', match: /\bnbe\b|national bank of egypt|ahly|الأهلي/i },
  { id: 'banquemisr', short: 'Banque Misr', color: '#E11D48', name: 'Banque Misr (بنك مصر)', network: 'visa', match: /banque\s*misr|bank\s*misr|\bbm\b|بنك مصر/i },
  { id: 'qnb', short: 'QNB', color: '#6366F1', name: 'QNB Alahli (QNB Egypt)', network: 'visa', match: /\bqnb\b|qatar national/i },
  { id: 'alexbank', short: 'AlexBank', color: '#EA580C', name: 'AlexBank (بنك الإسكندرية)', network: 'visa', match: /alex\s*bank|alexandria|الإسكندرية/i },
  { id: 'aaib', short: 'AAIB', color: '#D4AF37', name: 'AAIB (Arab African International)', network: 'mastercard', match: /\baaib\b|arab african/i },
  { id: 'bdc', short: 'Banque du Caire', color: '#F59E0B', name: 'Banque du Caire (بنك القاهرة)', network: 'mastercard', match: /banque du caire|\bbdc\b|بنك القاهرة/i },
  { id: 'hsbc', short: 'HSBC', color: '#DC2626', name: 'HSBC Egypt', network: 'visa', match: /\bhsbc\b/i },
  { id: 'adib', short: 'ADIB', color: '#0EA5E9', name: 'ADIB Egypt (مصرف أبوظبي الإسلامي)', network: 'mastercard', match: /\badib\b|abu dhabi/i },
  { id: 'faisal', short: 'Faisal', color: '#059669', name: 'Faisal Islamic Bank (بنك فيصل)', network: 'meeza', match: /faisal|فيصل/i },
  { id: 'telda', short: 'Telda', color: '#A3A3A3', name: 'Telda Card', network: 'mastercard', match: /telda|تيلدا/i },
  { id: 'instapay', short: 'InstaPay', color: '#14B8A6', name: 'InstaPay / Meeza Prepaid', network: 'meeza', match: /instapay|meeza|ميزة/i },
];

function detectEgyptianBank(bankName = '') {
  const found = EGYPTIAN_BANKS.find((b) => b.match.test(bankName.trim()));
  return found || { id: 'default', short: bankName.trim() || 'Bank', color: '#36A87D', name: bankName, network: 'visa' };
}

function loadSalaryJobs() {
  try {
    const raw = localStorage.getItem('smartspend:salaryJobs');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function ProfilePage() {
  const { profile, bankAccounts = [], transactions = [], dispatch } = useFinance();
  const { showToast } = useToast();

  // Profile state
  const [name, setName] = useState(profile?.name || '');
  const [currency, setCurrency] = useState(profile?.currency || 'EGP');

  // Multi-job salaries state
  const [salaryJobs, setSalaryJobs] = useState(loadSalaryJobs);
  const [jobTitle, setJobTitle] = useState('');
  const [jobSalary, setJobSalary] = useState('');
  const [jobBankId, setJobBankId] = useState('');

  // Add bank account form state
  const [selectedEgBank, setSelectedEgBank] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountType, setAccountType] = useState('Checking');
  const [last4, setLast4] = useState('');
  const [balance, setBalance] = useState('');
  const [bankError, setBankError] = useState('');

  // Modals state
  const [pendingDeleteCard, setPendingDeleteCard] = useState(null);
  const [activeModalBankId, setActiveModalBankId] = useState(null);
  const [txDirection, setTxDirection] = useState('send');
  const [txFilter, setTxFilter] = useState('all');
  const [txAmount, setTxAmount] = useState('');
  const [txNote, setTxNote] = useState('');
  const [txCategory, setTxCategory] = useState('Other');

  // Bank SMS simulation state
  const [smsText, setSmsText] = useState(
    'Purchase of EGP 325.00 with card ending 4321 at Starbucks on 2026-12-19. Avail Bal: EGP 24,175.00'
  );
  const [smsResult, setSmsResult] = useState(null);

  const totalJobsSalary = useMemo(
    () => salaryJobs.reduce((sum, j) => sum + (Number(j.salary) || 0), 0),
    [salaryJobs]
  );

  const persistJobs = (nextJobs) => {
    setSalaryJobs(nextJobs);
    localStorage.setItem('smartspend:salaryJobs', JSON.stringify(nextJobs));

    // Only unlinked (non-card) salaries sync to profile.monthlyIncome to avoid double-counting
    const unlinkedTotal = nextJobs
      .filter((j) => !j.bankId)
      .reduce((sum, j) => sum + (Number(j.salary) || 0), 0);

    dispatch({
      type: 'UPDATE_PROFILE',
      payload: {
        name: name.trim() || 'My Profile',
        monthlyIncome: unlinkedTotal,
        currency,
      },
    });
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Please enter your name.', 'warning');
      return;
    }
    const unlinkedTotal = salaryJobs
      .filter((j) => !j.bankId)
      .reduce((sum, j) => sum + (Number(j.salary) || 0), 0);
    dispatch({
      type: 'UPDATE_PROFILE',
      payload: { name: name.trim(), monthlyIncome: unlinkedTotal, currency },
    });
    showToast('Profile saved successfully!', 'success');
  };

  const handleAddJob = () => {
    const amount = parseFloat(jobSalary);
    if (!jobTitle.trim() || isNaN(amount) || amount <= 0) {
      showToast('Enter a valid job title and monthly salary.', 'warning');
      return;
    }
    const jobId = crypto.randomUUID();
    const linkedBank = jobBankId ? bankAccounts.find((b) => b.id === jobBankId) : null;
    const meta = linkedBank ? detectEgyptianBank(linkedBank.bankName) : null;
    const suffix = linkedBank ? (linkedBank.accountNumber || '').replace(/\D/g, '').slice(-4) : '';
    const bankLabel = linkedBank ? `${meta.short}${suffix ? ` ••${suffix}` : ''}` : '';

    const nextJobs = [
      ...salaryJobs,
      { id: jobId, title: jobTitle.trim(), salary: amount, bankId: jobBankId || null, bankLabel },
    ];

    if (linkedBank) {
      dispatch({
        type: 'CARD_TRANSFER',
        payload: {
          bankId: linkedBank.id,
          direction: 'receive',
          amount,
          note: `Salary: ${jobTitle.trim()}`,
          category: 'Other',
          date: new Date().toISOString().slice(0, 10),
          salaryJobId: jobId,
        },
      });
    }

    persistJobs(nextJobs);
    setJobTitle('');
    setJobSalary('');
    setJobBankId('');
    showToast(`Added salary job: ${jobTitle.trim()}`, 'success');
  };

  const handleRemoveJob = (job) => {
    const nextJobs = salaryJobs.filter((j) => j.id !== job.id);
    if (job.bankId) {
      dispatch({
        type: 'REVERT_CARD_SALARY',
        payload: { bankId: job.bankId, amount: job.salary, jobId: job.id },
      });
    }
    persistJobs(nextJobs);
    showToast(`Removed salary job: ${job.title}`, 'info');
  };

  const handleAddBank = (e) => {
    e.preventDefault();
    if (!bankName.trim()) {
      setBankError('Please enter or select a bank name.');
      return;
    }
    const startingBal = parseFloat(balance);
    if (!balance || isNaN(startingBal)) {
      setBankError('Please enter a valid starting balance.');
      return;
    }
    setBankError('');
    dispatch({
      type: 'ADD_BANK_ACCOUNT',
      payload: {
        bankName: bankName.trim(),
        accountType,
        accountNumber: last4.trim() ? `•••• ${last4.trim().slice(-4)}` : '•••• 0000',
        balance: startingBal,
      },
    });
    showToast(`Bank account added: ${bankName.trim()} (${accountType})`, 'success');
    setSelectedEgBank('');
    setBankName('');
    setLast4('');
    setBalance('');
  };

  const confirmDeleteCard = () => {
    if (!pendingDeleteCard) return;
    dispatch({ type: 'DELETE_BANK_ACCOUNT', payload: pendingDeleteCard.id });
    showToast(`Removed bank account: ${pendingDeleteCard.bankName}`, 'info');
    setPendingDeleteCard(null);
  };

  const getCardTransactions = (bank) => {
    if (!bank) return [];
    const digits = (bank.accountNumber || '').replace(/\D/g, '').slice(-4);
    const shortName = detectEgyptianBank(bank.bankName).short.toLowerCase();
    return transactions.filter((tx) => {
      if (tx.bankAccountId && tx.bankAccountId === bank.id) return true;
      const note = (tx.note || '').toLowerCase();
      if (digits && digits !== '0000' && note.includes(digits)) return true;
      if (shortName.length >= 3 && note.includes(`[${shortName}`)) return true;
      return false;
    });
  };

  const handleCardTransfer = () => {
    const amount = parseFloat(txAmount);
    if (!activeModalBankId || isNaN(amount) || amount <= 0) return;
    dispatch({
      type: 'CARD_TRANSFER',
      payload: {
        bankId: activeModalBankId,
        direction: txDirection,
        amount,
        note: txNote.trim(),
        category: txCategory,
        date: new Date().toISOString().slice(0, 10),
      },
    });
    setTxAmount('');
    setTxNote('');
    showToast(
      txDirection === 'receive' ? `Received ${formatCurrency(amount)}` : `Sent ${formatCurrency(amount)}`,
      'success'
    );
  };

  const handleParseSms = () => {
    const parsed = parseBankSms(smsText);
    setSmsResult(parsed);
    if (parsed?.success && parsed.transaction) {
      dispatch({ type: 'ADD_TRANSACTION', payload: parsed.transaction });
      showToast(`Imported SMS transaction: ${formatCurrency(parsed.transaction.amount)}`, 'success');
    }
  };

  const activeModalBank = bankAccounts.find((b) => b.id === activeModalBankId) || null;
  const activeModalTxs = activeModalBank ? getCardTransactions(activeModalBank) : [];
  const filteredModalTxs = activeModalTxs.filter((tx) => {
    if (txFilter === 'receive') return tx.type === 'income';
    if (txFilter === 'send') return tx.type === 'expense';
    return true;
  });

  return (
    <div className="space-y-6 pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Profile & Multi-Job Salaries */}
        <div className="lg:col-span-1 space-y-6">
          <Card padding="md">
            <div className="flex items-center gap-2.5 pb-3 mb-4 border-b border-[var(--border-subtle)]">
              <div className="w-8 h-8 rounded-lg bg-brand-gradient text-white flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-[var(--text-main)]">
                User Profile &amp; Salaries
              </h3>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ibrahim"
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)]"
                />
              </div>

              {/* Multi-Job Salaries Manager */}
              <div className="ss-jobs-panel">
                <div className="ss-jobs-header">
                  <span className="ss-jobs-title">Salary Jobs ({salaryJobs.length})</span>
                  <span className="ss-jobs-total">Total: {formatCurrency(totalJobsSalary)}/mo</span>
                </div>

                {salaryJobs.length === 0 ? (
                  <p className="text-xs text-slate-400 mb-2">
                    Add one or more jobs and optionally link each salary to a bank card.
                  </p>
                ) : (
                  salaryJobs.map((job) => (
                    <div key={job.id} className="ss-job-item">
                      <div className="min-w-0">
                        <div className="ss-job-name">{job.title}</div>
                        {job.bankLabel && (
                          <div className="text-[11px] font-semibold text-emerald-600 mt-0.5">
                            Added to {job.bankLabel}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="ss-job-salary">{formatCurrency(job.salary)}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveJob(job)}
                          className="ss-job-remove"
                          aria-label={`Remove job ${job.title}`}
                        >
                          &times;
                        </button>
                      </div>
                    </div>
                  ))
                )}

                <div className="ss-job-form">
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="Job Title (e.g. Senior Developer, Freelance)"
                  />
                  <select
                    value={jobBankId}
                    onChange={(e) => setJobBankId(e.target.value)}
                    aria-label="Deposit salary to bank card"
                  >
                    <option value="">No card linked (Cash / General)</option>
                    {bankAccounts.map((b) => {
                      const meta = detectEgyptianBank(b.bankName);
                      const digits = (b.accountNumber || '').replace(/\D/g, '').slice(-4);
                      return (
                        <option key={b.id} value={b.id}>
                          Deposit to {meta.short}
                          {digits ? ` ••${digits}` : ''}
                        </option>
                      );
                    })}
                  </select>
                  <div className="ss-job-form-row">
                    <input
                      type="number"
                      min="0"
                      step="100"
                      value={jobSalary}
                      onChange={(e) => setJobSalary(e.target.value)}
                      placeholder="Monthly Salary (EGP)"
                    />
                    <button type="button" onClick={handleAddJob} className="ss-job-add-btn">
                      + Add Job
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)]"
                >
                  <option value="EGP">EGP (E£)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="AED">AED (د.إ)</option>
                  <option value="SAR">SAR (﷼)</option>
                </select>
              </div>

              <Button variant="primary" size="md" type="submit" className="w-full justify-center">
                Save Profile
              </Button>
            </form>
          </Card>
        </div>

        {/* Right 2 Columns: Active Egyptian Bank Accounts & SMS Parser */}
        <div className="lg:col-span-2 space-y-6">
          <Card padding="md">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
                  <Landmark className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--text-main)]">
                    Active Bank Accounts ({bankAccounts.length})
                  </h3>
                  <p className="text-xs text-slate-400">
                    Hover a card on desktop to flip and inspect transactions, or tap on mobile
                  </p>
                </div>
              </div>
            </div>

            {/* Realistic 3D Flippable Egyptian Bank Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
              {bankAccounts.map((acc) => {
                const meta = detectEgyptianBank(acc.bankName);
                const digits = (acc.accountNumber || '').replace(/\D/g, '').slice(-4) || '0000';
                const cardTxs = getCardTransactions(acc);
                const totalIn = cardTxs
                  .filter((t) => t.type === 'income')
                  .reduce((s, t) => s + (Number(t.amount) || 0), 0);
                const totalOut = cardTxs
                  .filter((t) => t.type === 'expense')
                  .reduce((s, t) => s + (Number(t.amount) || 0), 0);

                return (
                  <div
                    key={acc.id}
                    className="ss-real-card rounded-2xl p-4"
                    data-eg-bank={meta.id}
                    data-ss-bank-id={acc.id}
                    onClick={() => {
                      const isMobile = window.matchMedia('(max-width: 767px), (hover: none)').matches;
                      if (isMobile) setActiveModalBankId(acc.id);
                    }}
                  >
                    <div className="ss-card-front-bg" />

                    {/* Front Face Header */}
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          {acc.accountType}
                        </span>
                        <h4 className="text-sm font-bold">{acc.bankName}</h4>
                        <span className="text-xs font-mono">
                          ••••  ••••  ••••  {digits}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPendingDeleteCard(acc);
                        }}
                        aria-label={`Remove ${acc.bankName}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Front Face Footer */}
                    <div className="mt-3 pt-2 border-t flex items-center justify-between">
                      <span className="text-xs text-slate-400">Current Balance:</span>
                      <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(acc.balance)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add Egyptian Bank Account Form */}
            <form onSubmit={handleAddBank} className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
              <h4 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                Add Bank Account
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <select
                    value={selectedEgBank}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedEgBank(val);
                      if (val && val !== '__custom__') setBankName(val);
                      else if (val === '__custom__') setBankName('');
                    }}
                    className="ss-eg-bank-picker"
                    aria-label="Select an Egyptian bank"
                  >
                    <option value="">Select Egyptian Bank...</option>
                    {EGYPTIAN_BANKS.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                    <option value="__custom__">Other / Custom Bank...</option>
                  </select>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => {
                      setBankName(e.target.value);
                      if (bankError) setBankError('');
                    }}
                    placeholder="Bank Name (e.g. CIB, NBE, Banque Misr)"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)]"
                  />
                </div>
                <div>
                  <select
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)]"
                  >
                    <option value="Checking">Checking Account</option>
                    <option value="Savings">Savings Account</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="Investment">Investment Account</option>
                  </select>
                </div>
                <div>
                  <input
                    type="text"
                    maxLength={4}
                    value={last4}
                    onChange={(e) => setLast4(e.target.value)}
                    placeholder="Last 4 Digits (e.g. 4821)"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="number"
                  step="any"
                  value={balance}
                  onChange={(e) => setBalance(e.target.value)}
                  placeholder="Current Balance (EGP)"
                  className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)]"
                />
                <Button variant="primary" size="sm" type="submit" icon={Plus}>
                  Add Account
                </Button>
              </div>
              {bankError && <p className="text-xs text-rose-600">{bankError}</p>}
            </form>
          </Card>

          {/* Bank SMS Parser */}
          <Card padding="md">
            <div className="flex items-center gap-2 pb-3 mb-4 border-b border-[var(--border-subtle)]">
              <MessageSquare className="w-4 h-4 text-emerald-600" />
              <h3 className="text-base font-bold text-[var(--text-main)]">
                Test / Ingest Bank SMS Alert
              </h3>
            </div>
            <textarea
              rows={3}
              value={smsText}
              onChange={(e) => setSmsText(e.target.value)}
              className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)] mb-3"
            />
            <Button variant="primary" size="sm" type="button" onClick={handleParseSms}>
              Parse &amp; Import SMS
            </Button>
            {smsResult && !smsResult.success && (
              <p className="text-xs text-rose-600 mt-2">{smsResult.error}</p>
            )}
          </Card>
        </div>
      </div>

      {/* Delete Card Confirmation Modal */}
      {pendingDeleteCard && (
        <div
          className="ss-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setPendingDeleteCard(null)}
        >
          <div className="ss-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold">Remove Bank Card?</h2>
              <button type="button" onClick={() => setPendingDeleteCard(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Are you sure you want to remove <strong>{pendingDeleteCard.bankName}</strong> (
              {pendingDeleteCard.accountNumber})?
            </p>
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-[var(--surface-card-subtle)] text-xs mb-4">
              <span>Card Balance (deducted from Total Balance)</span>
              <strong>{formatCurrency(pendingDeleteCard.balance)}</strong>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setPendingDeleteCard(null)}>
                Cancel
              </Button>
              <button
                type="button"
                onClick={confirmDeleteCard}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-red-600 text-white cursor-pointer"
              >
                Remove Card
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Card Transactions Send/Receive Popup */}
      {activeModalBank && (
        <div
          className="ss-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveModalBankId(null)}
        >
          <div className="ss-card-tx-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ss-card-tx-header bg-[#13251e]">
              <div>
                <div className="text-[11px] uppercase opacity-75">
                  {activeModalBank.accountType} &middot; {activeModalBank.accountNumber}
                </div>
                <h2 className="text-lg font-semibold text-white">{activeModalBank.bankName}</h2>
                <div className="text-xl font-bold">{formatCurrency(activeModalBank.balance)}</div>
              </div>
              <button type="button" onClick={() => setActiveModalBankId(null)} className="text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="ss-card-tx-form">
              <div className="ss-dir-toggle">
                <button
                  type="button"
                  className={`ss-dir-btn ${txDirection === 'send' ? 'active-send' : ''}`}
                  onClick={() => setTxDirection('send')}
                >
                  <ArrowUpRight className="w-3.5 h-3.5 inline mr-1" /> Send / Spend
                </button>
                <button
                  type="button"
                  className={`ss-dir-btn ${txDirection === 'receive' ? 'active-receive' : ''}`}
                  onClick={() => setTxDirection('receive')}
                >
                  <ArrowDownLeft className="w-3.5 h-3.5 inline mr-1" /> Receive
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="0"
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  placeholder="Amount (EGP)"
                  className="text-xs p-2 border rounded-lg"
                />
                <input
                  type="text"
                  value={txNote}
                  onChange={(e) => setTxNote(e.target.value)}
                  placeholder="Recipient / Note"
                  className="text-xs p-2 border rounded-lg"
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value)}
                  className="flex-1 text-xs p-2 border rounded-lg"
                >
                  <option value="Other">Transfer / Other</option>
                  <option value="Shopping">Shopping</option>
                  <option value="Food">Food</option>
                  <option value="Bills">Bills</option>
                  <option value="Transport">Transport</option>
                </select>
                <button type="button" onClick={handleCardTransfer} className="ss-job-add-btn">
                  {txDirection === 'send' ? 'Record Send' : 'Record Receive'}
                </button>
              </div>
            </div>

            <div className="ss-card-tx-filters">
              {['all', 'receive', 'send'].map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`ss-tx-filter-pill ${txFilter === f ? 'active' : ''}`}
                  onClick={() => setTxFilter(f)}
                >
                  {f === 'all' ? `All (${activeModalTxs.length})` : f === 'receive' ? 'Received' : 'Sent'}
                </button>
              ))}
            </div>

            <div className="ss-card-tx-list">
              {filteredModalTxs.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-6">
                  No transactions recorded on this card yet.
                </p>
              ) : (
                filteredModalTxs.map((tx) => {
                  const isIn = tx.type === 'income';
                  return (
                    <div key={tx.id} className="ss-card-tx-row">
                      <div className="min-w-0">
                        <span className={isIn ? 'ss-tx-badge-in' : 'ss-tx-badge-out'}>
                          {isIn ? '↙ Received' : '↗ Sent'}
                        </span>
                        <div className="text-xs font-semibold truncate mt-0.5">
                          {tx.note || tx.category}
                        </div>
                      </div>
                      <div
                        className="text-xs font-bold whitespace-nowrap"
                        style={{ color: isIn ? 'var(--color-success)' : 'var(--color-danger)' }}
                      >
                        {isIn ? '+' : '-'}
                        {formatCurrency(tx.amount)}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
