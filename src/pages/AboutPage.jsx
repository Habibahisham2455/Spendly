import PageHeader from '../components/layout/PageHeader';
import Card from '../components/ui/Card';

const SLIDES = [
  { num: '01', title: 'SmartSpend Overview', body: 'Personal finance, budgeting, Egyptian bank cards, routine planning, and installment tracking in one clean workspace.' },
  { num: '02', title: 'Linked Bank Balances', body: 'Track multiple Egyptian bank accounts separately with live Total Balance synchronization and card-level Send/Receive ledgers.' },
  { num: '03', title: 'Routine & Installments', body: 'Start-day-aware monthly routine projections and installment due-date alerts automatically deducted from your savings rate.' },
  { num: '04', title: 'Multi-Job Salaries', body: 'Manage multiple salary streams and route each job directly into a linked bank card without double-counting.' },
];

export default function AboutPage() {
  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="About & Pitch"
        subtitle="SmartSpend — Editorial Personal Finance & Budgeting"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {SLIDES.map((s) => (
          <Card key={s.num} padding="md" className="space-y-2">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold text-[#14533c]">
              {s.num}
            </span>
            <h3 className="text-base font-bold text-[var(--text-main)]">{s.title}</h3>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">{s.body}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
