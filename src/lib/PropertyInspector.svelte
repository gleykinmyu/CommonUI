<script lang="ts" module>
  export type PropertySpec = { key: string; label: string; disabled?: boolean } & (
    | { kind: 'text'; value: string }
    | { kind: 'number'; value: number; min?: number; max?: number; step?: number }
    | { kind: 'boolean'; value: boolean }
    | { kind: 'select'; value: string; options: readonly { value: string; label: string }[] }
  );
</script>

<script lang="ts">
  import Field from './Field.svelte';
  import Switch from './Switch.svelte';
  import SelectField from './SelectField.svelte';
  import NumberField from './NumberField.svelte';
  type Props = {
    title: string;
    context?: string;
    properties: readonly PropertySpec[];
    onchange: (key: string, value: string | number | boolean) => void;
  };
  let { title, context, properties, onchange }: Props = $props();
</script>

<section aria-label={title}>
  <strong>{title}</strong>
  {#key context}
  {#each properties as prop (prop.key)}
    {#if prop.kind === 'boolean'}
      <Switch
        label={prop.label}
        disabled={prop.disabled}
        checked={prop.value}
        onchange={(v) => onchange(prop.key, v)}
      />
    {:else if prop.kind === 'number'}
      <NumberField
        label={prop.label}
        disabled={prop.disabled}
        min={prop.min}
        max={prop.max}
        step={prop.step}
        value={prop.value}
        required
        oncommit={(v) => onchange(prop.key, v)}
      />
    {:else if prop.kind === 'select'}
      <SelectField
        label={prop.label}
        disabled={prop.disabled}
        value={prop.value}
        options={prop.options}
        onchange={(v) => onchange(prop.key, v)}
      />
    {:else}
      <Field label={prop.label}>
        {#snippet children(id)}
          <input data-cui
            {id}
            type="text"
            disabled={prop.disabled}
            value={prop.value}
            onchange={(e) => onchange(prop.key, e.currentTarget.value)}
          />
        {/snippet}
      </Field>
    {/if}
  {/each}
  {/key}
</section>

<style>
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }
</style>
