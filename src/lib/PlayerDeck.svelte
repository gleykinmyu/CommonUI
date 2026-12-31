<script lang="ts">
  import { clock, type AudioTrack, type RepeatMode } from './playlist.js';
  let { current, playing, position, volume, muted, shuffle, repeat, halt, next, error='',
    cue, onsetcue, peaks=[], onplay, onstop, onseek, onvolume, onmute, onstep, onshuffle, onrepeat, onhalt }:{
    cue?:number;onsetcue?:(time:number|undefined)=>void;
    current?:AudioTrack; playing:boolean; position:number; volume:number; muted:boolean;
    shuffle:boolean; repeat:RepeatMode; halt:boolean; next?:string; error?:string; peaks?:number[];
    onplay:()=>void;onstop:()=>void;onseek:(n:number)=>void;onvolume:(n:number)=>void;
    onmute:()=>void;onstep:(direction:number)=>void;onshuffle:()=>void;onrepeat:()=>void;onhalt:()=>void;
  }=$props();
  let draft=$state<number|null>(null);
  const time=$derived(draft??position);
  const duration=$derived(current?.duration??0);
  const ratio=$derived(duration?Math.min(100,time*100/duration):0);
  const icons={
    Play:'M7 4v16L20 12Z', Pause:'M6 4h4v16H6zM14 4h4v16h-4z',Stop:'M5 5h14v14H5z',
    Previous:'M5 4h2v16H5zM19 4L7 12l12 8z', Next:'M17 4h2v16h-2zM5 4l12 8-12 8z',
    Shuffle:'M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
    Repeat:'M3 11V9q0-3 3-3h14l-3-3m3 3-3 3M21 13v2q0 3-3 3H4l3 3m-3-3 3-3',
    Mute:'M3 9v6h4l5 4V5L7 9zM16 8q4 4 0 8M19 5q7 7 0 14',
    Unmute:'M3 9v6h4l5 4V5L7 9zM16 9l6 6m0-6-6 6'
  };
  $effect(()=>{current?.id;draft=null});
</script>
{#snippet icon(key:keyof typeof icons,fill=false)}
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[key]} fill={fill?'currentColor':'none'} stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width={fill?0:1.9}/></svg>
{/snippet}
<section aria-label={current?.name??'Player'}>
  <header><strong data-live={playing}>{playing?'PLAYING':position?'PAUSED':'STOPPED'}</strong>
    <span>{current?.file?(current.file.name.split('.').at(-1)??'').slice(0,8).toUpperCase()+' · LOCAL':current?'SIMULATION':'NO SOURCE'}</span>
  </header>
  <h2 title={current?.name}>{current?.name??'No track loaded'}</h2>
  <div class="artist">{current?.artist??(current?.file?'Local audio':'Select a track')}</div>
  <div class="screen">
    <div class="times"><b>{clock(time)}</b><span>−{clock(Math.ceil(Math.max(0,duration-time)))}</span></div>
    <div class="wave" style:--seek={ratio+'%'}>
      <svg viewBox="0 0 432 88" preserveAspectRatio="none" aria-hidden="true">
        {#each peaks as peak,i}
          <rect x={i*432/peaks.length} y={43-peak*40} width={2} height={2+peak*80} fill={i/peaks.length*100<ratio?'var(--signal)':'var(--idle)'}/>
        {/each}
      </svg>
      {#if cue!==undefined && duration}
        <i style:left={cue/duration*100+'%'}></i>
      {/if}
      <input aria-label="Position" type="range" min="0" max={duration||1} step="1" value={time}
        aria-valuetext={clock(time)+' / '+clock(duration)} disabled={!duration}
        oninput={e=>draft=e.currentTarget.valueAsNumber}
        onpointercancel={()=>draft=null}
        onchange={e=>{onseek(e.currentTarget.valueAsNumber);draft=null}}/>
    </div>
    <div class="ticks"><span>ELAPSED</span><span>{clock(duration)} TOTAL</span></div>
  </div>
  {#if onsetcue}
    <div class="cue">
      <button type="button" disabled={!duration} onclick={()=>onsetcue?.(time)}>Set cue</button>
      <button type="button" disabled={cue===undefined} onclick={()=>onseek(cue??0)}>Cue {cue===undefined?'–:–':clock(cue)}</button>
      <button type="button" disabled={cue===undefined} aria-label="Clear cue" title="Clear cue" onclick={()=>onsetcue?.(undefined)}>×</button>
    </div>
  {/if}
  <div class="transport">
    <button type="button" aria-label="Previous" title="Previous" disabled={!current} onclick={()=>onstep(-1)}>{@render icon('Previous',true)}</button>
    <button type="button" class="main" aria-label={playing?'Pause':'Play'} disabled={!current} onclick={onplay}>{@render icon(playing?'Pause':'Play',true)}</button>
    <button type="button" aria-label="Stop" title="Stop" disabled={!current} onclick={onstop}>{@render icon('Stop',true)}</button>
    <button type="button" aria-label="Next" title="Next" disabled={!current} onclick={()=>onstep(1)}>{@render icon('Next',true)}</button>
  </div>
  <div class="volume">
    <button type="button" aria-label={muted?'Unmute':'Mute'} onclick={onmute}>{@render icon(muted?'Unmute':'Mute')}</button>
    <input aria-label="Volume" type="range" min="0" max="100" value={volume} oninput={e=>onvolume(e.currentTarget.valueAsNumber)}/>
    <span>{muted?'Muted':volume+'%'}</span>
  </div>
  <div class="modes">
    <button type="button" title="Shuffle" aria-label="Shuffle" aria-pressed={shuffle} onclick={onshuffle}>{@render icon('Shuffle')}</button>
    <button type="button" aria-label={'Repeat '+repeat} aria-pressed={repeat!=='off'} onclick={onrepeat}>{@render icon('Repeat')}{repeat}</button>
    <button type="button" aria-pressed={halt} onclick={onhalt}>Stop after</button>
  </div>
  {#if error}<p role="alert">{error}</p>{:else}<footer><b> NEXT </b>{halt?'Stop after this track':next??'End of playlist'}</footer>{/if}
</section>
<style>
  section { --signal:var(--cui-player-signal,var(--cui-accent,#254ed1));
    --idle:color-mix(in srgb,currentColor 40%,transparent);
    --edge:var(--cui-border,#cbd6e3);
    --well:var(--cui-muted,#f3f6fa);
    --cue:var(--cui-warning,#a35b00);
    color:var(--cui-text,#172840); background:var(--cui-player-surface,var(--cui-surface,white));
    border-radius:calc(var(--cui-radius,8px) + 5px);padding:clamp(14px,2vw,24px);border:1px solid var(--edge);
    min-width:0;font-variant-numeric:tabular-nums;container-type:inline-size; }
  header,.times,.ticks,.transport,.volume,.modes,button { display:flex;align-items:center;justify-content:space-between;gap:.45rem; }
  header,.ticks,footer b { font:bold .7rem system-ui;letter-spacing:.1em;color:inherit; }
  strong { padding:.36rem .55rem;background:var(--well);border-radius:4px; }
  strong[data-live=true] { color:var(--cui-success,#097553);background:var(--well); }
  h2 { font-size:1.65em;margin:1.35rem 0 .1rem;letter-spacing:-.035em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
  .artist,footer { color:inherit;font-size:.91em;overflow-wrap:anywhere; }
  .screen { margin:1.25rem 0;background:var(--well);padding:1rem;border-radius:8px;border:1px solid var(--edge); }
  .times { font:600 clamp(1.4rem,9cqw,2.55rem) ui-monospace,monospace;letter-spacing:-.045em; }
  .times span { font-size:.65em;color:var(--signal); }
  .wave { position:relative; height:78px;margin:.5rem 0;background:linear-gradient(transparent 49%,var(--idle) 49% 51%,transparent 51%); }
  .wave::after { content:'';position:absolute;left:var(--seek);height:100%;width:2px;background:var(--signal);pointer-events:none; }
  .wave input,.wave svg { position:absolute;width:100%;height:100%;inset:0; }
  .wave input { opacity:0;cursor:ew-resize; }
  input { accent-color:var(--signal);margin:0;min-width:0; }
  button { background:var(--well);color:inherit;font:inherit;border:1px solid var(--edge);min-height:44px;min-width:44px;border-radius:8px;cursor:pointer;justify-content:center; }
  button:hover { border-color:currentColor } button:active { transform:translateY(1px) }
  button:disabled { opacity:.55;cursor:default; }
  button:focus-visible,.wave:focus-within,input:focus-visible { outline:3px solid var(--cui-focus,#2551bf);outline-offset:2px; }
  button svg { width:22px;height:22px; }
  .wave i {position:absolute;top:0;bottom:0;width:2px;background:var(--cue)}
  .wave i::before {content:'';position:absolute;left:-4px;border:5px solid transparent;border-top:9px solid var(--cue)}
  .cue {display:flex;gap:.4rem;margin:-.55rem 0 .85rem;align-items:center}
  .cue button {font-size:.8rem;min-height:max(32px,var(--cui-target,0px));flex:auto;background:transparent;}
  .cue button:nth-child(2):enabled {color:var(--cue);border-color:#ffce79}
  .cue button:last-child {flex:none}
  .transport { justify-content:center; }
  .transport button { flex:1;height:50px; }
  .transport .main { flex:1.6;color:var(--cui-on-accent,white);background:var(--signal); }
  .main svg { width:30px;height:30px; }
  .volume { margin:.65rem 0; }
  .volume button { background:none;border:0; }
  .volume input { flex:1;height:44px; }
  .volume span { min-width:3.5em;text-align:end;font-size:.85em; }
  .modes { flex-wrap:wrap; }
  .modes button { flex:auto;font-size:.84em;text-transform:capitalize; }
  .modes button[aria-pressed=true]{color:var(--signal);border-color:currentColor;background:var(--well)}
  .modes button:last-child[aria-pressed=true],p {color:var(--cue)}
  footer { border-top:1px solid var(--edge);margin-top:1rem;padding-top:1rem; }
  footer b { margin-inline-end:.6rem;color:var(--signal); }
</style>
