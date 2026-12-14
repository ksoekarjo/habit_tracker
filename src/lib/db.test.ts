import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { HabitDB, exportData, importData, parseBackup } from './db';

describe('backup', () => {
  it('round-trips through export, parse and import', async () => {
    const src = new HabitDB('src');
    await src.identities.add({ id: 'i1', statement: 'reads every day', createdAt: '' });
    await src.checkIns.add({ id: 'h1|2026-12-14', habitId: 'h1', date: '2026-12-14', status: 'done', note: 'Nice' });
    await src.scorecard.add({ id: 's1', text: 'Wake up', rating: '=', order: 0 });
    await src.tasks.add({
      id: 't1', title: 'Join a book club', identityId: 'i1', habitId: null, intention: '', firstStep: 'Search online',
      note: '', plannedFor: '2026-12-15', doneAt: null, createdAt: '2026-12-14T10:00:00.000Z',
    });

    const text = JSON.stringify(await exportData(src));

    const dst = new HabitDB('dst');
    await dst.scorecard.add({ id: 'old', text: 'to be replaced', rating: null, order: 0 });
    await importData(dst, parseBackup(text));

    expect(await dst.identities.toArray()).toHaveLength(1);
    expect((await dst.checkIns.get('h1|2026-12-14'))?.note).toBe('Nice');
    expect((await dst.scorecard.toArray()).map((s) => s.id)).toEqual(['s1']);
    expect((await dst.tasks.get('t1'))?.firstStep).toBe('Search online');
  });

  it('rejects files that are not backups', () => {
    expect(() => parseBackup('nope')).toThrow(/not valid JSON/);
    expect(() => parseBackup('{"app":"other"}')).toThrow(/not a habit tracker backup/);
    expect(() => parseBackup('{"app":"habit-tracker"}')).toThrow(/damaged/);
    expect(() => parseBackup('{"app":"habit-tracker","schemaVersion":99}')).toThrow(/newer version/);
  });
});

const v1Habit = {
  id: 'h1', name: 'Read', kind: 'build', identityId: null, frequency: { type: 'daily' },
  intentionTime: '21:30', intentionLocation: 'bed', stackAfterHabitId: null, stackAfterText: '',
  twoMinute: '', temptationBundle: '', laws: { obvious: '', attractive: '', easy: '', satisfying: '' },
  startDate: '2026-12-01', order: 0, archived: false, createdAt: '',
};

describe('schema v1 → v2 (one free-text intention field)', () => {
  it('migrates an existing v1 database on open, keeping the wording', async () => {
    const old = new Dexie('upgrade-test');
    old.version(1).stores({ habits: 'id, order', identities: 'id', checkIns: 'id, habitId, date', scorecard: 'id, order', meta: 'key' });
    await old.table('habits').bulkAdd([
      v1Habit,
      { ...v1Habit, id: 'h2', intentionTime: '', intentionLocation: 'the kitchen' },
      { ...v1Habit, id: 'h3', intentionTime: '', intentionLocation: '' },
    ]);
    old.close();

    const db = new HabitDB('upgrade-test');
    const h = await db.habits.get('h1');
    expect(h?.intention).toBe('at 21:30 in bed');
    expect(h).not.toHaveProperty('intentionTime');
    expect(h).not.toHaveProperty('intentionLocation');
    expect((await db.habits.get('h2'))?.intention).toBe('in the kitchen');
    expect((await db.habits.get('h3'))?.intention).toBe('');
  });

  it('imports a v1 backup file', async () => {
    const file = JSON.stringify({ app: 'habit-tracker', schemaVersion: 1, habits: [v1Habit], identities: [], checkIns: [], scorecard: [] });
    const db = new HabitDB('import-v1');
    await importData(db, parseBackup(file));
    expect((await db.habits.get('h1'))?.intention).toBe('at 21:30 in bed');
  });
});

describe('schema v2 → v3 (tasks)', () => {
  it('opens an existing v2 database without touching its data, adding an empty tasks table', async () => {
    const stores = { habits: 'id, order', identities: 'id', checkIns: 'id, habitId, date', scorecard: 'id, order', meta: 'key' };
    const old = new Dexie('v2-to-v3');
    old.version(1).stores(stores);
    old.version(2).stores(stores);
    await old.table('habits').add({ ...v1Habit, intentionTime: undefined, intentionLocation: undefined, intention: 'at 21:30 in bed' });
    old.close();

    const db = new HabitDB('v2-to-v3');
    expect((await db.habits.get('h1'))?.intention).toBe('at 21:30 in bed');
    expect(await db.tasks.count()).toBe(0);
  });

  it('imports a v2 backup (no tasks) and clears existing tasks', async () => {
    const db = new HabitDB('import-v2');
    await db.tasks.add({
      id: 'old', title: 'x', identityId: null, habitId: null, intention: '', firstStep: '', note: '',
      plannedFor: null, doneAt: null, createdAt: '',
    });
    const file = JSON.stringify({ app: 'habit-tracker', schemaVersion: 2, habits: [], identities: [], checkIns: [], scorecard: [] });
    await importData(db, parseBackup(file));
    expect(await db.tasks.count()).toBe(0);
  });

  it('rejects a v3 backup without tasks', () => {
    const file = JSON.stringify({ app: 'habit-tracker', schemaVersion: 3, habits: [], identities: [], checkIns: [], scorecard: [] });
    expect(() => parseBackup(file)).toThrow(/missing "tasks"/);
  });
});
