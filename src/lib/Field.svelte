<script lang="ts">
  import type { Snippet } from 'svelte';

  type Props = {
    label: string;
    hint?: string;
    error?: string;
    children: Snippet<[string, string | undefined]>;
  };
  const id = $props.id();
  let { label, hint, error, children }: Props = $props();
</script>

<div>
  <label for={id}>{label}</label>
  {@render children(id, error || hint ? id + '-help' : undefined)}
  {#if error || hint}
    <small id={id + '-help'} data-error={!!error}>{error || hint}</small>
  {/if}
</div>

<style>
  div { display: grid; grid-template-columns: minmax(0, 1fr); gap: .35rem; }
  label { font-weight: 600; }
  div > :global(input:not([type=range])), div > :global(select) {
    box-sizing: border-box;
    width: 100%;
    font: inherit;
    color: var(--cui-text, #192132);
    background: var(--cui-surface, white);
    padding: .5em .7em;
    min-height: var(--cui-height, 2.5rem);
    border-radius: var(--cui-radius, .55rem);
    border: 1px solid var(--cui-border, #8794a7);
  }
  div > :global(:focus-visible) { outline: 3px solid var(--cui-focus, #4271ea); outline-offset: 2px; }
  div > :global([aria-invalid=true]) { border-color: var(--cui-danger, #b42334); }
  small { overflow-wrap: anywhere; }
  [data-error=true] { color: var(--cui-danger, #b42334); }
</style>
