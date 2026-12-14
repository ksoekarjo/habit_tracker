<script lang="ts">
  import { app } from '../lib/store.svelte';
  import { byCreated, isOpen } from '../lib/tasks';
  import { go } from '../lib/router.svelte';
  import TaskRow from '../components/TaskRow.svelte';
  import type { Task } from '../lib/types';

  type Group = { key: string; title: string; open: Task[]; done: Task[] };

  /** Open tasks per identity (D-48), plus a "No identity" group; done tasks kept per group (D-47). */
  const groups = $derived.by((): Group[] => {
    const make = (key: string, title: string, list: Task[]): Group => ({
      key,
      title,
      open: list.filter(isOpen).sort(byCreated),
      done: list.filter((t) => !isOpen(t)).sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? '')),
    });
    const out = app.identities.map((i) =>
      make(i.id, `I am a person who ${i.statement}`, app.tasks.filter((t) => t.identityId === i.id)),
    );
    out.push(make('none', 'No identity', app.tasks.filter((t) => !t.identityId || !app.identities.some((i) => i.id === t.identityId))));
    return out.filter((g) => g.open.length || g.done.length);
  });

  const openCount = $derived(app.tasks.filter(isOpen).length);
</script>

<header class="row">
  <h1 class="spacer">Tasks</h1>
  <button class="primary" onclick={() => go('/task/new')}>+ New</button>
</header>
<p class="muted small">
  One-off things that matter but are never urgent. Plan one for a day and it shows on Today. Each one you finish is a
  vote for who you want to be.
</p>

{#if app.tasks.length === 0}
  <div class="empty">
    <p class="muted">No tasks yet. What's one thing you keep putting off that would make you more of the person you want to be?</p>
    <p><button class="primary" onclick={() => go('/task/new')}>Add a task</button></p>
  </div>
{:else}
  {#if openCount === 0}<p class="muted">All done — nothing open right now.</p>{/if}
  {#each groups as g (g.key)}
    <section>
      <h2 class:muted={g.key === 'none'}>{g.title}</h2>
      {#if g.open.length}
        <ul class="list">
          {#each g.open as t (t.id)}<TaskRow task={t} doneDate={app.today} context="list" />{/each}
        </ul>
      {:else}
        <p class="muted small">Nothing open.</p>
      {/if}
      {#if g.done.length}
        <details>
          <summary class="small muted">Done ({g.done.length})</summary>
          <ul class="list">
            {#each g.done as t (t.id)}<TaskRow task={t} doneDate={app.today} context="list" />{/each}
          </ul>
        </details>
      {/if}
    </section>
  {/each}
{/if}

<style>
  h2 { font-size: 1rem; }
  .list { list-style: none; padding: 0; margin: 8px 0; display: flex; flex-direction: column; gap: 8px; }
  details { margin-top: 4px; }
  summary { cursor: pointer; padding: 4px 0; }
</style>
