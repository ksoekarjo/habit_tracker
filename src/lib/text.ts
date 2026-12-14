import type { Habit } from './types';

/** Lowercase the first letter for use mid-sentence, unless it looks like an acronym or name. */
function mid(s: string): string {
  const t = s.trim();
  return /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
}

export function stackAnchor(h: Habit, habits: Habit[]): string {
  if (h.stackAfterHabitId) return habits.find((x) => x.id === h.stackAfterHabitId)?.name ?? '';
  return h.stackAfterText.trim();
}

/** Short cue shown on the Today screen: "After coffee · 7:00 · kitchen". */
export function cueText(h: Habit, habits: Habit[]): string {
  const parts: string[] = [];
  const anchor = stackAnchor(h, habits);
  if (anchor) parts.push(`After ${anchor}`);
  if (h.intentionTime.trim()) parts.push(h.intentionTime.trim());
  if (h.intentionLocation.trim()) parts.push(h.intentionLocation.trim());
  return parts.join(' · ');
}

export function intentionSentence(h: Habit): string | null {
  const t = h.intentionTime.trim();
  const l = h.intentionLocation.trim();
  if (!t && !l) return null;
  return `I will ${mid(h.name)}${t ? ` at ${t}` : ''}${l ? ` in ${l}` : ''}.`;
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
