import type { SQLiteDatabase } from 'expo-sqlite';
import type { Bounds } from '../utils/statisticsRange';

type Bird = { id: number; name: string };
type Weight = { birdId: number; date: string; weight: number; time: string };
export type Food = {
  date: string;
  source: 'provided' | 'caught' | null;
  name: string;
  birdId: number;
  grams: number;
  pieces: number;
};
type Catch = {
  species: string;
  shared: number;
  id: number;
  birdId: number;
  quantity: number;
  date: string;
};
type Completion = { birdId: number; complete: number };
export type StatsData = {
  birds: Bird[];
  weights: Weight[];
  food: Food[];
  catches: Catch[];
  logs: Completion[];
};

// Query each source separately so meals and weighings never multiply catch counts.
export async function readStatistics(
  db: SQLiteDatabase,
  range: Bounds,
): Promise<StatsData> {
  const dates: [string, string] = [range.start ?? '0001-01-01', range.end];
  const [birds, weights, food, catches, logs] = await Promise.all([
    db.getAllAsync<Bird>(
      'SELECT id,name FROM birds WHERE isActive=1 ORDER BY id',
    ),
    db.getAllAsync<Weight>(
      `SELECT d.birdId,d.date,w.weight,w.time
 FROM dailyLogs d JOIN weighings w ON w.id=(
 SELECT id FROM weighings WHERE dailyLogId=d.id ORDER BY time DESC,id DESC LIMIT 1)
 WHERE d.date BETWEEN ? AND ? ORDER BY d.date`,
      ...dates,
    ),
    db.getAllAsync<Food>(
      `SELECT d.birdId,d.date,f.source,
 CASE WHEN f.source='caught' THEN coalesce(q.name,'Other quarry') ELSE coalesce(t.name,'Other food') END AS name,
 CASE WHEN f.unit='grams' THEN f.amount ELSE coalesce(f.weightInGrams,0) END AS grams,
 CASE WHEN f.unit='pieces' AND f.weightInGrams IS NULL THEN f.amount ELSE 0 END AS pieces
 FROM dailyLogs d LEFT JOIN feedings f ON f.dailyLogId=d.id
 LEFT JOIN foodTypes t ON t.id=f.foodTypeId LEFT JOIN catches c ON c.id=f.catchId
 LEFT JOIN quarrySpecies q ON q.id=c.quarrySpeciesId
 WHERE d.date BETWEEN ? AND ? AND (f.id IS NOT NULL OR d.noFoodProvided=1)
 ORDER BY d.date`,
      ...dates,
    ),
    db.getAllAsync<Catch>(
      `SELECT c.id,c.quantity,d.birdId,d.date,coalesce(q.name,'Other quarry') AS species,
 (EXISTS (SELECT 1 FROM catchParticipants other WHERE other.catchId=c.id AND other.huntingRecordId<>p.huntingRecordId)) AS shared FROM catches c LEFT JOIN quarrySpecies q ON q.id=c.quarrySpeciesId
 JOIN catchParticipants p ON p.catchId=c.id JOIN huntingRecords h ON h.id=p.huntingRecordId
 JOIN dailyLogs d ON d.id=h.dailyLogId WHERE d.date BETWEEN ? AND ?`,
      ...dates,
    ),
    db.getAllAsync<Completion>(
      `SELECT d.birdId,count(*) AS complete FROM dailyLogs d
 WHERE d.date BETWEEN ? AND ? AND EXISTS(SELECT 1 FROM weighings w WHERE w.dailyLogId=d.id)
 AND (d.noFoodProvided=1 OR EXISTS(SELECT 1 FROM feedings f WHERE f.dailyLogId=d.id))
 GROUP BY d.birdId`,
      ...dates,
    ),
  ]);
  return { birds, weights, food, catches, logs };
}

export function summarize(data: StatsData, selected: number | null) {
  const birds = data.birds.filter(
    (b) => selected === null || b.id === selected,
  );
  const included = (row: { birdId: number }) =>
    birds.some((b) => b.id === row.birdId);
  const unique = new Map(
    data.catches.filter(included).map((c) => [c.id, c.quantity] as const),
  );
  const kills = [...unique.values()].reduce((s, n) => s + n, 0);
  const food = data.food.filter(included);
  const totals = {
    kills,
    complete: data.logs.filter(included).reduce((s, x) => s + x.complete, 0),
    grams: food.reduce((s, x) => s + x.grams, 0),
    pieces: food.reduce((s, x) => s + x.pieces, 0),
    hasFood: food.length > 0,
  };
  const profiles = birds.map((bird) => {
    const byBird = (r: { birdId: number }) => r.birdId === bird.id;
    const series = data.weights.filter(byBird);
    const values = series.map((w) => w.weight);
    const n = values.length;
    const catches = data.catches.filter(byBird);
    return {
      bird,
      series,
      latest: series[n - 1] ?? null,
      mean: n ? values.reduce((a, b) => a + b, 0) / n : null,
      min: n ? values.reduce((a, b) => Math.min(a, b)) : null,
      max: n ? values.reduce((a, b) => Math.max(a, b)) : null,
      change: n > 1 ? values[n - 1] - values[0] : null,
      kills: catches.reduce((a, b) => a + b.quantity, 0),
      catchDays: new Set(catches.map((c) => c.date)).size,
    };
  });
  return { totals, profiles };
}

export function foodBreakdown(rows: Food[]) {
  type Amount = { grams: number; pieces: number };
  const days = new Map<string, Amount>(),
    types = new Map<string, Amount>(),
    sources = new Map<string, Amount>();
  const total = { grams: 0, pieces: 0 };
  function add(map: Map<string, Amount>, key: string, r: Food) {
    const item = map.get(key) ?? { grams: 0, pieces: 0 };
    item.grams += r.grams;
    item.pieces += r.pieces;
    map.set(key, item);
  }
  for (const r of rows) {
    add(days, r.date, r);
    if (!r.source) continue;
    add(types, r.name, r);
    add(sources, r.source, r);
    total.grams += r.grams;
    total.pieces += r.pieces;
  }
  const measured = [...days.values()].filter((d) => d.pieces === 0);
  return {
    days,
    types,
    sources,
    total,
    count: measured.length,
    average: measured.length
      ? measured.reduce((n, d) => n + d.grams, 0) / measured.length
      : null,
  };
}

export function huntingStats(rows: StatsData['catches'], ids: number[]) {
  const seen = new Set<number>(),
    days = new Map<string, number>(),
    months = new Map<string, number>(),
    species = new Map<string, number>();
  let total = 0,
    shared = 0;
  for (const r of rows) {
    if (!ids.includes(r.birdId) || seen.has(r.id)) continue;
    seen.add(r.id);
    total += r.quantity;
    if (r.shared) shared += r.quantity;
    const month = r.date.slice(0, 7);
    days.set(r.date, (days.get(r.date) ?? 0) + r.quantity);
    months.set(month, (months.get(month) ?? 0) + r.quantity);
    species.set(r.species, (species.get(r.species) ?? 0) + r.quantity);
  }
  const ranked = [...species].sort(
    ([a, x], [b, y]) => y - x || a.localeCompare(b),
  );
  const best = [...days].sort(([a, x], [b, y]) => y - x || b.localeCompare(a));
  return {
    total,
    shared,
    months,
    ranked,
    dayCount: days.size,
    best: best[0],
    ties: best.filter((d) => d[1] === best[0]?.[1]).length,
    top: ranked.filter((r) => r[1] === ranked[0]?.[1]).map((r) => r[0]),
  };
}
