<script lang="ts">
  import type { HTMLButtonAttributes } from 'svelte/elements';

  type Props = HTMLButtonAttributes & {
    variant?: 'primary' | 'secondary' | 'danger';
    busy?: boolean;
  };

  let { variant = 'primary', busy = false, type = 'button', disabled,
    children, onclick, ...rest }: Props = $props();
</script>

<button data-cui {...rest} onclick={(event) => {
  // WebKit may leave a pointer-activated dialog trigger unfocused.
  const trigger = event.currentTarget;
  if (trigger.getAttribute('aria-haspopup') === 'dialog') trigger.focus({ preventScroll: true });
  onclick?.call(trigger, event);
}} {type} disabled={busy || disabled} aria-busy={busy} data-variant={variant}>
  {#if busy}<span aria-hidden="true"></span>{/if}
  {@render children?.()}
</button>

<style>
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: .55em;
    min-height: var(--cui-height, 2.5rem);
    padding: .55em 1em;
    border: 1px solid transparent;
    border-radius: var(--cui-radius, .55rem);
    background: var(--cui-accent, #244dcc);
    color: var(--cui-on-accent, white);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }
  button[data-variant='secondary'] {
    color: var(--cui-text, #192132);
    background: var(--cui-surface, white);
    border-color: var(--cui-border, #8794a7);
  }
  button[data-variant='danger'] {
    color: var(--cui-on-danger, white);
    background: var(--cui-danger, #b42334);
  }
  button:enabled:hover { filter: var(--cui-hover-filter,brightness(.94)); }
  button:focus-visible { outline: 3px solid var(--cui-focus, #4271ea); outline-offset: 3px; }
  button:disabled { opacity: .6; cursor: default; }
  span {
    width: .9em;
    height: .9em;
    border: 2px solid currentColor;
    border-right-color: transparent;
    border-radius: 50%;
  }
  @media (prefers-reduced-motion: no-preference) {
    span { animation: spin .85s linear infinite; }
  }
  @keyframes spin { to { transform: rotate(360deg); } }
</style>
