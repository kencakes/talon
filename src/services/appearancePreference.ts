import { Appearance } from 'react-native';
import Storage from 'expo-sqlite/kv-store';
export type Preference = 'system' | 'light' | 'dark';
const key = 'talon.appearance.v1';
function read(): Preference {
  try {
    const value = Storage.getItemSync(key);
    if (value === 'dark' || value === 'light') return value;
  } catch (e) {
    console.warn('Unable to load Talon appearance', e);
  }
  return 'system';
}
function apply(mode: Preference) {
  Appearance.setColorScheme(mode === 'system' ? 'auto' : mode);
}
let current = read();
try {
  apply(current);
} catch (e) {
  console.warn('Unable to restore Talon appearance', e);
}
export function preference() {
  return current;
}
export function savePreference(mode: Preference) {
  try {
    apply(mode);
    Storage.setItemSync(key, mode);
    current = mode;
  } catch (e) {
    apply(current);
    throw e;
  }
}
