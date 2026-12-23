import { useState } from 'react';
import { User, Landmark, Plus, Trash2, Smartphone, ShieldCheck, MessageSquare } from 'lucide-react';
import { useFinance } from '../hooks/useFinance';
import { useToast } from './ui/Toast';
import { formatCurrency } from '../utils/formatters';
import { parseBankSms } from '../utils/bankSmsParser';
import Card from './ui/Card';
import Button from './ui/Button';
import Badge from './ui/Badge';

export default function ProfileBankManager() {
  const { profile, bankAccounts, dispatch } = useFinance();
  const { showToast } = useToast();

  // Profile Form state
  const [name, setName] = useState(profile?.name || '');
  const [monthlyIncome, setMonthlyIncome] = useState(profile?.monthlyIncome || '');
  const [currency, setCurrency] = useState(profile?.currency || 'EGP');

  // New Bank Account Form state
  const [bankName, setBankName] = useState('');
  const [accountType, setAccountType] = useState('Checking');
  const [accountNumber, setAccountNumber] = useState('');
  const [balance, setBalance] = useState('');
  const [bankError, setBankError] = useState('');

  // Mobile SMS Simulator state
  const [sampleSms, setSampleSms] = useState(
    'Purchase of EGP 325.00 with card ending 4321 at Starbucks on 2026-12-23. Avail Bal: EGP 24,175.00'
  );
  const [smsResult, setSmsResult] = useState(null);

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const inc = parseFloat(monthlyIncome);
    if (!name.trim()) {
      showToast('Please enter your name.', 'warning');
      return;
    }

    dispatch({
      type: 'UPDATE_PROFILE',
      payload: {
        name: name.trim(),
        monthlyIncome: isNaN(inc) ? 0 : inc,
        currency,
      },
    });

    showToast('Profile & recurring monthly income saved successfully!', 'success');
  };

  const handleAddBank = (e) => {
    e.preventDefault();
    if (!bankName.trim()) {
      setBankError('Please enter a bank name.');
      return;
    }
    const bal = parseFloat(balance);
    if (!balance || isNaN(bal)) {
      setBankError('Please enter a valid starting balance.');
      return;
    }
    setBankError('');

    dispatch({
      type: 'ADD_BANK_ACCOUNT',
      payload: {
        bankName: bankName.trim(),
        accountType,
        accountNumber: accountNumber.trim() ? `•••• ${accountNumber.trim().slice(-4)}` : '•••• 0000',
        balance: bal,
      },
    });

    showToast(`Bank account added: ${bankName} (${accountType})`, 'success');
    setBankName('');
    setAccountNumber('');
    setBalance('');
  };

  const handleDeleteBank = (id, name) => {
    dispatch({ type: 'DELETE_BANK_ACCOUNT', payload: id });
    showToast(`Removed bank account: ${name}`, 'info');
  };

  const handleSimulateSms = () => {
    const parsed = parseBankSms(sampleSms);
    setSmsResult(parsed);

    if (parsed.success && parsed.transaction) {
      dispatch({
        type: 'ADD_TRANSACTION',
        payload: parsed.transaction,
      });

      showToast(
        `SMS Auto-Synced: ${formatCurrency(parsed.transaction.amount)} at ${parsed.transaction.note} (${parsed.transaction.category})`,
        'success'
      );
    } else {
      showToast(parsed.error || 'Could not parse SMS.', 'danger');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Profile & Recurring Income */}
        <div className="lg:col-span-1 space-y-6">
          <Card padding="md">
            <div className="flex items-center gap-2.5 pb-3 mb-4 border-b border-[var(--border-subtle)]">
              <div className="w-8 h-8 rounded-lg bg-brand-gradient text-white flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-[var(--text-main)]">
                User Profile & Recurring Income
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
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Recurring Monthly Income (EGP)
                  </label>
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    Auto-added monthly
                  </span>
                </div>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                    $
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(e.target.value)}
                    placeholder="e.g. 3200"
                    className="w-full text-xs sm:text-sm pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Enter once: Automatically logs your salary/allowance at the beginning of every month.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="EGP">EGP (E£)</option>
                  <option value="AED">AED (د.إ)</option>
                  <option value="SAR">SAR (﷼)</option>
                </select>
              </div>

              <Button
                variant="primary"
                size="md"
                type="submit"
                className="w-full justify-center"
              >
                Save Profile
              </Button>
            </form>
          </Card>
        </div>

        {/* Right 2 Columns: Active Bank Accounts & Mobile SMS Transition Logic */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active Bank Accounts Manager */}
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
                    Add all your active banking accounts to track balances and auto-sync transactions
                  </p>
                </div>
              </div>
            </div>

            {/* List of active accounts */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
              {bankAccounts.map((account) => (
                <div
                  key={account.id}
                  className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-gradient-to-br from-slate-50 to-slate-100/50 dark:from-slate-800/60 dark:to-slate-800/20 relative group transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {account.accountType}
                      </span>
                      <h4 className="text-sm font-bold text-[var(--text-main)]">
                        {account.bankName}
                      </h4>
                      <span className="text-xs text-slate-500 font-mono">
                        {account.accountNumber}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteBank(account.id, account.bankName)}
                      className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      aria-label={`Remove ${account.bankName}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-3 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between">
                    <span className="text-xs text-slate-400">Current Balance:</span>
                    <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(account.balance)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Form to Add New Bank Account */}
            <form onSubmit={handleAddBank} className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
              <h4 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                Add Bank Account
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <input
                    type="text"
                    placeholder="Bank Name (e.g. Chase)"
                    value={bankName}
                    onChange={(e) => { setBankName(e.target.value); if (bankError) setBankError(''); }}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
                  />
                </div>

                <div>
                  <select
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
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
                    placeholder="Last 4 Digits (e.g. 4321)"
                    maxLength={4}
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    $
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Current Balance"
                    value={balance}
                    onChange={(e) => { setBalance(e.target.value); if (bankError) setBankError(''); }}
                    className="w-full text-xs pl-7 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
                  />
                </div>

                <Button variant="primary" size="sm" type="submit" icon={Plus}>
                  Add Account
                </Button>
              </div>

              {bankError && <p className="text-xs text-rose-500 font-medium">{bankError}</p>}
            </form>
          </Card>

          {/* Mobile SMS Auto-Sync Architecture & Live Simulator */}
          <Card padding="md" className="border-indigo-200/50 dark:border-indigo-900/30">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[var(--text-main)]">
                    Mobile Banking SMS Auto-Sync Architecture
                  </h4>
                  <p className="text-xs text-slate-400">
                    Seamless transition logic for Android mobile app vs Web manual entry
                  </p>
                </div>
              </div>
              <Badge variant="success" size="sm">
                Ready for Mobile App
              </Badge>
            </div>

            {/* Architecture Explainer */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 text-xs space-y-2 mb-4">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 font-bold">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>How Bank SMS Sync works when converted to mobile:</span>
              </div>
              <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                1. <strong>Android Native Permission:</strong> The app registers <code className="text-violet-600 dark:text-violet-400">RECEIVE_SMS</code> to intercept instant debit alerts sent from financial institutions.
                <br />
                2. <strong>Regex Parser Engine:</strong> Automatically parses the amount, merchant, card suffix, and predicts category (Food, Coffee, Transport).
                <br />
                3. <strong>Web Fallback (Current):</strong> Users add accounts manually or use the simulator below to paste and auto-ingest transactions.
              </p>
            </div>

            {/* Live SMS Ingest Simulator */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Test / Ingest Bank SMS Alert:
              </label>
              <textarea
                rows={2}
                value={sampleSms}
                onChange={(e) => setSampleSms(e.target.value)}
                placeholder="Paste your bank SMS here..."
                className="w-full text-xs font-mono p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
              />

              <div className="flex items-center justify-between">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSampleSms('Purchase of USD 14.99 with card ending 4321 at NETFLIX on 2026-11-25')}
                    className="text-[11px] text-slate-500 hover:text-[#8C52FF] underline cursor-pointer"
                  >
                    Sample Netflix
                  </button>
                  <button
                    type="button"
                    onClick={() => setSampleSms('Debit of $18.50 at Uber Rides using card **8899 on Nov 28')}
                    className="text-[11px] text-slate-500 hover:text-[#8C52FF] underline cursor-pointer"
                  >
                    Sample Uber
                  </button>
                </div>

                <Button variant="secondary" size="sm" onClick={handleSimulateSms} icon={MessageSquare}>
                  Parse & Auto-Add Transaction
                </Button>
              </div>

              {smsResult?.success && (
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center justify-between animate-fadeIn">
                  <span>
                    Parsed: <strong>{formatCurrency(smsResult.transaction.amount)}</strong> at{' '}
                    <strong>{smsResult.transaction.note}</strong> ({smsResult.transaction.category})
                  </span>
                  <span className="font-bold text-emerald-600">✓ Added to Ledger</span>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
