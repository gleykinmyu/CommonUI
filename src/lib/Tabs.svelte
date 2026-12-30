<script lang="ts">
  import type { Snippet } from 'svelte';

  type Props = {
    label: string;
    items: readonly { value: string; label: string; disabled?: boolean }[];
    value: string;
    onchange?: (value: string) => void;
    children: Snippet<[string]>;
  };
  const id = $props.id();
  let { label, items, value = $bindable(), onchange, children }: Props = $props();
  let active = $derived(items.find(item => !item.disabled && item.value === value)
    ?? items.find(item => !item.disabled));

  function select(next: string) {
    if (value === next) return;
    value = next;
    onchange?.(next);
  }

  function navigate(event: KeyboardEvent & { currentTarget: HTMLButtonElement }) {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const tabs = Array.from(event.currentTarget.parentElement!
      .querySelectorAll<HTMLButtonElement>('button:enabled'));
    const step = event.key === 'ArrowRight' ? 1 : -1;
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
      : (tabs.indexOf(event.currentTarget) + step + tabs.length) % tabs.length;
    tabs[index].focus();
    tabs[index].click();
  }
</script>

<div role="tablist" aria-label={label}>
  {#each items as item, index (item.value)}
    <button data-cui type="button" role="tab" id={id + '-tab-' + index}
      disabled={item.disabled} aria-selected={active === item}
      aria-controls={id + '-panel-' + index} tabindex={active === item ? 0 : -1}
      onkeydown={navigate} onclick={() => select(item.value)}>{item.label}</button>
  {/each}
</div>
{#each items as item, index (item.value)}
  <div role="tabpanel" tabindex="0" id={id + '-panel-' + index}
    aria-labelledby={id + '-tab-' + index} hidden={active !== item}>
    {#if active === item}{@render children(item.value)}{/if}
  </div>
{/each}

<style>
  [role=tablist] { display: flex; overflow-x: auto; border-bottom: 1px solid var(--cui-border, #8794a7); }
  button {
    cursor: pointer;
    background: transparent;
    color: inherit;
    font: inherit;
    border: none;
    padding: .75em 1em;
    white-space: nowrap;
    border-bottom: 3px solid transparent;
  }
  button[aria-selected=true] { border-color: var(--cui-accent, #244dcc); font-weight: 600; }
  button:focus-visible { outline: 2px solid var(--cui-focus, #4271ea); outline-offset: -3px; }
  button:disabled { opacity: .5; cursor: default; }
  [role=tabpanel] { padding-block: 1rem; }
</style>
