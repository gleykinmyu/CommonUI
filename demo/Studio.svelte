<script lang="ts">
  import { onDestroy } from 'svelte';
  import { MonitorBar, ChannelStrip, type BusControl, RoutingMatrix, PeakMeter, QuickLaunch, Button, type LaunchPad, type Route, type BusReading, type AudioTrack, type createPlayerMixer } from '@gleykinmyu/common-ui';

  let { professional, active, live, mixer, tracks, now, playing, playbackError, ontoggle, ontrack, onmedia, monitoring=$bindable('Air') }:{
    professional:boolean;active:boolean; live:boolean; mixer:ReturnType<typeof createPlayerMixer>; tracks:readonly AudioTrack[];
    now?:AudioTrack; playing:boolean; playbackError:string; ontoggle:()=>void; ontrack:(id:string)=>void; onmedia:()=>void; monitoring?:string;
  } = $props();
  const inputs = $derived(live ? [
    {id:'stereo',label:'Stereo'}, {id:'left',label:'Left'},
    {id:'right',label:'Right'}, {id:'mono',label:'Mono'}
  ] : [
    {id:'host',label:'Host mic'}, {id:'guest',label:'Guest mic'},
    {id:'bed',label:'Music'}, {id:'link',label:'Remote'}
  ]);
  const outputs = [
    {id:'air',label:'Air'}, {id:'cue',label:'Cue'},
    {id:'rec',label:'Rec'}, {id:'room',label:'Room'}
  ];
  function scene(...ids:string[]):Route[] {
    return ids.map((input,i)=>({input,output:outputs[i].id}));
  }
  const sources = [
    {id:'split',label:'Channel check',hint:'Stereo · L · R · Mono',links:scene('stereo','left','right','mono')},
    {id:'all',label:'All stereo',hint:'Same mix on all buses',links:scene('stereo','stereo','stereo','stereo')},
    {id:'mono',label:'Mono check',hint:'Sum left and right',links:scene('mono','mono','mono','mono')}
  ];
  const samples = [
    {id:'talk',label:'Talk',hint:'Host on air',links:scene('host','guest','host','host')},
    {id:'music',label:'Music bed',hint:'Music on air',links:scene('bed','host','bed','bed')},
    {id:'remote',label:'Remote feed',hint:'Remote on air',links:scene('link','host','link','link')}
  ];
  const scenes=$derived(live?sources:samples);
  let realRoutes=$state<Route[]>(sources[0].links);
  let demoRoutes=$state<Route[]>(samples[0].links);
  const routes=$derived(live?realRoutes:demoRoutes);
  function setRoutes(next:Route[]){if(live)realRoutes=next;else demoRoutes=next}
  let monitor=$state('air');
  let demoMonitor=$state('air');
  const selectedBus=$derived(live?monitor:demoMonitor);
  let visible=$state(location.hash==='#mixer');
  const defaults=():Record<string,BusControl>=>Object.fromEntries(outputs.map(o=>[o.id,{db:0,pan:0,mute:false,solo:false}]));
  let real=$state(defaults()), demo=$state(defaults());
  const controls=$derived(live?real:demo);
  function silent(mix:Record<string,BusControl>,id:string) {
    const c=mix[id];
    return c.mute || c.db<=-60 || (!c.solo && outputs.some(o=>mix[o.id].solo));
  }
  function simulated(value:number|null,peak:number|undefined,pan:number){
    if(value===null)return;
    const offset=pan>=100?-100:20*Math.log10(Math.cos(Math.max(0,pan)*Math.PI/200));
    return {value:Math.max(-60,value+offset),peak:Math.max(-60,(peak??value)+offset)};
  }
  let readings=$state.raw<Record<string,BusReading>>({});
  let bank=$state('routing');
  let assignments=$state<string[]>(Array(6).fill(''));
  const trackPads=$derived<LaunchPad[]>(assignments.map((id,i)=>{
    const t=tracks.find(item=>item.id===id);
    return {id:'pad'+i,key:String(i+1),label:t?.name??'Unassigned',
      hint:t ? (playing && now?.id===id?'Playing':t.file?'Local audio':'Simulation') : 'Choose a track',
      disabled:!t,active:!!t && playing && now?.id===id};
  }));
  function fire(id:string){
    if(locked||pending)return;
    if(bank==='routing'){launch(id);return}
    const t=tracks.find(t=>t.id===assignments[Number(id.slice(3))]);
    if(t)ontrack(t.id);
  }
  let realMode=$state<'exclusive'|'mix'>('exclusive'), demoMode=$state<'exclusive'|'mix'>('exclusive');
  const mode=$derived(live?realMode:demoMode);
  const unsupported=$derived(live && (typeof AudioContext==='undefined' || typeof AudioNode==='undefined'));
  let liveMute=$state(false), demoMute=$state(false);
  const muted=$derived(live?liveMute:demoMute);
  function toggleMute(){ if(live)liveMute=!liveMute;else demoMute=!demoMute }
  let locked=$state(false), response=$state('normal');
  let pending=$state(''), point=$state<Route[]>([]), message=$state('Talk preset loaded'), failed=$state(false);
  let shortcuts=$state(true);
  let phase=$state(0), reset=$state(0), burst=$state(false);
  let confirmTimer:ReturnType<typeof setTimeout>, burstTimer:ReturnType<typeof setTimeout>;
  onDestroy(()=>{ clearTimeout(confirmTimer); clearTimeout(burstTimer); });
  $effect(()=>{
    mixer.configure({routes:realRoutes,monitor,muted:liveMute,controls:$state.snapshot(real)});
    monitoring=liveMute||silent(real,monitor)?'Muted':(outputs.find(o=>o.id===monitor)?.label??'Off')+
      (realRoutes.some(r=>r.output===monitor)?'':' · No route');
  });
  $effect(()=>{
    clearTimeout(confirmTimer);
    clearTimeout(burstTimer);
    burst=false;pending='';point=[];failed=false;
    message=live?'Player connected':'Simulation ready';
    response='normal';
    readings={};
  });
  $effect(()=>{
    if(!active)return;
    if(live){
      const timer=setInterval(()=>readings=mixer.read(),50);
      return ()=>clearInterval(timer);
    }
    const timer=setInterval(()=>phase+=.15,100);
    return ()=>clearInterval(timer);
  });
  const same = (links:Route[]) => routes.length===links.length && links.every(a=>
    routes.some(b=>a.input===b.input && a.output===b.output));
  const pads=$derived<LaunchPad[]>([
    ...scenes.map(s=>({id:s.id,label:s.label,hint:s.hint,active:same(s.links)})),
    {id:'mute',label:'Mute all',tone:'danger' as const,hint:muted?'Restore levels':'Silence outputs',active:muted},
    live?{id:'nextBus',label:'Next bus',hint:'Switch monitor'}:
      {id:'peak',label:'Peak test',hint:'Pulse connected outputs',disabled:muted||burst||!routes.length},
    {id:'reset',label:'Reset peaks',hint:'Clear clip indicators',disabled:burst}
  ].map((pad,i)=>({...pad,key:String(i+1),pending:pending===pad.id})));

  function request(id:string,label:string,apply:()=>void,points:Route[]=[]){
    if(locked||pending)return;
    if(live){apply();message='Applied · '+label;return}
    const result=response;
    pending=id;
    point=points;
    failed=false;
    message='Waiting · '+label;
    confirmTimer=setTimeout(()=>{
      pending='';
      point=[];
      if(result==='reject'||result==='timeout'){
        failed=true;
        message=(result==='reject'?'Rejected':'No response')+' · '+label;
        return;
      }
      apply();
      message='Confirmed · '+label;
    },result==='slow'?1600:result==='timeout'?2500:240);
  }
  function launch(id:string){
    const preset=scenes.find(s=>s.id===id);
    if(preset)request(id,preset.label,()=>setRoutes(preset.links));
    else if(id==='mute')request(id,muted?'Unmute':'Mute',toggleMute);
    else if(id==='nextBus')monitor=outputs[(outputs.findIndex(o=>o.id===monitor)+1)%outputs.length].id;
    else if(id==='reset')request(id,'Peaks reset',()=>reset++);
    else if(id==='peak')request(id,'Peak test',()=>{
      burst=true;
      burstTimer=setTimeout(()=>burst=false,700);
    });
  }
  function patch(next:Route[], cell:Route){
    const from=inputs.find(p=>p.id===cell.input)!.label;
    const to=outputs.find(p=>p.id===cell.output)!.label;
    const connect=next.some(r=>r.input===cell.input && r.output===cell.output);
    request('patch',(connect?'Connect ':'Disconnect ')+from+' → '+to,()=>setRoutes(next),[cell]);
  }
  const channels=$derived(outputs.map(output=>{
    const sources=inputs.filter(i=>routes.some(r=>r.input===i.id && r.output===output.id));
    if(live){
      const sample=readings[output.id];
      return {label:output.label,sources:sources.map(s=>s.label).join(' + '),
        value:sources.length && !unsupported ? (sample?.value??-60) : null,peak:sample?.peak};
    }
    const power=sources.reduce((sum,source)=>{
      const i=inputs.indexOf(source);
      const db=-19+6*Math.sin(phase*(1+i*.6)+i)+3*Math.cos(phase*4+i)+i;
      return sum+10**(db/10);
    },0);
    const off=muted||silent(demo,output.id);
    const value=!power?null:off?-60:Math.max(-60,(burst?-2:10*Math.log10(power))+demo[output.id].db);
    return {label:output.label,sources:sources.map(s=>s.label).join(' + '),value,
      peak:value===null||off?undefined:burst?Math.max(-60,demo[output.id].db):Math.min(-.1,value+5)};
  }));
  const current=$derived(channels[outputs.findIndex(o=>o.id===selectedBus)]);
  function cause(id:string) {
    return muted?'Mute all':controls[id].mute?'Muted':controls[id].db<=-60?'Gain off':
      silent(controls,id)?'Solo cut':'';
  }
  const reason=$derived(unsupported?'Unavailable':live&&playbackError?'Error':!current.sources?'No route':
    cause(selectedBus)||(live&&!playing?'Paused':''));
  function choose(id:string){if(live)monitor=id;else demoMonitor=id}
</script>

{#if professional}
  <MonitorBar {outputs} bind:selected={()=>selectedBus,choose} value={current.value} peak={current.peak}
    title={live?'Monitor':'Sim monitor'} status={reason || (controls[selectedBus].solo?'Solo · ':'')+current.sources}
    disabled={locked||unsupported} warning={!!reason&&reason!=='Paused'} {reset}/>
{/if}

<div class="config">
  {#if live}
    <strong>{unsupported?'AUDIO UNAVAILABLE':'PLAYER · WEB AUDIO'}</strong>
    {#if !professional}<label>Monitor
      <select data-cui aria-label="Monitor bus" bind:value={monitor} disabled={locked}>
        {#each outputs as output}<option value={output.id}>{output.label}</option>{/each}
      </select>
    </label>{/if}
    <Button variant="secondary" disabled={locked} onclick={toggleMute}>{liveMute?'Unmute buses':'Mute buses'}</Button>
  {:else}
  <strong>SIMULATION</strong>
  <label>Studio response
    <select data-cui bind:value={response} disabled={!!pending}>
      <option value="normal">Normal</option><option value="slow">Slow</option>
      <option value="reject">Reject</option><option value="timeout">Timeout</option>
    </select>
  </label>
  {/if}
  {#if live || bank==='tracks'}
    <Button disabled={locked||!now||unsupported} onclick={ontoggle}>{playing?'Pause':'Play'}</Button>
  {/if}
  <Button variant="secondary" aria-pressed={visible} onclick={()=>visible=!visible}>Mixer</Button>
  <Button variant="secondary" onclick={onmedia}>{live?'Open player':'Load audio in Media'}</Button>
  <Button variant="secondary" disabled={!!pending} aria-pressed={locked} onclick={()=>locked=!locked}>
    {locked?'Unlock controls':'Lock controls'}
  </Button>
</div>
{#if live}
  <p class="source">{now?.name} · {playing?'Playing':'Paused'} · Only the selected bus goes to speakers.</p>
{/if}
{#if unsupported}<p role="alert">Web Audio unavailable. Use a browser with Web Audio for local playback and routing.</p>
{:else if playbackError}<p role="alert">{playbackError}</p>{/if}
{#if visible}
  <div class="mix">
    <header><h2>Bus mixer</h2>
      <span>{live?'Monitor · '+monitoring:'Simulation'} · M mute / S solo</span>
      <Button variant="secondary" disabled={locked||!!pending} onclick={()=>{if(live)real=defaults();else demo=defaults()}}>Reset mix</Button>
    </header>
    <div class="strips">
      {#each outputs as out,i (String(live)+out.id)}
        <ChannelStrip label={out.label} bind:control={controls[out.id]} disabled={locked||!!pending||unsupported}
          selected={(live||professional)&&out.id===selectedBus} {reset}
          detail={!channels[i].sources?'OFFLINE':cause(out.id).toUpperCase() ||
            ((live||professional)&&selectedBus===out.id?'MON':'BUS 0'+(i+1))}
          left={live?readings[out.id]?.left:simulated(channels[i].value,channels[i].peak,controls[out.id].pan)}
          right={live?readings[out.id]?.right:simulated(channels[i].value,channels[i].peak,-controls[out.id].pan)}/>
      {/each}
    </div>
  </div>
{/if}
<div class="console">
  <section>
    <header><h2>Routing matrix</h2>
      <select data-cui aria-label="Routing mode" value={mode} disabled={locked||!!pending}
        onchange={event=>{
          const next=event.currentTarget.value==='mix'?'mix':'exclusive';
          event.currentTarget.value=mode;
          request('mode',next==='mix'?'Mix inputs':'One input per output',()=>{
            if(next==='exclusive')setRoutes(routes.filter((r,i)=>!routes.slice(i+1).some(s=>s.output===r.output)));
            if(live)realMode=next;else demoMode=next;
          });
        }}>
        <option value="exclusive">Exclusive</option><option value="mix">Mix inputs</option>
      </select>
    </header>
    <RoutingMatrix {inputs} {outputs} {routes} {mode} pending={point} disabled={locked||!!pending} onchange={patch}/>
    <p>{mode==='exclusive'?'One input per output. Select again to disconnect.':'Multiple inputs per output. Exclusive keeps the last connection.'}</p>
  </section>
  <section class="rack">
    <header><h2>Output levels</h2><strong>{muted?'MUTED':'dBFS'}</strong></header>
    {#each channels as ch (String(live)+ch.label)}
      <div class="channel">
        <PeakMeter label={ch.label} value={ch.value} peak={ch.peak} {reset} unit="" unavailable="Offline"/>
        <small>{ch.sources || 'No route'}</small>
      </div>
    {/each}
    <div class="scale" aria-hidden="true">
      {#each [-60,-48,-36,-24,-12,-3,0] as n}<span style:left={(n+60)/60*100+'%'}>{n}</span>{/each}
    </div>
  </section>
</div>
<section class="launch">
  <header><h2>Quick launch</h2><label><input data-cui type="checkbox" bind:checked={shortcuts}/> Keys 1–6</label><span role="status" data-error={failed}>{locked?'Controls locked':message}</span></header>
  <div class="banks">
    <Button variant="secondary" aria-pressed={bank==='routing'} onclick={()=>bank='routing'}>Routing pads</Button>
    <Button variant="secondary" aria-pressed={bank==='tracks'} onclick={()=>bank='tracks'}>Track pads</Button>
  </div>
  {#if bank==='tracks'}
    <details>
      <summary>Assign tracks</summary>
      <div class="assign">
      {#each assignments as id,i}
        <label>Pad {i+1}
          <select data-cui aria-label={'Pad '+(i+1)} disabled={locked} value={id}
            onchange={e=>assignments[i]=e.currentTarget.value}>
            <option value="">Unassigned</option>
            {#each tracks as track,j (track.id)}
              <option value={track.id}>{j+1} · {track.name}</option>
            {/each}
          </select>
        </label>
      {/each}
      </div>
    </details>
  {/if}
  <QuickLaunch pads={bank==='tracks'?trackPads:pads} shortcuts={active && shortcuts} disabled={locked||!!pending||unsupported} onlaunch={fire}/>
</section>
<style>
  :global([data-style=professional]) .strips{container:cui-strips / inline-size;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;padding:1px;background:var(--cui-border);border-radius:var(--cui-radius);overflow:hidden}
  @media(max-width:925px){:global([data-style=professional]) .strips{grid-template-columns:repeat(2,minmax(0,1fr))}}
  @media(max-width:405px){:global([data-style=professional]) .strips{grid-template-columns:minmax(0,1fr)}}
  :global([data-style=professional]) :is(.config,.mix,.console,.launch,.source){font-size:.92em;margin-block:.5rem;gap:.55rem;--cui-height:2.1rem;scroll-margin-top:6rem}
  :global([data-style=professional]) :is(.mix,.config,.console,.launch) :global([data-cui]){scroll-margin-top:6rem}
  :global([data-style=professional]) header{margin-bottom:.4rem;gap:.4rem}
  :global([data-style=professional]) section{padding:.7rem}
  :global([data-style=professional]) .rack{gap:.3rem}
  :global([data-style=industrial]) .strips{gap:1px;background:var(--cui-border);padding:1px;grid-template-columns:repeat(4,minmax(0,1fr))}
  @media(max-width:955px){:global([data-style=industrial]) .strips{grid-template-columns:repeat(2,minmax(0,1fr))}}
  @media(max-width:405px){:global([data-style=industrial]) .strips{grid-template-columns:minmax(0,1fr)}}
  :global([data-style=industrial]) .strips :global(.strip){border:0;border-radius:0}
  .mix{margin-bottom:1rem}
  .strips{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:.65rem}
  .config,header {display:flex;align-items:center;justify-content:space-between;gap:.65rem;flex-wrap:wrap;margin-bottom:1rem}
  .config strong {margin-inline-end:auto;color:var(--cui-accent)}
  strong {font-size:.75em;letter-spacing:.1em}
  label {display:flex;align-items:center;gap:.5rem;font-size:.9em}
  select {font:inherit;font-size:.92em;background:var(--cui-surface);color:inherit;padding:.5em;border:1px solid var(--cui-border);border-radius:var(--cui-radius)}
  .console {display:grid;grid-template-columns:minmax(0,1.18fr) minmax(0,1fr);gap:1rem}
  section {min-width:0;padding:clamp(.75rem,1.4vw,1.35rem);background:var(--cui-surface);border:1px solid var(--cui-border);border-radius:calc(var(--cui-radius) + 4px)}
  summary {cursor:pointer;font-size:.9em;font-weight:600;margin-bottom:.7rem}
  .assign {display:grid;grid-template-columns:var(--cui-pad-columns);gap:.6rem;margin-bottom:1rem}
  .assign select {flex:1;min-width:0}
  .assign label {min-width:0}
  .banks {display:flex;flex-wrap:wrap;gap:.45rem;margin-bottom:1rem}
  .source {margin:0 0 1rem;overflow-wrap:anywhere}
  .rack {display:grid;align-content:space-between;gap:.6rem;}
  .rack strong {color:var(--cui-accent)}
  .rack header {margin-bottom:.25rem}
  .channel small {display:block;color:var(--cui-text);margin-top:.18rem;overflow-wrap:anywhere;font-size:.78em}
  .scale {position:relative;height:1rem;font-size:.67rem;color:var(--cui-text);font-variant-numeric:tabular-nums;}
  .scale span {position:absolute;transform:translateX(-50%)}
  .scale span:first-child {transform:none}
  .scale span:last-child {transform:translateX(0);margin-left:-.4em}
  h2 {font-size:1.15em;margin:0;letter-spacing:-.025em}
  p,[role=status] {font-size:.85em;overflow-wrap:anywhere}
  p {margin:.8rem 0 0}
  [data-error=true] {color:var(--cui-danger)}
  .launch {margin-top:1rem;--cui-pad-columns:repeat(3,minmax(0,1fr))}
  @media(max-width:630px){.launch {--cui-pad-columns:repeat(2,minmax(0,1fr))}}
  @media(max-width:359px){.launch {--cui-pad-columns:minmax(0,1fr)}}
  @media(max-width:1000px){.console {grid-template-columns:minmax(0,1fr)}}
</style>
