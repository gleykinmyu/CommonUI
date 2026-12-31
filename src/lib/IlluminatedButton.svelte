<script lang="ts">
  import Button from './Button.svelte';
  let {label, text=label, tone, pressed=$bindable(false), disabled=false, onchange}:{
    label:string;text?:string;tone?:'danger'|'solo';pressed?:boolean;disabled?:boolean;onchange?:(next:boolean)=>void
  }=$props();
</script>
<Button data-tone={tone} variant="secondary" aria-label={label} aria-pressed={pressed} {disabled}
  onclick={()=>{pressed=!pressed;onchange?.(pressed)}}><i data-lit={pressed}></i>{text}</Button>
<style>
  i{width:.55em;height:.55em;border-radius:50%;border:1px solid currentColor}
  i[data-lit=true]{background:currentColor;box-shadow:0 0 .5em currentColor}
</style>
