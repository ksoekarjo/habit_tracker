# Habit Tracker — Design Decisions

A living record of requirements and design decisions. Update it as decisions change.
Each decision has an ID (D-xx) so it can be referenced later. When a decision changes,
strike it through (~~like this~~), add the new decision with a new ID, and note it in
the change log.

_Last updated: 2026-12-14_

## 1. Context & goals

- Personal habit tracker for a single user.
- Based on the methods from *Atomic Habits* (James Clear).
- Must work on an Android phone. Linux laptop is nice to have, but not if it adds a lot of complexity.

## 2. Decisions

### Platform & infrastructure

| ID | Decision | Rationale |
|----|----------|-----------|
| D-01 | Single user, personal use only. No accounts or login. | Initial brief |
| D-02 | Build as a **Progressive Web App (PWA)**: installable on the Android home screen, works offline. | One codebase. Also opens in a browser on Linux, so the laptop costs nothing extra. |
| D-03 | **Phone only, no sync.** Data is stored locally on the device (IndexedDB). The laptop can open the app but has its own separate data. | Avoids a backend. Sync can be added later (see open questions). |
| D-04 | **Hosted on GitHub Pages** (static, HTTPS). Only the app code is public; habit data never leaves the phone. | Free, and HTTPS is required for PWA install. |
| ~~D-05~~ | ~~Svelte 5 + TypeScript + Vite 6 … pinned to versions that run on Node 18.~~ Superseded by D-08. | |
| D-08 | **Tech stack**: Svelte 5 + TypeScript 6 + Vite 8, IndexedDB via Dexie 4, vite-plugin-pwa 2 for offline/install, Vitest 5 for unit tests. Node ≥ 22.12; laptop and CI use Node 26 LTS (NodeSource apt repo). | Node upgraded from apt's 18 on 2026-12-14; current tooling, no build workarounds. TypeScript 7 waits on svelte-check support (needs 7.1+). |
| D-09 | **App updates ask first**: when a new version is deployed, a banner offers "Update"; the app never reloads by itself. | An automatic reload could discard a half-filled form. |
| D-06 | **Backup: manual JSON export/import**, plus a gentle in-app reminder if there has been no export for 14 days. | Browser storage can be wiped. Export/import also lets data be moved to the laptop by hand. |
| D-07 | **No reminders/notifications.** Cues come from habit stacking and implementation intentions. | Reliable scheduled notifications need a push server, which conflicts with D-03. |

### Habit model

| ID | Decision | Rationale |
|----|----------|-----------|
| D-10 | Two habit kinds: **build** (good) and **break** (bad). No quantity habits (e.g. "20 pages") in v1. | User choice |
| D-11 | Frequencies: **daily**, **specific weekdays** (e.g. Mon/Wed/Fri), **X times per week**. No multiple-times-per-day. | User choice |
| D-12 | Each habit has optional Atomic Habits fields: **implementation intention** (~~separate time and location~~ one free-text field, see D-35), **habit stack** ("After [current habit], I will [new habit]"; the anchor can be another tracked habit or free text), **two-minute version**, **temptation bundle** ("After [need], I will [want]"). | User choice |
| D-13 | **Identities**: "I am the type of person who…" statements. Each habit belongs to zero or one identity, and each completion is shown as a "vote" for that identity. | Identity-based habits are central to the book |
| D-14 | **Four Laws notes** per habit: make it obvious / attractive / easy / satisfying. For break habits, the inverted forms: invisible / unattractive / difficult / unsatisfying. | User choice |
| D-15 | Doing only the **two-minute version counts as fully done** (keeps the streak). | "Showing up" matters most in the book |

### Tracking

| ID | Decision | Rationale |
|----|----------|-----------|
| D-20 | Build habits: tap to mark **done** for a day. | |
| D-21 | Break habits: a day counts as **avoided** by default; you can **log a slip**, with an optional note on the trigger. Streak = consecutive days without a slip. | User chose "both" |
| D-22 | **Any past day can be edited** from the calendar grid. | Fixing forgotten check-ins |
| D-23 | An optional **note per check-in** (what went well or what got in the way). | User choice |
| D-24 | **Streaks count scheduled periods**: weekday habits count scheduled days in a row (rest days don't break it). X/week habits count weeks in a row where the target was met. | User choice |
| D-25 | **Never miss twice**: if the last scheduled occurrence was missed, the habit is highlighted today with a "never miss twice" prompt. A single miss is framed as normal, not failure. For X/week habits the prompt clears once you've done the habit today, even if the weekly target isn't met yet. | User choice |

### Implementation details (v1)

| ID | Decision | Rationale |
|----|----------|-----------|
| D-26 | Break habits have no implementation intention, habit stack, two-minute version or temptation bundle. Only name, identity, schedule (daily or weekdays, not X/week) and the inverted Four Laws. | Those fields describe *doing* a habit. |
| D-27 | Past days are edited from the habit's calendar, and on Today with ‹ › day navigation. Days before the habit's **start date** can't be edited; move the start date earlier to fill in older days. | Keeps streak maths clear. |
| D-28 | X/week habits: a partial first week (started mid-week) is neither a success nor a miss. | Fairness. |
| D-29 | Identity votes: build = each day done (even off-schedule); break = each scheduled day without a slip. | Every action is a vote. |

### Screens

| ID | Decision | Rationale |
|----|----------|-----------|
| D-30 | **Today** (main screen): checklist of habits scheduled today, with "never miss twice" highlights and a progress indicator for X/week habits. | |
| D-31 | **Habit detail**: chain/calendar grid ("don't break the chain"), current and best streak, 30-day completion %, the Atomic Habits fields, and Four Laws notes. | |
| D-32 | **Identities**: list of identity statements with their vote counts. | |
| D-33 | **Habit Scorecard**: a separate awareness exercise. List your current daily routine and mark each item +, − or =. It is not tracked daily. | User choice |
| D-34 | **Settings**: export/import, manage/archive habits. | |
| D-35 | **Implementation intention is one free-text field** ("when and where"). The sentence is "I will [habit] [text]." with nothing added, e.g. "at 21:30 in bed" or "right after brushing my teeth, in the bathroom". Existing habits and v1 backups are converted to "at [time] in [location]". | Separate "at"/"in" fields were too restrictive (user feedback). |

### Tasks (v2)

One-off, important-but-not-urgent tasks next to habits (design session 2026-12-14). Status: **built** (2026-12-14).

| ID | Decision | Rationale |
|----|----------|-----------|
| D-40 | Add **one-off tasks** (option A of three considered: identity tasks / habit-setup tasks only / full to-do app). A task happens once; anything that repeats is a habit. No recurrence, priorities, projects or streaks. | Keeps the app focused on habits; avoids growing into a to-do app. |
| D-41 | A task links **optionally to one identity** (expected for almost all tasks) and **optionally to one habit** (e.g. a setup step for its four laws). | Habit-setup is common but not the only kind of task. |
| D-42 | **No deadlines or reminders.** Tasks are for important-but-not-urgent work; deadline-driven tasks stay elsewhere. | User handles deadlines well; the struggle is starting non-urgent work. Fits D-07. |
| D-43 | **Planned, not due**: you pick a task for a day (today or a coming day). **Today shows only tasks planned for today**, never the full list. | No backlog guilt on the main screen. |
| D-44 | An unfinished planned task **stays on Today** (rolls over) until done or unplanned. | The commitment doesn't silently disappear. |
| D-45 | Completing a task is **one identity vote** for its identity, on the day it was done. | "Every action is a vote" applies to one-off actions too. |
| D-46 | Task aids: optional **when and where** (free text, like D-35), optional **two-minute first step** (shown on Today), a **waiting-too-long nudge** for open tasks not planned for a while, and a **weekly planning prompt** on Today. | Implementation intentions and the two-minute rule target procrastination. |
| D-47 | **Done tasks are kept as history**, listed per identity (collapsed), and can be deleted. | Shows the votes you've cast. |
| D-48 | The **Scorecard tab is replaced by a Tasks tab** listing open tasks grouped by identity (plus "No identity"). The Scorecard stays, but moves out of the bottom bar. | Tasks are used daily; the Scorecard is an occasional exercise. |

Task details (defaults confirmed 2026-12-14):
- The Scorecard moves to a link on the Habits screen ("Habits Scorecard"), since it is about your current habits.
- Waiting-too-long nudge after **21 days** open without being planned.
- Weekly planning prompt shows on Today on **Sundays** while no tasks are planned for the coming week; it can be dismissed for that week.
- Tasks on Today appear in their own "Today's tasks" section below the habits; the habit progress bar stays habits-only.
- Viewing a past day on Today shows the tasks done that day.
- A habit's detail page lists its linked tasks.
- Data: a new `tasks` table in database schema v3 (see §5); backups include tasks.
- Built details: tasks are listed oldest first (no manual order). Ticking a task on a past day marks it done on that day. Deleting a habit or identity keeps its tasks and unlinks them. "Not now" on the planning prompt hides it for the rest of that Sunday.

## 3. Assumptions (defaults, change if wrong)

- A day runs from midnight to midnight in local time.
- Weeks start on Monday (affects X/week habits).
- Habits can be **archived** (hidden but history kept) as well as deleted.
- On the Today screen, habits are shown in an order you set by hand.
- Mobile-first layout; on the laptop it simply renders wider.
- Light and dark mode follow the system setting.

## 4. Open questions / possible later work

- Sync between phone and laptop (would reverse D-03). The simplest later option is file-based sync or a hosted backend.
- Quantity habits (e.g. pages, minutes); reconsider after v1.
- Reminders, if habit stacking alone turns out not to be enough.
- Habit contract (the book's accountability tool). Not requested for v1.
- Visual style / colour preferences (v1: green accent, follows system light/dark).
- Android back button closes the app's dialogs? (v1: it navigates back instead.)
- `npm audit`: 4 moderate warnings in glob/minimatch, used only by the service-worker generator at build time on our own file patterns. Recheck when vite-plugin-pwa/workbox update.

## 5. Data model (as built, `src/lib/types.ts`)

```
Identity    { id, statement, createdAt }
Habit       { id, name, kind: build|break, identityId|null, frequency: {type: daily} | {type: weekdays, days[0=Mon..6]} | {type: perWeek, times},
              intention, stackAfterHabitId|null, stackAfterText, twoMinute, temptationBundle,
              laws: {obvious, attractive, easy, satisfying}, startDate, order, archived, createdAt }
CheckIn     { id = "habitId|date", habitId, date (YYYY-MM-DD), status: done|twoMinute|slip|null (null = note only), note }
ScorecardItem { id, order, text, rating: + | - | = }
Task        { id, title, identityId|null, habitId|null, intention, firstStep, note,
              plannedFor: date|null, doneAt: date|null, createdAt }
Meta        { key, value }   — keys: firstUseAt, lastExportAt, planningDismissedOn
```

Break-habit days with no `slip` record count as avoided (D-21). Backup files are JSON with `app: "habit-tracker"` and `schemaVersion` (currently 3; version 1 files are migrated on import, and files before version 3 have no tasks).

## 6. Code map

- `src/lib/logic.ts`: schedules, streaks, never-miss-twice, completion rate, votes (pure; tested in `logic.test.ts`)
- `src/lib/tasks.ts`: which tasks show on a day, waiting nudge, weekly planning prompt, task votes (pure; tested in `tasks.test.ts`)
- `src/lib/db.ts`: Dexie schema, export/import (tested in `db.test.ts`)
- `src/lib/store.svelte.ts`: app state and all write actions
- `src/screens/*`: Today, Habits, HabitDetail, HabitForm, Tasks, TaskForm, Identities, Scorecard, Settings
- `src/components/TaskRow.svelte`, `PlanPicker.svelte`: task row (Today, Tasks, habit page) and the plan-a-day dialog
- `.github/workflows/deploy.yml`: test, build and deploy to GitHub Pages on push to `main`

## 7. Change log

- 2026-12-14: File created from the initial brief.
- 2026-12-14: Design session 1: platform, sync, habit model, Atomic Habits features, tracking, screens, hosting, backup.
- 2026-12-14: v1 built. D-05 confirmed; D-26 to D-29 added.
- 2026-12-14: Node 18 → 26; tooling upgraded. D-05 superseded by D-08.
- 2026-12-14: Pre-publish review fixes: back navigation after create/delete and from deep links, GitHub Actions bumped, X/week never-miss-twice clarified in D-25, D-09 added, clearer backup error.
- 2026-12-14: Never-miss-twice banner wording now fits repeated misses (and suggests the two-minute version); screen-reader labels on the Today screen.
- 2026-12-14: D-35: time and location merged into one free-text intention field (database schema v2, with migration).
- 2026-12-14: Design session 2: one-off identity tasks agreed as D-40 to D-48, defaults confirmed (not built yet).
- 2026-12-14: Tasks built (D-40 to D-48): Tasks tab replaces Scorecard tab, Scorecard linked from Habits, database schema v3.
