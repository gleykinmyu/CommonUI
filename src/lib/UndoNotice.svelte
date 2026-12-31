<script lang="ts">
  import Button from './Button.svelte';
  let { message, onundo, ondismiss, undoLabel='Undo', dismissLabel='Dismiss' }:
    {message:string;onundo:()=>void;ondismiss:()=>void;undoLabel?:string;dismissLabel?:string}=$props();
</script>
<div>
  <span role="status">{message}</span>
  <Button onclick={onundo}>{undoLabel}</Button>
  <Button variant="secondary" onclick={ondismiss}>{dismissLabel}</Button>
</div>
<style>
  div { display:flex;flex-wrap:wrap;align-items:center;gap:.6rem;padding:.65rem;
    border:1px solid var(--cui-border,#ccd);border-inline-start:4px solid var(--cui-accent,#245);
    border-radius:var(--cui-radius,.5rem);background:var(--cui-surface,white);margin:.6rem 0; }
  span { flex:1 1 10rem;overflow-wrap:anywhere; }
</style>
