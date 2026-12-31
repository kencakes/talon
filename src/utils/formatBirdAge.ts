import {
  differenceInYears,
  differenceInMonths,
  differenceInDays,
  isValid,
  isFuture,
  parseISO,
} from "date-fns";

export function formatBirdAge(hatchDate: string | null): string {
  if (!hatchDate) {
    return "Not recorded";
  }

  const date = parseISO(hatchDate);
  const today = new Date();

  if (!isValid(date) || isFuture(date)) {
    return "Not recorded";
  }

  const years = differenceInYears(today, date);

  const months = differenceInMonths(today, date) % 12;

  const days = differenceInDays(today, date);

  if (years > 0) {
    const yearText = `${years} ${years === 1 ? "year" : "years"}`;

    if (months > 0) {
      return `${yearText}, ${months} ${months === 1 ? "month" : "months"}`;
    }

    return yearText;
  }

  if (months > 0) {
    return `${months} ${months === 1 ? "month" : "months"}`;
  }

  return `${days} ${days === 1 ? "day" : "days"}`;
}
