import {
  addDays,
  format,
  isValid,
  parseISO,
  subDays,
  subYears,
} from 'date-fns';

export const periods = ['7D', '30D', '90D', 'Season', '1Y', 'All'] as const;
export type Period = (typeof periods)[number];
export type Season = { start: string; end: string };
export type Bounds = { start: string | null; end: string };
export const dayKey = (day: Date) => format(day, 'yyyy-MM-dd');

export function validSeason(s: Season) {
  const valid = (key: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(key) && isValid(parseISO(key));
  return valid(s.start) && valid(s.end) && s.start <= s.end;
}
export function rangeFor(
  period: Period,
  today: string,
  season: Season | null,
): Bounds | null {
  if (period === 'All') return { start: null, end: today };
  if (period === 'Season') {
    if (!season || !validSeason(season) || season.start > today) return null;
    return {
      start: season.start,
      end: season.end < today ? season.end : today,
    };
  }
  const date = parseISO(today);
  const first =
    period === '1Y'
      ? addDays(subYears(date, 1), 1)
      : subDays(date, parseInt(period, 10) - 1);
  return { start: dayKey(first), end: today };
}
