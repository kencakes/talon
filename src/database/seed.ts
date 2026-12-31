import type { SQLiteDatabase } from "expo-sqlite";

import { defaultBirds } from "../constants/defaultBirds";
import { defaultFoodTypes } from "../constants/defaultFoodTypes";
import { defaultQuarry } from "../constants/defaultQuarry";

export async function seedV1(db: SQLiteDatabase): Promise<void> {
  // Default birds

  for (const bird of defaultBirds) {
    await db.runAsync(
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
  }

  // Default food types

  for (const food of defaultFoodTypes) {
    await db.runAsync(
      `
        INSERT INTO foodTypes (
          name,
          defaultUnit,
          isActive
        )
        VALUES (?, ?, ?)
      `,
      food.name,
      food.defaultUnit,
      Number(food.isActive),
    );
  }

  // Default quarry species

  for (const quarry of defaultQuarry) {
    await db.runAsync(
      `
        INSERT INTO quarrySpecies (
          name,
          isActive
        )
        VALUES (?, ?)
      `,
      quarry.name,
      Number(quarry.isActive),
    );
  }
}
