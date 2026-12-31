import type { DailyLogStatus } from "../types/dailyLog";

type DailyLogStatusParams = {
  hasDailyLog: boolean;
  hasWeighing: boolean;
  hasFeeding: boolean;
  hasHuntingEntry: boolean;
};

export function getDailyLogStatus({
  hasDailyLog,
  hasWeighing,
  hasFeeding,
  hasHuntingEntry,
}: DailyLogStatusParams): DailyLogStatus {
  if (!hasDailyLog) {
    return "missing";
  }

  if (hasWeighing && hasFeeding && hasHuntingEntry) {
    return "complete";
  }

  return "incomplete";
}

export function getDailyLogStatusLabel(status: DailyLogStatus): string {
  switch (status) {
    case "complete":
      return "Complete";

    case "incomplete":
      return "Incomplete";

    case "missing":
      return "Not logged";

    default:
      return "Unknown";
  }
}
