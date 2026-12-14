<script lang="ts">
  import { app } from '../lib/store.svelte';
  import { completionRate, frequencyLabel, missedBefore, periods, streaks, votes } from '../lib/logic';
  import { bundleSentence, intentionSentence, LAW_LABELS, missedMessage, stackSentence } from '../lib/text';
  import { formatDay } from '../lib/dates';
  import { back, go } from '../lib/router.svelte';
  import MonthGrid from '../components/MonthGrid.svelte';
  import TaskRow from '../components/TaskRow.svelte';
  import { byCreated, isOpen } from '../lib/tasks';
  import DayEditor from '../components/DayEditor.svelte';
  import type { DateStr } from '../lib/types';

  let { id }: { id: string } = $props();

  const habit = $derived(app.habits.find((h) => h.id === id));
  // E.g. going back to a habit that was just deleted: leave instead of showing an empty page.
  $effect(() => {
    if (!habit) go('/habits', { replace: true });
  });
  let editingDate = $state<DateStr | null>(null);

  const stats = $derived.by(() => {
    if (!habit) return null;
    const cis = app.cis(habit.id);
    const ps = periods(habit, cis, app.today);
    return {
      streak: streaks(habit, ps),
      rate: completionRate(habit, ps, app.today),
      votes: votes(habit, cis, app.today),
      missed: missedBefore(habit, ps, app.today, cis),
    };
  });
  const identity = $derived(app.identities.find((i) => i.id === habit?.identityId));
  // Tasks that support this habit (D-41), open ones first.
  const linkedTasks = $derived(
    app.tasks
      .filter((t) => t.habitId === id)
      .sort((a, b) => Number(!isOpen(a)) - Number(!isOpen(b)) || byCreated(a, b)),
  );
  const notes = $derived(
    habit
      ? [...app.cis(habit.id).values()]
          .filter((c) => c.note.trim())
          .sort((a, b) => b.date.localeCompare(a.date))
          .slice(0, 10)
      : [],
  );
  const plan = $derived(
    habit
      ? [
          ['Implementation intention', intentionSentence(habit)],
          ['Habit stack', stackSentence(habit, app.habits)],
          ['Two-minute version', habit.twoMinute.trim() || null],
          ['Temptation bundle', bundleSentence(habit)],
        ].filter((p): p is [string, string] => !!p[1])
      : [],
  );
  const laws = $derived(
    habit
      ? (Object.keys(LAW_LABELS[habit.kind]) as (keyof typeof LAW_LABELS.build)[])
          .map((k) => [LAW_LABELS[habit.kind][k][0], habit.laws[k].trim()] as const)
          .filter(([, v]) => v)
      : [],
  );
</script>

{#if !habit || !stats}
  <p class="empty muted">Habit not found. <button class="link" onclick={() => go('/habits')}>Back to habits</button></p>
{:else}
  <header class="row">
    <button class="icon" onclick={() => back('/habits')} aria-label="Back">←</button>
    <h1 class="spacer">{habit.name}</h1>
    <button onclick={() => go(`/habit/${habit.id}/edit`)}>Edit</button>
  </header>
  <p class="muted small">
    {habit.kind === 'break' ? 'Breaking' : 'Building'} · {frequencyLabel(habit)} · since {formatDay(habit.startDate)}
    {#if habit.archived}· <span class="tag warn">archived</span>{/if}
  </p>

  {#if identity}
    <p class="identity">
      Every {habit.kind === 'break' ? 'day you resist' : 'time you do this'} is a vote for
      <strong>“I am a person who {identity.statement}”</strong>
    </p>
  {/if}

  {#if stats.missed > 0}
    <p class="banner">{missedMessage(habit, stats.missed)}</p>
  {/if}

  <div class="stats">
    <div class="card"><b>{stats.streak.current}</b><span>current streak ({stats.streak.unit})</span></div>
    <div class="card"><b>{stats.streak.best}</b><span>best streak</span></div>
    <div class="card">
      <b>{stats.rate === null ? '–' : `${Math.round(stats.rate * 100)}%`}</b>
      <span>{habit.frequency.type === 'perWeek' ? 'last 4 weeks' : 'last 30 days'}</span>
    </div>
    <div class="card"><b>{stats.votes}</b><span>identity votes</span></div>
  </div>

  <section class="card" style="margin-top: 12px">
    <MonthGrid {habit} onpick={(d) => (editingDate = d)} />
  </section>

  {#if plan.length}
    <h2>Plan</h2>
    <div class="card stack">
      {#each plan as [label, text] (label)}
        <div><span class="small muted">{label}</span><br />{text}</div>
      {/each}
    </div>
  {/if}

  {#if laws.length}
    <h2>Four laws</h2>
    <div class="card stack">
      {#each laws as [label, text] (label)}
        <div><span class="small muted">{label}</span><br />{text}</div>
      {/each}
    </div>
  {/if}

  {#if !plan.length && !laws.length}
    <p class="muted small" style="margin-top: 16px">
      Tip: <button class="link" onclick={() => go(`/habit/${habit.id}/edit`)}>add a plan</button> —
      {habit.kind === 'build'
        ? 'an implementation intention or habit stack makes the habit obvious.'
        : 'use the four laws in reverse: make it invisible, unattractive, difficult and unsatisfying.'}
    </p>
  {/if}

  <h2>Tasks</h2>
  {#if linkedTasks.length}
    <ul class="tasks">
      {#each linkedTasks as t (t.id)}<TaskRow task={t} doneDate={app.today} context="list" />{/each}
    </ul>
  {:else}
    <p class="muted small">
      One-off steps that help this habit, like {habit.kind === 'build' ? 'buying the gear or setting up your space' : 'removing a trigger'}.
    </p>
  {/if}
  <button onclick={() => go(`/task/new/habit/${habit.id}`)}>+ Add task</button>

  {#if notes.length}
    <h2>Recent notes</h2>
    <ul class="notes">
      {#each notes as n (n.id)}
        <li>
          <button class="link small" onclick={() => (editingDate = n.date)}>{formatDay(n.date)}</button>
          {#if n.status === 'slip'}<span class="tag bad">slip</span>{/if}
          <p>{n.note}</p>
        </li>
      {/each}
    </ul>
  {/if}

  {#if editingDate}
    <DayEditor {habit} date={editingDate} onclose={() => (editingDate = null)} />
  {/if}
{/if}

<style>
  header h1 { margin: 0; overflow-wrap: anywhere; }
  .identity { background: var(--accent-soft); border-radius: var(--radius); padding: 10px 14px; }
  .stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-top: 12px; }
  @media (min-width: 560px) { .stats { grid-template-columns: repeat(4, 1fr); } }
  .stats .card { display: flex; flex-direction: column; padding: 10px 12px; }
  .stats b { font-size: 1.5rem; }
  .stats span { font-size: 0.8rem; color: var(--muted); }
  .notes { list-style: none; padding: 0; }
  .tasks { list-style: none; padding: 0; margin: 0 0 10px; display: flex; flex-direction: column; gap: 8px; }
  .notes li { border-bottom: 1px solid var(--line); padding: 6px 0; }
  .notes p { margin: 2px 0 4px; white-space: pre-wrap; }
</style>
