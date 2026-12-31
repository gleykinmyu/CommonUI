<script lang="ts">
  import { trendPath, type TrendPoint } from './trend.js';
  let {label,unit,value,digits=1,points=[],min,max,selected=false,status='',tone='normal',onclick,maxGap}:{
    label:string;unit:string;value:number|null;digits?:number;points?:readonly TrendPoint[];
    min:number;max:number;selected?:boolean;status?:string;tone?:'normal'|'warning'|'alarm'|'unknown';
    onclick:()=>void;maxGap?:number
  }=$props();
  const path=$derived(trendPath(points,points[0]?.time,points.at(-1)?.time??0,min,max,maxGap));
</script>
<button data-cui type="button" aria-pressed={selected} data-tone={tone} {onclick}>
  <span>{label}</span>
  <strong>{value===null||!Number.isFinite(value)?'—':value.toFixed(Math.max(0,Math.min(8,digits)))} <small>{unit}</small></strong>
  <svg viewBox="0 0 600 160" preserveAspectRatio="none" aria-hidden="true">
    <path d={path} stroke="currentColor" stroke-width="1.7" vector-effect="non-scaling-stroke" fill="none"/>
  </svg>
  <b>{status}</b>
</button>
<style>
  button[data-cui][data-tone]{box-sizing:border-box;width:100%;min-width:0;text-align:start;cursor:pointer;font:inherit;
    display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:.18rem .65rem;
    border:1px solid var(--cui-border);padding:.7em .9em;background:var(--cui-surface);color:var(--cui-text);
    border-radius:var(--cui-radius);position:relative;overflow-wrap:anywhere}
  button[aria-pressed=true][data-tone]:after{content:'';position:absolute;bottom:0;left:0;right:0;height:3px;background:var(--cui-accent)}
  span,b{grid-column:1/-1;font-size:.83em;font-weight:550}
  strong{font-size:clamp(1.45rem,2vw,2rem);font-variant-numeric:tabular-nums;letter-spacing:-.035em}
  small{font-size:.53em;font-weight:500;letter-spacing:0}
  svg{width:100%;height:2.3em;min-width:0}
  b{font-size:.76em}
  [data-tone=warning] :is(svg,b){color:var(--cui-warning,#935300)}
  [data-tone=alarm] :is(svg,b){color:var(--cui-danger,#b42334)}
  [data-tone=unknown] svg{visibility:hidden}
  @media(max-width:480px){
    button[data-cui][data-tone]{padding:.6em;gap:.2em}
    strong{font-size:1.4em}
  }
  @media(forced-colors:active){[aria-pressed=true]{outline:2px solid Highlight}}
</style>
