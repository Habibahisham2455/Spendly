import PageHeader from '../components/layout/PageHeader';
import RoutineExpensePlanner from '../components/RoutineExpensePlanner';

export default function RoutinePage() {
  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Work & Vacation Routine"
        subtitle="Plan recurring weekday and monthly expenses counted from your start date"
      />
      <RoutineExpensePlanner />
    </div>
  );
}
