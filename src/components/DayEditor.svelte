<script lang="ts">
  import { untrack } from 'svelte';
  import Modal from './Modal.svelte';
  import { app, setCheckIn } from '../lib/store.svelte';
  import { formatDay } from '../lib/dates';
  import { go } from '../lib/router.svelte';
  import type { CheckInStatus, DateStr, Habit } from '../lib/types';

  let {
    habit,
    date,
    onclose,
    showOpenLink = false,
  }: { habit: Habit; date: DateStr; onclose: () => void; showOpenLink?: boolean } = $props();

  const existing = untrack(() => app.cis(habit.id).get(date));
  let status = $state<CheckInStatus | null>(existing?.status ?? null);
  let note = $state(existing?.note ?? '');

  const placeholder = $derived(
    habit.kind === 'break'
      ? status === 'slip'
        ? 'What triggered it? Where were you, how did you feel?'
        : 'What helped you avoid it?'
      : status
        ? 'What went well?'
        : 'What got in the way?',
  );

  async function save() {
    await setCheckIn(habit.id, date, status, note);
    onclose();
  }

  function openHabit() {
    // Read the id first: closing clears the parent's `habit`, and props are live.
    const id = habit.id;
    onclose();
    go(`/habit/${id}`);
  }
</script>

<Modal title={`${habit.name} · ${formatDay(date)}`} {onclose}>
  <div class="choices">
    {#if habit.kind === 'build'}
      <button class:selected={status === null} onclick={() => (status = null)}>Not done</button>
      <button class:selected={status === 'done'} onclick={() => (status = 'done')}>Done</button>
      {#if habit.twoMinute || status === 'twoMinute'}
        <button class:selected={status === 'twoMinute'} onclick={() => (status = 'twoMinute')}>
          Two-minute version
          {#if habit.twoMinute}<span class="hint">{habit.twoMinute}</span>{/if}
        </button>
      {/if}
    {:else}
      <button class:selected={status !== 'slip'} onclick={() => (status = null)}>Avoided</button>
      <button class:selected={status === 'slip'} class="slip" onclick={() => (status = 'slip')}>Slipped</button>
    {/if}
  </div>

  <label>
    Note <span class="hint">(optional)</span>
    <textarea bind:value={note} rows="3" {placeholder}></textarea>
  </label>

  <div class="row actions">
    {#if showOpenLink}
      <button class="link" onclick={openHabit}>Open habit →</button>
    {/if}
    <span class="spacer"></span>
    <button onclick={onclose}>Cancel</button>
    <button class="primary" onclick={save}>Save</button>
  </div>
</Modal>

<style>
  .choices { display: flex; flex-direction: column; gap: 8px; margin-bottom: 14px; }
  .choices button { text-align: left; display: flex; flex-direction: column; padding: 12px 14px; }
  .choices button.selected { border: 2px solid var(--accent); background: var(--accent-soft); font-weight: 600; }
  .choices button.slip.selected { border-color: var(--bad); background: var(--bad-soft); }
  .actions { margin-top: 16px; }
</style>
