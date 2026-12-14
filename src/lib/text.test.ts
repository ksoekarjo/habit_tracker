import { describe, expect, it } from 'vitest';
import { intentionSentence, missedMessage } from './text';
import type { Habit } from './types';

const base = {
  id: 'h', name: 'Read', kind: 'build', identityId: null, frequency: { type: 'daily' },
  intention: '', stackAfterHabitId: null, stackAfterText: '',
  twoMinute: '', temptationBundle: '', laws: { obvious: '', attractive: '', easy: '', satisfying: '' },
  startDate: '2026-12-01', order: 0, archived: false, createdAt: '',
} satisfies Habit;

describe('missedMessage', () => {
  it('frames a single miss as an accident', () => {
    expect(missedMessage(base, 1)).toMatch(/Missing once is an accident/);
  });

  it('does not say "once" after several misses, and suggests the two-minute version', () => {
    const msg = missedMessage({ ...base, twoMinute: 'Read one page' }, 7);
    expect(msg).toMatch(/missed 7 times in a row/);
    expect(msg).not.toMatch(/once/);
    expect(msg).toMatch(/Read one page/);
  });

  it('uses weeks for weekly habits and slips for break habits', () => {
    expect(missedMessage({ ...base, frequency: { type: 'perWeek', times: 3 } }, 2)).toMatch(/2 weeks in a row/);
    expect(missedMessage({ ...base, kind: 'break' }, 1)).toMatch(/slipped last time/);
    expect(missedMessage({ ...base, kind: 'break' }, 3)).toMatch(/slipped 3 days in a row/);
  });
});

describe('intentionSentence', () => {
  it('uses the text as written, without adding "at" or "in"', () => {
    expect(intentionSentence({ ...base, intention: 'after lunch at my desk' })).toBe('I will read after lunch at my desk.');
    expect(intentionSentence({ ...base, intention: 'At 21:30 in bed.' })).toBe('I will read at 21:30 in bed.');
    expect(intentionSentence({ ...base, intention: '  ' })).toBeNull();
  });
});
