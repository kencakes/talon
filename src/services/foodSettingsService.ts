import type { SQLiteDatabase } from 'expo-sqlite';
export type Unit = 'grams' | 'pieces';
export type FoodOption = {
  id: number;
  name: string;
  defaultUnit: Unit;
  isActive: number;
  uses: number;
};
export async function listFoods(db: SQLiteDatabase) {
  return db.getAllAsync<FoodOption>(`SELECT f.id,f.name,f.defaultUnit,f.isActive,count(e.id) AS uses
FROM foodTypes f LEFT JOIN feedings e ON e.foodTypeId=f.id
GROUP BY f.id ORDER BY f.isActive DESC,f.name COLLATE NOCASE`);
}
export const cleanName = (value: string) =>
  value.trim().replace(/\s+/g, ' ').normalize('NFC');
export async function saveFood(
  db: SQLiteDatabase,
  id: number | null,
  value: string,
  unit: Unit,
) {
  const name = cleanName(value);
  if (!name || name.length > 60)
    throw Error('Use a name between 1 and 60 characters.');
  const duplicate = (await listFoods(db)).find(
    (f) =>
      f.id !== id && cleanName(f.name).toLowerCase() === name.toLowerCase(),
  );
  if (duplicate)
    throw Error(
      duplicate.isActive
        ? 'This food is already on your list.'
        : 'This food is archived. Restore it below instead.',
    );
  if (id === null)
    await db.runAsync(
      'INSERT INTO foodTypes(name,defaultUnit,isActive) VALUES(?,?,1)',
      name,
      unit,
    );
  else
    await db.runAsync(
      "UPDATE foodTypes SET name=?,defaultUnit=?,updatedAt=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?",
      name,
      unit,
      id,
    );
}
export async function setFoodActive(
  db: SQLiteDatabase,
  id: number,
  active: boolean,
) {
  await db.runAsync(
    "UPDATE foodTypes SET isActive=?,updatedAt=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?",
    Number(active),
    id,
  );
}
