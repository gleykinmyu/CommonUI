<script lang="ts">
  import Button from './Button.svelte';
  import RangeField from './RangeField.svelte';

  type Props = {
    title: string;
    playing: boolean;
    position: number;
    duration: number;
    volume: number;
    disabled?: boolean;
    onplay: (playing: boolean) => void;
    onseek: (seconds: number) => void;
    onvolume: (percent: number) => void;
    onprevious?: () => void;
    onnext?: () => void;
  };
  let {
    title,
    playing,
    position,
    duration,
    volume,
    disabled = false,
    onplay,
    onseek,
    onvolume,
    onprevious,
    onnext,
  }: Props = $props();
  let draft = $state<number | null>(null);
  let gain = $state<number | null>(null);
  $effect(() => {
    title;
    disabled;
    draft = null;
    gain = null;
  });
  const length = $derived(Number.isFinite(duration) && duration > 0 ? duration : 0);
  const clamp = (v: number, max: number) =>
    Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : 0;
  const clock = (n: number) =>
    Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
</script>

<section aria-label={title}>
  <strong>{title}</strong>
  <div>
    {#if onprevious}<Button variant="secondary" {disabled} onclick={onprevious}>Previous</Button
      >{/if}
    <Button {disabled} onclick={() => onplay(!playing)}>{playing ? 'Pause' : 'Play'}</Button>
    {#if onnext}<Button variant="secondary" {disabled} onclick={onnext}>Next</Button>{/if}
  </div>
  {#key title}
    <RangeField
      label="Position"
      disabled={disabled || !length}
      value={clamp(draft ?? position, length)}
      max={length || 1}
      format={(n) => clock(n) + ' / ' + clock(length)}
      onpreview={(n) => (draft = n)}
      oncommit={(n) => {
        draft = null;
        onseek(n);
      }}
    />
  {/key}
  <RangeField
    label="Volume"
    {disabled}
    value={clamp(gain ?? volume, 100)}
    format={(n) => n + '%'}
    onpreview={(n) => (gain = n)}
    oncommit={(n) => {
      gain = null;
      onvolume(n);
    }}
  />
</section>

<style>
  section {
    display: grid;
    gap: 1rem;
    overflow-wrap: anywhere;
  }
  strong {
    font-size: 1.25em;
  }
  div {
    display: flex;
    gap: 0.45rem;
    flex-wrap: wrap;
  }
</style>
