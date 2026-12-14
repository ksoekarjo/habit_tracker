/** Local calendar date, formatted YYYY-MM-DD. */
export type DateStr = string;

export type HabitKind = 'build' | 'break';

/** Weekday numbers: 0 = Monday … 6 = Sunday. */
export type Frequency =
  | { type: 'daily' }
  | { type: 'weekdays'; days: number[] }
  | { type: 'perWeek'; times: number };

/** Four Laws of Behaviour Change. For break habits these hold the inverted forms
 *  (invisible / unattractive / difficult / unsatisfying). */
export interface FourLaws {
  obvious: string;
  attractive: string;
  easy: string;
  satisfying: string;
}

export interface Habit {
  id: string;
  name: string;
  kind: HabitKind;
  identityId: string | null;
  frequency: Frequency;
  /** Implementation intention, free text: "I will [name] [intention]."
   *  e.g. "at 21:30 in bed" or "after lunch, at my desk". Nothing is added to it. */
  intention: string;
  /** Habit stacking: "After [anchor], I will [name]." Anchor is a habit or free text. */
  stackAfterHabitId: string | null;
  stackAfterText: string;
  /** Scaled-down version; counts fully as done (D-15). */
  twoMinute: string;
  /** Temptation bundling: "After [name], I will [temptationBundle]." */
  temptationBundle: string;
  laws: FourLaws;
  /** First day the habit is tracked. Days before it are not counted. */
  startDate: DateStr;
  order: number;
  archived: boolean;
  createdAt: string;
}

export type CheckInStatus = 'done' | 'twoMinute' | 'slip';

/** One record per habit per day. A record with status null only holds a note. */
export interface CheckIn {
  id: string;
  habitId: string;
  date: DateStr;
  status: CheckInStatus | null;
  note: string;
}

export interface Identity {
  id: string;
  /** Completes "I am the type of person who …" */
  statement: string;
  createdAt: string;
}

export type Rating = '+' | '-' | '=';

export interface ScorecardItem {
  id: string;
  text: string;
  rating: Rating | null;
  order: number;
}

export interface MetaEntry {
  key: string;
  value: string;
}

/** One-off task (D-40): happens once, has no deadline, can be planned for a day. */
export interface Task {
  id: string;
  title: string;
  /** Optional identity this task is a vote for (D-41, D-45). */
  identityId: string | null;
  /** Optional habit this task supports, e.g. a setup step for its four laws (D-41). */
  habitId: string | null;
  /** Free-text when and where: "I will [title] [intention]." (D-46) */
  intention: string;
  /** Two-minute first step that makes starting easy (D-46). */
  firstStep: string;
  note: string;
  /** Day you plan to do it; null = not planned. Shown on Today from that day until done (D-43, D-44). */
  plannedFor: DateStr | null;
  /** Day it was done; null = open. */
  doneAt: DateStr | null;
  createdAt: string;
}
