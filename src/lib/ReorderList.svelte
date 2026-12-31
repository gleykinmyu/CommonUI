<script lang="ts" generics="Item">
  import type { Snippet } from 'svelte';
  type Props = {
    label: string;
    locked?: boolean;
    items: readonly Item[];
    keyOf: (item: Item) => string;
    children: Snippet<[Item, number]>;
    onchange: (next: Item[]) => void;
  };
  let { label, locked=false, items, keyOf, children, onchange }: Props = $props();
  let dragging = $state<string | null>(null);
  function move(from: number, to: number) {
    if (locked || from < 0 || to < 0 || from === to || to >= items.length || from >= items.length) return;
    const copy = items.slice();
    copy.splice(to, 0, copy.splice(from, 1)[0]);
    onchange(copy);
  }
</script>

<ol aria-label={label}>
  {#each items as item, i (keyOf(item))}
    <li
      draggable={!locked}
      ondragstart={(event) => {
        dragging = keyOf(item);
        event.dataTransfer?.setData('text/plain', String(i + 1));
      }}
      ondragend={() => (dragging = null)}
      ondragover={(event) => {
        if (dragging !== null) event.preventDefault();
      }}
      ondrop={(event) => {
        event.preventDefault();
        if (dragging !== null)
          move(
            items.findIndex((x) => keyOf(x) === dragging),
            i,
          );
        dragging = null;
      }}
    >
      {#if !locked}<span aria-hidden="true">⠿</span>{/if}
      <div>{@render children(item, i)}</div>
      {#if !locked}<button data-cui
        type="button"
        aria-label={'Move up ' + (i + 1)}
        disabled={!i}
        onclick={() => move(i, i - 1)}>↑</button
      >
      <button data-cui
        type="button"
        aria-label={'Move down ' + (i + 1)}
        disabled={i === items.length - 1}
        onclick={() => move(i, i + 1)}>↓</button
      >
      {/if}
    </li>
  {/each}
</ol>

<style>
  ol {
    margin: 0;
    padding: 0;
  }
  li {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: var(--cui-space, 0.55rem) 0;
    border-bottom: 1px solid var(--cui-border, #ccd5df);
  }
  div {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  span {
    cursor: grab;
  }
  button {
    border: none;
    color: inherit;
    background: var(--cui-muted, #edf1f6);
    cursor: pointer;
    font: inherit;
    border-radius: var(--cui-radius, 0.55rem);
    min-height: var(--cui-height, 2.5rem);
    min-width: 2.4rem;
  }
  button:disabled {
    opacity: 0.4;
  }
</style>
