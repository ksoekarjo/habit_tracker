<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { app, deleteTask, newTask, saveIdentity, saveTask } from '../lib/store.svelte';
  import { taskIntentionSentence } from '../lib/text';
  import { addDays, formatDay } from '../lib/dates';
  import { back, go } from '../lib/router.svelte';
  import type { Task } from '../lib/types';

  let { id, habitId }: { id: string | null; habitId: string | null } = $props();

  const original = untrack(() => (id ? app.tasks.find((t) => t.id === id) : undefined));
  const isNew = !original;
  onMount(() => {
    if (id && !original) go('/tasks', { replace: true });
  });

  let t = $state<Task>(
    original
      ? structuredClone($state.snapshot(original))
      : untrack(() => {
          // A task added from a habit page gets that habit and, by default, its identity.
          const habit = habitId ? app.habits.find((h) => h.id === habitId) : undefined;
          return newTask({ habitId: habit?.id ?? null, identityId: habit?.identityId ?? null });
        }),
  );

  let identityChoice = $state(t.identityId ?? '');
  let newIdentity = $state('');
  let error = $state('');

  const fallback = $derived(t.habitId && isNew ? `/habit/${t.habitId}` : '/tasks');
  const tomorrow = $derived(addDays(app.today, 1));

  async function save() {
    error = '';
    if (!t.title.trim()) return (error = 'Give the task a name.');
    if (identityChoice === '__new' && !newIdentity.trim()) return (error = 'Write the identity statement, or pick none.');
    t.title = t.title.trim();
    if (identityChoice === '__new') t.identityId = await saveIdentity(newIdentity.trim());
    else t.identityId = identityChoice || null;
    await saveTask(t);
    back(fallback);
  }

  async function toggleDone() {
    t.doneAt = t.doneAt ? null : app.today;
    await saveTask({ ...$state.snapshot(original!), doneAt: t.doneAt });
  }

  async function remove() {
    if (!confirm(`Delete “${original?.title}”? This cannot be undone.`)) return;
    await deleteTask(t.id);
    go('/tasks', { replace: true });
  }
</script>

<header class="row">
  <button class="icon" onclick={() => back(fallback)} aria-label="Back">←</button>
  <h1 class="spacer">{isNew ? 'New task' : 'Edit task'}</h1>
</header>

{#if !isNew && t.doneAt}
  <p class="done-note">✓ Done on {formatDay(t.doneAt)}</p>
{/if}

<form class="stack" onsubmit={(e) => { e.preventDefault(); save(); }}>
  <label>
    Task
    <input bind:value={t.title} placeholder="e.g. Sign up for the 10K run" required />
  </label>
  <p class="hint">For things that are important but not urgent, done once. Anything that repeats is better as a habit.</p>

  <fieldset class="card stack">
    <legend>Who does this make you?</legend>
    <select bind:value={identityChoice} aria-label="Identity">
      <option value="">No identity</option>
      {#each app.identities as i (i.id)}<option value={i.id}>I am a person who {i.statement}</option>{/each}
      <option value="__new">+ New identity…</option>
    </select>
    {#if identityChoice === '__new'}
      <label>
        I am the type of person who…
        <input bind:value={newIdentity} placeholder="e.g. runs" />
      </label>
    {/if}
    <label>
      Supports habit <span class="hint">(optional)</span>
      <select bind:value={t.habitId}>
        <option value={null}>No habit</option>
        {#each app.activeHabits as h (h.id)}<option value={h.id}>{h.name}</option>{/each}
      </select>
    </label>
  </fieldset>

  <fieldset class="card stack">
    <legend>When</legend>
    <div class="seg" role="radiogroup" aria-label="Plan">
      <button type="button" role="radio" aria-checked={t.plannedFor === null} class:on={t.plannedFor === null} onclick={() => (t.plannedFor = null)}>Not planned</button>
      <button type="button" role="radio" aria-checked={t.plannedFor === app.today} class:on={t.plannedFor === app.today} onclick={() => (t.plannedFor = app.today)}>Today</button>
      <button type="button" role="radio" aria-checked={t.plannedFor === tomorrow} class:on={t.plannedFor === tomorrow} onclick={() => (t.plannedFor = tomorrow)}>Tomorrow</button>
    </div>
    <label>
      Or plan for <span class="hint">— it shows on Today from that day until done</span>
      <input type="date" value={t.plannedFor ?? ''} onchange={(e) => (t.plannedFor = e.currentTarget.value || null)} />
    </label>
    <label>
      When and where <span class="hint">— “I will [task] …”</span>
      <input bind:value={t.intention} placeholder="e.g. on Saturday morning at my desk" />
    </label>
    {#if t.intention.trim() && t.title.trim()}
      <p class="hint preview">{taskIntentionSentence(t)}</p>
    {/if}
  </fieldset>

  <label>
    Two-minute first step <span class="hint">— the smallest way to start</span>
    <input bind:value={t.firstStep} placeholder="e.g. Open the race website" />
  </label>

  <label>
    Note <span class="hint">(optional)</span>
    <textarea rows="3" bind:value={t.note}></textarea>
  </label>

  {#if error}<p class="tag bad" role="alert">{error}</p>{/if}

  <div class="row">
    <span class="spacer"></span>
    <button type="button" onclick={() => back(fallback)}>Cancel</button>
    <button type="submit" class="primary">{isNew ? 'Add task' : 'Save'}</button>
  </div>
</form>

{#if !isNew}
  <div class="row" style="margin-top: 24px">
    <button onclick={toggleDone}>{t.doneAt ? 'Mark as not done' : 'Mark as done'}</button>
    <span class="spacer"></span>
    <button class="danger" onclick={remove}>Delete</button>
  </div>
{/if}

<style>
  header h1 { margin: 0; }
  fieldset { border: 1px solid var(--line); margin: 0; }
  legend { font-weight: 700; padding: 0 4px; }
  .seg { display: flex; gap: 6px; }
  .seg button { flex: 1; padding: 10px 6px; }
  .seg button.on { background: var(--accent); color: var(--accent-text); border-color: var(--accent); font-weight: 600; }
  .preview { margin: -4px 0 0; font-style: italic; }
  .done-note { background: var(--accent-soft); border-radius: var(--radius); padding: 8px 12px; }
</style>
