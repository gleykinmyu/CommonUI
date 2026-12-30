<script lang="ts">
  type Props = {
    label: string;
    options: readonly { value: string; label: string; disabled?: boolean }[];
    value: string;
    onchange?: (value: string) => void;
    name?: string;
    disabled?: boolean;
  };
  const group = $props.id();
  let { label, options, value = $bindable(), onchange, name = group, disabled }: Props = $props();
</script>

<fieldset {disabled}>
  <legend>{label}</legend>
  <div>
    {#each options as option (option.value)}
      <label>
        <input data-cui type="radio" {name} value={option.value} checked={value === option.value}
          disabled={option.disabled}
          onchange={() => {
            value = option.value;
            onchange?.(value);
          }} />
        <span data-cui-face>{option.label}</span>
      </label>
    {/each}
  </div>
</fieldset>

<style>
  fieldset { padding: 0; margin: 0; border: 0; min-inline-size: 0; }
  legend { padding: 0; margin-bottom: .45em; font-weight: 600; }
  div {
    display: inline-flex;
    flex-wrap: wrap;
    gap: .2rem;
    padding: .22rem;
    background: var(--cui-muted, #edf1f6);
    border-radius: var(--cui-radius, .55rem);
  }
  label { position: relative; flex: auto; }
  input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
  span {
    display: block;
    padding: .6em .95em;
    text-align: center;
    color: var(--cui-text, #192132);
    border-radius: calc(var(--cui-radius, .55rem) * .75);
  }
  input:enabled:hover + span { box-shadow: inset 0 0 0 1px currentColor; }
  input:checked + span { color: var(--cui-on-accent, white); background: var(--cui-accent, #244dcc); }
  input:focus-visible + span { outline: 3px solid var(--cui-focus, #4271ea); outline-offset: 2px; }
  input:disabled { cursor: default; }
  input:disabled + span { opacity: .5; }
  @media (forced-colors: active) {
    input:checked + span { outline: 2px solid Highlight; text-decoration: underline; }
  }
</style>
