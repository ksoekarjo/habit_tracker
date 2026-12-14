import { addDays, weekStart, weekday } from './dates';
import type { CheckIn, DateStr, Habit } from './types';

/** Check-ins of one habit, keyed by date. */
export type CheckInMap = Map<DateStr, CheckIn>;

export function isScheduled(h: Habit, date: DateStr): boolean {
  if (date < h.startDate) return false;
  switch (h.frequency.type) {
    case 'daily':
    case 'perWeek':
      return true;
    case 'weekdays':
      return h.frequency.days.includes(weekday(date));
  }
}

export function isDone(ci: CheckIn | undefined): boolean {
  return ci?.status === 'done' || ci?.status === 'twoMinute';
}

/** Build habit: done (incl. two-minute version, D-15). Break habit: no slip logged (D-21). */
export function daySuccess(h: Habit, ci: CheckIn | undefined): boolean {
  return h.kind === 'build' ? isDone(ci) : ci?.status !== 'slip';
}

export type PeriodResult = 'success' | 'fail' | 'pending' | 'skip';

/** A scheduled day, or a week for X-times-per-week habits (D-24). */
export interface Period {
  start: DateStr;
  result: PeriodResult;
}

export function doneInWeek(h: Habit, cis: CheckInMap, date: DateStr): number {
  const ws = weekStart(date);
  let count = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i);
    if (d >= h.startDate && isDone(cis.get(d))) count++;
  }
  return count;
}

/** All periods from the habit's start up to and including today, oldest first. */
export function periods(h: Habit, cis: CheckInMap, today: DateStr): Period[] {
  const out: Period[] = [];
  if (h.startDate > today) return out;

  if (h.frequency.type === 'perWeek') {
    const target = h.frequency.times;
    const currentWeek = weekStart(today);
    const firstWeek = weekStart(h.startDate);
    for (let w = firstWeek; w <= currentWeek; w = addDays(w, 7)) {
      const met = doneInWeek(h, cis, w) >= target;
      let result: PeriodResult;
      if (met) result = 'success';
      else if (w === currentWeek) result = 'pending';
      // A partial first week (habit started mid-week) does not count against you.
      else if (w === firstWeek && h.startDate !== firstWeek) result = 'skip';
      else result = 'fail';
      out.push({ start: w, result });
    }
    return out;
  }

  for (let d = h.startDate; d <= today; d = addDays(d, 1)) {
    if (!isScheduled(h, d)) continue;
    const ok = daySuccess(h, cis.get(d));
    // An unchecked build habit is still open today; a slip on a break habit is final.
    const open = h.kind === 'build' && d === today;
    out.push({ start: d, result: ok ? 'success' : open ? 'pending' : 'fail' });
  }
  return out;
}

export interface Streaks {
  current: number;
  best: number;
  unit: 'days' | 'weeks';
}

export function streaks(h: Habit, ps: Period[]): Streaks {
  let current = 0;
  for (let i = ps.length - 1; i >= 0; i--) {
    const r = ps[i].result;
    if (r === 'pending' || r === 'skip') continue;
    if (r === 'fail') break;
    current++;
  }
  let best = 0;
  let run = 0;
  for (const p of ps) {
    if (p.result === 'success') best = Math.max(best, ++run);
    else if (p.result === 'fail') run = 0;
  }
  return { current, best, unit: h.frequency.type === 'perWeek' ? 'weeks' : 'days' };
}

/**
 * Never miss twice (D-25): how many periods in a row were missed right before the
 * current one, while the current one is still open. 0 means no warning.
 * Only applies when the current period is today (or this week).
 */
export function missedBefore(h: Habit, ps: Period[], today: DateStr, cis: CheckInMap): number {
  if (ps.length < 2) return 0;
  const cur = ps[ps.length - 1];
  const isCurrent = h.frequency.type === 'perWeek' ? cur.start === weekStart(today) : cur.start === today;
  if (!isCurrent) return 0;
  // Build habits: still to do. Break habits: not slipped (yet) today.
  if (cur.result === 'fail' || (h.kind === 'build' && cur.result !== 'pending')) return 0;
  // X/week: the week can still be open after you showed up today; that's enough for today.
  if (h.kind === 'build' && isDone(cis.get(today))) return 0;
  let n = 0;
  for (let i = ps.length - 2; i >= 0; i--) {
    if (ps[i].result === 'skip') continue;
    if (ps[i].result !== 'fail') break;
    n++;
  }
  return n;
}

/** Share of finished periods that succeeded: last 30 days, or last 4 weeks for X/week habits. */
export function completionRate(h: Habit, ps: Period[], today: DateStr): number | null {
  const from = h.frequency.type === 'perWeek' ? addDays(weekStart(today), -28) : addDays(today, -29);
  let ok = 0;
  let total = 0;
  for (const p of ps) {
    if (p.start < from || p.result === 'pending' || p.result === 'skip') continue;
    total++;
    if (p.result === 'success') ok++;
  }
  return total === 0 ? null : ok / total;
}

/**
 * Identity votes (D-13): every time you act as the person you want to be.
 * Build habit: each day done (even off-schedule). Break habit: each scheduled day without a slip.
 */
export function votes(h: Habit, cis: CheckInMap, today: DateStr): number {
  if (h.kind === 'build') {
    let n = 0;
    for (const [d, ci] of cis) if (d >= h.startDate && d <= today && isDone(ci)) n++;
    return n;
  }
  let n = 0;
  for (let d = h.startDate; d <= today; d = addDays(d, 1)) {
    if (isScheduled(h, d) && cis.get(d)?.status !== 'slip') n++;
  }
  return n;
}

export function frequencyLabel(h: Habit): string {
  const f = h.frequency;
  switch (f.type) {
    case 'daily':
      return 'Every day';
    case 'perWeek':
      return `${f.times}× per week`;
    case 'weekdays': {
      const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      if (f.days.length === 7) return 'Every day';
      return [...f.days].sort().map((d) => names[d]).join(', ');
    }
  }
}
