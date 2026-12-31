import type { SQLiteDatabase } from "expo-sqlite";

import { migrate } from "./migrations";

export const databaseName = "talon.db";

export async function initializeDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync("PRAGMA foreign_keys = ON;");

  await migrate(db);

  if (__DEV__) {
    const birds = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM birds ORDER BY id",
    );

    console.log(
      "Talon database ready:",
      birds.map((bird) => bird.name).join(", "),
    );
  }
}
