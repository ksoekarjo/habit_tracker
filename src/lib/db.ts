import Dexie, { type EntityTable } from 'dexie';
import type { CheckIn, Habit, Identity, MetaEntry, ScorecardItem } from './types';

export const SCHEMA_VERSION = 2;

/** Habit as stored by schema version 1, which had separate time and location fields. */
type HabitV1 = Omit<Habit, 'intention'> & { intentionTime?: string; intentionLocation?: string };

/** v1 → v2: merge time and location into one free-text intention, worded as v1 displayed it. */
export function migrateHabitV1(old: HabitV1): Habit {
  const { intentionTime = '', intentionLocation = '', ...rest } = old;
  const t = intentionTime.trim();
  const l = intentionLocation.trim();
  return { ...rest, intention: [t && `at ${t}`, l && `in ${l}`].filter(Boolean).join(' ') };
}

export class HabitDB extends Dexie {
  habits!: EntityTable<Habit, 'id'>;
  identities!: EntityTable<Identity, 'id'>;
  checkIns!: EntityTable<CheckIn, 'id'>;
  scorecard!: EntityTable<ScorecardItem, 'id'>;
  meta!: EntityTable<MetaEntry, 'key'>;

  constructor(name = 'habit-tracker') {
    super(name);
    const stores = {
      habits: 'id, order',
      identities: 'id',
      checkIns: 'id, habitId, date',
      scorecard: 'id, order',
      meta: 'key',
    };
    this.version(1).stores(stores);
    this.version(2)
      .stores(stores)
      .upgrade((tx) =>
        tx
          .table('habits')
          .toCollection()
          .modify((h, ref) => {
            ref.value = migrateHabitV1(h);
          }),
      );
  }
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export function checkInId(habitId: string, date: string): string {
  return `${habitId}|${date}`;
}

export interface BackupFile {
  app: 'habit-tracker';
  schemaVersion: number;
  exportedAt: string;
  habits: Habit[];
  identities: Identity[];
  checkIns: CheckIn[];
  scorecard: ScorecardItem[];
}

export async function exportData(db: HabitDB): Promise<BackupFile> {
  return {
    app: 'habit-tracker',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    habits: await db.habits.toArray(),
    identities: await db.identities.toArray(),
    checkIns: await db.checkIns.toArray(),
    scorecard: await db.scorecard.toArray(),
  };
}

export function parseBackup(text: string): BackupFile {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  const d = data as Partial<BackupFile>;
  if (!d || d.app !== 'habit-tracker') throw new Error('This is not a habit tracker backup file.');
  if (typeof d.schemaVersion !== 'number') throw new Error('This backup file is damaged (no version number).');
  if (d.schemaVersion > SCHEMA_VERSION) throw new Error('This backup was made by a newer version of the app.');
  for (const key of ['habits', 'identities', 'checkIns', 'scorecard'] as const) {
    if (!Array.isArray(d[key])) throw new Error(`Backup is missing "${key}".`);
  }
  return d as BackupFile;
}

/** Replaces all habit data with the backup. Meta (e.g. last export date) is kept. */
export async function importData(db: HabitDB, backup: BackupFile): Promise<void> {
  await db.transaction('rw', [db.habits, db.identities, db.checkIns, db.scorecard], async () => {
    await Promise.all([db.habits.clear(), db.identities.clear(), db.checkIns.clear(), db.scorecard.clear()]);
    const habits = backup.schemaVersion < 2 ? (backup.habits as HabitV1[]).map(migrateHabitV1) : backup.habits;
    await db.habits.bulkAdd(habits);
    await db.identities.bulkAdd(backup.identities);
    await db.checkIns.bulkAdd(backup.checkIns);
    await db.scorecard.bulkAdd(backup.scorecard);
  });
}
