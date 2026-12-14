<script lang="ts">
  import { back } from '../lib/router.svelte';
  import { addScorecardItem, app, deleteScorecardItem, moveScorecardItem, saveScorecardItem } from '../lib/store.svelte';
  import type { Rating, ScorecardItem } from '../lib/types';

  let draft = $state('');
  const RATINGS: { r: Rating; label: string }[] = [
    { r: '+', label: 'Good habit' },
    { r: '=', label: 'Neutral' },
    { r: '-', label: 'Bad habit' },
  ];
  const counts = $derived(
    Object.fromEntries(RATINGS.map(({ r }) => [r, app.scorecard.filter((s) => s.rating === r).length])),
  );

  async function add(e: Event) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    draft = ''; // clear first, so typing during the save is not lost
    await addScorecardItem(text);
  }

  function rate(item: ScorecardItem, r: Rating) {
    saveScorecardItem({ ...item, rating: item.rating === r ? null : r });
  }

  function rename(item: ScorecardItem, text: string) {
    if (text.trim() && text.trim() !== item.text) saveScorecardItem({ ...item, text: text.trim() });
  }
</script>

<header class="row">
  <button class="icon" onclick={() => back('/habits')} aria-label="Back">←</button>
  <h1 class="spacer">Habits Scorecard</h1>
</header>
<p class="muted">
  List what you do on a normal day, in order. Rate each item: does it help you become who you want to be (+), hurt
  (−), or neither (=)? This is for awareness only — nothing needs to change yet.
</p>

{#if app.scorecard.length}
  <p class="small summary">
    <span class="tag">+ {counts['+']}</span>
    <span class="tag muted-tag">= {counts['=']}</span>
    <span class="tag bad">− {counts['-']}</span>
  </p>
{/if}

<ol class="list">
  {#each app.scorecard as item, i (item.id)}
    <li class="card row">
      <input
        class="text"
        value={item.text}
        onchange={(e) => rename(item, e.currentTarget.value)}
        aria-label="Routine item"
      />
      <div class="ratings" role="group" aria-label="Rating">
        {#each RATINGS as { r, label } (r)}
          <button class="rate r{r === '+' ? 'p' : r === '-' ? 'm' : 'e'}" class:on={item.rating === r} aria-label={label} aria-pressed={item.rating === r} onclick={() => rate(item, r)}>
            {r === '-' ? '−' : r}
          </button>
        {/each}
      </div>
      <div class="order">
        <button class="icon" disabled={i === 0} onclick={() => moveScorecardItem(item.id, -1)} aria-label="Move up">▲</button>
        <button class="icon" disabled={i === app.scorecard.length - 1} onclick={() => moveScorecardItem(item.id, 1)} aria-label="Move down">▼</button>
      </div>
      <button class="icon" onclick={() => deleteScorecardItem(item.id)} aria-label="Delete">✕</button>
    </li>
  {/each}
</ol>

<form class="row" onsubmit={add}>
  <input bind:value={draft} placeholder={app.scorecard.length ? 'Next thing you do…' : 'e.g. Wake up'} aria-label="New routine item" />
  <button class="primary" disabled={!draft.trim()}>Add</button>
</form>

<style>
  header h1 { margin: 0; }
  .list { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .list .card { padding: 6px 6px 6px 10px; gap: 6px; }
  .text { border: none; padding: 6px 2px; flex: 1; min-width: 0; background: transparent; }
  .ratings { display: flex; gap: 3px; }
  .rate { width: 34px; height: 34px; padding: 0; font-weight: 700; color: var(--muted); }
  .rate.rp.on { background: var(--accent); color: var(--accent-text); border-color: var(--accent); }
  .rate.re.on { background: var(--muted); color: var(--card); border-color: var(--muted); }
  .rate.rm.on { background: var(--bad); color: #fff; border-color: var(--bad); }
  .order { display: flex; flex-direction: column; }
  .order .icon { font-size: 0.65rem; padding: 2px 6px; }
  .list .icon { padding: 6px; }
  .summary { display: flex; gap: 6px; }
  .muted-tag { background: var(--line); color: var(--text); }
</style>
