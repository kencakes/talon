import type { SQLiteDatabase } from "expo-sqlite";

import type {
  DewormingRecord,
  CreateDewormingRecord,
  UpdateDewormingRecord,
} from "../types";

// Get all deworming records for a bird

export async function getDewormingRecords(
  db: SQLiteDatabase,
  birdId: number,
): Promise<DewormingRecord[]> {
  return db.getAllAsync<DewormingRecord>(
    `
      SELECT *
      FROM dewormingRecords
      WHERE birdId = ?
      ORDER BY date DESC, id DESC
    `,
    birdId,
  );
}

// Get the most recent treatment

export async function getLatestDeworming(
  db: SQLiteDatabase,
  birdId: number,
): Promise<DewormingRecord | null> {
  return db.getFirstAsync<DewormingRecord>(
    `
      SELECT *
      FROM dewormingRecords
      WHERE birdId = ?
      ORDER BY date DESC, id DESC
      LIMIT 1
    `,
    birdId,
  );
}

// Get an individual treatment

export async function getDewormingById(
  db: SQLiteDatabase,
  id: number,
): Promise<DewormingRecord | null> {
  return db.getFirstAsync<DewormingRecord>(
    `
      SELECT *
      FROM dewormingRecords
      WHERE id = ?
    `,
    id,
  );
}

// Create a treatment record

export async function createDewormingRecord(
  db: SQLiteDatabase,
  data: CreateDewormingRecord,
): Promise<number> {
  if (!data.productName.trim()) {
    throw new Error("Please enter a product name.");
  }

  if (data.nextTreatmentDate && data.nextTreatmentDate <= data.date) {
    throw new Error(
      "The next treatment date must be after the treatment date.",
    );
  }

  const result = await db.runAsync(
    `
      INSERT INTO dewormingRecords (
        birdId,
        date,
        productName,
        dosage,
        nextTreatmentDate,
        notes
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `,
    data.birdId,
    data.date,
    data.productName.trim(),
    data.dosage?.trim() || null,
    data.nextTreatmentDate,
    data.notes?.trim() || null,
  );

  return result.lastInsertRowId;
}

// Update an existing treatment

export async function updateDewormingRecord(
  db: SQLiteDatabase,
  id: number,
  updates: UpdateDewormingRecord,
): Promise<void> {
  const existing = await getDewormingById(db, id);

  if (!existing) {
    throw new Error("Treatment record not found.");
  }

  const record = {
    ...existing,
    ...updates,
  };

  if (!record.productName.trim()) {
    throw new Error("Please enter a product name.");
  }

  if (record.nextTreatmentDate && record.nextTreatmentDate <= record.date) {
    throw new Error(
      "The next treatment date must be after the treatment date.",
    );
  }

  await db.runAsync(
    `
      UPDATE dewormingRecords
      SET
        date = ?,
        productName = ?,
        dosage = ?,
        nextTreatmentDate = ?,
        notes = ?,
        updatedAt = ?
      WHERE id = ?
    `,
    record.date,
    record.productName.trim(),
    record.dosage?.trim() || null,
    record.nextTreatmentDate,
    record.notes?.trim() || null,
    new Date().toISOString(),
    id,
  );
}

// Delete an individual treatment

export async function deleteDewormingRecord(
  db: SQLiteDatabase,
  id: number,
): Promise<void> {
  await db.runAsync(
    `
      DELETE FROM dewormingRecords
      WHERE id = ?
    `,
    id,
  );
}
