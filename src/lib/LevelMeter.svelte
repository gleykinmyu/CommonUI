<script lang="ts">
  type Props = {
    label: string;
    value: number | null;
    min?: number;
    max?: number;
    format?: (value: number) => string;
    unavailable?: string;
  };
  let { label, value, min = 0, max = 100, format = String, unavailable = '—' }: Props = $props();
  const id = $props.id();
  let reading = $derived(value !== null && Number.isFinite(value) &&
    Number.isFinite(min) && Number.isFinite(max) && max > min
    ? Math.min(max, Math.max(min, value)) : null);
  let text = $derived(reading === null ? unavailable : format(reading));
</script>

<div>
  <span id={id}>{label}</span>
  <span aria-hidden={reading !== null}>{text}</span>
  {#if reading !== null}
    <meter {min} {max} value={reading} aria-labelledby={id} aria-valuetext={text}></meter>
  {:else}
    <div class="empty"></div>
  {/if}
</div>

<style>
  div { display: grid; grid-template-columns: 1fr auto; gap: .25rem .7rem; }
  span { overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
  meter, .empty { grid-column: 1 / -1; width: 100%; height: 1rem; }
  .empty { background: var(--cui-muted, #edf1f6); border-radius: .5rem; height: .5rem; margin-block: .25rem; }
</style>
