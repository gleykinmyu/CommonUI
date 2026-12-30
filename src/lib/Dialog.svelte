<script lang="ts">
  import type { Snippet } from 'svelte';

  type Props = {
    open: boolean;
    title: string;
    width?: string;
    children: Snippet;
    actions?: Snippet;
    oncancel?: () => void;
  };
  const id = $props.id();
  let { open = $bindable(), title, width, children, actions, oncancel }: Props = $props();
  let dialog: HTMLDialogElement;

  $effect(() => {
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  });

  function cancel(event: Event) {
    event.preventDefault();
    open = false;
    oncancel?.();
  }
</script>

<dialog style:--cui-dialog-width={width} bind:this={dialog} aria-labelledby={id} oncancel={cancel}
  onclose={() => { if (!dialog.open) open = false; }}>
  <h2 {id}>{title}</h2>
  {@render children()}
  {#if actions}<footer>{@render actions()}</footer>{/if}
</dialog>

<style>
  dialog {
    box-sizing: border-box;
    width: min(var(--cui-dialog-width, 28rem), 94vw);
    max-height: 90dvh;
    padding: 1.35rem;
    border: 1px solid var(--cui-border, #8794a7);
    border-radius: var(--cui-radius, .55rem);
    background: var(--cui-surface, white);
    color: var(--cui-text, #192132);
    overflow-wrap: anywhere;
  }
  dialog::backdrop { background: rgb(12 20 38 / 52%); }
  h2 { font-size: 1.2em; margin: 0 0 .85em; }
  footer { display: flex; justify-content: end; flex-wrap: wrap; gap: .6rem; margin-top: 1.3rem; }
</style>
