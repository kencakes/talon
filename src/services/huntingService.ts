import type { SQLiteDatabase } from "expo-sqlite";

import type { HuntingRecord } from "../types";

import { getOrCreateDailyLog } from "./dailyLogService";

// Get hunting record by daily log

export async function getHuntingRecord(
  db: SQLiteDatabase,
  dailyLogId: number,
): Promise<HuntingRecord | null> {
  return db.getFirstAsync<HuntingRecord>(
    `
      SELECT *
      FROM huntingRecords
      WHERE dailyLogId = ?
      LIMIT 1
    `,
    dailyLogId,
  );
}

// Get hunting record by bird and date

export async function getHuntingForDate(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
): Promise<HuntingRecord | null> {
  return db.getFirstAsync<HuntingRecord>(
    `
      SELECT h.*
      FROM huntingRecords h

      INNER JOIN dailyLogs d
        ON h.dailyLogId = d.id

      WHERE d.birdId = ?
      AND d.date = ?

      LIMIT 1
    `,
    birdId,
    date,
  );
}

// Create hunting record if needed

export async function getOrCreateHuntingRecord(
  db: SQLiteDatabase,
  dailyLogId: number,
): Promise<HuntingRecord> {
  await db.runAsync(
    `
      INSERT INTO huntingRecords (
        dailyLogId,
        attempts,
        notes
      )
      VALUES (?, NULL, NULL)

      ON CONFLICT(dailyLogId)
      DO NOTHING
    `,
    dailyLogId,
  );

  const record = await getHuntingRecord(db, dailyLogId);

  if (!record) {
    throw new Error("Unable to create hunting record.");
  }

  return record;
}

// Save hunting information

export async function saveHuntingForDate(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
  hunted: boolean,
  attempts: number | null,
  notes: string | null,
): Promise<void> {
  if (
    hunted &&
    attempts !== null &&
    (!Number.isInteger(attempts) || attempts < 0)
  ) {
    throw new Error("Please enter a valid number of attempts.");
  }

  await db.withTransactionAsync(async () => {
    const dailyLog = await getOrCreateDailyLog(db, birdId, date);

    const existing = await getHuntingRecord(db, dailyLog.id);

    // Prevent accidentally removing hunting
    // activity that already contains catches.

    if (!hunted && existing) {
      const catches = await db.getFirstAsync<{
        total: number;
      }>(
        `
            SELECT COUNT(*) AS total
            FROM catchParticipants
            WHERE huntingRecordId = ?
          `,
        existing.id,
      );

      if ((catches?.total ?? 0) > 0) {
        throw new Error(
          "Remove the recorded catches before marking this as a non-hunting day.",
        );
      }
    }

    await db.runAsync(
      `
        UPDATE dailyLogs
        SET
          hunted = ?,
          updatedAt = ?
        WHERE id = ?
      `,
      Number(hunted),
      new Date().toISOString(),
      dailyLog.id,
    );

    if (hunted) {
      const record = await getOrCreateHuntingRecord(db, dailyLog.id);

      await db.runAsync(
        `
          UPDATE huntingRecords
          SET
            attempts = ?,
            notes = ?,
            updatedAt = ?
          WHERE id = ?
        `,
        attempts,
        notes?.trim() || null,
        new Date().toISOString(),
        record.id,
      );
    } else if (existing) {
      await db.runAsync(
        `
          DELETE FROM huntingRecords
          WHERE id = ?
        `,
        existing.id,
      );
    }
  });
}
