<script lang="ts">
  import { app, dismissWeeklyPlanning, setCheckIn } from '../lib/store.svelte';
  import { isOpen, showWeeklyPlanning, tasksForDay } from '../lib/tasks';
  import TaskRow from '../components/TaskRow.svelte';
  import { addDays, formatDay } from '../lib/dates';
  import { daySuccess, doneInWeek, isDone, isScheduled, missedBefore, periods, streaks } from '../lib/logic';
  import { cueText } from '../lib/text';
  import { go } from '../lib/router.svelte';
  import DayEditor from '../components/DayEditor.svelte';
  import type { Habit } from '../lib/types';

  /** 0 = today, -1 = yesterday … Follows the real date across midnight. */
  let offset = $state(0);
  const date = $derived(addDays(app.today, offset));
  const isToday = $derived(offset === 0);
  let editing = $state<Habit | null>(null);

  const rows = $derived(
    app.activeHabits
      .filter((h) => isScheduled(h, date))
      .map((h) => {
        const cis = app.cis(h.id);
        const ci = cis.get(date);
        const ps = periods(h, cis, app.today);
        return {
          h,
          ci,
          ok: daySuccess(h, ci),
          streak: streaks(h, ps),
          missed: isToday ? missedBefore(h, ps, app.today, cis) : 0,
          week: h.frequency.type === 'perWeek' ? { done: doneInWeek(h, cis, date), target: h.frequency.times } : null,
          cue: cueText(h, app.habits),
        };
      }),
  );
  const doneCount = $derived(rows.filter((r) => r.ok).length);

  // Tasks (D-43, D-44): planned for today or carried over, plus done today; a past day shows what was done.
  const dayTasks = $derived(tasksForDay(app.tasks, date, app.today));
  const openTasks = $derived(app.tasks.filter(isOpen).length);
  const planningPrompt = $derived(isToday && showWeeklyPlanning(app.tasks, app.today, app.meta.planningDismissedOn));

  /** Spoken label for a row's main area, which opens the day editor. */
  function rowLabel(r: (typeof rows)[number]): string {
    const parts = [r.h.name];
    if (r.h.kind === 'break') parts.push(r.ok ? 'avoided so far' : 'slipped');
    else if (r.cue) parts.push(r.cue);
    if (r.missed > 0) parts.push(r.missed === 1 ? 'missed last time, never miss twice' : `missed ${r.missed} times in a row`);
    if (r.week) parts.push(`${r.week.done} of ${r.week.target} this week`);
    if (r.ci?.status === 'twoMinute') parts.push('two-minute version done');
    if (r.ci?.note) parts.push('has a note');
    return `${parts.join(', ')}. Opens status and note.`;
  }

  function toggle(h: Habit) {
    const ci = app.cis(h.id).get(date);
    if (h.kind === 'build') setCheckIn(h.id, date, isDone(ci) ? null : 'done');
    else setCheckIn(h.id, date, ci?.status === 'slip' ? null : 'slip');
  }
</script>

<header class="row">
  <button class="icon" onclick={() => offset--} aria-label="Previous day">‹</button>
  <div class="spacer title">
    <h1>{isToday ? 'Today' : offset === -1 ? 'Yesterday' : formatDay(date)}</h1>
    <span class="muted small">{isToday || offset === -1 ? formatDay(date) : 'Editing a past day'}</span>
  </div>
  <button class="icon" onclick={() => offset++} disabled={isToday} aria-label="Next day">›</button>
</header>

{#if app.backupDue && isToday}
  <div class="banner row" style="margin-top: 12px">
    <span class="spacer">Your data only lives on this device. Time for a backup.</span>
    <button onclick={() => go('/settings')}>Back up</button>
  </div>
{/if}

{#if planningPrompt}
  <div class="banner plan" style="margin-top: 12px">
    <p><strong>Plan your week.</strong> Pick one or two tasks for the coming days — important things rarely feel urgent.</p>
    <div class="row">
      <span class="spacer"></span>
      <button class="link" onclick={dismissWeeklyPlanning}>Not now</button>
      <button class="primary" onclick={() => go('/tasks')}>Plan tasks</button>
    </div>
  </div>
{/if}

{#if app.activeHabits.length === 0}
  <div class="empty">
    <p><strong>Every action is a vote for the type of person you wish to become.</strong></p>
    <p class="muted">Start with one small habit.</p>
    <p><button class="primary" onclick={() => go('/new')}>Create your first habit</button></p>
  </div>
{:else if rows.length === 0}
  <p class="empty muted">Nothing scheduled for this day.</p>
{:else}
  <div class="progress" aria-label={`${doneCount} of ${rows.length} done`}>
    <div class="bar" style:width={`${(doneCount / rows.length) * 100}%`}></div>
  </div>
  <p class="muted small">{doneCount} of {rows.length} on track</p>

  <ul class="list">
    {#each rows as r (r.h.id)}
      <li class="card item" class:ok={r.ok && r.h.kind === 'build'}>
        <button
          class="check"
          class:done={r.ok}
          class:two={r.ci?.status === 'twoMinute'}
          class:break={r.h.kind === 'break'}
          class:slip={r.ci?.status === 'slip'}
          onclick={() => toggle(r.h)}
          aria-label={r.h.kind === 'build'
            ? `${r.h.name}: ${r.ok ? 'done, tap to undo' : 'mark done'}`
            : `${r.h.name}: ${r.ok ? 'avoided, tap to log a slip' : 'slipped, tap to undo'}`}
        >
          {#if r.h.kind === 'build'}{r.ok ? '✓' : ''}{:else}{r.ok ? '✓' : '✕'}{/if}
        </button>

        <button class="body" onclick={() => (editing = r.h)} aria-label={rowLabel(r)}>
          <span class="name">{r.h.name}</span>
          {#if r.h.kind === 'break'}
            <span class="small" class:bad={!r.ok}>{r.ok ? 'Avoided so far · tap ✓ if you slipped' : 'Slipped · tap to undo'}</span>
          {:else if r.cue}
            <span class="small muted">{r.cue}</span>
          {/if}
          <span class="tags">
            {#if r.missed > 0}
              <span class="tag warn">{r.missed === 1 ? 'Never miss twice' : `Missed ${r.missed}× — get back on track`}</span>
            {/if}
            {#if r.week}
              <span class="tag" class:warn={r.week.done < r.week.target}>{r.week.done}/{r.week.target} this week</span>
            {/if}
            {#if r.ci?.status === 'twoMinute'}<span class="tag">two-minute version</span>{/if}
            {#if r.ci?.note}<span class="tag">note</span>{/if}
          </span>
        </button>

        <div class="side">
          {#if r.streak.current > 0}
            <span class="streak" role="img" aria-label={`Current streak: ${r.streak.current} ${r.streak.unit}`} title="Current streak"
              >🔥 {r.streak.current}<small>{r.streak.unit === 'weeks' ? 'w' : 'd'}</small></span
            >
          {/if}
          {#if r.h.kind === 'build' && !r.ok && r.h.twoMinute}
            <button
              class="mini"
              onclick={() => setCheckIn(r.h.id, date, 'twoMinute')}
              title={r.h.twoMinute}
              aria-label={`${r.h.name}: mark two-minute version done (${r.h.twoMinute})`}>2 min</button
            >
          {/if}
        </div>
      </li>
    {/each}
  </ul>
{/if}

{#if dayTasks.length}
  <h2>{isToday ? 'Today’s tasks' : 'Tasks done'}</h2>
  <ul class="list">
    {#each dayTasks as t (t.id)}<TaskRow task={t} doneDate={date} context="today" />{/each}
  </ul>
{:else if isToday && openTasks > 0}
  <p class="small muted tasks-hint">
    No task planned for today. <button class="link small" onclick={() => go('/tasks')}>Pick one?</button>
  </p>
{/if}

{#if editing}
  <DayEditor habit={editing} {date} onclose={() => (editing = null)} showOpenLink />
{/if}

<style>
  header .title { text-align: center; }
  .plan { border-color: var(--accent); background: var(--accent-soft); }
  .plan p { margin: 0 0 6px; }
  .tasks-hint { margin-top: 20px; }
  header h1 { margin: 0; }
  .progress { height: 6px; background: var(--line); border-radius: 99px; overflow: hidden; margin-top: 16px; }
  .bar { height: 100%; background: var(--accent); transition: width 0.25s; }
  .list { list-style: none; padding: 0; margin: 12px 0 0; display: flex; flex-direction: column; gap: 10px; }
  .item { display: flex; align-items: center; gap: 12px; padding: 10px 12px; }
  .check {
    flex: none;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: 2px solid var(--accent);
    background: transparent;
    font-size: 1.25rem;
    font-weight: 700;
    padding: 0;
    color: var(--accent);
  }
  .check.done { background: var(--accent); color: var(--accent-text); }
  .check.two { background: linear-gradient(135deg, var(--accent) 50%, var(--accent-soft) 50%); }
  .check.break.done { background: var(--accent-soft); color: var(--accent); }
  .check.slip { background: var(--bad); border-color: var(--bad); color: #fff; }
  .body {
    flex: 1;
    min-width: 0;
    text-align: left;
    background: none;
    border: none;
    padding: 4px 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .name { font-weight: 600; }
  .bad { color: var(--bad); }
  .tags { display: flex; flex-wrap: wrap; gap: 4px; }
  .tags:empty { display: none; }
  .side { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
  .streak { font-weight: 600; white-space: nowrap; }
  .streak small { font-weight: 400; color: var(--muted); margin-left: 1px; }
  .mini { padding: 4px 8px; font-size: 0.8rem; }
</style>
