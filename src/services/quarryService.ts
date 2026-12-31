import type { SQLiteDatabase } from "expo-sqlite";

import type { QuarrySpecies, CreateQuarrySpecies } from "../types";

type QuarryRow = Omit<QuarrySpecies, "isActive"> & {
  isActive: number;
};

function mapQuarry(row: QuarryRow): QuarrySpecies {
  return {
    ...row,
    isActive: Boolean(row.isActive),
  };
}

// Get all active quarry species

export async function getQuarrySpecies(
  db: SQLiteDatabase,
): Promise<QuarrySpecies[]> {
  const rows = await db.getAllAsync<QuarryRow>(
    `
      SELECT *
      FROM quarrySpecies
      WHERE isActive = 1
      ORDER BY
        CASE name
          WHEN 'Rabbit' THEN 1
          WHEN 'Hare' THEN 2
          WHEN 'Pheasant' THEN 3
          WHEN 'Pigeon' THEN 4
          ELSE 5
        END,
        name ASC
    `,
  );

  return rows.map(mapQuarry);
}

// Get a single quarry species

export async function getQuarryById(
  db: SQLiteDatabase,
  id: number,
): Promise<QuarrySpecies | null> {
  const row = await db.getFirstAsync<QuarryRow>(
    `
        SELECT *
        FROM quarrySpecies
        WHERE id = ?
      `,
    id,
  );

  return row ? mapQuarry(row) : null;
}

// Add a custom quarry species

export async function createQuarrySpecies(
  db: SQLiteDatabase,
  data: CreateQuarrySpecies,
): Promise<number> {
  const name = data.name.trim();

  if (!name) {
    throw new Error("Please enter a species name.");
  }

  const existing = await db.getFirstAsync<QuarryRow>(
    `
        SELECT *
        FROM quarrySpecies
        WHERE name = ? COLLATE NOCASE
      `,
    name,
  );

  if (existing) {
    if (!existing.isActive) {
      await db.runAsync(
        `
          UPDATE quarrySpecies
          SET
            isActive = 1,
            updatedAt = ?
          WHERE id = ?
        `,
        new Date().toISOString(),
        existing.id,
      );

      return existing.id;
    }

    throw new Error("This species already exists.");
  }

  const result = await db.runAsync(
    `
      INSERT INTO quarrySpecies (
        name,
        isActive
      )
      VALUES (?, ?)
    `,
    name,
    Number(data.isActive),
  );

  return result.lastInsertRowId;
}

// Update an existing quarry species

export async function updateQuarrySpecies(
  db: SQLiteDatabase,
  id: number,
  name: string,
): Promise<void> {
  if (!name.trim()) {
    throw new Error("Please enter a species name.");
  }

  await db.runAsync(
    `
      UPDATE quarrySpecies
      SET
        name = ?,
        updatedAt = ?
      WHERE id = ?
    `,
    name.trim(),
    new Date().toISOString(),
    id,
  );
}

// Archive a quarry species

export async function archiveQuarrySpecies(
  db: SQLiteDatabase,
  id: number,
): Promise<void> {
  await db.runAsync(
    `
      UPDATE quarrySpecies
      SET
        isActive = 0,
        updatedAt = ?
      WHERE id = ?
    `,
    new Date().toISOString(),
    id,
  );
}
