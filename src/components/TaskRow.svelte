<script lang="ts">
  import { app, planTask, setTaskDone } from '../lib/store.svelte';
  import { daysWaiting, planLabel } from '../lib/tasks';
  import { go } from '../lib/router.svelte';
  import PlanPicker from './PlanPicker.svelte';
  import type { DateStr, Task } from '../lib/types';

  let {
    task,
    doneDate,
    context,
  }: {
    task: Task;
    /** The day a tick marks it done on (Today screen: the day being viewed). */
    doneDate: DateStr;
    /** 'today': shows how to start. 'list': shows planning info and a Plan button. */
    context: 'today' | 'list';
  } = $props();

  let picking = $state(false);
  const done = $derived(task.doneAt !== null);
  const plan = $derived(planLabel(task, app.today));
  const waiting = $derived(daysWaiting(task, app.today));
  const rolledOver = $derived(!done && task.plannedFor !== null && task.plannedFor < app.today);

  const label = $derived(
    [
      task.title,
      done ? 'done' : '',
      context === 'list' && plan ? `planned: ${plan}` : '',
      rolledOver && context === 'today' ? 'carried over' : '',
      !done && task.firstStep ? `first step: ${task.firstStep}` : '',
      waiting ? `waiting ${waiting} days` : '',
    ]
      .filter(Boolean)
      .join(', ') + '. Opens the task.',
  );
</script>

<li class="card item" class:done>
  <button
    class="check"
    class:on={done}
    onclick={() => setTaskDone(task.id, done ? null : doneDate)}
    aria-label={`${task.title}: ${done ? 'done, tap to undo' : 'mark done'}`}
  >
    {done ? '✓' : ''}
  </button>

  <button class="body" onclick={() => go(`/task/${task.id}`)} aria-label={label}>
    <span class="name">{task.title}</span>
    {#if !done && task.firstStep}
      <span class="small muted">Start: {task.firstStep}</span>
    {:else if !done && context === 'today' && task.intention}
      <span class="small muted">{task.intention}</span>
    {/if}
    <span class="tags">
      {#if context === 'list' && plan && !done}<span class="tag" class:warn={rolledOver}>{plan}</span>{/if}
      {#if context === 'today' && rolledOver}<span class="tag warn">{plan}</span>{/if}
      {#if waiting}<span class="tag warn">Waiting {waiting} days — plan it?</span>{/if}
    </span>
  </button>

  {#if context === 'list' && !done}
    <button class="mini" onclick={() => (picking = true)} aria-label={`Plan ${task.title}`}>Plan</button>
  {/if}
</li>

{#if picking}
  <PlanPicker
    {task}
    onclose={() => (picking = false)}
    onpick={(d) => {
      picking = false;
      planTask(task.id, d);
    }}
  />
{/if}

<style>
  .item { display: flex; align-items: center; gap: 12px; padding: 10px 12px; }
  .check {
    flex: none;
    width: 36px;
    height: 36px;
    border-radius: 9px;
    border: 2px solid var(--accent);
    background: transparent;
    color: var(--accent);
    font-weight: 700;
    padding: 0;
  }
  .check.on { background: var(--accent); color: var(--accent-text); }
  .body {
    flex: 1;
    min-width: 0;
    text-align: left;
    background: none;
    border: none;
    padding: 2px 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .name { font-weight: 600; overflow-wrap: anywhere; }
  .done .name { text-decoration: line-through; color: var(--muted); }
  .tags { display: flex; flex-wrap: wrap; gap: 4px; }
  .tags:empty { display: none; }
  .mini { padding: 4px 10px; font-size: 0.8rem; }
</style>
