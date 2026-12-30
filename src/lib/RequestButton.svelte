<script lang="ts">
  import { onDestroy } from 'svelte';
  import Button from './Button.svelte';

  type Props = {
    label: string;
    disabled?: boolean;
    timeout?: number;
    request: (signal: AbortSignal) => Promise<void>;
    onerror?: (reason: unknown) => void;
  };
  let { label, disabled = false, timeout = 10000, request, onerror }: Props = $props();
  let current = $state.raw<AbortController | null>(null);
  let result = $state<'idle' | 'pending' | 'confirmed' | 'failed' | 'timeout'>('idle');
  let timer: ReturnType<typeof setTimeout> | undefined;
  function cancel() {
    clearTimeout(timer);
    const previous = current;
    current = null;
    previous?.abort();
    result = 'idle';
  }
  onDestroy(cancel);
  $effect(() => {
    if (disabled && current) cancel();
  });
  async function run() {
    if (disabled || current) return;
    const controller = new AbortController();
    current = controller;
    result = 'pending';
    timer = setTimeout(() => {
      if (current !== controller) return;
      current = null;
      result = 'timeout';
      controller.abort();
      onerror?.(new Error('Request timed out'));
    }, timeout);
    try {
      await request(controller.signal);
      if (current === controller) result = 'confirmed';
    } catch (error) {
      if (current === controller) {
        result = 'failed';
        onerror?.(error);
      }
    } finally {
      if (current === controller) {
        clearTimeout(timer);
        current = null;
      }
    }
  }
</script>

<div>
  <Button {disabled} busy={!!current} onclick={run}>{label}</Button>
  <span role="status">{result === 'idle' ? '' : result}</span>
</div>

<style>
  div {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.7rem;
  }
  span {
    font-size: 0.9em;
  }
</style>
