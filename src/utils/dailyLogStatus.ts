import type { DailyLogStatus } from "../types/dailyLog";

type DailyLogStatusParams = {
  hasDailyLog: boolean;
  hasWeighing: boolean;
  hasFeeding: boolean;
  hasHuntingEntry?: boolean;
};

export function getDailyLogStatus({
  hasDailyLog,
  hasWeighing,
  hasFeeding,
}: DailyLogStatusParams): DailyLogStatus {
  if (!hasDailyLog || (!hasWeighing && !hasFeeding)) {
    return "missing";
  }

  if (hasWeighing && hasFeeding) {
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
