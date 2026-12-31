<script lang="ts">
  import PeakMeter from './PeakMeter.svelte';
  let { outputs, selected=$bindable(), value, peak, status='', warning=false, disabled=false, reset=0, label='Monitor bus', title='Monitor' }:{
    outputs:readonly {id:string;label:string}[];selected:string;value:number|null;peak?:number;
    status?:string;warning?:boolean;disabled?:boolean;reset?:number;label?:string;title?:string
  }=$props();
</script>
<div role="group" aria-label={title}>
  <label><b>{title}</b>
    <select data-cui aria-label={label} bind:value={selected} {disabled}>
      {#each outputs as out (out.id)}<option value={out.id}>{out.label}</option>{/each}
    </select>
  </label>
  <strong data-warning={warning}>{status}</strong>
  <article>
    {#key selected}
      <PeakMeter label={title+' '+(outputs.find(o=>o.id===selected)?.label??'')} {value} {peak} {reset} compact/>
    {/key}
    <span>{value===null||!Number.isFinite(value)?'—':value.toFixed(1)} dBFS</span>
  </article>
</div>
<style>
  div{display:flex;align-items:center;flex-wrap:wrap;gap:.4rem .8rem;position:sticky;top:var(--cui-monitor-top,0);z-index:5;
    color:var(--cui-text);background:var(--cui-surface);padding:.4rem .65rem;border-bottom:2px solid var(--cui-accent);font-size:.86em}
  label,article{display:flex;align-items:center;gap:.6rem}
  article{flex:1 1 13rem;min-width:0;display:grid;grid-template-columns:minmax(0,1fr) auto;}
  select{font:inherit;color:inherit;background:var(--cui-muted);border:1px solid var(--cui-border);border-radius:var(--cui-radius);padding:.32em .6em}
  b{color:var(--cui-accent)}
  strong{font-size:.9em;overflow-wrap:anywhere}
  strong[data-warning=true]{color:var(--cui-danger,#b42334)}
  span{font-variant-numeric:tabular-nums;text-align:end;min-width:6.8em}
  @media(max-width:500px){div{gap:.25rem .45rem}article{flex-basis:100%}}
</style>
