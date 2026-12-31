<script lang="ts">
  type Props = {
    label: string;
    name?: string;
    checked?: boolean;
    disabled?: boolean;
    onchange?: (checked: boolean) => void;
  };
  let { label, name, checked = $bindable(false), disabled, onchange }: Props = $props();
</script>

<label data-cui-toggle>
  <input data-cui type="checkbox" role="switch" {name} bind:checked {disabled}
    onchange={event => onchange?.(event.currentTarget.checked)} />
  <span data-cui-face aria-hidden="true"></span>
  {label}
</label>

<style>
  label { position: relative; display: inline-flex; align-items: center; gap: .6em; min-height: max(2.5rem, var(--cui-target, 0px)); cursor: pointer; }
  input { position: absolute; width: 2.6em; height: 1.5em; margin: 0; opacity: 0; cursor: inherit; }
  span { padding: .2em; width: 2.3em; border-radius: 2em; background: #67768a; flex: none; }
  span::after { content: ''; display: block; width: 1.1em; height: 1.1em; background: white; border-radius: 50%; }
  input:checked + span { background: var(--cui-accent, #244dcc); }
  input:checked + span::after { background: var(--cui-on-accent, white); margin-inline-start: auto; }
  input:focus-visible + span { outline: 3px solid var(--cui-focus, #4271ea); outline-offset: 3px; }
  label:has(:disabled) { opacity: var(--cui-disabled-opacity,.6); cursor: default; }
  @media (forced-colors: active) {
    input { position: static; opacity: 1; }
    span { display: none; }
  }
</style>
