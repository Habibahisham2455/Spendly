import { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, Bot, User, X } from 'lucide-react';
import { useFinance } from '../hooks/useFinance';
import { useToast } from './ui/Toast';
import { formatCurrency } from '../utils/formatters';
import { getBalance, getTotalIncome, getTotalExpenses, getMonthCalendarStats, calculateRoutineMonthlyExpense } from '../utils/calculations';
import { detectCategoryFromText } from '../utils/bankSmsParser';

export default function AIChatbotDrawer({ isOpen, onClose }) {
  const { transactions, bankAccounts, profile, dispatch } = useFinance();
  const { showToast } = useToast();

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'init-1',
      sender: 'ai',
      text: `Hello ${profile?.name || 'there'}! I am your SmartSpend AI assistant. You can ask me questions about your finances, or tell me to add, delete, or edit expenses and profile details.`,
      time: 'Just now',
    },
  ]);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSend = (textToSend) => {
    const query = (textToSend || input).trim();
    if (!query) return;

    const userMsg = {
      id: crypto.randomUUID(),
      sender: 'user',
      text: query,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    // Process Natural Language Command
    setTimeout(() => {
      const lower = query.toLowerCase();
      let reply = '';
      let actionTaken = null;

      const now = new Date();
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();

      // 1. Check Balance / Totals Query
      if (lower.includes('balance') || lower.includes('how much money') || lower.includes('net worth')) {
        const bal = getBalance(transactions);
        const inc = getTotalIncome(transactions);
        const exp = getTotalExpenses(transactions);
        reply = `Your current balance is ${formatCurrency(bal)} (Total Income: ${formatCurrency(inc)} | Total Expenses: ${formatCurrency(exp)}).`;
      }
      // 2. Add Expense / Income Command
      else if (lower.startsWith('add') || lower.startsWith('spent') || lower.startsWith('paid') || lower.includes('expense of') || lower.includes('income of')) {
        // Extract amount
        const amountMatch = query.match(/(?:\$|usd\s*)?(\d+(?:\.\d{1,2})?)/i);
        const amount = amountMatch ? parseFloat(amountMatch[1]) : null;

        if (amount && amount > 0) {
          const isIncome = lower.includes('income') || lower.includes('salary') || lower.includes('deposit');
          const type = isIncome ? 'income' : 'expense';
          const category = isIncome ? 'Other' : detectCategoryFromText(query);
          const noteMatch = query.replace(/(add|spent|paid|for|on|\$|\d+(?:\.\d{1,2})?|expense|income)/gi, '').trim();
          const note = noteMatch || (isIncome ? 'Income added via AI' : `${category} expense`);

          const newTx = {
            type,
            amount,
            category,
            note,
            date: new Date().toISOString().slice(0, 10),
          };

          dispatch({ type: 'ADD_TRANSACTION', payload: newTx });
          showToast(`AI Added: ${type === 'income' ? '+' : '-'}${formatCurrency(amount)} (${category})`, 'success');
          reply = `Done! I recorded a new ${type} of ${formatCurrency(amount)} under "${category}" (${note}).`;
          actionTaken = 'Added transaction';
        } else {
          reply = `I couldn't detect the amount. Please specify like: "Add $25 for Food lunch" or "Spent 15 on Uber".`;
        }
      }
      // 3. Delete Transaction Command
      else if (lower.includes('delete') || lower.includes('remove transaction')) {
        if (transactions.length > 0) {
          // Find matching transaction by note or amount or delete the latest
          const latest = transactions[0];
          dispatch({ type: 'DELETE_TRANSACTION', payload: latest.id });
          showToast(`AI Deleted: ${formatCurrency(latest.amount)} (${latest.category})`, 'info');
          reply = `I have deleted your most recent transaction: "${latest.note || latest.category}" of ${formatCurrency(latest.amount)}.`;
          actionTaken = 'Deleted latest transaction';
        } else {
          reply = `You don't have any transactions to delete.`;
        }
      }
      // 4. Update Profile / Monthly Income Command
      else if (lower.includes('monthly income') || lower.includes('set income') || lower.includes('my salary is')) {
        const amountMatch = query.match(/(\d+(?:\.\d{1,2})?)/);
        if (amountMatch) {
          const newIncome = parseFloat(amountMatch[1]);
          dispatch({ type: 'UPDATE_PROFILE', payload: { monthlyIncome: newIncome } });
          showToast(`Updated recurring monthly income to ${formatCurrency(newIncome)}`, 'success');
          reply = `Great! I've updated your recurring monthly income to ${formatCurrency(newIncome)}. This will automatically apply every month.`;
          actionTaken = 'Updated profile income';
        } else {
          reply = `Please provide the income amount, e.g.: "Set my monthly income to 3500".`;
        }
      }
      // 5. Workday vs Vacation calculation query
      else if (lower.includes('work') || lower.includes('vacation') || lower.includes('routine') || lower.includes('days in month')) {
        const stats = getMonthCalendarStats(currentYear, currentMonth);
        const routineCalc = calculateRoutineMonthlyExpense({
          workdayDailyCost: 20,
          weekendDailyCost: 50,
          year: currentYear,
          month: currentMonth,
        });
        reply = `This month has ${stats.totalDays} days (${stats.workdays} workdays and ${stats.weekendDays} weekend/vacation days). For example, at $20/workday and $50/vacation day, your projected routine expense is ${formatCurrency(routineCalc.monthlyProjectedTotal)} (${formatCurrency(routineCalc.workdayTotal)} work + ${formatCurrency(routineCalc.weekendTotal)} weekend).`;
      }
      // 6. Bank accounts query
      else if (lower.includes('bank') || lower.includes('account')) {
        if (bankAccounts.length > 0) {
          const accountsList = bankAccounts.map((b) => `• ${b.bankName} (${b.accountType} ${b.accountNumber}): ${formatCurrency(b.balance)}`).join('\n');
          reply = `Here are your active bank accounts:\n${accountsList}`;
        } else {
          reply = `You have no bank accounts registered in your profile. You can add them under Profile & Banking Accounts.`;
        }
      }
      // 7. General AI Advice / Help fallback
      else {
        reply = `I can help you manage SmartSpend AI! Try typing:
• "What is my balance?"
• "Add $15 for Food Lunch"
• "Set my monthly income to 3200"
• "Calculate 5 days work expenses"
• "Show my active bank accounts"
• "Delete last transaction"`;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          sender: 'ai',
          text: reply,
          actionTaken,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    }, 450);
  };

  if (!isOpen) return null;

  const samplePrompts = [
    'What is my balance?',
    'Add $14.50 for Drinks',
    'Calculate 5-day work expenses',
    'Show active bank accounts',
  ];

  return (
    <div
      role="dialog"
      aria-label="SmartSpend AI Chatbot"
      className="fixed inset-0 z-50 flex justify-end animate-fadeIn pointer-events-none"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm pointer-events-auto transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over Drawer Panel */}
      <div className="relative w-full max-w-md h-full bg-[var(--surface-card)] text-[var(--text-main)] shadow-2xl border-l border-[var(--border-subtle)] flex flex-col pointer-events-auto z-10 transition-transform duration-300">
        {/* Drawer Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--border-subtle)] bg-slate-50 dark:bg-slate-900/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-gradient text-white flex items-center justify-center shadow-md">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-bold text-[var(--text-main)]">SmartSpend AI Assistant</h3>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </div>
              <span className="text-[10px] text-slate-400 font-medium block">
                Rule-based conversational finance agent
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Chat"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Chat Message Scrollable Container */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                    isUser
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                      : 'bg-brand-gradient text-white shadow-sm'
                  }`}
                >
                  {isUser ? <User className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                </div>

                <div className="max-w-[80%] space-y-1">
                  <div
                    className={`p-3 rounded-2xl text-xs sm:text-sm whitespace-pre-line leading-relaxed shadow-sm ${
                      isUser
                        ? 'bg-brand-gradient text-white rounded-tr-none'
                        : 'bg-slate-100 dark:bg-slate-800 text-[var(--text-main)] border border-[var(--border-subtle)] rounded-tl-none'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {msg.actionTaken && (
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Action executed: {msg.actionTaken}
                    </span>
                  )}
                  <span className="text-[10px] text-slate-400 block px-1">{msg.time}</span>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggestion Chips */}
        <div className="p-3 bg-slate-50 dark:bg-slate-900/40 border-t border-[var(--border-subtle)]">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
            Quick Prompts:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {samplePrompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handleSend(p)}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-[#8C52FF] text-slate-700 dark:text-slate-300 transition cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-3 border-t border-[var(--border-subtle)] flex items-center gap-2 bg-[var(--surface-card)]"
        >
          <input
            type="text"
            placeholder="Ask AI, add expense, edit profile…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
          />
          <button
            type="submit"
            aria-label="Send message to AI"
            disabled={!input.trim()}
            className="w-10 h-10 rounded-xl bg-brand-gradient text-white flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-95 shadow-md shadow-[#8C52FF]/20 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
