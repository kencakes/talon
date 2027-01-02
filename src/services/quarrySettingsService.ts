import type { SQLiteDatabase } from 'expo-sqlite';
export type QuarryOption = {
  id: number;
  name: string;

  isActive: number;
  uses: number;
};
export async function listQuarry(db: SQLiteDatabase) {
  return db.getAllAsync<QuarryOption>(`SELECT f.id,f.name,f.isActive,coalesce(sum(e.quantity),0) AS uses
FROM quarrySpecies f LEFT JOIN catches e ON e.quarrySpeciesId=f.id
GROUP BY f.id ORDER BY f.isActive DESC,f.name COLLATE NOCASE`);
}
export const cleanName = (value: string) =>
  value.trim().replace(/\s+/g, ' ').normalize('NFC');
export async function saveQuarry(
  db: SQLiteDatabase,
  id: number | null,
  value: string,
) {
  const name = cleanName(value);
  if (!name || name.length > 60)
    throw Error('Use a name between 1 and 60 characters.');
  const duplicate = (await listQuarry(db)).find(
    (f) =>
      f.id !== id && cleanName(f.name).toLowerCase() === name.toLowerCase(),
  );
  if (duplicate)
    throw Error(
      duplicate.isActive
        ? 'This species is already on your list.'
        : 'This species is archived. Restore it below instead.',
    );
  if (id === null)
    await db.runAsync(
      'INSERT INTO quarrySpecies(name,isActive) VALUES(?,1)',
      name,
    );
  else
    await db.runAsync(
      "UPDATE quarrySpecies SET name=?,updatedAt=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?",
      name,

      id,
    );
}
export async function setQuarryActive(
  db: SQLiteDatabase,
  id: number,
  active: boolean,
) {
  await db.runAsync(
    "UPDATE quarrySpecies SET isActive=?,updatedAt=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?",
    Number(active),
    id,
  );
}
