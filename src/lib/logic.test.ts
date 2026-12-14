import { describe, expect, it } from 'vitest';
import { addDays, weekStart, weekday } from './dates';
import { completionRate, missedBefore, periods, streaks, votes, type CheckInMap } from './logic';
import type { CheckInStatus, Frequency, Habit } from './types';

// 2026-12-14 is a Monday.
const MON = '2026-12-14';

function habit(over: Partial<Habit> & { frequency?: Frequency } = {}): Habit {
  return {
    id: 'h',
    name: 'Read',
    kind: 'build',
    identityId: null,
    frequency: { type: 'daily' },
    intentionTime: '',
    intentionLocation: '',
    stackAfterHabitId: null,
    stackAfterText: '',
    twoMinute: '',
    temptationBundle: '',
    laws: { obvious: '', attractive: '', easy: '', satisfying: '' },
    startDate: '2026-12-01',
    order: 0,
    archived: false,
    createdAt: '',
    ...over,
  };
}

function cis(entries: Record<string, CheckInStatus>): CheckInMap {
  return new Map(
    Object.entries(entries).map(([date, status]) => [date, { id: date, habitId: 'h', date, status, note: '' }]),
  );
}

describe('dates', () => {
  it('weekday and weekStart use Monday as first day', () => {
    expect(weekday(MON)).toBe(0);
    expect(weekday('2026-12-20')).toBe(6);
    expect(weekStart('2026-12-20')).toBe(MON);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('daily build habit', () => {
  const h = habit({ startDate: '2026-12-10' });

  it('counts current streak, today pending does not break it', () => {
    const c = cis({ '2026-12-11': 'done', '2026-12-12': 'twoMinute', '2026-12-13': 'done' });
    const s = streaks(h, periods(h, c, MON));
    expect(s).toEqual({ current: 3, best: 3, unit: 'days' });
  });

  it('a miss resets the current streak but best is kept', () => {
    const c = cis({ '2026-12-10': 'done', '2026-12-11': 'done', '2026-12-12': 'done', '2026-12-14': 'done' });
    const s = streaks(h, periods(h, c, MON));
    expect(s.current).toBe(1);
    expect(s.best).toBe(3);
  });

  it('never miss twice counts misses before an open today', () => {
    const c = cis({ '2026-12-11': 'done' });
    const ps = periods(h, c, MON);
    expect(missedBefore(h, ps, MON, c)).toBe(2); // 12th and 13th missed
    const done = cis({ '2026-12-13': 'done' });
    expect(missedBefore(h, periods(h, done, MON), MON, done)).toBe(0);
    // Already done today: no warning.
    const doneToday = cis({ '2026-12-14': 'done' });
    expect(missedBefore(h, periods(h, doneToday, MON), MON, doneToday)).toBe(0);
  });

  it('completion rate ignores pending today', () => {
    const c = cis({ '2026-12-10': 'done', '2026-12-11': 'done' });
    // 10..13 finished = 4 periods, 2 done
    expect(completionRate(h, periods(h, c, MON), MON)).toBe(0.5);
  });

  it('nothing before start date', () => {
    const late = habit({ startDate: '2026-12-20' });
    expect(periods(late, new Map(), MON)).toEqual([]);
  });
});

describe('weekday habit', () => {
  // Mon / Wed / Fri
  const h = habit({ frequency: { type: 'weekdays', days: [0, 2, 4] }, startDate: '2026-12-07' });

  it('rest days do not break the streak', () => {
    const c = cis({ '2026-12-07': 'done', '2026-12-09': 'done', '2026-12-11': 'done' });
    const s = streaks(h, periods(h, c, MON));
    expect(s.current).toBe(3);
  });

  it('missing a scheduled day breaks it', () => {
    const c = cis({ '2026-12-07': 'done', '2026-12-11': 'done' });
    expect(streaks(h, periods(h, c, MON)).current).toBe(1);
  });
});

describe('X times per week habit', () => {
  const h = habit({ frequency: { type: 'perWeek', times: 2 }, startDate: '2026-11-30' });

  it('counts weeks where the target was met; current week pending', () => {
    const c = cis({ '2026-11-30': 'done', '2026-12-02': 'done', '2026-12-08': 'done', '2026-12-12': 'done' });
    const ps = periods(h, c, MON);
    expect(ps.map((p) => p.result)).toEqual(['success', 'success', 'pending']);
    expect(streaks(h, ps)).toEqual({ current: 2, best: 2, unit: 'weeks' });
  });

  it('a missed week breaks the streak and triggers never-miss-twice', () => {
    const c = cis({ '2026-11-30': 'done', '2026-12-02': 'done', '2026-12-08': 'done' });
    const ps = periods(h, c, MON);
    expect(streaks(h, ps).current).toBe(0);
    expect(missedBefore(h, ps, MON, c)).toBe(1);
  });

  it('never-miss-twice clears once done today, even before the weekly target is met', () => {
    const c = cis({ '2026-11-30': 'done', '2026-12-02': 'done', '2026-12-08': 'done', [MON]: 'done' });
    const ps = periods(h, c, MON);
    expect(ps.at(-1)?.result).toBe('pending'); // 1 of 2 this week
    expect(missedBefore(h, ps, MON, c)).toBe(0);
  });

  it('a partial first week is skipped, not failed', () => {
    const mid = habit({ frequency: { type: 'perWeek', times: 3 }, startDate: '2026-12-11' });
    const ps = periods(mid, cis({ '2026-12-11': 'done' }), MON);
    expect(ps.map((p) => p.result)).toEqual(['skip', 'pending']);
  });
});

describe('break habit', () => {
  const h = habit({ kind: 'break', startDate: '2026-12-10' });

  it('days without a slip count as avoided, including today', () => {
    const s = streaks(h, periods(h, new Map(), MON));
    expect(s.current).toBe(5);
    expect(votes(h, new Map(), MON)).toBe(5);
  });

  it('a slip resets the streak and prompts never miss twice', () => {
    const c = cis({ '2026-12-13': 'slip' });
    const ps = periods(h, c, MON);
    expect(streaks(h, ps)).toMatchObject({ current: 1, best: 3 });
    expect(missedBefore(h, ps, MON, c)).toBe(1);
  });

  it('slipping today is shown as a fail, no further prompt', () => {
    const c = cis({ [MON]: 'slip' });
    const ps = periods(h, c, MON);
    expect(streaks(h, ps).current).toBe(0);
    expect(missedBefore(h, ps, MON, c)).toBe(0);
  });
});

describe('votes', () => {
  it('build habit: every done day counts, even off-schedule', () => {
    const h = habit({ frequency: { type: 'weekdays', days: [0] }, startDate: '2026-12-01' });
    const c = cis({ '2026-12-02': 'done', '2026-12-03': 'twoMinute', '2026-12-04': 'slip' });
    expect(votes(h, c, MON)).toBe(2);
  });
});

it('weekStart sanity across year boundary', () => {
  expect(weekStart('2027-01-01')).toBe('2026-12-28');
});
