<script lang="ts">
  import { onMount } from 'svelte';
  import { app, init } from './lib/store.svelte';
  import { router } from './lib/router.svelte';
  import Today from './screens/Today.svelte';
  import Habits from './screens/Habits.svelte';
  import HabitDetail from './screens/HabitDetail.svelte';
  import HabitForm from './screens/HabitForm.svelte';
  import Identities from './screens/Identities.svelte';
  import Scorecard from './screens/Scorecard.svelte';
  import Settings from './screens/Settings.svelte';
  import Tasks from './screens/Tasks.svelte';
  import TaskForm from './screens/TaskForm.svelte';
  import UpdateBanner from './components/UpdateBanner.svelte';

  let failed = $state('');
  onMount(() => {
    init().catch((e) => (failed = String(e)));
  });

  const tabs = [
    { path: '/', label: 'Today', match: ['today'] },
    { path: '/habits', label: 'Habits', match: ['habits', 'habit', 'edit', 'scorecard'] },
    { path: '/tasks', label: 'Tasks', match: ['tasks', 'taskEdit'] },
    { path: '/identities', label: 'Identity', match: ['identities'] },
    { path: '/settings', label: 'Settings', match: ['settings'] },
  ];
  const r = $derived(router.route);
</script>

<UpdateBanner />

<main>
  {#if failed}
    <p class="banner">Could not open the local database: {failed}</p>
  {:else if !app.loaded}
    <p class="muted empty">Loading…</p>
  {:else if r.name === 'today'}
    <Today />
  {:else if r.name === 'habits'}
    <Habits />
  {:else if r.name === 'habit'}
    {#key r.id}<HabitDetail id={r.id} />{/key}
  {:else if r.name === 'edit'}
    {#key r.id}<HabitForm id={r.id} />{/key}
  {:else if r.name === 'identities'}
    <Identities />
  {:else if r.name === 'scorecard'}
    <Scorecard />
  {:else if r.name === 'tasks'}
    <Tasks />
  {:else if r.name === 'taskEdit'}
    {#key `${r.id}|${r.habitId}`}<TaskForm id={r.id} habitId={r.habitId} />{/key}
  {:else if r.name === 'settings'}
    <Settings />
  {/if}
</main>

<nav>
  {#each tabs as t (t.path)}
    <a href={`#${t.path}`} class:active={t.match.includes(r.name)} aria-current={t.match.includes(r.name) ? 'page' : undefined}>
      {t.label}
    </a>
  {/each}
</nav>

<style>
  nav {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    display: flex;
    justify-content: center;
    background: var(--card);
    border-top: 1px solid var(--line);
    padding-bottom: env(safe-area-inset-bottom);
    z-index: 10;
  }
  nav a {
    flex: 1;
    max-width: 128px;
    height: var(--nav-h);
    display: flex;
    align-items: center;
    justify-content: center;
    text-decoration: none;
    color: var(--muted);
    font-size: 0.85rem;
    font-weight: 600;
    border-top: 3px solid transparent;
  }
  nav a.active { color: var(--accent); border-top-color: var(--accent); }
</style>
