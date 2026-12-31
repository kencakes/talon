import type { SQLiteDatabase } from "expo-sqlite";

import type { DailyLog, UpdateDailyLog } from "../types";

type DailyLogRow = Omit<DailyLog, "hunted"> & {
  hunted: number | null;
};

function mapDailyLog(row: DailyLogRow): DailyLog {
  return {
    ...row,
    hunted: row.hunted === null ? null : Boolean(row.hunted),
  };
}

// Get a daily log by bird and date

export async function getDailyLogByDate(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
): Promise<DailyLog | null> {
  const row = await db.getFirstAsync<DailyLogRow>(
    `
      SELECT *
      FROM dailyLogs
      WHERE birdId = ?
      AND date = ?
      LIMIT 1
    `,
    birdId,
    date,
  );

  return row ? mapDailyLog(row) : null;
}

// Get a daily log by ID

export async function getDailyLogById(
  db: SQLiteDatabase,
  id: number,
): Promise<DailyLog | null> {
  const row = await db.getFirstAsync<DailyLogRow>(
    `
      SELECT *
      FROM dailyLogs
      WHERE id = ?
    `,
    id,
  );

  return row ? mapDailyLog(row) : null;
}

// Create a daily log if one does not exist

export async function getOrCreateDailyLog(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
): Promise<DailyLog> {
  await db.runAsync(
    `
      INSERT INTO dailyLogs (
        birdId,
        date,
        behaviour,
        responsiveness,
        comments,
        hunted
      )
      VALUES (?, ?, NULL, NULL, NULL, NULL)
      ON CONFLICT(birdId, date) DO NOTHING
    `,
    birdId,
    date,
  );

  const log = await getDailyLogByDate(db, birdId, date);

  if (!log) {
    throw new Error("Unable to create daily log.");
  }

  return log;
}

// Update an existing daily log

export async function updateDailyLog(
  db: SQLiteDatabase,
  id: number,
  updates: UpdateDailyLog,
): Promise<void> {
  const existing = await getDailyLogById(db, id);

  if (!existing) {
    throw new Error("Daily log not found.");
  }

  const log = {
    ...existing,
    ...updates,
  };

  const hunted = log.hunted === null ? null : Number(log.hunted);

  await db.runAsync(
    `
      UPDATE dailyLogs
      SET
        behaviour = ?,
        responsiveness = ?,
        comments = ?,
        hunted = ?,
        updatedAt = ?
      WHERE id = ?
    `,
    log.behaviour,
    log.responsiveness,
    log.comments?.trim() || null,
    hunted,
    new Date().toISOString(),
    id,
  );
}

// Get all daily logs for a bird

export async function getDailyLogsForBird(
  db: SQLiteDatabase,
  birdId: number,
): Promise<DailyLog[]> {
  const rows = await db.getAllAsync<DailyLogRow>(
    `
      SELECT *
      FROM dailyLogs
      WHERE birdId = ?
      ORDER BY date DESC
    `,
    birdId,
  );

  return rows.map(mapDailyLog);
}

// Get daily logs within a date range

export async function getDailyLogsForRange(
  db: SQLiteDatabase,
  birdId: number,
  startDate: string,
  endDate: string,
): Promise<DailyLog[]> {
  const rows = await db.getAllAsync<DailyLogRow>(
    `
      SELECT *
      FROM dailyLogs
      WHERE birdId = ?
      AND date BETWEEN ? AND ?
      ORDER BY date ASC
    `,
    birdId,
    startDate,
    endDate,
  );

  return rows.map(mapDailyLog);
}
