<script lang="ts">
  import type { Snippet } from 'svelte';
  let {label,children}:{label:string;children:Snippet}=$props();
</script>
<div role="group" aria-label={label}>{@render children()}</div>
<style>
  div { display:flex;flex-wrap:wrap;align-items:center;gap:var(--cui-space,.5rem);
    padding:.65em .8em;border-radius:var(--cui-radius);background:var(--cui-panel);
    border:1px solid var(--cui-border);box-shadow:var(--cui-edge);
    font-size:.85em;justify-content:space-between;font-variant-numeric:tabular-nums; }
</style>
