<script lang="ts">
  import Field from './Field.svelte';

  type Props = {
    label: string;
    value: number;
    name?: string;
    min?: number;
    max?: number;
    step?: number;
    disabled?: boolean;
    hint?: string;
    format?: (value: number) => string;
    onpreview?: (value: number) => void;
    oncommit?: (value: number) => void;
  };
  let { label, value = $bindable(), name, min = 0, max = 100, step = 1, disabled, hint,
    format = String, onpreview, oncommit }: Props = $props();
</script>

<Field {label} {hint}>
  {#snippet children(id, description)}
    <div>
      <input data-cui {id} type="range" {name} {disabled} {min} {max} {step} bind:value
        aria-describedby={description} aria-valuetext={format(value)}
        oninput={event => onpreview?.(event.currentTarget.valueAsNumber)}
        onchange={event => oncommit?.(event.currentTarget.valueAsNumber)} />
      <span aria-hidden="true">{format(value)}</span>
    </div>
  {/snippet}
</Field>

<style>
  div { display: flex; align-items: center; gap: .8rem; }
  input { flex: 1; min-width: 0; height: 2.5rem; margin: 0; accent-color: var(--cui-accent, #244dcc); }
  span { font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
</style>
