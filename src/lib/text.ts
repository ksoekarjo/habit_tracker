import type { Habit, Task } from './types';

/** Lowercase the first letter for use mid-sentence, unless it looks like an acronym or name. */
function mid(s: string): string {
  const t = s.trim();
  return /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
}

export function stackAnchor(h: Habit, habits: Habit[]): string {
  if (h.stackAfterHabitId) return habits.find((x) => x.id === h.stackAfterHabitId)?.name ?? '';
  return h.stackAfterText.trim();
}

/** Short cue shown on the Today screen: "After coffee · at 7:00 in the kitchen". */
export function cueText(h: Habit, habits: Habit[]): string {
  const parts: string[] = [];
  const anchor = stackAnchor(h, habits);
  if (anchor) parts.push(`After ${anchor}`);
  if (h.intention.trim()) parts.push(h.intention.trim());
  return parts.join(' · ');
}

/** "I will [habit] [intention]." The intention text is used exactly as written. */
export function intentionSentence(h: Habit): string | null {
  return willSentence(h.name, h.intention);
}

/** "I will [task] [intention]." for a task's when and where (D-46). */
export function taskIntentionSentence(t: Task): string | null {
  return willSentence(t.title, t.intention);
}

function willSentence(what: string, intention: string): string | null {
  const when = intention.trim().replace(/[.!]+$/, '');
  if (!when) return null;
  return `I will ${mid(what)} ${mid(when)}.`;
}

export function stackSentence(h: Habit, habits: Habit[]): string | null {
  const anchor = stackAnchor(h, habits);
  if (!anchor) return null;
  return `After ${mid(anchor)}, I will ${mid(h.name)}.`;
}

export function bundleSentence(h: Habit): string | null {
  const want = h.temptationBundle.trim();
  if (!want) return null;
  return `After ${mid(h.name)}, I will ${mid(want)}.`;
}

export const LAW_LABELS = {
  build: {
    obvious: ['Make it obvious', 'What cue will remind you? e.g. book on the pillow'],
    attractive: ['Make it attractive', 'How can you make it appealing?'],
    easy: ['Make it easy', 'How can you reduce friction?'],
    satisfying: ['Make it satisfying', 'How will you reward yourself right away?'],
  },
  break: {
    obvious: ['Make it invisible', 'How will you remove the cue?'],
    attractive: ['Make it unattractive', 'What are the downsides you want to remember?'],
    easy: ['Make it difficult', 'How can you add friction?'],
    satisfying: ['Make it unsatisfying', 'What makes slipping costly? e.g. an accountability partner'],
  },
} as const;

/** "Never miss twice" banner text (D-25), for `missed` periods in a row before today. */
export function missedMessage(h: Habit, missed: number): string {
  const weekly = h.frequency.type === 'perWeek';
  if (h.kind === 'break') {
    return missed === 1
      ? 'You slipped last time. Slipping once is an accident — don’t let it happen twice.'
      : `You’ve slipped ${missed} days in a row. Today is a fresh start: make the cue invisible and the habit difficult.`;
  }
  if (missed === 1) {
    return weekly
      ? 'You missed last week’s target. Missing once is an accident — never miss twice.'
      : 'You missed last time. Missing once is an accident — never miss twice.';
  }
  const unit = weekly ? 'weeks' : 'times';
  const small = h.twoMinute.trim() ? ` Even the two-minute version (“${h.twoMinute.trim()}”) counts.` : '';
  return `You’ve missed ${missed} ${unit} in a row. Forget the streak — just show up today.${small}`;
}
