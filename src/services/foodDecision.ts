import type { SQLiteDatabase } from 'expo-sqlite';
import { getOrCreateDailyLog } from './dailyLogService';

export function getFoodDecision(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
) {
  return db.getFirstAsync<{ noFoodProvided: number; provided: number }>(
    `SELECT d.noFoodProvided, EXISTS (
       SELECT 1 FROM feedings f WHERE f.dailyLogId=d.id AND f.source='provided'
     ) AS provided FROM dailyLogs d WHERE d.birdId=? AND d.date=?`,
    birdId,
    date,
  );
}

export async function setNoFoodProvided(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
  value: boolean,
) {
  await db.withTransactionAsync(async () => {
    const log = await getOrCreateDailyLog(db, birdId, date);
    await db.runAsync(
      'UPDATE dailyLogs SET noFoodProvided=?, updatedAt=? WHERE id=?',
      Number(value),
      new Date().toISOString(),
      log.id,
    );
  });
}
