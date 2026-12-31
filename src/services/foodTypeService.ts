import type { SQLiteDatabase } from "expo-sqlite";

import type { FoodType, CreateFoodType } from "../types";

type FoodTypeRow = Omit<FoodType, "isActive"> & {
  isActive: number;
};

function mapFoodType(row: FoodTypeRow): FoodType {
  return {
    ...row,
    isActive: Boolean(row.isActive),
  };
}

// Get all active food types

export async function getFoodTypes(db: SQLiteDatabase): Promise<FoodType[]> {
  const rows = await db.getAllAsync<FoodTypeRow>(
    `
      SELECT *
      FROM foodTypes
      WHERE isActive = 1
      ORDER BY
        CASE name
          WHEN 'Quail' THEN 1
          WHEN 'Pigeon' THEN 2
          WHEN 'Day-old chick' THEN 3
          ELSE 4
        END,
        name ASC
    `,
  );

  return rows.map(mapFoodType);
}

// Get a single food type

export async function getFoodTypeById(
  db: SQLiteDatabase,
  id: number,
): Promise<FoodType | null> {
  const row = await db.getFirstAsync<FoodTypeRow>(
    `
        SELECT *
        FROM foodTypes
        WHERE id = ?
      `,
    id,
  );

  return row ? mapFoodType(row) : null;
}

// Create a custom food type

export async function createFoodType(
  db: SQLiteDatabase,
  data: CreateFoodType,
): Promise<number> {
  const name = data.name.trim();

  if (!name) {
    throw new Error("Please enter a food name.");
  }

  const existing = await db.getFirstAsync<FoodTypeRow>(
    `
        SELECT *
        FROM foodTypes
        WHERE name = ? COLLATE NOCASE
      `,
    name,
  );

  if (existing) {
    if (!existing.isActive) {
      await db.runAsync(
        `
          UPDATE foodTypes
          SET
            isActive = 1,
            defaultUnit = ?,
            updatedAt = ?
          WHERE id = ?
        `,
        data.defaultUnit,
        new Date().toISOString(),
        existing.id,
      );

      return existing.id;
    }

    throw new Error("This food type already exists.");
  }

  const result = await db.runAsync(
    `
      INSERT INTO foodTypes (
        name,
        defaultUnit,
        isActive
      )
      VALUES (?, ?, ?)
    `,
    name,
    data.defaultUnit,
    Number(data.isActive),
  );

  return result.lastInsertRowId;
}

// Update a food type

export async function updateFoodType(
  db: SQLiteDatabase,
  id: number,
  updates: Partial<CreateFoodType>,
): Promise<void> {
  const existing = await getFoodTypeById(db, id);

  if (!existing) {
    throw new Error("Food type not found.");
  }

  const food = {
    ...existing,
    ...updates,
  };

  if (!food.name.trim()) {
    throw new Error("Please enter a food name.");
  }

  await db.runAsync(
    `
      UPDATE foodTypes
      SET
        name = ?,
        defaultUnit = ?,
        isActive = ?,
        updatedAt = ?
      WHERE id = ?
    `,
    food.name.trim(),
    food.defaultUnit,
    Number(food.isActive),
    new Date().toISOString(),
    id,
  );
}

// Archive a food type

export async function archiveFoodType(
  db: SQLiteDatabase,
  id: number,
): Promise<void> {
  await db.runAsync(
    `
      UPDATE foodTypes
      SET
        isActive = 0,
        updatedAt = ?
      WHERE id = ?
    `,
    new Date().toISOString(),
    id,
  );
}
