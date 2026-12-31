import type { SQLiteDatabase } from 'expo-sqlite';
import { schemaV1 } from './schema';
import { seedV1 } from './seed';

export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<{ user_version: number }>(
      'PRAGMA user_version'
    );
    if (!row || row.user_version > 4) {
      throw new Error('Unsupported Talon database version.');
    }

    if (row.user_version === 0) {
      await db.execAsync(schemaV1);
      await seedV1(db);
      await db.execAsync('PRAGMA user_version = 1');
    }

    if (row.user_version < 2) {
      for (const name of ['Crow', 'Magpie', 'Duck']) {
        await db.runAsync(
          `INSERT INTO quarrySpecies (name, isActive)
           VALUES (?, 1) ON CONFLICT(name) DO NOTHING`,
          name
        );
      }
      await db.execAsync('PRAGMA user_version = 2');
    }
    if (row.user_version < 3) {
      for (const name of ['Mouse', 'Rat']) {
        await db.runAsync(
          `INSERT INTO foodTypes (name, defaultUnit, isActive)
           VALUES (?, 'pieces', 1) ON CONFLICT(name) DO NOTHING`, name
        );
        await db.runAsync(
          `INSERT INTO quarrySpecies (name, isActive)
           VALUES (?, 1) ON CONFLICT(name) DO NOTHING`, name
        );
      }
      await db.execAsync('PRAGMA user_version = 3');
    }
    if (row.user_version < 4) {
      await db.runAsync(
        "INSERT INTO foodTypes (name, defaultUnit, isActive) VALUES ('Frog','pieces',1) ON CONFLICT(name) DO NOTHING"
      );
      await db.runAsync(
        "INSERT INTO quarrySpecies (name, isActive) VALUES ('Frog',1) ON CONFLICT(name) DO NOTHING"
      );
      await db.execAsync('PRAGMA user_version = 4');
    }
  });
}
