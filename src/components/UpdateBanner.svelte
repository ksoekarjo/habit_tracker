<script lang="ts">
  import { registerSW } from 'virtual:pwa-register';

  let needRefresh = $state(false);
  let updating = $state(false);

  const updateSW = registerSW({
    onNeedRefresh: () => (needRefresh = true),
  });

  async function update() {
    updating = true;
    await updateSW(); // activates the new version and reloads the page
  }
</script>

{#if needRefresh}
  <div class="update row" role="status">
    <span class="spacer">A new version of the app is available.</span>
    <button class="link" onclick={() => (needRefresh = false)}>Later</button>
    <button class="primary" onclick={update} disabled={updating}>{updating ? 'Updating…' : 'Update'}</button>
  </div>
{/if}

<style>
  .update {
    position: fixed;
    left: 12px;
    right: 12px;
    bottom: calc(var(--nav-h) + 12px + env(safe-area-inset-bottom));
    max-width: 616px;
    margin: 0 auto;
    padding: 10px 12px;
    background: var(--card);
    border: 1px solid var(--accent);
    border-radius: var(--radius);
    box-shadow: 0 4px 16px rgb(0 0 0 / 0.2);
    z-index: 15;
  }
</style>
