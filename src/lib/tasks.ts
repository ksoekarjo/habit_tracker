import { addDays, daysBetween, formatDay, weekday } from './dates';
import type { DateStr, Task } from './types';

/** Open and unplanned for this many days → "waiting too long" nudge (D-46). */
export const WAITING_DAYS = 21;

export const isOpen = (t: Task) => t.doneAt === null;

export const byCreated = (a: Task, b: Task) => a.createdAt.localeCompare(b.createdAt);

/**
 * Tasks shown on the Today screen for `date` (D-43, D-44).
 * Today: open tasks planned for today or earlier (rolled over), plus tasks done today.
 * A past day: the tasks done that day.
 */
export function tasksForDay(tasks: Task[], date: DateStr, today: DateStr): Task[] {
  return tasks
    .filter((t) =>
      date === today
        ? t.doneAt === today || (t.doneAt === null && t.plannedFor !== null && t.plannedFor <= today)
        : t.doneAt === date,
    )
    .sort(byCreated);
}

/** Days an open, unplanned task has been waiting, once it reaches WAITING_DAYS; otherwise null. */
export function daysWaiting(t: Task, today: DateStr): number | null {
  if (t.doneAt !== null || t.plannedFor !== null) return null;
  const days = daysBetween(t.createdAt.slice(0, 10), today);
  return days >= WAITING_DAYS ? days : null;
}

/**
 * Weekly planning prompt (D-46): on Sundays, while there are open tasks but none is planned
 * for the coming week (tomorrow … 7 days ahead), unless dismissed today.
 */
export function showWeeklyPlanning(tasks: Task[], today: DateStr, dismissedOn?: string): boolean {
  if (weekday(today) !== 6 || dismissedOn === today) return false;
  const open = tasks.filter(isOpen);
  if (open.length === 0) return false;
  const end = addDays(today, 7);
  return !open.some((t) => t.plannedFor !== null && t.plannedFor > today && t.plannedFor <= end);
}

/** Identity votes from tasks (D-45): each task done up to today counts once. */
export function taskVotes(tasks: Task[], identityId: string, today: DateStr): number {
  return tasks.filter((t) => t.identityId === identityId && t.doneAt !== null && t.doneAt <= today).length;
}

/** Short label for when a task is planned: "Today", "Tomorrow", "Sat, Dec 19", or "Since Thu, Dec 10" when rolled over. */
export function planLabel(t: Task, today: DateStr): string | null {
  if (t.plannedFor === null) return null;
  if (t.plannedFor === today) return 'Today';
  if (t.plannedFor === addDays(today, 1)) return 'Tomorrow';
  if (t.plannedFor < today) return `Since ${formatDay(t.plannedFor)}`;
  return formatDay(t.plannedFor);
}
