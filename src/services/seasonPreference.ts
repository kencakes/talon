import { useSyncExternalStore } from 'react';
import Storage from 'expo-sqlite/kv-store';
import { validSeason, dayKey, type Season } from '../utils/statisticsRange';
const key = 'talon.stats.season.v1';
function read(): Season | null {
  try {
    const raw = Storage.getItemSync(key);
    const parsed = raw && JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.start === 'string' &&
      typeof parsed.end === 'string' &&
      validSeason(parsed)
    )
      return parsed;
  } catch (e) {
    console.warn('Unable to read season dates', e);
  }
  return null;
}
let current = read();
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
const snapshot = () => current;
export function useSeason() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
export function saveSeason(next: Season | null) {
  if (next && (!validSeason(next) || next.start > dayKey(new Date())))
    throw Error('Invalid season dates');
  if (next) Storage.setItemSync(key, JSON.stringify(next));
  else Storage.removeItemSync(key);
  current = next;
  listeners.forEach((fn) => fn());
}
