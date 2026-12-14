<script lang="ts">
  import { app, deleteIdentity, saveIdentity } from '../lib/store.svelte';
  import { votes } from '../lib/logic';
  import { isOpen, taskVotes } from '../lib/tasks';
  import { go } from '../lib/router.svelte';

  let draft = $state('');
  let editingId = $state<string | null>(null);
  let editText = $state('');

  const rows = $derived(
    app.identities.map((i) => {
      const habits = app.activeHabits.filter((h) => h.identityId === i.id);
      const tasks = app.tasks.filter((t) => t.identityId === i.id);
      const habitVotes = habits.reduce((n, h) => n + votes(h, app.cis(h.id), app.today), 0);
      const doneTasks = taskVotes(app.tasks, i.id, app.today);
      // D-45: each finished task is one vote, on top of the habit votes.
      return { i, habits, votes: habitVotes + doneTasks, doneTasks, openTasks: tasks.filter(isOpen).length };
    }),
  );

  async function add(e: Event) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    draft = ''; // clear first, so typing during the save is not lost
    await saveIdentity(text);
  }

  async function saveEdit() {
    if (editingId && editText.trim()) await saveIdentity(editText.trim(), editingId);
    editingId = null;
  }

  async function remove(id: string, statement: string) {
    if (confirm(`Delete the identity “${statement}”? Its habits and tasks are kept.`)) await deleteIdentity(id);
  }
</script>

<h1>Identity</h1>
<p class="muted">
  Habits stick when they become part of who you are. Each time you follow through, you cast a vote for the type of person
  you want to become.
</p>

<ul class="list">
  {#each rows as r (r.i.id)}
    <li class="card">
      {#if editingId === r.i.id}
        <form class="stack" onsubmit={(e) => { e.preventDefault(); saveEdit(); }}>
          <label>I am the type of person who… <input bind:value={editText} /></label>
          <div class="row">
            <button type="button" class="danger" onclick={() => remove(r.i.id, r.i.statement)}>Delete</button>
            <span class="spacer"></span>
            <button type="button" onclick={() => (editingId = null)}>Cancel</button>
            <button class="primary">Save</button>
          </div>
        </form>
      {:else}
        <div class="row">
          <p class="spacer statement">I am a person who <strong>{r.i.statement}</strong></p>
          <button class="link small" onclick={() => { editingId = r.i.id; editText = r.i.statement; }}>Edit</button>
        </div>
        <p class="votes"><b>{r.votes}</b> {r.votes === 1 ? 'vote' : 'votes'}</p>
        {#if r.habits.length}
          <p class="small muted">
            Proven by:
            {#each r.habits as h, k (h.id)}{k ? ', ' : ''}<button class="link small inline" onclick={() => go(`/habit/${h.id}`)}>{h.name}</button>{/each}
          </p>
        {:else}
          <p class="small muted">No habits linked yet — link one from the habit's edit screen.</p>
        {/if}
        {#if r.doneTasks || r.openTasks}
          <p class="small muted">
            Tasks: {r.doneTasks} done{#if r.openTasks}, <button class="link small inline" onclick={() => go('/tasks')}>{r.openTasks} open</button>{/if}
          </p>
        {/if}
      {/if}
    </li>
  {/each}
</ul>

<form class="card stack" onsubmit={add} style="margin-top: 12px">
  <label>
    New identity — I am the type of person who…
    <input bind:value={draft} placeholder="e.g. never misses a workout" />
  </label>
  <div class="row"><span class="spacer"></span><button class="primary" disabled={!draft.trim()}>Add</button></div>
</form>

<style>
  .list { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .statement { margin: 0; font-size: 1.05rem; }
  .votes { margin: 6px 0 2px; }
  .votes b { font-size: 1.4rem; color: var(--accent); }
  .inline { padding: 0; }
</style>
