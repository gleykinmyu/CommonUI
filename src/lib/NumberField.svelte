<script lang="ts">
  import Field from './Field.svelte';

  type Props = {
    label: string;
    value: number | undefined;
    name?: string;
    min?: number;
    max?: number;
    step?: number | 'any';
    disabled?: boolean;
    required?: boolean;
    hint?: string;
    error?: string;
    oncommit?: (value: number) => void;
  };
  let { label, value = $bindable(), name, min, max, step, disabled, required,
    hint, error, oncommit }: Props = $props();

  function commit(input: HTMLInputElement) {
    if (!error && input.validity.valid && Number.isFinite(input.valueAsNumber)) {
      oncommit?.(input.valueAsNumber);
    }
  }
</script>

<Field {label} {hint} {error}>
  {#snippet children(id, description)}
    <input data-cui {id} type="number" {name} {disabled} {required} {min} {max} {step} bind:value
      aria-describedby={description} aria-invalid={error ? 'true' : undefined}
      onchange={event => commit(event.currentTarget)} />
  {/snippet}
</Field>
