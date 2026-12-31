<script lang="ts">
  import {trendPath, type TrendPoint, type TrendLimit} from './trend.js';
  let {label,unit,points,min,max,limits=[],from,to,maxGap,digits=1,empty='No data',
    formatTime=(time:number)=>new Date(time).toLocaleTimeString()}:{
    label:string;unit:string;points:readonly TrendPoint[];min:number;max:number;
    limits?:readonly TrendLimit[];from:number;to:number;maxGap?:number;digits?:number;
    empty?:string;formatTime?:(time:number)=>string
  }=$props();
  const samples=$derived(points.filter(p=>p.time>=from&&p.time<=to));
  const path=$derived(trendPath(samples,from,to,min,max,maxGap));
  const ticks=[0,.25,.5,.75,1];
  let cursor=$state<number|null>(null);
  const index=$derived(cursor===null?samples.length-1:samples.reduce((best,p,i)=>
    Math.abs(p.time-cursor!)<Math.abs(samples[best].time-cursor!)?i:best,0));
  const point=$derived(samples[index]);
  const x=$derived(point&&to>from?(point.time-from)/(to-from)*100:0);
  const y=(n:number)=>100*(max-n)/(max-min);
  const readout=$derived(!point?empty:formatTime(point.time)+' · '+
    (point.value===null||!Number.isFinite(point.value)?empty:point.value.toFixed(Math.min(8,Math.max(0,digits)))+' '+unit));
  function inspect(event:PointerEvent & {currentTarget:HTMLInputElement}){
    const box=event.currentTarget.getBoundingClientRect();
    cursor=from+(event.clientX-box.left)/box.width*(to-from);
  }
</script>
<div class="readout">{readout}</div>
{#if max>min && to>from}
  <div class="plot">
    {#each ticks as t}
      <div class="grid" style:top={100*t+'%'}><span>{Number((max-(max-min)*t).toFixed(2))}</span></div>
    {/each}
    {#each limits as limit}
      {#if limit.value>=min&&limit.value<=max}
        <div class="limit" data-tone={limit.priority} style:top={y(limit.value)+'%'}>
          <b>{limit.value}</b>
        </div>
      {/if}
    {/each}
    <svg aria-hidden="true" viewBox="0 0 600 160" preserveAspectRatio="none">
      <path d={path} stroke="currentColor" stroke-width="2.25" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round" fill="none"/>
    </svg>
    {#if point}
      {#if cursor!==null}<i style:left={x+'%'}></i>{/if}
      {#if point.value!==null&&Number.isFinite(point.value)}
        <em style:left={x+'%'} style:top={Math.max(0,Math.min(100,y(point.value)))+'%'}></em>
      {/if}
      <input type="range" aria-label={label} aria-valuetext={readout} min="0" max={samples.length-1} value={index}
        onpointermove={inspect} onpointerleave={()=>cursor=null} onblur={()=>cursor=null}
        onkeydown={e=>{if(e.key==='Escape')cursor=null}}
        oninput={e=>cursor=samples[e.currentTarget.valueAsNumber]?.time??null}/>
    {/if}
  </div>
  <div class="axis">{#each ticks as t}<span>{formatTime(from+t*(to-from))}</span>{/each}</div>
{/if}
<style>
  .readout,.axis,.plot{font-variant-numeric:tabular-nums;font-size:.78em}
  .readout{text-align:right;font-weight:600}
  .plot{height:var(--cui-chart-height,164px);position:relative;margin:1.2em 2.65em 0 3.2em}
  .grid,.limit{position:absolute;width:100%;border-top:1px solid var(--cui-border)}
  .grid span,b{position:absolute;transform:translateY(-55%)}
  .grid span{right:calc(100% + .75em)}
  .limit{border-top:1px dashed currentColor;color:var(--cui-warning,#975300)}
  .limit[data-tone=alarm]{color:var(--cui-danger,#b42334)}
  b{left:calc(100% + .65em)}
  svg,input{position:absolute;inset:0;width:100%;height:100%;overflow:visible;margin:0}
  input{opacity:0;cursor:crosshair}
  .plot:has(:focus-visible){outline:2px solid var(--cui-focus);outline-offset:4px}
  i,em{position:absolute}
  i{top:0;height:100%;border-left:1px solid var(--cui-accent)}
  em{width:8px;height:8px;transform:translate(-50%,-50%);border:2px solid var(--cui-surface);background:var(--cui-accent);border-radius:50%}
  .axis{display:flex;justify-content:space-between;margin:1em 2em 0;gap:.25em}
  @media(max-width:1140px){.axis span:nth-child(even){display:none}}
  @media(max-width:550px){.axis span:nth-child(3){display:none}}
</style>
