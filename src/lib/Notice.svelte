<script lang="ts">
  type Props = {
    message: string;
    tone?: 'neutral' | 'success' | 'warning' | 'error';
    dismissLabel?: string;
    ondismiss?: () => void;
  };
  let { message, tone = 'neutral', dismissLabel, ondismiss }: Props = $props();
</script>

<div data-tone={tone}>
  <span role={tone === 'error' ? 'alert' : 'status'}>{message}</span>
  {#if ondismiss && dismissLabel}
    <button data-cui type="button" aria-label={dismissLabel} onclick={ondismiss}>×</button>
  {/if}
</div>

<style>
  div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-inline-start: .25rem solid var(--cui-accent, #244dcc);
    border-radius: var(--cui-radius, .55rem);
    background: var(--cui-muted, #edf1f6);
    color: var(--cui-text, #192132);
  }
  [data-tone='success'] { border-color: var(--cui-success, #097553); }
  [data-tone='warning'] { border-color: var(--cui-warning, #a35b00); }
  [data-tone='error'] { border-color: var(--cui-danger, #b42334); }
  span { padding: .8em 1em; overflow-wrap: anywhere; }
  button { background: transparent; border: 0; color: inherit; font-size: 1.3em; min-width: 2.5rem; min-height: 2.5rem; cursor: pointer; }
</style>
