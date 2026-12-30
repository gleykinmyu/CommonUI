<script lang="ts">
  type Props = {
    label: string;
    options: readonly { value: string; label: string; color: string; disabled?: boolean }[];
    value: string;
    name?: string;
    disabled?: boolean;
    onchange?: (value: string) => void;
  };
  const group = $props.id();
  let { label, options, value = $bindable(), name = group, disabled, onchange }: Props = $props();
  let selected = $derived(options.find(option => option.value === value));
</script>

<fieldset {disabled}>
  <legend>{label}</legend>
  <div>
    {#each options as option (option.value)}
      <input data-cui type="radio" {name} aria-label={option.label} title={option.label}
        style:background-color={option.color} disabled={option.disabled}
        value={option.value} checked={option.value === value}
        onchange={() => {
          value = option.value;
          onchange?.(value);
        }} />
    {/each}
  </div>
  <span>{selected?.label ?? '—'}</span>
</fieldset>

<style>
  fieldset { min-inline-size: 0; margin: 0; padding: 0; border: 0; }
  legend { padding: 0; font-weight: 600; }
  div { display: flex; flex-wrap: wrap; gap: .6rem; padding-block: .65rem; }
  input {
    appearance: none;
    width: 2.25rem;
    height: 2.25rem;
    margin: 0;
    cursor: pointer;
    border-radius: 50%;
    border: 1px solid rgb(0 0 0 / 25%);
  }
  input:checked { box-shadow: 0 0 0 2px var(--cui-surface, white), 0 0 0 4px var(--cui-selected,var(--cui-accent, #244dcc)); }
  input:focus-visible { outline: 2px dashed var(--cui-focus, #4271ea); outline-offset: 5px; }
  input:disabled { cursor: default; opacity: .5; }
  @media (forced-colors: active) {
    input { appearance: auto; }
  }
</style>
