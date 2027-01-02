import type { SQLiteDatabase } from 'expo-sqlite';
import type { Preference } from './appearancePreference';
import { validSeason, type Season } from '../utils/statisticsRange';
const tables = [
  'birds',
  'flyingWeights',
  'dewormingRecords',
  'dailyLogs',
  'weighings',
  'foodTypes',
  'quarrySpecies',
  'huntingRecords',
  'catches',
  'catchParticipants',
  'feedings',
] as const;
type Row = Record<string, string | number | null>;
type Records = Record<(typeof tables)[number], Row[]>;
export type Backup = {
  format: 'Talon-1';
  schema: 5;
  created: string;
  season: Season | null;
  appearance: Preference;
  records: Records;
  photos: Record<string, string>;
};
export function check(value: unknown): asserts value is Backup {
  const b = value as Backup;
  if (
    !b ||
    b.format !== 'Talon-1' ||
    b.schema !== 5 ||
    typeof b.created !== 'string' ||
    !Number.isFinite(Date.parse(b.created)) ||
    !['system', 'dark', 'light'].includes(b.appearance) ||
    !b.records ||
    !b.photos ||
    typeof b.photos !== 'object' ||
    (b.season !== null && (!b.season || !validSeason(b.season)))
  )
    throw Error('Invalid Talon backup');
  for (const t of tables)
    if (!Array.isArray(b.records[t])) throw Error('Missing table');
  if (!b.records.birds.length) throw Error('No bird records');
  for (const r of b.records.birds) {
    if (!Number.isSafeInteger(r.id)) throw Error('Invalid bird');
    const image = b.photos[String(r.id)];
    if (
      r.photoUri !== null ||
      (image !== undefined &&
        (typeof image !== 'string' ||
          !image.length ||
          image.length % 4 !== 0 ||
          !/^[A-Za-z0-9+/]+={0,2}$/.test(image)))
    )
      throw Error('Invalid photo');
  }
}
async function version(db: SQLiteDatabase) {
  const v = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version',
  );
  if (v?.user_version !== 5) throw Error('Unsupported Talon database');
}
export async function collect(
  db: SQLiteDatabase,
  season: Season | null,
  appearance: Preference,
  readPhoto: (uri: string) => Promise<string>,
) {
  const records = {} as Records;
  await db.withExclusiveTransactionAsync(async (tx) => {
    await version(tx);
    for (const t of tables)
      records[t] = await tx.getAllAsync<Row>('SELECT * FROM ' + t);
  });
  const photos: Record<string, string> = {};
  for (const r of records.birds) {
    if (r.photoUri) photos[String(r.id)] = await readPhoto(String(r.photoUri));
    r.photoUri = null;
  }
  const result: Backup = {
    format: 'Talon-1',
    schema: 5,
    created: new Date().toISOString(),
    season,
    appearance,
    records,
    photos,
  };
  check(result);
  return result;
}
export async function replaceRecords(
  db: SQLiteDatabase,
  b: Backup,
  photos: Map<number, string>,
) {
  check(b);
  await db.withExclusiveTransactionAsync(async (tx) => {
    await version(tx);
    for (const t of [...tables].reverse())
      await tx.execAsync('DELETE FROM ' + t);
    for (const t of tables) {
      const cols = await tx.getAllAsync<{ name: string; type: string }>(
        'PRAGMA table_info(' + t + ')',
      );
      const sql =
        'INSERT INTO ' +
        t +
        ' (' +
        cols.map((c) => '"' + c.name + '"').join(',') +
        ') VALUES (' +
        cols.map(() => '?').join(',') +
        ')';
      for (const row of b.records[t]) {
        if (!row || Object.keys(row).length !== cols.length)
          throw Error('Incomplete record');
        const values = cols.map(({ name, type }) => {
          const v = row[name];
          if (t === 'birds' && name === 'photoUri') {
            const uri = photos.get(Number(row.id));
            if (b.photos[String(row.id)] && !uri) throw Error('Missing photo');
            return uri ?? null;
          }
          if (v === null && name !== 'id') return null;
          if (
            typeof v === 'number' &&
            Number.isFinite(v) &&
            (type === 'REAL' || (type === 'INTEGER' && Number.isSafeInteger(v)))
          )
            return v;
          if (typeof v === 'string' && type === 'TEXT') return v;
          throw Error('Invalid record');
        });
        await tx.runAsync(sql, ...values);
      }
    }
    if (await tx.getFirstAsync('PRAGMA foreign_key_check'))
      throw Error('Missing linked record');
    if (
      (await tx.getFirstAsync<{ quick_check: string }>('PRAGMA quick_check'))
        ?.quick_check !== 'ok'
    )
      throw Error('Database check failed');
  });
}
