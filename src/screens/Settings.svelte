<script lang="ts">
  import { app, makeBackup, markExported, restoreBackup, saveHabit } from '../lib/store.svelte';
  import { parseBackup } from '../lib/db';
  import { formatDay, todayStr } from '../lib/dates';
  import { go } from '../lib/router.svelte';

  let message = $state('');
  let persisted = $state<boolean | null>(null);
  navigator.storage?.persisted?.().then((p) => (persisted = p));

  const lastExport = $derived(app.meta.lastExportAt);

  async function backupFile(): Promise<File> {
    const data = await makeBackup();
    return new File([JSON.stringify(data, null, 1)], `habits-backup-${todayStr()}.json`, { type: 'application/json' });
  }

  async function download() {
    const file = await backupFile();
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    await markExported();
    message = `Saved ${file.name} to your downloads.`;
  }

  const canShare = typeof navigator.canShare === 'function';

  async function share() {
    const file = await backupFile();
    if (!navigator.canShare({ files: [file] })) return download();
    try {
      await navigator.share({ files: [file], title: 'Habit tracker backup' });
      await markExported();
      message = 'Backup shared.';
    } catch (e) {
      if ((e as Error).name !== 'AbortError') message = `Sharing failed: ${(e as Error).message}`;
    }
  }

  async function importFile(e: Event & { currentTarget: HTMLInputElement }) {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    try {
      const backup = parseBackup(await file.text());
      const when = backup.exportedAt ? new Date(backup.exportedAt).toLocaleString() : 'unknown date';
      if (!confirm(`Replace ALL current data with this backup from ${when}? (${backup.habits.length} habits, ${backup.checkIns.length} check-ins)`)) return;
      await restoreBackup(backup);
      message = 'Backup restored.';
    } catch (err) {
      message = (err as Error).message;
    }
  }
</script>

<h1>Settings</h1>

<h2>Backup</h2>
<div class="card stack">
  <p>
    Your data is stored only on this device. Export a backup regularly, and use the same file to move your data to
    another device.
  </p>
  <p class="small muted">
    Last backup: {lastExport ? formatDay(lastExport.slice(0, 10)) : 'never'}
    {#if persisted !== null}· Storage {persisted ? 'protected from automatic clean-up' : 'may be cleared by the browser'}{/if}
  </p>
  <div class="row wrap">
    <button class="primary" onclick={download}>Download backup</button>
    {#if canShare}<button onclick={share}>Share backup…</button>{/if}
    <label class="filebtn">
      Restore from file
      <input type="file" accept="application/json,.json" onchange={importFile} />
    </label>
  </div>
  {#if message}<p class="small" role="status">{message}</p>{/if}
</div>

<h2>Archived habits</h2>
{#if app.archivedHabits.length === 0}
  <p class="muted small">No archived habits.</p>
{:else}
  <ul class="list">
    {#each app.archivedHabits as h (h.id)}
      <li class="card row">
        <button class="link spacer" style="text-align: left" onclick={() => go(`/habit/${h.id}`)}>{h.name}</button>
        <button onclick={() => saveHabit({ ...$state.snapshot(h), archived: false })}>Unarchive</button>
      </li>
    {/each}
  </ul>
{/if}

<h2>About</h2>
<p class="small muted">
  Habit tracker v{__APP_VERSION__}, based on <em>Atomic Habits</em> by James Clear. To install on Android: open the
  browser menu and choose “Add to Home screen” / “Install app”.
</p>

<style>
  .wrap { flex-wrap: wrap; }
  .filebtn {
    font-weight: 400;
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 9px 14px;
    background: var(--card);
    cursor: pointer;
  }
  .filebtn input { display: none; }
  .list { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 8px; }
</style>
