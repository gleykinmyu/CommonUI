<script lang="ts">
  import PeakMeter from './PeakMeter.svelte';
  import type {Level} from './playerMixer.js';
  let {label,left,right,vertical=true,reset=0,hold=1400}:{
    label:string;left?:Level;right?:Level;vertical?:boolean;reset?:number;hold?:number
  }=$props();
</script>
<div data-v={vertical}>
  {#each [left,right] as level,i}
    <article aria-label={label+(i?' right':' left')}>
      <small>{i?'R':'L'}</small>
      <PeakMeter label={label+(i?' R':' L')} value={level?.value??null} peak={level?.peak} {vertical} compact {reset} {hold}/>
    </article>
  {/each}
  <footer aria-hidden="true">{#each [0,-12,-24,-36,-48,-60] as n}<span>{n}</span>{/each}</footer>
</div>
<style>
  div{display:grid;gap:4px;position:relative}
  article{display:grid;grid-template-columns:1em 1fr;align-items:center;box-shadow:none!important;background:none!important}
  small,footer{font:11px ui-monospace,monospace;text-align:center}
  footer{display:flex;justify-content:space-between;flex-direction:row-reverse;margin-left:1em}
  [data-v=true]{display:flex;align-items:end}
  [data-v=true] article{display:flex;flex-direction:column;gap:5px}
  [data-v=true] footer{margin:0;height:var(--cui-fader-length,164px);flex-direction:column;text-align:right}
</style>
