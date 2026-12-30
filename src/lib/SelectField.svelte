<script lang="ts">
  import Field from './Field.svelte';

  type Props = {
    label: string;
    options: readonly { value: string; label: string; disabled?: boolean }[];
    value: string;
    name?: string;
    disabled?: boolean;
    required?: boolean;
    hint?: string;
    error?: string;
    onchange?: (value: string) => void;
  };
  let { label, options, value = $bindable(), name, disabled, required, hint, error, onchange }: Props = $props();
</script>

<Field {label} {hint} {error}>
  {#snippet children(id, description)}
    <select data-cui {id} {name} {disabled} {required} bind:value
      aria-describedby={description} aria-invalid={error ? 'true' : undefined}
      onchange={event => onchange?.(event.currentTarget.value)}>
      {#each options as option (option.value)}
        <option value={option.value} disabled={option.disabled}>{option.label}</option>
      {/each}
    </select>
  {/snippet}
</Field>
