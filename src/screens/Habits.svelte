<script lang="ts">
  import { app, moveHabit } from '../lib/store.svelte';
  import { frequencyLabel, periods, streaks } from '../lib/logic';
  import { go } from '../lib/router.svelte';

  const rows = $derived(
    app.activeHabits.map((h) => ({
      h,
      streak: streaks(h, periods(h, app.cis(h.id), app.today)),
      identity: app.identities.find((i) => i.id === h.identityId),
    })),
  );
</script>

<header class="row">
  <h1 class="spacer">Habits</h1>
  <button class="primary" onclick={() => go('/new')}>+ New</button>
</header>

{#if rows.length === 0}
  <p class="empty muted">No habits yet.</p>
{:else}
  <ul class="list">
    {#each rows as r, i (r.h.id)}
      <li class="card row">
        <button class="body" onclick={() => go(`/habit/${r.h.id}`)}>
          <span class="name">{r.h.name}</span>
          <span class="small muted">
            {r.h.kind === 'break' ? 'Break · ' : ''}{frequencyLabel(r.h)}
            {#if r.streak.current}· 🔥 {r.streak.current} {r.streak.unit}{/if}
          </span>
          {#if r.identity}<span class="small muted">I am a person who {r.identity.statement}</span>{/if}
        </button>
        <div class="order">
          <button class="icon" disabled={i === 0} onclick={() => moveHabit(r.h.id, -1)} aria-label="Move up">▲</button>
          <button class="icon" disabled={i === rows.length - 1} onclick={() => moveHabit(r.h.id, 1)} aria-label="Move down">▼</button>
        </div>
      </li>
    {/each}
  </ul>
  <p class="small muted">Use ▲▼ to set the order on the Today screen. Archived habits are in Settings.</p>
{/if}

<button class="card scorecard-link" onclick={() => go('/scorecard')}>
  <strong>Habits Scorecard</strong>
  <span class="small muted">List your daily routine and rate each habit +, − or = to become aware of it.</span>
</button>

<style>
  .list { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .body { flex: 1; text-align: left; background: none; border: none; padding: 2px 0; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .name { font-weight: 600; }
  .order { display: flex; flex-direction: column; }
  .order .icon { font-size: 0.8rem; padding: 4px 8px; }
  .scorecard-link { width: 100%; margin-top: 20px; text-align: left; display: flex; flex-direction: column; gap: 2px; }
</style>
