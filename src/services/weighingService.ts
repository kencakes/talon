import type { SQLiteDatabase } from "expo-sqlite";

import type { Weighing, CreateWeighing } from "../types";

import { getOrCreateDailyLog } from "./dailyLogService";

export type WeighingWithDate = Weighing & {
  date: string;
};

// Validate weighing information

function validateWeighing(weight: number, time: string): void {
  if (!Number.isFinite(weight) || weight <= 0) {
    throw new Error("Please enter a valid weight in grams.");
  }

  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

  if (!timePattern.test(time)) {
    throw new Error("Please enter a valid weighing time.");
  }
}

// Get the latest weighing for a bird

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

// Get all weighing records for a bird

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

// Get all weighings for a specific daily log

export async function getWeighingsForLog(
  db: SQLiteDatabase,
  dailyLogId: number,
): Promise<Weighing[]> {
  return db.getAllAsync<Weighing>(
    `
      SELECT *
      FROM weighings
      WHERE dailyLogId = ?
      ORDER BY time DESC, id DESC
    `,
    dailyLogId,
  );
}

// Get all weighings for a specific date

export async function getWeighingsForDate(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
): Promise<Weighing[]> {
  return db.getAllAsync<Weighing>(
    `
      SELECT w.*
      FROM weighings w
      INNER JOIN dailyLogs d
        ON w.dailyLogId = d.id
      WHERE d.birdId = ?
      AND d.date = ?
      ORDER BY w.time DESC, w.id DESC
    `,
    birdId,
    date,
  );
}

// Get the latest weighing for a specific date

export async function getLatestWeighingForDate(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
): Promise<Weighing | null> {
  return db.getFirstAsync<Weighing>(
    `
      SELECT w.*
      FROM weighings w
      INNER JOIN dailyLogs d
        ON w.dailyLogId = d.id
      WHERE d.birdId = ?
      AND d.date = ?
      ORDER BY w.time DESC, w.id DESC
      LIMIT 1
    `,
    birdId,
    date,
  );
}

// Get an individual weighing

export async function getWeighingById(
  db: SQLiteDatabase,
  id: number,
): Promise<Weighing | null> {
  return db.getFirstAsync<Weighing>(
    `
      SELECT *
      FROM weighings
      WHERE id = ?
    `,
    id,
  );
}

// Create a weighing

export async function createWeighing(
  db: SQLiteDatabase,
  data: CreateWeighing,
): Promise<number> {
  validateWeighing(data.weight, data.time);

  const result = await db.runAsync(
    `
      INSERT INTO weighings (
        dailyLogId,
        time,
        weight,
        notes
      )
      VALUES (?, ?, ?, ?)
    `,
    data.dailyLogId,
    data.time,
    data.weight,
    data.notes?.trim() || null,
  );

  return result.lastInsertRowId;
}

// Save a weighing directly using a bird and date

export async function saveWeighingForDate(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
  time: string,
  weight: number,
  notes: string | null = null,
): Promise<number> {
  validateWeighing(weight, time);

  let weighingId = 0;

  await db.withTransactionAsync(async () => {
    const dailyLog = await getOrCreateDailyLog(db, birdId, date);

    weighingId = await createWeighing(db, {
      dailyLogId: dailyLog.id,
      time,
      weight,
      notes,
    });
  });

  return weighingId;
}

// Edit an existing weighing

export async function updateWeighing(
  db: SQLiteDatabase,
  id: number,
  updates: Partial<Pick<Weighing, "time" | "weight" | "notes">>,
): Promise<void> {
  const existing = await getWeighingById(db, id);

  if (!existing) {
    throw new Error("Weighing not found.");
  }

  const weighing = {
    ...existing,
    ...updates,
  };

  validateWeighing(weighing.weight, weighing.time);

  await db.runAsync(
    `
      UPDATE weighings
      SET
        time = ?,
        weight = ?,
        notes = ?,
        updatedAt = ?
      WHERE id = ?
    `,
    weighing.time,
    weighing.weight,
    weighing.notes?.trim() || null,
    new Date().toISOString(),
    id,
  );
}

// Delete an individual weighing

export async function deleteWeighing(
  db: SQLiteDatabase,
  id: number,
): Promise<void> {
  await db.runAsync(
    `
      DELETE FROM weighings
      WHERE id = ?
    `,
    id,
  );
}
