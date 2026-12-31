import type { SQLiteDatabase } from "expo-sqlite";

import type { Feeding, CreateFeeding, UpdateFeeding, FoodUnit } from "../types";

import { getOrCreateDailyLog } from "./dailyLogService";

export type FeedingWithDetails = Feeding & {
  foodName: string | null;
  quarryName: string | null;
};

export interface FeedingSummary {
  providedGrams: number;
  caughtGrams: number;
  totalGrams: number;

  totalPieces: number;
  unweighedPieces: number;

  totalFeedings: number;
}

// Validate feeding information

function validateFeeding(data: CreateFeeding): void {
  if (!Number.isFinite(data.amount) || data.amount <= 0) {
    throw new Error("Please enter a valid food amount.");
  }

  if (
    data.weightInGrams !== null &&
    (!Number.isFinite(data.weightInGrams) || data.weightInGrams <= 0)
  ) {
    throw new Error("Please enter a valid measured weight.");
  }

  if (
    data.source === "provided" &&
    (data.foodTypeId === null || data.catchId !== null)
  ) {
    throw new Error("Please select a food type.");
  }

  if (
    data.source === "caught" &&
    (data.catchId === null || data.foodTypeId !== null)
  ) {
    throw new Error("Please select a recorded catch.");
  }

  if (data.time !== null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.time)) {
    throw new Error("Please enter a valid feeding time.");
  }
}

// Get a single feeding

export async function getFeedingById(
  db: SQLiteDatabase,
  id: number,
): Promise<Feeding | null> {
  return db.getFirstAsync<Feeding>(
    `
      SELECT *
      FROM feedings
      WHERE id = ?
    `,
    id,
  );
}

// Get all feedings for a specific date

export async function getFeedingsForDate(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
): Promise<FeedingWithDetails[]> {
  return db.getAllAsync<FeedingWithDetails>(
    `
      SELECT
        f.*,
        ft.name AS foodName,
        qs.name AS quarryName

      FROM feedings f

      INNER JOIN dailyLogs d
        ON f.dailyLogId = d.id

      LEFT JOIN foodTypes ft
        ON f.foodTypeId = ft.id

      LEFT JOIN catches c
        ON f.catchId = c.id

      LEFT JOIN quarrySpecies qs
        ON c.quarrySpeciesId = qs.id

      WHERE d.birdId = ?
      AND d.date = ?

      ORDER BY
        f.time DESC,
        f.id DESC
    `,
    birdId,
    date,
  );
}

// Create a feeding record

export async function createFeeding(
  db: SQLiteDatabase,
  data: CreateFeeding,
): Promise<number> {
  validateFeeding(data);

  const weightInGrams =
    data.unit === "grams" ? data.amount : data.weightInGrams;

  const result = await db.runAsync(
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
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    data.dailyLogId,
    data.foodTypeId,
    data.catchId,
    data.source,
    data.amount,
    data.unit,
    weightInGrams,
    data.time,
    data.notes?.trim() || null,
  );

  return result.lastInsertRowId;
}

// Save provided food

export async function saveProvidedFeeding(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
  foodTypeId: number,
  amount: number,
  unit: FoodUnit,
  time: string | null,
  weightInGrams: number | null = null,
  notes: string | null = null,
): Promise<number> {
  let feedingId = 0;

  await db.withTransactionAsync(async () => {
    const dailyLog = await getOrCreateDailyLog(db, birdId, date);

    feedingId = await createFeeding(db, {
      dailyLogId: dailyLog.id,
      foodTypeId,
      catchId: null,
      source: "provided",
      amount,
      unit,
      weightInGrams,
      time,
      notes,
    });
  });

  return feedingId;
}

// Save food consumed from a catch

export async function saveCaughtFeeding(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
  catchId: number,
  amountInGrams: number,
  time: string | null = null,
  notes: string | null = null,
): Promise<number> {
  let feedingId = 0;

  await db.withTransactionAsync(async () => {
    const dailyLog = await getOrCreateDailyLog(db, birdId, date);

    const participation = await db.getFirstAsync<{ id: number }>(
      `
          SELECT c.id
          FROM catches c

          INNER JOIN catchParticipants cp
            ON cp.catchId = c.id

          INNER JOIN huntingRecords h
            ON cp.huntingRecordId = h.id

          WHERE c.id = ?
          AND h.dailyLogId = ?

          LIMIT 1
        `,
      catchId,
      dailyLog.id,
    );

    if (!participation) {
      throw new Error("This catch does not belong to this daily log.");
    }

    feedingId = await createFeeding(db, {
      dailyLogId: dailyLog.id,
      foodTypeId: null,
      catchId,
      source: "caught",
      amount: amountInGrams,
      unit: "grams",
      weightInGrams: amountInGrams,
      time,
      notes,
    });
  });

  return feedingId;
}

// Update an existing feeding

export async function updateFeeding(
  db: SQLiteDatabase,
  id: number,
  updates: Pick<
    UpdateFeeding,
    "foodTypeId" | "amount" | "unit" | "weightInGrams" | "time" | "notes"
  >,
): Promise<void> {
  const existing = await getFeedingById(db, id);

  if (!existing) {
    throw new Error("Feeding record not found.");
  }

  const feeding = {
    ...existing,
    ...updates,
  };

  validateFeeding(feeding);

  const weightInGrams =
    feeding.unit === "grams" ? feeding.amount : feeding.weightInGrams;

  await db.runAsync(
    `
      UPDATE feedings
      SET
        foodTypeId = ?,
        amount = ?,
        unit = ?,
        weightInGrams = ?,
        time = ?,
        notes = ?,
        updatedAt = ?
      WHERE id = ?
    `,
    feeding.foodTypeId,
    feeding.amount,
    feeding.unit,
    weightInGrams,
    feeding.time,
    feeding.notes?.trim() || null,
    new Date().toISOString(),
    id,
  );
}

// Delete an individual feeding

export async function deleteFeeding(
  db: SQLiteDatabase,
  id: number,
): Promise<void> {
  await db.runAsync(
    `
      DELETE FROM feedings
      WHERE id = ?
    `,
    id,
  );
}

// Calculate daily food consumption

export function calculateFeedingSummary(
  feedings: FeedingWithDetails[],
): FeedingSummary {
  let providedGrams = 0;
  let caughtGrams = 0;

  let totalPieces = 0;
  let unweighedPieces = 0;

  for (const feeding of feedings) {
    const grams =
      feeding.unit === "grams" ? feeding.amount : feeding.weightInGrams;

    if (feeding.unit === "pieces") {
      totalPieces += feeding.amount;

      if (grams === null) {
        unweighedPieces += feeding.amount;
      }
    }

    if (grams !== null) {
      if (feeding.source === "provided") {
        providedGrams += grams;
      } else {
        caughtGrams += grams;
      }
    }
  }

  return {
    providedGrams: Number(providedGrams.toFixed(1)),

    caughtGrams: Number(caughtGrams.toFixed(1)),

    totalGrams: Number((providedGrams + caughtGrams).toFixed(1)),

    totalPieces,
    unweighedPieces,

    totalFeedings: feedings.length,
  };
}
