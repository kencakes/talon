import type { StatsData } from '../services/statisticsService';
type Day = { date: string; weight: number; time: string; kills: number };
export function performanceStats(
  id: number,
  weights: StatsData['weights'],
  catches: StatsData['catches'],
) {
  const readings = new Map(
    weights.filter((w) => w.birdId === id).map((w) => [w.date, w]),
  );
  const seen = new Set<number>(),
    byDate = new Map<string, number>();
  for (const c of catches) {
    if (c.birdId !== id || seen.has(c.id)) continue;
    seen.add(c.id);
    byDate.set(c.date, (byDate.get(c.date) ?? 0) + c.quantity);
  }
  const days: Day[] = [];
  for (const [date, kills] of byDate) {
    const w = readings.get(date);
    if (w) days.push({ ...w, kills });
  }
  days.sort((a, b) => b.date.localeCompare(a.date));
  return {
    days,
    missing: byDate.size - days.length,
    average: days.length
      ? days.reduce((n, d) => n + d.weight, 0) / days.length
      : null,
  };
}
export function groupDays(days: Day[], mode: 'weight' | 'month') {
  const groups = new Map<string, Day[]>();
  for (const d of days) {
    const key =
      mode === 'weight'
        ? String(Math.floor(d.weight / 25) * 25)
        : d.date.slice(0, 7);
    const list = groups.get(key) ?? [];
    list.push(d);
    groups.set(key, list);
  }
  return [...groups]
    .sort(([a], [b]) =>
      mode === 'weight' ? Number(a) - Number(b) : b.localeCompare(a),
    )
    .map(([key, entries]) => ({
      key,
      entries,
      kills: entries.reduce((n, d) => n + d.kills, 0),
      average: entries.reduce((n, d) => n + d.weight, 0) / entries.length,
    }));
}
