<script lang="ts">
  type Props = {
    label: string;
    tone?: 'neutral' | 'success' | 'warning' | 'error';
    announce?: boolean;
  };
  let { label, tone = 'neutral', announce = false }: Props = $props();
</script>

<span data-tone={tone} aria-live={announce ? 'polite' : 'off'} aria-atomic="true">{label}</span>

<style>
  span {
    display: inline-flex;
    gap: .5em;
    align-items: center;
    padding: .3em .7em;
    border-radius: 1.5em;
    font-size: .9em;
    font-weight: 600;
    color: var(--cui-text, #192132);
    background: var(--cui-muted, #edf1f6);
  }
  span::before {
    content: '';
    flex: 0 0 .6em;
    height: .6em;
    border-radius: 50%;
    background: currentColor;
  }
  [data-tone='success']::before { background: var(--cui-success, #097553); }
  [data-tone='warning']::before { background: var(--cui-warning, #a35b00); }
  [data-tone='error']::before { background: var(--cui-danger, #b42334); }
</style>
