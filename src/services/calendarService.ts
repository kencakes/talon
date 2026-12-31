import type { SQLiteDatabase } from 'expo-sqlite';
import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { getDailyLogStatus } from '../utils/dailyLogStatus';

export type CalendarBird = { id: number; name: string };
type Entry = {
  birdId: number;
  date: string;
  weight: number | null;
  time: string | null;
  weighings: number;
  none: number;
  fed: number;
  grams: number;
  pieces: number;
  comments: string | null;
  behaviour: string | null;
  responsiveness: string | null;
  hunted: number | null;
};
type Catch = {
  id: number;
  birdId: number;
  date: string;
  quantity: number;
  name: string;
};
type Treatment = { birdId: number; date: string; productName: string };
export type MonthData = {
  birds: CalendarBird[];
  logs: Entry[];
  catches: Catch[];
  treatments: Treatment[];
};

export function calendarDays(month: string) {
  const first = parseISO(month + '-01');
  return eachDayOfInterval({
    start: startOfWeek(first, { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(first), { weekStartsOn: 1 }),
  }).map((d) => format(d, 'yyyy-MM-dd'));
}

export async function readMonth(
  db: SQLiteDatabase,
  month: string,
): Promise<MonthData> {
  const first = startOfMonth(parseISO(month + '-01'));
  const bounds: [string, string] = [
    format(first, 'yyyy-MM-dd'),
    format(endOfMonth(first), 'yyyy-MM-dd'),
  ];
  const [birds, logs, catches, treatments] = await Promise.all([
    db.getAllAsync<CalendarBird>(
      'SELECT id,name FROM birds WHERE isActive=1 ORDER BY id',
    ),
    db.getAllAsync<Entry>(
      `SELECT d.birdId,d.date,d.comments,d.behaviour,d.responsiveness,d.hunted,d.noFoodProvided AS none,
 w.weight,w.time,
 (SELECT count(*) FROM weighings WHERE dailyLogId=d.id) AS weighings,
 EXISTS(SELECT 1 FROM feedings WHERE dailyLogId=d.id) AS fed,
 (SELECT coalesce(sum(CASE WHEN unit='grams' THEN amount ELSE weightInGrams END),0) FROM feedings WHERE dailyLogId=d.id) AS grams,
 (SELECT coalesce(sum(amount),0) FROM feedings WHERE dailyLogId=d.id AND unit='pieces' AND weightInGrams IS NULL) AS pieces
 FROM dailyLogs d LEFT JOIN weighings w ON w.id=(SELECT id FROM weighings WHERE dailyLogId=d.id ORDER BY time DESC,id DESC LIMIT 1)
 WHERE d.date BETWEEN ? AND ?`,
      ...bounds,
    ),
    db.getAllAsync<Catch>(
      `SELECT c.id,d.birdId,d.date,c.quantity,q.name FROM catches c
 JOIN quarrySpecies q ON q.id=c.quarrySpeciesId
 JOIN catchParticipants p ON p.catchId=c.id JOIN huntingRecords h ON h.id=p.huntingRecordId
 JOIN dailyLogs d ON d.id=h.dailyLogId WHERE d.date BETWEEN ? AND ?`,
      ...bounds,
    ),
    db.getAllAsync<Treatment>(
      'SELECT birdId,date,productName FROM dewormingRecords WHERE date BETWEEN ? AND ? ORDER BY id',
      ...bounds,
    ),
  ]);
  return { birds, logs, catches, treatments };
}

export function buildDay(data: MonthData, birds: CalendarBird[], date: string) {
  const unique = new Map<number, number>();
  const entries = birds.map((bird) => {
    const matches = (r: { birdId: number; date: string }) =>
      r.date === date && r.birdId === bird.id;
    const log = data.logs.find(matches);
    const catches = data.catches.filter(matches);
    for (const c of catches) unique.set(c.id, c.quantity);
    const treatments = data.treatments.filter(matches);
    const status = getDailyLogStatus({
      hasDailyLog: !!log,
      hasWeighing: !!log?.weighings,
      hasFeeding: !!log?.fed,
      noFoodProvided: !!log?.none,
      hasObservations: !!(
        log?.comments?.trim() ||
        log?.behaviour ||
        log?.responsiveness
      ),
      hasHuntingEntry: !!log?.hunted || catches.length > 0,
    });
    return { bird, log, catches, treatments, status };
  });
  return {
    date,
    entries,
    kills: [...unique.values()].reduce((a, b) => a + b, 0),
    treated: entries.some((e) => e.treatments.length > 0),
  };
}
