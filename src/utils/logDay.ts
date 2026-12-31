export type Day = { birdId: number; date: string };
export function sameDay(a: Day, b: Day) {
  return a.date === b.date && a.birdId === b.birdId;
}
export function rollover(
  selected: string,
  lastToday: string,
  today: string,
  blocked: boolean,
) {
  if (selected !== lastToday || lastToday === today) return 'stay';
  return blocked ? 'hold' : 'follow';
}
export function completion(weight: number, feeding: number) {
  return weight && feeding
    ? 'Complete'
    : weight
      ? 'Feeding missing'
      : feeding
        ? 'Weight missing'
        : '0 of 2 recorded';
}
