import type { SQLiteDatabase } from 'expo-sqlite';
import { format, subDays } from 'date-fns';
import type {
  DashboardBird,
  DashboardData,
  DashboardReminder,
} from '../types/dashboard';
import { getBirds, getCurrentFlyingWeight } from './birdService';
import { getLatestDeworming } from './dewormingService';
import { getLatestWeighingForDate } from './weighingService';
import { getDewormingStatus } from '../utils/dewormingStatus';
import { getDailyLogStatus } from '../utils/dailyLogStatus';

type Row = {
  id: number;
  hunted: number | null;
  noFoodProvided: number;
  observations: number;
  feeding: number;
  kills: number;
};

export async function getDashboardData(
  db: SQLiteDatabase,
): Promise<DashboardData> {
  const now = new Date();
  const date = format(now, 'yyyy-MM-dd');
  const yesterday = format(subDays(now, 1), 'yyyy-MM-dd');
  const active = await getBirds(db);
  const reminders: DashboardReminder[] = [];
  const birds: DashboardBird[] = [];

  for (const bird of active) {
    const [row, today, previous, flying, treatment] = await Promise.all([
      db.getFirstAsync<Row>(
        `SELECT d.id,d.hunted,d.noFoodProvided,
           (d.behaviour IS NOT NULL OR d.responsiveness IS NOT NULL
             OR trim(coalesce(d.comments,'')) <> '') AS observations,
           EXISTS(SELECT 1 FROM feedings f WHERE f.dailyLogId=d.id) AS feeding,
           (SELECT coalesce(sum(c.quantity),0) FROM catches c
            JOIN catchParticipants cp ON cp.catchId=c.id
            JOIN huntingRecords h ON h.id=cp.huntingRecordId
            WHERE h.dailyLogId=d.id) AS kills
         FROM dailyLogs d WHERE d.birdId=? AND d.date=?`,
        bird.id,
        date,
      ),
      getLatestWeighingForDate(db, bird.id, date),
      getLatestWeighingForDate(db, bird.id, yesterday),
      getCurrentFlyingWeight(db, bird.id),
      getLatestDeworming(db, bird.id),
    ]);
    const hasFeeding = Boolean(row?.feeding);
    const noFoodProvided = Boolean(row?.noFoodProvided);
    const hasWeighing = Boolean(today);
    const hasHuntingEntry = Boolean(row?.hunted || row?.kills);
    const nextTreatmentDate = treatment?.nextTreatmentDate ?? null;
    const dewormingStatus = getDewormingStatus(nextTreatmentDate);
    const logStatus = getDailyLogStatus({
      hasDailyLog: !!row,
      hasFeeding,
      noFoodProvided,
      hasWeighing,
      hasHuntingEntry,
      hasObservations: !!row?.observations,
    });
    birds.push({
      bird,
      dailyLogId: row?.id ?? null,
      todayWeight: today?.weight ?? null,
      yesterdayWeight: previous?.weight ?? null,
      weightDifference:
        today && previous
          ? Number((today.weight - previous.weight).toFixed(1))
          : null,
      weighingTime: today?.time ?? null,
      flyingWeight: flying?.weight ?? null,
      todayKills: row?.kills ?? 0,
      hasWeighing,
      hasFeeding,
      hasHuntingEntry,
      hunted: row?.hunted == null ? null : Boolean(row.hunted),
      logStatus,
      nextTreatmentDate,
      dewormingStatus,
    });
    const base = { birdId: bird.id, birdName: bird.name };
    if (!hasWeighing)
      reminders.push({
        ...base,
        id: 'weighing-' + bird.id,
        type: 'weighing',
        title: bird.name + ' · Weighing',
        description: 'No weight recorded today.',
        priority: 'normal',
      });
    if (!hasFeeding && !noFoodProvided)
      reminders.push({
        ...base,
        id: 'feeding-' + bird.id,
        type: 'feeding',
        title: bird.name + ' · Feeding',
        description: 'No feeding entry today.',
        priority: 'normal',
      });
    if (['today', 'upcoming', 'overdue'].includes(dewormingStatus.status)) {
      reminders.push({
        ...base,
        id: 'deworming-' + bird.id,
        type: 'deworming',
        title: bird.name + ' · Deworming',
        description: dewormingStatus.label,
        priority: dewormingStatus.status === 'overdue' ? 'urgent' : 'warning',
      });
    }
  }
  const combined = await db.getFirstAsync<{ total: number }>(
    `SELECT coalesce(sum(quantity),0) AS total FROM catches WHERE id IN (
       SELECT cp.catchId FROM catchParticipants cp
       JOIN huntingRecords h ON cp.huntingRecordId=h.id
       JOIN dailyLogs d ON h.dailyLogId=d.id JOIN birds b ON b.id=d.birdId
       WHERE d.date=? AND b.isActive=1)`,
    date,
  );
  const order = { urgent: 0, warning: 1, normal: 2 };
  reminders.sort((a, b) => order[a.priority] - order[b.priority]);
  return {
    date,
    birds,
    reminders,
    summary: {
      totalBirds: birds.length,
      birdsWeighed: birds.filter((b) => b.hasWeighing).length,
      birdsFed: birds.filter((b) => b.hasFeeding).length,
      completedLogs: birds.filter((b) => b.logStatus === 'complete').length,
      incompleteLogs: birds.filter((b) => b.logStatus === 'incomplete').length,
      missingLogs: birds.filter((b) => b.logStatus === 'missing').length,
      totalKills: combined?.total ?? 0,
    },
  };
}
