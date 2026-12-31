import { differenceInCalendarDays, parseISO, isValid } from "date-fns";

export type DewormingStatus =
  | "unscheduled"
  | "scheduled"
  | "upcoming"
  | "today"
  | "overdue";

export interface DewormingStatusInfo {
  status: DewormingStatus;
  daysRemaining: number | null;
  label: string;
}

export function getDewormingStatus(
  nextTreatmentDate: string | null,
): DewormingStatusInfo {
  if (!nextTreatmentDate) {
    return {
      status: "unscheduled",
      daysRemaining: null,
      label: "No treatment scheduled",
    };
  }

  const date = parseISO(nextTreatmentDate);

  if (!isValid(date)) {
    return {
      status: "unscheduled",
      daysRemaining: null,
      label: "Invalid treatment date",
    };
  }

  const daysRemaining = differenceInCalendarDays(date, new Date());

  if (daysRemaining < 0) {
    const days = Math.abs(daysRemaining);

    return {
      status: "overdue",
      daysRemaining,
      label: `${days} ${days === 1 ? "day" : "days"} overdue`,
    };
  }

  if (daysRemaining === 0) {
    return {
      status: "today",
      daysRemaining,
      label: "Scheduled for today",
    };
  }

  if (daysRemaining <= 7) {
    return {
      status: "upcoming",
      daysRemaining,
      label:
        daysRemaining === 1
          ? "Scheduled for tomorrow"
          : `In ${daysRemaining} days`,
    };
  }

  return {
    status: "scheduled",
    daysRemaining,
    label: `In ${daysRemaining} days`,
  };
}
