import type { SQLiteDatabase } from "expo-sqlite";

import type { CatchRecord } from "../types";

import { getOrCreateDailyLog } from "./dailyLogService";

import { getOrCreateHuntingRecord } from "./huntingService";

export interface CatchWithDetails extends CatchRecord {
  quarryName: string;
  participantNames: string;
  participantCount: number;
  consumedGrams: number;
}

export interface CreateCatchInput {
  birdIds: number[];
  date: string;
  quarrySpeciesId: number;
  quantity: number;
  notes: string | null;
}

// Get a bird's catches for a specific date

export async function getCatchesForDate(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
): Promise<CatchWithDetails[]> {
  return db.getAllAsync<CatchWithDetails>(
    `
      SELECT
        c.*,

        q.name AS quarryName,

        (
          SELECT GROUP_CONCAT(b2.name, ', ')

          FROM catchParticipants cp2

          INNER JOIN huntingRecords h2
            ON cp2.huntingRecordId = h2.id

          INNER JOIN dailyLogs d2
            ON h2.dailyLogId = d2.id

          INNER JOIN birds b2
            ON d2.birdId = b2.id

          WHERE cp2.catchId = c.id
        ) AS participantNames,

        (
          SELECT COUNT(*)
          FROM catchParticipants cp3
          WHERE cp3.catchId = c.id
        ) AS participantCount,

        (
          SELECT COALESCE(
            SUM(f.weightInGrams),
            0
          )
          FROM feedings f

          WHERE f.catchId = c.id
          AND f.dailyLogId = d.id
        ) AS consumedGrams

      FROM catches c

      INNER JOIN quarrySpecies q
        ON c.quarrySpeciesId = q.id

      INNER JOIN catchParticipants cp
        ON cp.catchId = c.id

      INNER JOIN huntingRecords h
        ON cp.huntingRecordId = h.id

      INNER JOIN dailyLogs d
        ON h.dailyLogId = d.id

      WHERE d.birdId = ?
      AND d.date = ?

      ORDER BY c.id DESC
    `,
    birdId,
    date,
  );
}

// Get a single catch

export async function getCatchById(
  db: SQLiteDatabase,
  catchId: number,
): Promise<CatchRecord | null> {
  return db.getFirstAsync<CatchRecord>(
    `
      SELECT *
      FROM catches
      WHERE id = ?
    `,
    catchId,
  );
}

// Get all participating birds

export async function getCatchParticipants(
  db: SQLiteDatabase,
  catchId: number,
): Promise<number[]> {
  const rows = await db.getAllAsync<{
    birdId: number;
  }>(
    `
      SELECT d.birdId

      FROM catchParticipants cp

      INNER JOIN huntingRecords h
        ON cp.huntingRecordId = h.id

      INNER JOIN dailyLogs d
        ON h.dailyLogId = d.id

      WHERE cp.catchId = ?
    `,
    catchId,
  );

  return rows.map((row) => row.birdId);
}

// Create an individual or shared catch

export async function createCatch(
  db: SQLiteDatabase,
  data: CreateCatchInput,
): Promise<number> {
  const birdIds = [...new Set(data.birdIds)];

  if (birdIds.length === 0) {
    throw new Error("Please select at least one bird.");
  }

  if (!Number.isInteger(data.quantity) || data.quantity < 1) {
    throw new Error("Please enter a valid quantity.");
  }

  let catchId = 0;

  await db.withTransactionAsync(async () => {
    const result = await db.runAsync(
      `
        INSERT INTO catches (
          quarrySpeciesId,
          quantity,
          notes
        )
        VALUES (?, ?, ?)
      `,
      data.quarrySpeciesId,
      data.quantity,
      data.notes?.trim() || null,
    );

    catchId = result.lastInsertRowId;

    for (const birdId of birdIds) {
      const dailyLog = await getOrCreateDailyLog(db, birdId, data.date);

      await db.runAsync(
        `
          UPDATE dailyLogs
          SET
            hunted = 1,
            updatedAt = ?
          WHERE id = ?
        `,
        new Date().toISOString(),
        dailyLog.id,
      );

      const huntingRecord = await getOrCreateHuntingRecord(db, dailyLog.id);

      await db.runAsync(
        `
          INSERT INTO catchParticipants (
            catchId,
            huntingRecordId
          )
          VALUES (?, ?)
        `,
        catchId,
        huntingRecord.id,
      );
    }
  });

  return catchId;
}

// Update a catch

export async function updateCatch(
  db: SQLiteDatabase,
  catchId: number,
  quarrySpeciesId: number,
  quantity: number,
  notes: string | null,
): Promise<void> {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error("Please enter a valid quantity.");
  }

  const existing = await getCatchById(db, catchId);

  if (!existing) {
    throw new Error("Catch record not found.");
  }

  await db.runAsync(
    `
      UPDATE catches
      SET
        quarrySpeciesId = ?,
        quantity = ?,
        notes = ?,
        updatedAt = ?
      WHERE id = ?
    `,
    quarrySpeciesId,
    quantity,
    notes?.trim() || null,
    new Date().toISOString(),
    catchId,
  );
}

// Delete an entire catch

export async function deleteCatch(
  db: SQLiteDatabase,
  catchId: number,
): Promise<void> {
  await db.withTransactionAsync(async () => {
    const feedingRecords = await db.getFirstAsync<{
      total: number;
    }>(
      `
          SELECT COUNT(*) AS total
          FROM feedings
          WHERE catchId = ?
        `,
      catchId,
    );

    if ((feedingRecords?.total ?? 0) > 0) {
      throw new Error(
        "Remove linked feeding records before deleting this catch.",
      );
    }

    await db.runAsync(
      `
        DELETE FROM catchParticipants
        WHERE catchId = ?
      `,
      catchId,
    );

    await db.runAsync(
      `
        DELETE FROM catches
        WHERE id = ?
      `,
      catchId,
    );
  });
}

// Calculate individual kill count

export function calculateTotalKills(catches: CatchWithDetails[]): number {
  return catches.reduce((total, record) => total + record.quantity, 0);
}

// Calculate shared kill count

export function calculateSharedKills(catches: CatchWithDetails[]): number {
  return catches
    .filter((record) => record.participantCount > 1)
    .reduce((total, record) => total + record.quantity, 0);
}

// Calculate individual, unshared kills

export function calculateIndividualKills(catches: CatchWithDetails[]): number {
  return catches
    .filter((record) => record.participantCount === 1)
    .reduce((total, record) => total + record.quantity, 0);
}
