<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { app, deleteHabit, newHabit, saveHabit, saveIdentity } from '../lib/store.svelte';
  import { intentionSentence, LAW_LABELS } from '../lib/text';
  import { WEEKDAY_SHORT } from '../lib/dates';
  import { back, go } from '../lib/router.svelte';
  import type { Frequency, Habit } from '../lib/types';

  let { id }: { id: string | null } = $props();

  const original = untrack(() => (id ? app.habits.find((h) => h.id === id) : undefined));
  const isNew = !original;
  // An edit link to a habit that no longer exists (e.g. deleted): don't show a blank form.
  onMount(() => {
    if (id && !original) go('/habits', { replace: true });
  });
  let h = $state<Habit>(original ? structuredClone($state.snapshot(original)) : newHabit());

  // Frequency is edited through separate fields so switching type keeps the other values.
  let freqType = $state<Frequency['type']>(h.frequency.type);
  let days = $state<number[]>(h.frequency.type === 'weekdays' ? [...h.frequency.days] : [0, 1, 2, 3, 4]);
  let times = $state(h.frequency.type === 'perWeek' ? h.frequency.times : 3);

  let identityChoice = $state(h.identityId ?? '');
  let newIdentity = $state('');
  let stackChoice = $state(h.stackAfterHabitId ?? (h.stackAfterText ? '__text' : ''));
  let error = $state('');

  const otherHabits = $derived(app.activeHabits.filter((x) => x.id !== h.id && x.kind === 'build'));
  const laws = $derived(LAW_LABELS[h.kind]);

  $effect(() => {
    if (h.kind === 'break' && freqType === 'perWeek') freqType = 'daily';
  });

  function toggleDay(d: number) {
    days = days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort();
  }

  async function save() {
    error = '';
    if (!h.name.trim()) return (error = 'Give the habit a name.');
    if (freqType === 'weekdays' && days.length === 0) return (error = 'Pick at least one weekday.');
    if (identityChoice === '__new' && !newIdentity.trim()) return (error = 'Write the identity statement, or pick none.');

    h.name = h.name.trim();
    h.frequency =
      freqType === 'daily'
        ? { type: 'daily' }
        : freqType === 'weekdays'
          ? { type: 'weekdays', days: [...days] }
          : { type: 'perWeek', times: Math.min(7, Math.max(1, Math.round(times))) };

    if (identityChoice === '__new') h.identityId = await saveIdentity(newIdentity.trim());
    else h.identityId = identityChoice || null;

    if (h.kind === 'build') {
      h.stackAfterHabitId = stackChoice && stackChoice !== '__text' ? stackChoice : null;
      if (stackChoice !== '__text') h.stackAfterText = '';
    } else {
      // Cues, stacking, two-minute and bundling describe doing a habit; not used for break habits.
      Object.assign(h, { intention: '', stackAfterHabitId: null, stackAfterText: '', twoMinute: '', temptationBundle: '' });
    }

    await saveHabit(h);
    // Replace the form in history, so going back from the new habit doesn't reopen an empty form.
    if (isNew) go(`/habit/${h.id}`, { replace: true });
    else back(`/habit/${h.id}`);
  }

  async function toggleArchive() {
    h.archived = !h.archived;
    await saveHabit({ ...$state.snapshot(original!), archived: h.archived });
    go(h.archived ? '/habits' : `/habit/${h.id}`, { replace: true });
  }

  async function remove() {
    if (!confirm(`Delete “${original?.name}” and all its history? This cannot be undone. (Archiving keeps the history.)`)) return;
    await deleteHabit(h.id);
    go('/habits', { replace: true });
  }
</script>

<header class="row">
  <button class="icon" onclick={() => back(isNew ? '/habits' : `/habit/${h.id}`)} aria-label="Back">←</button>
  <h1 class="spacer">{isNew ? 'New habit' : 'Edit habit'}</h1>
</header>

<form class="stack" onsubmit={(e) => { e.preventDefault(); save(); }}>
  <div class="seg" role="radiogroup" aria-label="Habit type">
    <button type="button" role="radio" aria-checked={h.kind === 'build'} class:on={h.kind === 'build'} onclick={() => (h.kind = 'build')}>
      Build a good habit
    </button>
    <button type="button" role="radio" aria-checked={h.kind === 'break'} class:on={h.kind === 'break'} onclick={() => (h.kind = 'break')}>
      Break a bad habit
    </button>
  </div>

  <label>
    {h.kind === 'build' ? 'Habit' : 'Habit to avoid'}
    <input bind:value={h.name} placeholder={h.kind === 'build' ? 'e.g. Read one chapter' : 'e.g. Phone in bed'} required />
  </label>

  <fieldset class="card">
    <legend>Identity</legend>
    <p class="hint">The goal is not to read a book, it is to become a reader. Who does this habit make you?</p>
    <select bind:value={identityChoice} aria-label="Identity">
      <option value="">No identity</option>
      {#each app.identities as i (i.id)}<option value={i.id}>I am a person who {i.statement}</option>{/each}
      <option value="__new">+ New identity…</option>
    </select>
    {#if identityChoice === '__new'}
      <label style="margin-top: 8px">
        I am the type of person who…
        <input bind:value={newIdentity} placeholder="e.g. reads every day" />
      </label>
    {/if}
  </fieldset>

  <fieldset class="card">
    <legend>How often</legend>
    <div class="seg">
      <button type="button" class:on={freqType === 'daily'} onclick={() => (freqType = 'daily')}>Every day</button>
      <button type="button" class:on={freqType === 'weekdays'} onclick={() => (freqType = 'weekdays')}>Some days</button>
      {#if h.kind === 'build'}
        <button type="button" class:on={freqType === 'perWeek'} onclick={() => (freqType = 'perWeek')}>× per week</button>
      {/if}
    </div>
    {#if freqType === 'weekdays'}
      <div class="days">
        {#each WEEKDAY_SHORT as w, d (w)}
          <button type="button" class:on={days.includes(d)} aria-pressed={days.includes(d)} onclick={() => toggleDay(d)}>{w}</button>
        {/each}
      </div>
    {:else if freqType === 'perWeek'}
      <label class="row" style="margin-top: 10px">
        <input type="number" min="1" max="7" bind:value={times} style="width: 80px" /> times per week, any days
      </label>
    {/if}
    <label style="margin-top: 10px">
      Start date <span class="hint">— days before this are not counted. Set it earlier to fill in past days.</span>
      <input type="date" bind:value={h.startDate} max={app.today} required />
    </label>
  </fieldset>

  {#if h.kind === 'build'}
    <fieldset class="card stack">
      <legend>Make it obvious: when and where</legend>
      <label>
        Implementation intention <span class="hint">— “I will [habit] …”</span>
        <input bind:value={h.intention} placeholder="e.g. at 21:30 in bed, or after lunch at my desk" />
      </label>
      {#if h.intention.trim() && h.name.trim()}
        <p class="hint preview">{intentionSentence(h)}</p>
      {/if}
      <label>
        Habit stack <span class="hint">— “After [current habit], I will [this habit].”</span>
        <select bind:value={stackChoice}>
          <option value="">No habit stack</option>
          {#each otherHabits as o (o.id)}<option value={o.id}>After: {o.name}</option>{/each}
          <option value="__text">After something else…</option>
        </select>
      </label>
      {#if stackChoice === '__text'}
        <label>After… <input bind:value={h.stackAfterText} placeholder="e.g. I pour my morning coffee" /></label>
      {/if}
    </fieldset>

    <fieldset class="card stack">
      <legend>Make it easy and attractive</legend>
      <label>
        Two-minute version <span class="hint">— doing only this still counts as done.</span>
        <input bind:value={h.twoMinute} placeholder="e.g. Read one page" />
      </label>
      <label>
        Temptation bundle <span class="hint">— “After [this habit], I will [something I want].”</span>
        <input bind:value={h.temptationBundle} placeholder="e.g. check social media" />
      </label>
    </fieldset>
  {/if}

  <details class="card" open={!isNew && Object.values(h.laws).some((v) => v)}>
    <summary><strong>Four laws</strong> <span class="hint">(optional)</span></summary>
    <div class="stack" style="margin-top: 10px">
      {#each Object.entries(laws) as [key, [label, hint]] (key)}
        <label>
          {label}
          <textarea rows="2" bind:value={h.laws[key as keyof typeof h.laws]} placeholder={hint}></textarea>
        </label>
      {/each}
    </div>
  </details>

  {#if error}<p class="tag bad" role="alert">{error}</p>{/if}

  <div class="row">
    <span class="spacer"></span>
    <button type="button" onclick={() => back(isNew ? '/habits' : `/habit/${h.id}`)}>Cancel</button>
    <button type="submit" class="primary">{isNew ? 'Create habit' : 'Save'}</button>
  </div>
</form>

{#if !isNew}
  <h2>Danger zone</h2>
  <div class="row">
    <button onclick={toggleArchive}>{h.archived ? 'Unarchive' : 'Archive'}</button>
    <button class="danger" onclick={remove}>Delete</button>
  </div>
  <p class="hint">Archiving hides the habit but keeps its history.</p>
{/if}

<style>
  header h1 { margin: 0; }
  fieldset { border: 1px solid var(--line); margin: 0; }
  legend { font-weight: 700; padding: 0 4px; }
  summary { cursor: pointer; }
  .seg { display: flex; gap: 6px; }
  .seg button { flex: 1; padding: 10px 6px; }
  .seg button.on, .days button.on { background: var(--accent); color: var(--accent-text); border-color: var(--accent); font-weight: 600; }
  .days { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; margin-top: 10px; }
  .days button { padding: 8px 0; font-size: 0.85rem; }
  .preview { margin: -4px 0 0; font-style: italic; }
</style>
