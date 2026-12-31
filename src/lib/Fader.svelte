<script lang="ts">
  let {label,value=$bindable(0),min=-60,max=0,step=.5,unit='dB',disabled=false,onchange,onpreview,oncommit}:{
    label:string;value?:number;min?:number;max?:number;step?:number;unit?:string;disabled?:boolean;onchange?:(value:number)=>void;onpreview?:(value:number)=>void;oncommit?:(value:number)=>void
  }=$props();
  function preview(next:number){
    onchange?.(next);
    onpreview?.(next);
  }
</script>
<div>
  <input data-cui aria-label={label} aria-orientation="vertical" aria-valuetext={value+' '+unit}
    type="range" {min} {max} {step} {disabled} bind:value oninput={e=>preview(e.currentTarget.valueAsNumber)}
    onchange={e=>oncommit?.(e.currentTarget.valueAsNumber)}/>
  <span aria-hidden="true"><b>{max}</b><b>{(max+min)/2}</b><b>{min}</b></span>
</div>
<style>
  div{display:flex;gap:.3em;height:var(--cui-fader-length,164px)}
  span{white-space:pre-line;display:flex;flex-direction:column;justify-content:space-between;font:11px ui-monospace,monospace;line-height:1}
  input{margin:0;width:44px;writing-mode:vertical-lr;direction:rtl;appearance:none;background:
    linear-gradient(var(--cui-text),var(--cui-text)) center / 4px 100% no-repeat,
    repeating-linear-gradient(to bottom,var(--cui-border) 0 1px,transparent 1px 5%);cursor:ns-resize}
  input::-webkit-slider-thumb{appearance:none;width:36px;height:23px;border-radius:3px;border:1px solid var(--cui-text);background:linear-gradient(var(--cui-muted),var(--cui-surface) 44%,var(--cui-accent) 45% 55%,var(--cui-surface) 56%,var(--cui-muted));box-shadow:0 2px 4px #0004}
  input::-moz-range-thumb{appearance:none;width:36px;height:23px;border-radius:3px;border:1px solid var(--cui-text);background:linear-gradient(var(--cui-muted),var(--cui-surface) 44%,var(--cui-accent) 45% 55%,var(--cui-surface) 56%,var(--cui-muted));box-shadow:0 2px 4px #0004}
  @media(forced-colors:active){input{appearance:auto}}
</style>
