import { db } from './database';
import type { ThemePreference } from './types';

/** Chiavi note della tabella settings. */
export type SettingKey =
  | 'profile.displayName'
  | 'preferences.weekStartsOn'
  | 'yearGoals.seeded'
  | 'senza.counters'
  | 'study.dailyGoalMinutes'
  | 'fitness.goals';

export async function getSetting<T>(key: SettingKey): Promise<T | undefined> {
  const row = await db.settings.get(key);
  return row ? (row.value as T | undefined) : undefined;
}

export async function setSetting<T>(key: SettingKey, value: T): Promise<void> {
  await db.settings.put({ key, value, updatedAt: new Date().toISOString() });
}

export async function removeSetting(key: SettingKey): Promise<void> {
  await db.settings.delete(key);
}

export type { ThemePreference };
