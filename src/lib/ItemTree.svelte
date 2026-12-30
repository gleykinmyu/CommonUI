<script lang="ts" module>
  export type TreeItem = { id: string; label: string; children?: readonly TreeItem[] };
</script>

<script lang="ts">
  type Props = {
    label: string;
    items: readonly TreeItem[];
    value?: string;
    expanded?: string[];
    onselect?: (item: TreeItem) => void;
  };
  let { label, items, value = $bindable(''), expanded = $bindable([]), onselect }: Props = $props();
  function toggle(id: string) {
    expanded = expanded.includes(id) ? expanded.filter((x) => x !== id) : [...expanded, id];
  }
</script>

{#snippet branches(nodes: readonly TreeItem[])}
  <ul>
    {#each nodes as node (node.id)}
      <li>
        <div>
          {#if node.children?.length}
            <button data-cui
              type="button"
              aria-label={'Toggle ' + node.label}
              aria-expanded={expanded.includes(node.id)}
              onclick={() => toggle(node.id)}>{expanded.includes(node.id) ? '−' : '+'}</button
            >
          {/if}
          <button data-cui
            type="button"
            aria-current={node.id === value ? 'true' : undefined}
            onclick={() => {
              value = node.id;
              onselect?.(node);
            }}>{node.label}</button
          >
        </div>
        {#if node.children?.length && expanded.includes(node.id)}{@render branches(
            node.children,
          )}{/if}
      </li>
    {/each}
  </ul>
{/snippet}
<nav aria-label={label}>{@render branches(items)}</nav>

<style>
  ul {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  li ul {
    padding-inline-start: 1rem;
    border-inline-start: 1px solid var(--cui-border, #ccd5df);
  }
  div {
    display: flex;
    gap: 0.25rem;
  }
  button {
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    padding: 0.55rem 0.75rem;
    cursor: pointer;
    border: none;
    border-radius: var(--cui-radius, 0.55rem);
    overflow-wrap: anywhere;
  }
  button:last-child {
    flex: 1;
  }
  button:hover {
    background: var(--cui-muted, #eef2ff);
  }
  [aria-current='true'] {
    color: var(--cui-accent, #244dcc);
    background: var(--cui-muted, #edf1f6);
    font-weight: 600;
  }
</style>
