<script lang="ts" module>
  export type WorkspaceLayout = {
    start: boolean; end: boolean; swapped: boolean; startWidth: number; endWidth: number;
  };
  export function validateWorkspace(value: unknown): asserts value is WorkspaceLayout {
    const v = value as WorkspaceLayout;
    if (!v || ![v.start,v.end,v.swapped].every(x => typeof x === 'boolean') ||
      ![v.startWidth,v.endWidth].every(x => Number.isInteger(x) && x >= 160 && x <= 420))
      throw new Error('Invalid workspace layout');
  }
</script>
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Button from './Button.svelte';
  let { layout = $bindable({start:true,end:true,swapped:false,startWidth:200,endWidth:260}),
    start, end, children, startLabel, endLabel, settingsLabel='Layout', swapLabel='Swap sides' }:
    {layout?:WorkspaceLayout; start:Snippet; end:Snippet; children:Snippet; startLabel:string;
      endLabel:string; settingsLabel?:string; swapLabel?:string} = $props();
</script>
<div class="workspace">
  <div class="bar">
    <Button variant="secondary" aria-pressed={layout.start} onclick={()=>layout.start=!layout.start}>{startLabel}</Button>
    <Button variant="secondary" aria-pressed={layout.end} onclick={()=>layout.end=!layout.end}>{endLabel}</Button>
    <details>
      <summary>{settingsLabel}</summary>
      <div class="bar">
        <label>{startLabel} · {layout.startWidth}px
          <input data-cui type="range" min="160" max="420" step="1" aria-label={startLabel} bind:value={layout.startWidth}/>
        </label>
        <label>{endLabel} · {layout.endWidth}px
          <input data-cui type="range" min="160" max="420" step="1" aria-label={endLabel} bind:value={layout.endWidth}/>
        </label>
        <Button variant="secondary" onclick={()=>layout.swapped=!layout.swapped}>{swapLabel}</Button>
      </div>
    </details>
  </div>
  {#snippet panel(first:boolean)}
    <section aria-label={first?startLabel:endLabel} hidden={first?!layout.start:!layout.end}
      style:--panel={(first?layout.startWidth:layout.endWidth)+'px'}>
      {#if first}{@render start()}{:else}{@render end()}{/if}
    </section>
  {/snippet}
  <div class="panes">
    {@render panel(!layout.swapped)}
    <div class="stage">{@render children()}</div>
    {@render panel(layout.swapped)}
  </div>
</div>
<style>
  .workspace { container-type:inline-size; }
  .panes,.bar { display:flex; gap:var(--cui-space,.7rem); }
  .bar { align-items:center; flex-wrap:wrap; margin-block:.6rem; }
  details[open] { flex-basis:100%; }
  summary { cursor:pointer; padding:.5em; }
  label { display:grid; max-width:100%; }
  section,.stage { min-width:0; overflow-wrap:anywhere; }
  section { flex:0 1 min(33%,var(--panel)); padding:.8rem; background:var(--cui-surface,white);
    border:1px solid var(--cui-border,#ccd); border-radius:var(--cui-radius,.5rem); box-sizing:border-box; }
  .stage { flex:1 0 30%; }
  @container (max-width: 45rem) { .panes { display:grid; grid-template-columns:minmax(0,1fr); } }
</style>
