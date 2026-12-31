import type { SQLiteDatabase } from "expo-sqlite";

import { getOrCreateDailyLog } from "./dailyLogService";

import { getOrCreateHuntingRecord } from "./huntingService";

export type CatchParticipantInput = {
  birdId: number;
  consumedGrams: number | null;
};

export type SaveCatchInput = {
  catchId?: number;
  date: string;
  quarrySpeciesId: number;
  quantity: number;
  notes: string | null;
  participants: CatchParticipantInput[];
};

type ExistingParticipant = {
  birdId: number;
  dailyLogId: number;
  huntingRecordId: number;
  date: string;
};

export async function getCatchConsumption(
  db: SQLiteDatabase,
  catchId: number,
): Promise<CatchParticipantInput[]> {
  const rows = await db.getAllAsync<{
    birdId: number;
    consumedGrams: number | null;
  }>(
    `
      SELECT
        d.birdId,

        (
          SELECT SUM(f.weightInGrams)
          FROM feedings f
          WHERE f.catchId = cp.catchId
          AND f.dailyLogId = d.id
        ) AS consumedGrams

      FROM catchParticipants cp

      INNER JOIN huntingRecords h
        ON cp.huntingRecordId = h.id

      INNER JOIN dailyLogs d
        ON h.dailyLogId = d.id

      WHERE cp.catchId = ?

      ORDER BY d.birdId
    `,
    catchId,
  );

  return rows;
}

async function getExistingParticipants(
  db: SQLiteDatabase,
  catchId: number,
): Promise<ExistingParticipant[]> {
  return db.getAllAsync<ExistingParticipant>(
    `
      SELECT
        d.birdId,
        d.id AS dailyLogId,
        d.date,
        h.id AS huntingRecordId

      FROM catchParticipants cp

      INNER JOIN huntingRecords h
        ON cp.huntingRecordId = h.id

      INNER JOIN dailyLogs d
        ON h.dailyLogId = d.id

      WHERE cp.catchId = ?
    `,
    catchId,
  );
}

async function updateHuntingFlag(
  db: SQLiteDatabase,
  dailyLogId: number,
): Promise<void> {
  await db.runAsync(
    `
      UPDATE dailyLogs

      SET hunted = CASE
        WHEN EXISTS (
          SELECT 1

          FROM huntingRecords h

          LEFT JOIN catchParticipants cp
            ON cp.huntingRecordId = h.id

          WHERE h.dailyLogId = dailyLogs.id
          AND (
            cp.catchId IS NOT NULL
            OR COALESCE(h.attempts, 0) > 0
          )
        )
        THEN 1
        ELSE NULL
      END,

      updatedAt = ?

      WHERE id = ?
    `,
    new Date().toISOString(),
    dailyLogId,
  );
}

export async function saveCatchWithConsumption(
  db: SQLiteDatabase,
  data: SaveCatchInput,
): Promise<number> {
  if (!Number.isInteger(data.quantity) || data.quantity < 1) {
    throw new Error("Please enter a valid quantity.");
  }

  if (data.participants.length === 0) {
    throw new Error("Please select at least one bird.");
  }

  const uniqueIds = new Set(
    data.participants.map((participant) => participant.birdId),
  );

  if (uniqueIds.size !== data.participants.length) {
    throw new Error("A bird cannot be added twice.");
  }

  for (const participant of data.participants) {
    const grams = participant.consumedGrams;

    if (grams !== null && (!Number.isFinite(grams) || grams < 0)) {
      throw new Error("Please enter a valid consumed amount.");
    }
  }

  let catchId = data.catchId ?? 0;

  await db.withTransactionAsync(async () => {
    const previousParticipants =
      data.catchId !== undefined
        ? await getExistingParticipants(db, data.catchId)
        : [];

    if (data.catchId !== undefined) {
      const existing = await db.getFirstAsync<{
        id: number;
      }>(
        `
          SELECT id
          FROM catches
          WHERE id = ?
        `,
        data.catchId,
      );

      if (!existing) {
        throw new Error("Catch not found.");
      }

      if (
        previousParticipants.some(
          (participant) => participant.date !== data.date,
        )
      ) {
        throw new Error("This catch belongs to another date.");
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
        data.quarrySpeciesId,
        data.quantity,
        data.notes?.trim() || null,
        new Date().toISOString(),
        data.catchId,
      );
    } else {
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
    }

    // Remove participants that were deselected.

    for (const previous of previousParticipants) {
      const stillParticipating = data.participants.some(
        (participant) => participant.birdId === previous.birdId,
      );

      if (!stillParticipating) {
        await db.runAsync(
          `
            DELETE FROM feedings
            WHERE catchId = ?
            AND dailyLogId = ?
          `,
          catchId,
          previous.dailyLogId,
        );

        await db.runAsync(
          `
            DELETE FROM catchParticipants
            WHERE catchId = ?
            AND huntingRecordId = ?
          `,
          catchId,
          previous.huntingRecordId,
        );

        await updateHuntingFlag(db, previous.dailyLogId);
      }
    }

    // Save participating birds and consumption.

    for (const participant of data.participants) {
      const dailyLog = await getOrCreateDailyLog(
        db,
        participant.birdId,
        data.date,
      );

      const huntingRecord = await getOrCreateHuntingRecord(db, dailyLog.id);

      await db.runAsync(
        `
          INSERT INTO catchParticipants (
            catchId,
            huntingRecordId
          )
          VALUES (?, ?)

          ON CONFLICT(
            catchId,
            huntingRecordId
          )
          DO NOTHING
        `,
        catchId,
        huntingRecord.id,
      );

      await updateHuntingFlag(db, dailyLog.id);

      const existingFeedings = await db.getAllAsync<{
        id: number;
      }>(
        `
            SELECT id
            FROM feedings
            WHERE catchId = ?
            AND dailyLogId = ?
          `,
        catchId,
        dailyLog.id,
      );

      if (existingFeedings.length > 1) {
        throw new Error(
          "This catch has multiple consumption records. Review them before editing.",
        );
      }

      const grams = participant.consumedGrams;

      if (grams !== null && grams > 0) {
        if (existingFeedings.length === 1) {
          await db.runAsync(
            `
              UPDATE feedings
              SET
                amount = ?,
                weightInGrams = ?,
                unit = 'grams',
                updatedAt = ?
              WHERE id = ?
            `,
            grams,
            grams,
            new Date().toISOString(),
            existingFeedings[0].id,
          );
        } else {
          await db.runAsync(
            `
              INSERT INTO feedings (
                dailyLogId,
                foodTypeId,
                catchId,
                source,
                amount,
                unit,
                weightInGrams,
                time,
                notes
              )
              VALUES (
                ?,
                NULL,
                ?,
                'caught',
                ?,
                'grams',
                ?,
                NULL,
                NULL
              )
            `,
            dailyLog.id,
            catchId,
            grams,
            grams,
          );
        }
      } else {
        await db.runAsync(
          `
            DELETE FROM feedings
            WHERE catchId = ?
            AND dailyLogId = ?
          `,
          catchId,
          dailyLog.id,
        );
      }
    }
  });

  return catchId;
}

export async function deleteCatchWithConsumption(
  db: SQLiteDatabase,
  catchId: number,
): Promise<void> {
  await db.withTransactionAsync(async () => {
    const participants = await getExistingParticipants(db, catchId);

    await db.runAsync(
      `
        DELETE FROM feedings
        WHERE catchId = ?
      `,
      catchId,
    );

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

    for (const participant of participants) {
      await updateHuntingFlag(db, participant.dailyLogId);
    }
  });
}
