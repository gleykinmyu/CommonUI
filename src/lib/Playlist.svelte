<script lang="ts">
  import type { Snippet } from 'svelte';
  import ReorderList from './ReorderList.svelte';
  import { clock,type AudioTrack } from './playlist.js';
  let {items, current, playing, name=$bindable('Playlist'), queued, onplay, onqueue, onchange, onduplicate, tools}:{
    items:readonly AudioTrack[];current?:string;playing:boolean;name?:string;queued?:string;
    onduplicate?:(tracks:AudioTrack[])=>void;
    onplay:(t:AudioTrack)=>void;onqueue:(t?:AudioTrack)=>void;onchange:(items:AudioTrack[])=>void;tools?:Snippet;
  }=$props();
  let query=$state(''), marked=$state<string[]>([]);
  const markedIds=$derived(new Set(marked));
  const selected=$derived(items.filter(t=>markedIds.has(t.id)));
  const visible=$derived(items.filter(t=>(t.name+' '+(t.artist??'')).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())));
  const total=$derived(items.reduce((s,t)=>s+t.duration,0));
  const numbers=$derived(new Map(items.map((t,i)=>[t.id,i+1])));
  const shown=$derived(new Set(visible.map(t=>t.id)));
  const outside=$derived(selected.filter(t=>!shown.has(t.id)).length);
  const all=$derived(visible.length>0 && visible.every(t=>markedIds.has(t.id)));
  function markAll(){
    const other=marked.filter(id=>!shown.has(id));
    marked=all?other:[...other,...visible.map(t=>t.id)];
  }
  export function reset(){query='';marked=[];}
</script>
<section aria-label="Playlist">
  <header>
    <label>PLAYLIST<input title="Rename playlist" aria-label="Playlist name" maxlength="90" bind:value={name}/></label>
    <span>{items.length} {items.length===1?'track':'tracks'} · {clock(total)}{items.some(t=>!t.duration)?'+':''}</span>
  </header>
  {@render tools?.()}
  <div class="search">
    <input data-cui type="checkbox" aria-label="Select visible tracks" checked={all} disabled={!visible.length} onchange={markAll}/>
    <input data-cui type="search" aria-label="Search playlist" placeholder="Search playlist" bind:value={query}/>
  </div>
  {#if selected.length}
    <div class="selection">
      <b>{selected.length} selected{#if outside} · {outside} hidden{/if}</b>
      {#if selected.length===1}
        <button data-cui type="button" onclick={()=>onqueue(queued===selected[0].id?undefined:selected[0])}>
          {queued===selected[0].id?'Cancel next':'Play next'}
        </button>
      {/if}
      {#if onduplicate}<button data-cui type="button" onclick={()=>{onduplicate?.(selected);marked=[]}}>Duplicate</button>{/if}
      <button data-cui type="button" onclick={()=>{onchange(items.filter(t=>!markedIds.has(t.id)));marked=[]}}>Remove</button>
      <button data-cui type="button" onclick={()=>marked=[]}>Deselect</button>
    </div>
  {/if}
  {#if visible.length}
    {#if query.trim()}<small>Clear search to reorder tracks.</small>{/if}
    <div class="list">
      <ReorderList label="Playlist tracks" items={visible} keyOf={t=>t.id} locked={!!query.trim()} {onchange}>
        {#snippet children(t)}
          <div class="row" data-active={current===t.id}>
            <input data-cui type="checkbox" aria-label={'Select '+t.name} bind:group={marked} value={t.id}/>
            <button data-cui type="button" title={'Play '+t.name} onclick={()=>onplay(t)}>
              <span class="sr">Play</span>
              <span class="num">{String(numbers.get(t.id)).padStart(2,'0')}</span>
              <span class="title"><b>{t.name}</b>
                <small>{current===t.id?(playing?'▶ Playing':'Current'):queued===t.id?'Up next':(t.artist??t.file?.name.split('.').at(-1)?.toUpperCase())}</small>
              </span>
              <span class="time">{t.duration?clock(t.duration):'–:–'}</span>
            </button>
          </div>
        {/snippet}
      </ReorderList>
    </div>
  {:else}<p>{items.length?'No matching tracks':'Add audio files to start a playlist.'}</p>{/if}
</section>
<style>
  section { min-width:0;container-type:inline-size; }
  header,.row,.search,.selection,.row button {display:flex;align-items:center;gap:.55rem}
  header { justify-content:space-between; flex-wrap:wrap; margin-bottom:.85rem }
  label { color:var(--cui-accent); font-size:.7rem;letter-spacing:.14em;font-weight:700;min-width:0;flex:1 1 10rem; }
  label input:hover,label input:focus { box-shadow:inset 0 -2px var(--cui-accent); }
  label input { display:block;width:100%;background:transparent;border:0;font:650 1.35rem system-ui;letter-spacing:-.03em;
    text-overflow:ellipsis;padding:.25rem 0;color:var(--cui-text,inherit) }
  header span,.num,.time,small {font-size:.82em;font-variant-numeric:tabular-nums}
  input,button { box-sizing:border-box;font:inherit;color:inherit;cursor:pointer; }
  input:not([type=checkbox]) { cursor:text; }
  .search {padding:.75rem .35rem;border-bottom:1px solid var(--cui-border,#ccd)}
  input[type=search],.selection button { background:var(--cui-surface,white);color:var(--cui-text,#123);border:1px solid var(--cui-border,#ccd);
    border-radius:var(--cui-radius,6px);min-width:0;padding:.45em .7em }
  input[type=search] {flex:1}
  input[type=checkbox] { width:16px;height:16px;flex:none;margin:0; }
  .selection {flex-wrap:wrap;background:var(--cui-muted,#eef);padding:.6rem;border-radius:6px;font-size:.85em;}
  .list {max-height:30rem;overflow:auto;padding-inline:5px;}
  .row {padding:.25rem;min-width:0;border-radius:6px}
  .row button {border:0;background:none;flex:1;min-width:0;text-align:start;padding:.15rem;}
  .title {flex:1;min-width:0}
  small,b {display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .sr {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .row b {font-weight:600;}
  .num,small {opacity:.82}
  .row[data-active=true] {background:var(--cui-selected,#e1eafe);color:var(--cui-selected-text,#124)}
  .row button:hover b {text-decoration:underline}
  @container(max-width:24rem){
    .num {display:none}
    .row button {flex-wrap:wrap;gap:.2rem}
    .title {flex-basis:100%}
    .list :global(li) {gap:.22rem}
    .list :global(li>button) {min-width:max(1.85rem,var(--cui-target,0px));padding:0}
  }
</style>
