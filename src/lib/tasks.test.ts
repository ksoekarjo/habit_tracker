import { describe, expect, it } from 'vitest';
import { daysWaiting, planLabel, showWeeklyPlanning, taskVotes, tasksForDay } from './tasks';
import type { Task } from './types';

// 2026-12-14 is a Monday; 2026-12-20 is a Sunday.
const MON = '2026-12-14';
const SUN = '2026-12-20';

let n = 0;
function task(over: Partial<Task> = {}): Task {
  n++;
  return {
    id: `t${n}`, title: `Task ${n}`, identityId: null, habitId: null, intention: '', firstStep: '', note: '',
    plannedFor: null, doneAt: null, createdAt: `2026-12-01T10:00:0${n % 10}.000Z`, ...over,
  };
}

describe('tasksForDay', () => {
  const planned = task({ plannedFor: MON });
  const rolled = task({ plannedFor: '2026-12-10' });
  const future = task({ plannedFor: '2026-12-15' });
  const unplanned = task();
  const doneToday = task({ plannedFor: MON, doneAt: MON });
  const doneEarlier = task({ plannedFor: '2026-12-11', doneAt: '2026-12-11' });
  const all = [planned, rolled, future, unplanned, doneToday, doneEarlier];

  it('today: planned for today, rolled over, and done today; never unplanned or future', () => {
    expect(tasksForDay(all, MON, MON).map((t) => t.id).sort()).toEqual([planned.id, rolled.id, doneToday.id].sort());
  });

  it('a past day: only the tasks done that day', () => {
    expect(tasksForDay(all, '2026-12-11', MON).map((t) => t.id)).toEqual([doneEarlier.id]);
  });
});

describe('daysWaiting', () => {
  it('nudges open, unplanned tasks after 21 days', () => {
    expect(daysWaiting(task({ createdAt: '2026-11-20T09:00:00.000Z' }), MON)).toBe(24);
    expect(daysWaiting(task({ createdAt: '2026-12-01T09:00:00.000Z' }), MON)).toBeNull();
  });

  it('does not nudge planned or done tasks', () => {
    expect(daysWaiting(task({ createdAt: '2026-11-01T09:00:00.000Z', plannedFor: '2026-12-20' }), MON)).toBeNull();
    expect(daysWaiting(task({ createdAt: '2026-11-01T09:00:00.000Z', doneAt: '2026-12-01' }), MON)).toBeNull();
  });
});

describe('showWeeklyPlanning', () => {
  const open = task();

  it('shows on Sunday when nothing is planned for the coming week', () => {
    expect(showWeeklyPlanning([open], SUN)).toBe(true);
    expect(showWeeklyPlanning([open], MON)).toBe(false); // not Sunday
  });

  it('hides once something is planned for the coming week, when dismissed, or with no open tasks', () => {
    expect(showWeeklyPlanning([open, task({ plannedFor: '2026-12-23' })], SUN)).toBe(false);
    expect(showWeeklyPlanning([open], SUN, SUN)).toBe(false);
    expect(showWeeklyPlanning([task({ doneAt: '2026-12-19' })], SUN)).toBe(false);
  });

  it('a task planned beyond the coming week does not count', () => {
    expect(showWeeklyPlanning([open, task({ plannedFor: '2026-12-28' })], SUN)).toBe(true);
  });
});

describe('taskVotes', () => {
  it('counts done tasks of the identity up to today', () => {
    const ts = [
      task({ identityId: 'i', doneAt: '2026-12-10' }),
      task({ identityId: 'i', doneAt: MON }),
      task({ identityId: 'i' }), // open
      task({ identityId: 'other', doneAt: MON }),
    ];
    expect(taskVotes(ts, 'i', MON)).toBe(2);
  });
});

describe('planLabel', () => {
  it('says Today, Tomorrow, Since … for rolled over, or nothing when unplanned', () => {
    expect(planLabel(task({ plannedFor: MON }), MON)).toBe('Today');
    expect(planLabel(task({ plannedFor: '2026-12-15' }), MON)).toBe('Tomorrow');
    expect(planLabel(task({ plannedFor: '2026-12-10' }), MON)).toMatch(/^Since /);
    expect(planLabel(task(), MON)).toBeNull();
  });
});
