import type { SQLiteDatabase } from "expo-sqlite";

import type { Behaviour, Responsiveness } from "../types";

import { getOrCreateDailyLog } from "./dailyLogService";

export type ObservationInput = {
  behaviour: Behaviour | null;
  responsiveness: Responsiveness | null;
  comments: string | null;
};

export async function saveObservations(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
  data: ObservationInput,
): Promise<void> {
  await db.withTransactionAsync(async () => {
    const dailyLog = await getOrCreateDailyLog(db, birdId, date);

    await db.runAsync(
      `
        UPDATE dailyLogs

        SET
          behaviour = ?,
          responsiveness = ?,
          comments = ?,
          updatedAt = ?

        WHERE id = ?
      `,
      data.behaviour,
      data.responsiveness,
      data.comments?.trim() || null,
      new Date().toISOString(),
      dailyLog.id,
    );
  });
}

export async function clearObservations(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
): Promise<void> {
  await db.runAsync(
    `
      UPDATE dailyLogs

      SET
        behaviour = NULL,
        responsiveness = NULL,
        comments = NULL,
        updatedAt = ?

      WHERE birdId = ?
      AND date = ?
    `,
    new Date().toISOString(),
    birdId,
    date,
  );
}
