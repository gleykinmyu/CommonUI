<script lang="ts">
  import Button from './Button.svelte';
  let { title, playing, position, duration, onplay, onopen, onnext, play='Play', pause='Pause',
    next='Next', label='Now playing' }:{title:string;playing:boolean;position:number;duration:number;
    onplay:(value:boolean)=>void;onopen:()=>void;onnext?:()=>void;play?:string;pause?:string;next?:string;label?:string}=$props();
  const clock=(s:number)=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
</script>
<section aria-label={label}>
  <button data-cui type="button" onclick={onopen}>{title}</button>
  <span>{clock(position)} / {clock(duration)}</span>
  <Button onclick={()=>onplay(!playing)}>{playing?pause:play}</Button>
  {#if onnext}<Button variant="secondary" onclick={onnext}>{next}</Button>{/if}
  <progress aria-label={title} max={Math.max(duration,1)} value={position}></progress>
</section>
<style>
  section { display:flex; flex-wrap:wrap; gap:.5rem; align-items:center; padding:.5rem .75rem;
    color:var(--cui-text,inherit); background:var(--cui-surface,white); border-top:1px solid var(--cui-border,#ccd); }
  button { flex:1; min-width:5rem; overflow-wrap:anywhere; background:none; color:inherit; border:none;
    text-align:start; font:inherit; font-weight:650; cursor:pointer; }
  span { font-size:.85em; font-variant-numeric:tabular-nums; }
  progress { width:100%; height:.3rem; accent-color:var(--cui-accent); }
</style>
