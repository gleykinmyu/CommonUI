<script lang="ts">
  import Button from './Button.svelte';
  import Dialog from './Dialog.svelte';

  type Props = {
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    cancelLabel: string;
    danger?: boolean;
    onconfirm: () => void;
    oncancel?: () => void;
  };
  let { open = $bindable(), title, message, confirmLabel, cancelLabel,
    danger = false, onconfirm, oncancel }: Props = $props();

  function finish(confirmed: boolean) {
    if (!open) return;
    open = false;
    if (confirmed) onconfirm();
    else oncancel?.();
  }
</script>

<Dialog bind:open {title} {oncancel}>
  {message}
  {#snippet actions()}
    <Button variant="secondary" onclick={() => finish(false)}>{cancelLabel}</Button>
    <Button variant={danger ? 'danger' : 'primary'} onclick={() => finish(true)}>{confirmLabel}</Button>
  {/snippet}
</Dialog>
