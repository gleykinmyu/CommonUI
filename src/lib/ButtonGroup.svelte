<script lang="ts">
  import type { Snippet } from 'svelte';
  let {label,children}:{label:string;children:Snippet}=$props();
</script>
<div role="group" aria-label={label}>{@render children()}</div>
<style>
  div { display:flex;flex-wrap:wrap;align-items:center;gap:var(--cui-space,.5rem);
    gap:.3rem;
     }
</style>
