<script lang="ts">
  import type { Snippet } from 'svelte';

  let { title, onclose, children }: { title: string; onclose: () => void; children: Snippet } = $props();
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && onclose()} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="backdrop" onclick={onclose}>
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <div class="sheet" role="dialog" aria-modal="true" aria-label={title} tabindex="-1" onclick={(e) => e.stopPropagation()}>
    <header class="row">
      <h2>{title}</h2>
      <span class="spacer"></span>
      <button class="icon" onclick={onclose} aria-label="Close">✕</button>
    </header>
    {@render children()}
  </div>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgb(0 0 0 / 0.45);
    display: flex;
    align-items: flex-end;
    justify-content: center;
    z-index: 20;
  }
  .sheet {
    background: var(--bg);
    width: 100%;
    max-width: 640px;
    max-height: 90dvh;
    overflow-y: auto;
    border-radius: 18px 18px 0 0;
    padding: 6px 16px calc(20px + env(safe-area-inset-bottom));
  }
  @media (min-width: 700px) {
    .backdrop { align-items: center; }
    .sheet { border-radius: 18px; }
  }
  h2 { margin: 12px 0; }
</style>
