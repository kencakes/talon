import type { SQLiteDatabase } from "expo-sqlite";

import { schemaV1 } from "./schema";
import { seedV1 } from "./seed";

export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<{
      user_version: number;
    }>("PRAGMA user_version");

    if (!row || row.user_version > 1) {
      throw new Error("Unsupported Talon database version.");
    }

    if (row.user_version === 0) {
      await db.execAsync(schemaV1);
      await seedV1(db);
      await db.execAsync("PRAGMA user_version = 1");
    }
  });
}
