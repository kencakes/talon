import type { SQLiteDatabase } from "expo-sqlite";

import type { Weighing } from "../types";

export type WeighingWithDate = Weighing & {
  date: string;
};

export async function getLatestWeighing(
  db: SQLiteDatabase,
  birdId: number,
): Promise<WeighingWithDate | null> {
  return db.getFirstAsync<WeighingWithDate>(
    `
      SELECT
        weighings.*,
        dailyLogs.date AS date
      FROM weighings
      INNER JOIN dailyLogs
        ON weighings.dailyLogId = dailyLogs.id
      WHERE dailyLogs.birdId = ?
      ORDER BY
        dailyLogs.date DESC,
        weighings.time DESC,
        weighings.id DESC
      LIMIT 1
    `,
    birdId,
  );
}

export async function getWeighingHistory(
  db: SQLiteDatabase,
  birdId: number,
): Promise<WeighingWithDate[]> {
  return db.getAllAsync<WeighingWithDate>(
    `
      SELECT
        weighings.*,
        dailyLogs.date AS date
      FROM weighings
      INNER JOIN dailyLogs
        ON weighings.dailyLogId = dailyLogs.id
      WHERE dailyLogs.birdId = ?
      ORDER BY
        dailyLogs.date DESC,
        weighings.time DESC,
        weighings.id DESC
    `,
    birdId,
  );
}
