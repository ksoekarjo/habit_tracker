import { HabitDB, checkInId, exportData, importData, uid, type BackupFile } from './db';
import { daysBetween, todayStr } from './dates';
import type { CheckIn, CheckInStatus, DateStr, Habit, Identity, ScorecardItem, Task } from './types';
import type { CheckInMap } from './logic';

export const BACKUP_REMINDER_DAYS = 14;

export const db = new HabitDB();

class AppState {
  loaded = $state(false);
  today = $state(todayStr());
  habits = $state<Habit[]>([]);
  identities = $state<Identity[]>([]);
  checkIns = $state<CheckIn[]>([]);
  scorecard = $state<ScorecardItem[]>([]);
  meta = $state<Record<string, string>>({});
  tasks = $state<Task[]>([]);

  activeHabits = $derived(this.habits.filter((h) => !h.archived).sort((a, b) => a.order - b.order));
  archivedHabits = $derived(this.habits.filter((h) => h.archived));

  checkInsByHabit = $derived.by(() => {
    const m = new Map<string, CheckInMap>();
    for (const ci of this.checkIns) {
      let inner = m.get(ci.habitId);
      if (!inner) m.set(ci.habitId, (inner = new Map()));
      inner.set(ci.date, ci);
    }
    return m;
  });

  backupDue = $derived.by(() => {
    if (this.habits.length === 0) return false;
    const since = this.meta.lastExportAt ?? this.meta.firstUseAt;
    if (!since) return false;
    return daysBetween(since.slice(0, 10), this.today) >= BACKUP_REMINDER_DAYS;
  });

  cis(habitId: string): CheckInMap {
    return this.checkInsByHabit.get(habitId) ?? new Map();
  }
}

export const app = new AppState();

async function refresh() {
  const [habits, identities, checkIns, scorecard, meta, tasks] = await Promise.all([
    db.habits.toArray(),
    db.identities.toArray(),
    db.checkIns.toArray(),
    db.scorecard.orderBy('order').toArray(),
    db.meta.toArray(),
    db.tasks.toArray(),
  ]);
  app.habits = habits;
  app.identities = identities;
  app.checkIns = checkIns;
  app.scorecard = scorecard;
  app.meta = Object.fromEntries(meta.map((m) => [m.key, m.value]));
  app.tasks = tasks;
}

export async function init() {
  if (!(await db.meta.get('firstUseAt'))) {
    await db.meta.put({ key: 'firstUseAt', value: new Date().toISOString() });
  }
  // Ask the browser not to evict our data under storage pressure.
  navigator.storage?.persist?.().catch(() => {});
  await refresh();
  app.loaded = true;
  // The app may stay open across midnight (e.g. resumed from background).
  const tick = () => (app.today = todayStr());
  document.addEventListener('visibilitychange', tick);
  setInterval(tick, 60_000);
}

// ---- Habits ----

export function newHabit(): Habit {
  return {
    id: uid(),
    name: '',
    kind: 'build',
    identityId: null,
    frequency: { type: 'daily' },
    intention: '',
    stackAfterHabitId: null,
    stackAfterText: '',
    twoMinute: '',
    temptationBundle: '',
    laws: { obvious: '', attractive: '', easy: '', satisfying: '' },
    startDate: todayStr(),
    order: Math.max(0, ...app.habits.map((h) => h.order + 1)),
    archived: false,
    createdAt: new Date().toISOString(),
  };
}

export async function saveHabit(h: Habit) {
  await db.habits.put($state.snapshot(h));
  await refresh();
}

export async function deleteHabit(id: string) {
  await db.transaction('rw', [db.habits, db.checkIns, db.tasks], async () => {
    await db.habits.delete(id);
    await db.tasks.where('habitId').equals(id).modify({ habitId: null });
    await db.checkIns.where('habitId').equals(id).delete();
    // Unlink habits stacked on this one, keeping the anchor as text.
    const name = app.habits.find((h) => h.id === id)?.name ?? '';
    await db.habits
      .filter((h) => h.stackAfterHabitId === id)
      .modify({ stackAfterHabitId: null, stackAfterText: name });
  });
  await refresh();
}

export async function moveHabit(id: string, dir: -1 | 1) {
  const list = app.activeHabits;
  const i = list.findIndex((h) => h.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  const a = list[i];
  const b = list[j];
  await db.transaction('rw', db.habits, async () => {
    await db.habits.update(a.id, { order: b.order });
    await db.habits.update(b.id, { order: a.order });
  });
  await refresh();
}

// ---- Check-ins ----

export async function setCheckIn(habitId: string, date: DateStr, status: CheckInStatus | null, note?: string) {
  const id = checkInId(habitId, date);
  const existing = await db.checkIns.get(id);
  const n = note ?? existing?.note ?? '';
  if (status === null && n.trim() === '') await db.checkIns.delete(id);
  else await db.checkIns.put({ id, habitId, date, status, note: n });
  await refresh();
}

// ---- Identities ----

export async function saveIdentity(statement: string, id?: string): Promise<string> {
  const existing = id ? await db.identities.get(id) : undefined;
  const rec: Identity = existing
    ? { ...existing, statement }
    : { id: uid(), statement, createdAt: new Date().toISOString() };
  await db.identities.put(rec);
  await refresh();
  return rec.id;
}

export async function deleteIdentity(id: string) {
  await db.transaction('rw', [db.identities, db.habits, db.tasks], async () => {
    await db.identities.delete(id);
    await db.tasks.where('identityId').equals(id).modify({ identityId: null });
    await db.habits.filter((h) => h.identityId === id).modify({ identityId: null });
  });
  await refresh();
}

// ---- Tasks ----

export function newTask(preset: Partial<Task> = {}): Task {
  return {
    id: uid(),
    title: '',
    identityId: null,
    habitId: null,
    intention: '',
    firstStep: '',
    note: '',
    plannedFor: null,
    doneAt: null,
    createdAt: new Date().toISOString(),
    ...preset,
  };
}

export async function saveTask(t: Task) {
  await db.tasks.put($state.snapshot(t));
  await refresh();
}

export async function deleteTask(id: string) {
  await db.tasks.delete(id);
  await refresh();
}

/** Mark done on `date`, or reopen with null. The plan date is kept. */
export async function setTaskDone(id: string, date: DateStr | null) {
  await db.tasks.update(id, { doneAt: date });
  await refresh();
}

/** Plan for a day, or unplan with null (D-43). */
export async function planTask(id: string, date: DateStr | null) {
  await db.tasks.update(id, { plannedFor: date });
  await refresh();
}

/** Hide the weekly planning prompt for the rest of today. */
export async function dismissWeeklyPlanning() {
  await db.meta.put({ key: 'planningDismissedOn', value: app.today });
  await refresh();
}

// ---- Scorecard ----

export async function saveScorecardItem(item: ScorecardItem) {
  await db.scorecard.put($state.snapshot(item));
  await refresh();
}

export async function addScorecardItem(text: string) {
  // Read the last order from the DB (not app state) so quick successive adds stay in sequence.
  await db.transaction('rw', db.scorecard, async () => {
    const last = await db.scorecard.orderBy('order').last();
    await db.scorecard.add({ id: uid(), text, rating: null, order: (last?.order ?? -1) + 1 });
  });
  await refresh();
}

export async function deleteScorecardItem(id: string) {
  await db.scorecard.delete(id);
  await refresh();
}

export async function moveScorecardItem(id: string, dir: -1 | 1) {
  const list = app.scorecard;
  const i = list.findIndex((s) => s.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  await db.transaction('rw', db.scorecard, async () => {
    await db.scorecard.update(list[i].id, { order: list[j].order });
    await db.scorecard.update(list[j].id, { order: list[i].order });
  });
  await refresh();
}

// ---- Backup ----

export async function makeBackup(): Promise<BackupFile> {
  return exportData(db);
}

export async function markExported() {
  await db.meta.put({ key: 'lastExportAt', value: new Date().toISOString() });
  await refresh();
}

export async function restoreBackup(backup: BackupFile) {
  await importData(db, backup);
  await refresh();
}
