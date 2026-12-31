<script lang="ts">
  import Button from './Button.svelte';
  import StatusBadge from './StatusBadge.svelte';
  import Notice from './Notice.svelte';

  type Props = {
    label: string;
    labels?: Partial<Record<'offline' | 'connecting' | 'online' | 'error' | 'connect' | 'disconnect' | 'retry', string>>;
    state: 'offline' | 'connecting' | 'online' | 'error';
    details?: readonly { label: string; value: string }[];
    error?: string;
    onconnect: () => void;
    ondisconnect: () => void;
  };
  let { label, labels = {}, state, details = [], error, onconnect, ondisconnect }: Props = $props();
  const tones = {
    offline: 'neutral',
    connecting: 'warning',
    online: 'success',
    error: 'error',
  } as const;
</script>

<section aria-label={label}>
  <header>
    <strong>{label}</strong><StatusBadge label={labels[state] ?? state} tone={tones[state]} announce />
  </header>
  {#if state === 'error' && error}<Notice tone="error" message={error} />{/if}
  {#if details.length}
    <dl>
      {#each details as item}
        <dt>{item.label}</dt>
        <dd>{item.value}</dd>
      {/each}
    </dl>
  {/if}
  <Button
    busy={state === 'connecting'}
    onclick={() => (state === 'online' ? ondisconnect() : onconnect())}
  >
    {state === 'online' ? (labels.disconnect ?? 'Disconnect') :
      state === 'error' ? (labels.retry ?? 'Retry') : (labels.connect ?? 'Connect')}
  </Button>
</section>

<style>
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
    margin-bottom: 1rem;
  }
  dl {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
    overflow-wrap: anywhere;
  }
  dd {
    text-align: end;
    margin: 0;
    font-variant-numeric: tabular-nums;
  }
</style>
