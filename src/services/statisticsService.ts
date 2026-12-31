import type { SQLiteDatabase } from 'expo-sqlite';
import type { Bounds } from '../utils/statisticsRange';

type Bird = { id: number; name: string };
type Weight = { birdId: number; date: string; weight: number; time: string };
type Food = { birdId: number; grams: number; pieces: number };
type Catch = { id: number; birdId: number; quantity: number; date: string };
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
      `SELECT d.birdId,
 SUM(CASE WHEN f.unit='grams' THEN f.amount ELSE coalesce(f.weightInGrams,0) END) AS grams,
 SUM(CASE WHEN f.unit='pieces' AND f.weightInGrams IS NULL THEN f.amount ELSE 0 END) AS pieces
 FROM feedings f JOIN dailyLogs d ON f.dailyLogId=d.id
 WHERE d.date BETWEEN ? AND ? GROUP BY d.birdId`,
      ...dates,
    ),
    db.getAllAsync<Catch>(
      `SELECT c.id,c.quantity,d.birdId,d.date FROM catches c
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
