<script lang="ts">
  import Modal from './Modal.svelte';
  import { app } from '../lib/store.svelte';
  import { addDays, formatDay } from '../lib/dates';
  import type { DateStr, Task } from '../lib/types';

  let { task, onpick, onclose }: { task: Task; onpick: (d: DateStr | null) => void; onclose: () => void } = $props();

  let custom = $state(addDays(app.today, 2));
</script>

<Modal title={`Plan “${task.title}”`} {onclose}>
  <p class="muted small">Pick a day to do it. It shows on Today from that day until it's done.</p>
  <div class="choices">
    <button onclick={() => onpick(app.today)}>Today</button>
    <button onclick={() => onpick(addDays(app.today, 1))}>Tomorrow <span class="hint">{formatDay(addDays(app.today, 1))}</span></button>
    <div class="row">
      <input type="date" bind:value={custom} min={app.today} aria-label="Plan for a specific day" />
      <button class="primary" disabled={!custom} onclick={() => onpick(custom)}>Plan</button>
    </div>
    {#if task.plannedFor}
      <button class="danger" onclick={() => onpick(null)}>Remove from plan</button>
    {/if}
  </div>
</Modal>

<style>
  .choices { display: flex; flex-direction: column; gap: 8px; margin: 12px 0 4px; }
  .choices > button { text-align: left; padding: 12px 14px; display: flex; justify-content: space-between; }
  .choices input { flex: 1; }
</style>
