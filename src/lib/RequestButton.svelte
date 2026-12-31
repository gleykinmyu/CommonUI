<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import Button from './Button.svelte';

  type Props = {
    label: string;
    contextKey?: string | number;
    labels?: Partial<Record<'pending' | 'confirmed' | 'failed' | 'timeout', string>>;
    disabled?: boolean;
    timeout?: number;
    request: (signal: AbortSignal) => Promise<void>;
    onerror?: (reason: unknown) => void;
  };
  let { label, contextKey, labels = {}, disabled = false, timeout = 10000, request, onerror }: Props = $props();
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
  // Track only the session and availability, never the pending controller.
  $effect.pre(() => {
    void contextKey;
    void disabled;
    untrack(cancel);
  });
  async function run() {
    if (disabled || current) return;
    const key = contextKey;
    const controller = new AbortController();
    const valid = () => current === controller && !disabled && Object.is(contextKey, key);
    current = controller;
    result = 'pending';
    timer = setTimeout(() => {
      if (!valid()) return;
      current = null;
      result = 'timeout';
      controller.abort();
      onerror?.(new Error('Request timed out'));
    }, timeout);
    try {
      await request(controller.signal);
      if (valid()) result = 'confirmed';
    } catch (error) {
      if (valid()) {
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
  <span role="status">{result === 'idle' ? '' : (labels[result] ?? result)}</span>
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
