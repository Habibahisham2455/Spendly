/**
 * Computes progress details for a savings goal.
 */
export function getGoalProgress(goal) {
  const current = Number(goal?.savedAmount ?? goal?.current ?? goal?.currentAmount ?? 0);
  const target = Number(goal?.target ?? goal?.targetAmount ?? 0);
  const remaining = Math.max(0, target - current);
  const percent = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
  const isComplete = target > 0 && current >= target;

  return {
    current,
    target,
    remaining,
    percent,
    isComplete,
  };
}
