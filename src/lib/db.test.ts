import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { HabitDB, exportData, importData, parseBackup } from './db';

describe('backup', () => {
  it('round-trips through export, parse and import', async () => {
    const src = new HabitDB('src');
    await src.identities.add({ id: 'i1', statement: 'reads every day', createdAt: '' });
    await src.checkIns.add({ id: 'h1|2026-12-14', habitId: 'h1', date: '2026-12-14', status: 'done', note: 'Nice' });
    await src.scorecard.add({ id: 's1', text: 'Wake up', rating: '=', order: 0 });

    const text = JSON.stringify(await exportData(src));

    const dst = new HabitDB('dst');
    await dst.scorecard.add({ id: 'old', text: 'to be replaced', rating: null, order: 0 });
    await importData(dst, parseBackup(text));

    expect(await dst.identities.toArray()).toHaveLength(1);
    expect((await dst.checkIns.get('h1|2026-12-14'))?.note).toBe('Nice');
    expect((await dst.scorecard.toArray()).map((s) => s.id)).toEqual(['s1']);
  });

  it('rejects files that are not backups', () => {
    expect(() => parseBackup('nope')).toThrow(/not valid JSON/);
    expect(() => parseBackup('{"app":"other"}')).toThrow(/not a habit tracker backup/);
    expect(() => parseBackup('{"app":"habit-tracker"}')).toThrow(/damaged/);
    expect(() => parseBackup('{"app":"habit-tracker","schemaVersion":99}')).toThrow(/newer version/);
  });
});
