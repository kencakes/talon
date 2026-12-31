import {
  format,
  parseISO,
  isToday,
  isYesterday,
  isValid,
  subDays,
  addDays,
} from "date-fns";

export function getTodayDate(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function getCurrentTime(): string {
  return format(new Date(), "HH:mm");
}

export function formatDisplayDate(date: string): string {
  const parsed = parseISO(date);

  if (!isValid(parsed)) {
    return "Invalid date";
  }

  return format(parsed, "d MMMM yyyy");
}

export function formatLongDate(date: string): string {
  const parsed = parseISO(date);

  if (!isValid(parsed)) {
    return "Invalid date";
  }

  return format(parsed, "EEEE, d MMMM yyyy");
}

export function getRelativeDateLabel(date: string): string {
  const parsed = parseISO(date);

  if (!isValid(parsed)) {
    return "Invalid date";
  }

  if (isToday(parsed)) {
    return "Today";
  }

  if (isYesterday(parsed)) {
    return "Yesterday";
  }

  return format(parsed, "EEEE");
}

export function getPreviousDate(date: string): string {
  return format(subDays(parseISO(date), 1), "yyyy-MM-dd");
}

export function getNextDate(date: string): string {
  return format(addDays(parseISO(date), 1), "yyyy-MM-dd");
}

export function timeToDate(time: string): Date {
  const result = new Date();

  const [hours, minutes] = time.split(":").map(Number);

  result.setHours(hours, minutes, 0, 0);

  return result;
}

export function dateToTime(date: Date): string {
  return format(date, "HH:mm");
}
