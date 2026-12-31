import type { SQLiteDatabase } from "expo-sqlite";

import type {
  Bird,
  CreateBird,
  UpdateBird,
  FlyingWeight,
  CreateFlyingWeight,
} from "../types";

type BirdRow = Omit<Bird, "isActive"> & {
  isActive: number;
};

function mapBird(row: BirdRow): Bird {
  return {
    ...row,
    isActive: Boolean(row.isActive),
  };
}

// Get all active birds

export async function getBirds(db: SQLiteDatabase): Promise<Bird[]> {
  const rows = await db.getAllAsync<BirdRow>(
    `
      SELECT *
      FROM birds
      WHERE isActive = 1
      ORDER BY name ASC
    `,
  );

  return rows.map(mapBird);
}

// Get a single bird

export async function getBirdById(
  db: SQLiteDatabase,
  id: number,
): Promise<Bird | null> {
  const row = await db.getFirstAsync<BirdRow>(
    `
      SELECT *
      FROM birds
      WHERE id = ?
    `,
    id,
  );

  return row ? mapBird(row) : null;
}

// Create a bird

export async function createBird(
  db: SQLiteDatabase,
  bird: CreateBird,
): Promise<number> {
  const result = await db.runAsync(
    `
      INSERT INTO birds (
        name,
        species,
        scientificName,
        sex,
        hatchDate,
        ringNumber,
        microchipNumber,
        photoUri,
        notes,
        isActive
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    bird.name,
    bird.species,
    bird.scientificName,
    bird.sex,
    bird.hatchDate,
    bird.ringNumber,
    bird.microchipNumber,
    bird.photoUri,
    bird.notes,
    Number(bird.isActive),
  );

  return result.lastInsertRowId;
}

// Update a bird

export async function updateBird(
  db: SQLiteDatabase,
  id: number,
  updates: UpdateBird,
): Promise<void> {
  const existingBird = await getBirdById(db, id);

  if (!existingBird) {
    throw new Error("Bird not found");
  }

  const bird = {
    ...existingBird,
    ...updates,
  };

  await db.runAsync(
    `
      UPDATE birds
      SET
        name = ?,
        species = ?,
        scientificName = ?,
        sex = ?,
        hatchDate = ?,
        ringNumber = ?,
        microchipNumber = ?,
        photoUri = ?,
        notes = ?,
        isActive = ?,
        updatedAt = ?
      WHERE id = ?
    `,
    bird.name,
    bird.species,
    bird.scientificName,
    bird.sex,
    bird.hatchDate,
    bird.ringNumber,
    bird.microchipNumber,
    bird.photoUri,
    bird.notes,
    Number(bird.isActive),
    new Date().toISOString(),
    id,
  );
}

// Archive a bird while preserving its historical records

export async function archiveBird(
  db: SQLiteDatabase,
  id: number,
): Promise<void> {
  await db.runAsync(
    `
      UPDATE birds
      SET isActive = 0, updatedAt = ?
      WHERE id = ?
    `,
    new Date().toISOString(),
    id,
  );
}

// Get current flying weight

export async function getCurrentFlyingWeight(
  db: SQLiteDatabase,
  birdId: number,
): Promise<FlyingWeight | null> {
  return db.getFirstAsync<FlyingWeight>(
    `
      SELECT *
      FROM flyingWeights
      WHERE birdId = ?
      AND endDate IS NULL
      ORDER BY startDate DESC
      LIMIT 1
    `,
    birdId,
  );
}

// Get flying weight history

export async function getFlyingWeightHistory(
  db: SQLiteDatabase,
  birdId: number,
): Promise<FlyingWeight[]> {
  return db.getAllAsync<FlyingWeight>(
    `
      SELECT *
      FROM flyingWeights
      WHERE birdId = ?
      ORDER BY startDate DESC, id DESC
    `,
    birdId,
  );
}

// Add a new current flying weight

export async function addFlyingWeight(
  db: SQLiteDatabase,
  data: CreateFlyingWeight,
): Promise<void> {
  if (!Number.isFinite(data.weight) || data.weight <= 0) {
    throw new Error("Please enter a valid flying weight.");
  }

  if (data.endDate !== null) {
    throw new Error("A new current weight cannot have an end date.");
  }

  await db.withTransactionAsync(async () => {
    const current = await getCurrentFlyingWeight(db, data.birdId);

    if (current && data.startDate < current.startDate) {
      throw new Error("The new start date cannot precede the current record.");
    }

    await db.runAsync(
      `
        UPDATE flyingWeights
        SET endDate = ?, updatedAt = ?
        WHERE birdId = ?
        AND endDate IS NULL
      `,
      data.startDate,
      new Date().toISOString(),
      data.birdId,
    );

    await db.runAsync(
      `
        INSERT INTO flyingWeights (
          birdId,
          weight,
          startDate,
          endDate,
          notes
        )
        VALUES (?, ?, ?, ?, ?)
      `,
      data.birdId,
      data.weight,
      data.startDate,
      null,
      data.notes,
    );
  });
}
