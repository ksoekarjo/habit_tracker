import type { DateStr } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

export function toDateStr(d: Date): DateStr {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseDate(s: DateStr): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayStr(): DateStr {
  return toDateStr(new Date());
}

export function addDays(s: DateStr, n: number): DateStr {
  const d = parseDate(s);
  return toDateStr(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
}

/** 0 = Monday … 6 = Sunday. */
export function weekday(s: DateStr): number {
  return (parseDate(s).getDay() + 6) % 7;
}

/** Monday of the week containing s. */
export function weekStart(s: DateStr): DateStr {
  return addDays(s, -weekday(s));
}

export function daysBetween(a: DateStr, b: DateStr): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

export function monthStart(s: DateStr): DateStr {
  return s.slice(0, 8) + '01';
}

export function addMonths(s: DateStr, n: number): DateStr {
  const d = parseDate(s);
  return toDateStr(new Date(d.getFullYear(), d.getMonth() + n, 1));
}

export const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function formatDay(s: DateStr): string {
  return parseDate(s).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

export function formatMonth(s: DateStr): string {
  return parseDate(s).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}
