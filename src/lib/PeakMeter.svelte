<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  let { vertical=false, compact=false, attack=30, release=260, label, value, peak, min = -60, max = 0, warning = -12, danger = -3, unit = 'dBFS',
    hold = 1400, reset = 0, unavailable = '—', clipLabel = 'CLIP' }: {
    attack?: number;
    release?: number;
    vertical?: boolean;
    compact?: boolean;
    label: string;
    value: number | null;
    peak?: number;
    min?: number;
    max?: number;
    warning?: number;
    danger?: number;
    unit?: string;
    hold?: number;
    reset?: number;
    unavailable?: string;
    clipLabel?: string;
  } = $props();
  const reading = $derived(value !== null && [value,min,max,warning,danger].every(Number.isFinite) &&
    min < max && warning >= min && danger >= warning && danger <= max ? value : null);
  const highest = $derived(reading === null ? null : Math.max(reading, peak !== undefined && Number.isFinite(peak) ? peak : reading));
  const clamp = (n: number) => Math.max(min, Math.min(n, max));
  const percent = (n: number) => 100 * (clamp(n)-min) / (max-min);
  let held = $state<number | null>(null), clipped = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  function clear() {
    clearTimeout(timer);
    held = null;
    clipped = false;
  }
  onDestroy(clear);
  // A new channel object on each frame must not reset the latch.
  let lastValue:number|null=null;
  let duration=$state(0);
  let lastConfig: unknown[] = [];
  function sample(n: number | null) {
    if (n === null) { clear(); return; }
    if (n >= max) clipped = true;
    if (held === null || n >= held) {
      clearTimeout(timer);
      held = n;
      if (hold > 0) timer = setTimeout(() => { held = null; }, hold);
      else held = null;
    }
  }
  $effect(() => {
    const config = [reset, label, min, max, hold];
    const n = highest;
    const current = reading;
    duration = current===null||lastValue===null ? 0 : Math.max(0,current<lastValue?release:attack);
    lastValue=current;
    untrack(() => {
      if (config.some((v,i) => !Object.is(v,lastConfig[i]))) clear();
      lastConfig = config;
      sample(n);
    });
  });
</script>

<div class="meter" data-v={vertical} data-compact={compact}>
  <div class="head">
    {#if !compact}<b>{label}</b>{/if}
    {#if clipped}<strong>{clipLabel}</strong>{/if}
    {#if !compact}<span>{reading === null ? unavailable : reading.toFixed(1)+' '+unit}</span>{/if}
  </div>
  {#if reading !== null && highest !== null}
    <div class="rail" role="meter" aria-label={label} aria-valuemin={min} aria-valuemax={max}
      aria-valuenow={clamp(reading)} aria-valuetext={reading.toFixed(1)+' '+unit+(clipped?' '+clipLabel:'')}
      style:--warn={percent(warning)+'%'} style:--danger={percent(danger)+'%'}>
      <div class="signal" style:--duration={duration+"ms"} style:clip-path={vertical?'inset('+(100-percent(reading))+'% 0 0 0)':'inset(0 '+(100-percent(reading))+'% 0 0)'}></div>
      <i style:--pos={percent(Math.max(held??highest,highest))+'%'}></i>
    </div>
  {:else}<div class="rail"></div>{/if}
</div>

<style>
  .head { display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;font-size:.88em;margin-bottom:.4rem; }
  b { overflow-wrap:anywhere; }
  span { margin-inline-start:auto; font-variant-numeric:tabular-nums; }
  strong { background:var(--cui-danger,#b42334);color:var(--cui-on-danger,white);font-size:.76em;padding:1px 5px;border-radius:3px; }
  .rail { height:var(--cui-meter-height,14px);position:relative;background:var(--cui-meter-track,#26364a);border-radius:3px;overflow:hidden; }
  .signal { position:absolute; inset:0; background:linear-gradient(to right,
    var(--cui-meter-normal,#56e0b5) var(--warn), var(--cui-meter-warning,#ffce68) var(--warn) var(--danger),
    var(--cui-meter-danger,#ff7272) var(--danger));mask:repeating-linear-gradient(90deg,black 0 6px,transparent 6px 8px); }
  .meter{position:relative}
  [data-compact=true] .head{position:absolute;z-index:1;top:-1.2rem;left:0;margin:0}
  [data-compact=true][data-v=false] .head{top:-6px}
  [data-compact=true] strong{font-size:0;width:100%;min-width:10px;height:5px;padding:0}
  [data-v=true] .rail{height:var(--cui-fader-length,164px);width:var(--cui-meter-width,12px)}
  [data-v=true] .signal{background:linear-gradient(to top,var(--cui-meter-normal,#56e0b5) var(--warn),var(--cui-meter-warning,#ffce68) var(--warn) var(--danger),var(--cui-meter-danger,#ff7272) var(--danger));mask:repeating-linear-gradient(0deg,black 0 4px,transparent 4px 6px)}
  [data-v=true] i{top:auto;bottom:var(--pos);height:2px;left:0;width:100%;transform:translateY(100%)}
  @media(prefers-reduced-motion:no-preference){.signal{transition:clip-path var(--duration) linear}}
  i { left:var(--pos); position:absolute;width:2px;top:0;bottom:0;background:var(--cui-meter-peak,white);transform:translateX(-100%);box-shadow:0 0 2px #000; }
  @media (forced-colors:active) { .meter .rail .signal { background:Highlight } i {background:CanvasText} }
</style>
