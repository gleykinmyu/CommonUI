<script lang="ts">
  let {label,value=$bindable(0),min=-100,max=100,step=1,unit='',disabled=false,onchange,onpreview,oncommit}:{
    label:string;value?:number;min?:number;max?:number;step?:number;unit?:string;disabled?:boolean;onchange?:(value:number)=>void;onpreview?:(value:number)=>void;oncommit?:(value:number)=>void
  }=$props();
  function preview(next:number){
    onchange?.(next);
    onpreview?.(next);
  }
  const angle=$derived(270*Math.max(0,Math.min(1,(value-min)/(max-min))));
  let drag: {id:number;x:number;y:number;start:number}|undefined;
  function adjust(event:PointerEvent){
    if(disabled||!drag||drag.id!==event.pointerId)return;
    const delta=event.clientX-drag.x+drag.y-event.clientY;
    const raw=drag.start+delta*(max-min)/(event.shiftKey?1200:160);
    value=Number(Math.min(max,Math.max(min,min+Math.round((raw-min)/step)*step)).toFixed(8));
    preview(value);
  }
</script>
<div style:--arc={angle+'deg'}>
  <i></i>
  <input data-cui type="range" {min} {max} {step} {disabled} aria-label={label} aria-valuetext={value+' '+unit}
    onpointerdown={e=>{
      if(disabled||e.button!==0||!e.isPrimary)return;
      e.preventDefault();
      e.currentTarget.focus({preventScroll:true});
      e.currentTarget.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:value};
    }}
    onpointermove={adjust}
    onpointerup={e=>{
      if(drag?.id!==e.pointerId)return;
      const changed=drag.start!==value;
      drag=undefined;
      if(!disabled&&changed)oncommit?.(value);
    }}
    onlostpointercapture={e=>{if(drag?.id===e.pointerId)drag=undefined}}
    ondblclick={()=>{if(!disabled&&min<=0&&max>=0){value=0;preview(0);oncommit?.(0)}}}
    bind:value oninput={e=>preview(e.currentTarget.valueAsNumber)}
    onchange={e=>oncommit?.(e.currentTarget.valueAsNumber)}/>
</div>
<style>
  div{position:relative;width:52px;height:52px;display:grid;place-items:center;border-radius:50%;
    background:conic-gradient(from 225deg,var(--cui-accent) var(--arc),var(--cui-border) 0 270deg,transparent 0)}
  i{width:40px;height:40px;background:linear-gradient(var(--cui-surface),var(--cui-muted));border-radius:50%;
    border:1px solid var(--cui-border);box-shadow:0 2px 3px #0003}
  i:after{display:block;content:'';margin:3px auto;width:3px;height:14px;background:var(--cui-text);
    transform-origin:50% 17px;transform:rotate(calc(var(--arc) - 135deg))}
  input{position:absolute;inset:0;width:100%;height:100%;opacity:0!important;touch-action:none;cursor:grab;margin:0}
  div:has(:focus-visible){outline:3px solid var(--cui-focus);outline-offset:3px}
  div:has(:disabled){opacity:var(--cui-disabled-opacity)}
  @media(forced-colors:active){input{opacity:1!important}i{display:none}}
</style>
