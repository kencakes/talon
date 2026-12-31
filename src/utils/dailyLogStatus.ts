import type { DailyLogStatus } from '../types/dailyLog';

type Params = {
  hasDailyLog: boolean;
  hasWeighing: boolean;
  hasFeeding: boolean;
  hasHuntingEntry?: boolean;
  noFoodProvided?: boolean;
  hasObservations?: boolean;
};

export function getDailyLogStatus(p: Params): DailyLogStatus {
  if (!p.hasDailyLog) return 'missing';
  const recorded = p.hasFeeding || p.noFoodProvided;
  if (p.hasWeighing && recorded) return 'complete';
  return p.hasWeighing || recorded || p.hasObservations || p.hasHuntingEntry
    ? 'incomplete'
    : 'missing';
}

export function getDailyLogStatusLabel(status: DailyLogStatus) {
  return {
    complete: 'Complete',
    incomplete: 'Incomplete',
    missing: 'Not logged',
  }[status];
}
