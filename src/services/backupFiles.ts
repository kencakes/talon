import * as FS from 'expo-file-system/legacy';
import * as Picker from 'expo-document-picker';
import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';
import Storage from 'expo-sqlite/kv-store';
import { collect, check, replaceRecords, type Backup } from './backupData';
import { preference, savePreference } from './appearancePreference';
import { saveSeason } from './seasonPreference';
import type { Season } from '../utils/statisticsRange';
const lastKey = 'talon.backup.last',
  recoveryKey = 'talon.backup.recovery';
const base64 = { encoding: FS.EncodingType.Base64 };
const hash = (s: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s);
export function lastExport() {
  return Storage.getItemSync(lastKey);
}
export function recovery() {
  return Storage.getItemSync(recoveryKey);
}
async function snapshot(db: SQLiteDatabase, season: Season | null) {
  const b = await collect(db, season, preference(), (uri) =>
    FS.readAsStringAsync(uri, base64),
  );
  const data = JSON.stringify(b);
  return JSON.stringify({ checksum: await hash(data), backup: b });
}
export async function decode(text: string) {
  const { checksum, backup } = JSON.parse(text);
  if (!backup || !checksum || (await hash(JSON.stringify(backup))) !== checksum)
    throw Error('Backup checksum mismatch');
  check(backup);
  return backup;
}
export async function exportFile(db: SQLiteDatabase, season: Season | null) {
  const saf = FS.StorageAccessFramework;
  const dir = await saf.requestDirectoryPermissionsAsync();
  if (!dir.granted) return null;
  const text = await snapshot(db, season);
  const now = new Date().toISOString();
  const uri = await saf.createFileAsync(
    dir.directoryUri,
    'Talon-' + now.replace(/[:.]/g, '-'),
    'application/json',
  );
  await saf.writeAsStringAsync(uri, text);
  if ((await saf.readAsStringAsync(uri)) !== text)
    throw Error('Export verification failed');
  Storage.setItemSync(lastKey, now);
  return now;
}
export async function chooseFile() {
  const result = await Picker.getDocumentAsync({
    type: '*/*',
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) return null;
  const file = result.assets[0];
  try {
    return await decode(await FS.readAsStringAsync(file.uri));
  } finally {
    if (FS.cacheDirectory && file.uri.startsWith(FS.cacheDirectory))
      await FS.deleteAsync(file.uri, { idempotent: true }).catch(() => {});
  }
}
function local(id: string) {
  if (!FS.documentDirectory || !/^\d+$/.test(id))
    throw Error('Invalid recovery location');
  return FS.documentDirectory + 'talon-recovery-' + id + '.json';
}
export async function readRecovery() {
  const id = recovery();
  if (!id) throw Error('Missing recovery');
  return decode(await FS.readAsStringAsync(local(id)));
}
export async function restore(
  db: SQLiteDatabase,
  b: Backup,
  season: Season | null,
) {
  const original = await snapshot(db, season);
  const previous = recovery(),
    id = String(Date.now()),
    uri = local(id);
  await FS.writeAsStringAsync(uri, original);
  if ((await FS.readAsStringAsync(uri)) !== original)
    throw Error('Recovery copy failed');
  const photos = new Map<number, string>();
  try {
    for (const r of b.records.birds) {
      const data = b.photos[String(r.id)];
      if (!data) continue;
      const ext = data.startsWith('iVBOR')
        ? 'png'
        : data.startsWith('UklG')
          ? 'webp'
          : 'jpg';
      const path =
        FS.documentDirectory + 'talon-photo-' + Crypto.randomUUID() + '.' + ext;
      photos.set(Number(r.id), path);
      await FS.writeAsStringAsync(path, data, base64);
      if ((await FS.readAsStringAsync(path, base64)) !== data)
        throw Error('Photo verification failed');
    }
    Storage.setItemSync(recoveryKey, id);
    await replaceRecords(db, b, photos);
  } catch (e) {
    for (const path of photos.values())
      await FS.deleteAsync(path, { idempotent: true }).catch(() => {});
    if (previous) Storage.setItemSync(recoveryKey, previous);
    else Storage.removeItemSync(recoveryKey);
    await FS.deleteAsync(uri, { idempotent: true }).catch(() => {});
    throw e;
  }
  if (previous && previous !== id)
    await FS.deleteAsync(local(previous), { idempotent: true }).catch(() => {});
  let settings = true;
  try {
    saveSeason(b.season);
  } catch {
    settings = false;
  }
  try {
    savePreference(b.appearance);
  } catch {
    settings = false;
  }
  return settings;
}
