<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import PlayerDeck from './PlayerDeck.svelte';
  import Playlist from './Playlist.svelte';
  import PlaybackBar from './PlaybackBar.svelte';
  import { readPlaylist,serializePlaylist,waveform,type AudioTrack,type RepeatMode } from './playlist.js';

  import type { PlayerOutput } from './playerMixer.js';
  let { showMini=true, output, ontracks, initial=[], active=true, onopen, playing=$bindable(false) }:{
    output?: PlayerOutput;
    showMini?: boolean;
    ontracks?:(tracks:readonly AudioTrack[], current:AudioTrack|undefined, error:string)=>void;
    initial?:readonly AudioTrack[];active?:boolean;onopen?:()=>void;playing?:boolean;
  }=$props();
  let entries=$state<AudioTrack[]>([]);
  let current=$state<AudioTrack>(), position=$state(0), volume=$state(65), muted=$state(false);
  let shuffle=$state(false), repeat=$state<RepeatMode>('off'), halt=$state(false), started=$state(false);
  let queued=$state<string>(), played=$state<string[]>([]), bag=$state<string[]>([]);
  let player=$state.raw<HTMLAudioElement|null>(null), audioError=$state(''), message=$state('');
  let peaks=$state.raw<number[]>([]);
  let title=$state('Studio set'), previous=$state<{items:AudioTrack[];name:string}>();
  let audioInput=$state<HTMLInputElement>(), importInput=$state<HTMLInputElement>(), playlist=$state<ReturnType<typeof Playlist>>();
  let sequence=0, revision=0;
  let cues=$state<Record<string,number>>({});
  function setCue(value:number|undefined){
    if(!current)return;
    if(value===undefined)delete cues[current.id];
    else cues[current.id]=value;
  }
  function duplicate(selected:AudioTrack[]){
    const ids=new Set(selected.map(t=>t.id));
    change(entries.flatMap(t=>ids.has(t.id)?[t,{...t,id:'copy-'+(++sequence)}]:[t]));
  }
  const library:AudioTrack[]=[];
  const next=$derived.by(()=>{
    if(queued)return entries.find(t=>t.id===queued);
    if(repeat==='one' && current && entries.includes(current))return current;
    if(shuffle)return entries.find(t=>t.id===bag[0])??(repeat==='all'?entries.find(t=>t!==current)??entries[0]:undefined);
    return entries[entries.indexOf(current!)+1]??(repeat==='all'?entries[0]:undefined);
  });

  $effect(()=>ontracks?.(entries,current,audioError));
  export function playTrack(id:string){
    const t=entries.find(item=>item.id===id);
    if(t)load(t,true);
  }
  let playRequest=0;
  function release(){
    playRequest++;
    const old=player;
    player=null;
    if(old){
      old.pause();
      output?.disconnect(old);
      URL.revokeObjectURL(old.src);
      old.removeAttribute('src');
      old.load();
    }
  }
  onDestroy(release);

  export function toggle(){
    if(!current)return;
    if(playing){pause();return}
    if(position>=current.duration && current.duration)seek(0);
    started=true;
    audioError='';
    const target=player;
    if(!target){playing=true;return}
    const token=++playRequest;
    void (async()=>{
      if(output)await output.connect(target);
      if(token===playRequest && player===target)await target.play();
    })().catch(error=>{
      if(token===playRequest && player===target && error.name!=='AbortError'){playing=false;audioError='Playback unavailable.'}
    });
  }
  function pause(){playRequest++;player?.pause();playing=false}
  function seek(n:number){position=n;if(player && player.readyState)player.currentTime=n}
  function stop(){
    pause();seek(0);halt=false;started=false;
    if(current && !entries.includes(current))load(entries[0],false,false);
  }
  function mix(){
    bag=entries.filter(t=>t!==current).map(t=>t.id);
    for(let i=bag.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [bag[i],bag[j]]=[bag[j],bag[i]];
    }
  }
  function load(t:AudioTrack|undefined, resume=false,remember=true){
    if(remember && current && current!==t)played=[...played.slice(-99),current.id];
    release();
    playing=false;
    position=0;
    audioError='';
    current=t;
    if(!t){started=false;return}
    if(t.id===queued)queued=undefined;
    bag=bag.filter(id=>id!==t.id);
    if(t.file){
      const target=new Audio();
      player=target;
      target.volume=volume/100;
      target.muted=muted;
      target.onloadedmetadata=()=>{
        if(player===target && Number.isFinite(target.duration))t.duration=Math.ceil(target.duration);
      };
      target.ontimeupdate=()=>{if(player===target)position=Math.floor(target.currentTime)};
      target.onplaying=()=>{if(player===target)playing=true};
      target.onpause=()=>{if(player===target && !target.ended)playing=false};
      target.onended=()=>{if(player===target)finish()};
      target.onerror=()=>{if(player===target){playing=false;audioError='Cannot open this audio file.'}};
      target.src=URL.createObjectURL(t.file);
    }
    if(resume)toggle();
  }
  function finish(){
    if(halt||!next){
      stop();
      return;
    }
    const target=next;
    if(shuffle && !bag.length && repeat==='all')mix();
    load(target,true);
  }
  export function step(direction=1){
    if(!entries.length)return;
    if(direction<0 && shuffle){
      while(played.length){
        const id=played.pop();
        const before=entries.find(t=>t.id===id);
        if(before){if(current)bag=[current.id,...bag];load(before,playing,false);return}
      }
    }
    const index=entries.indexOf(current!);
    const adjacent=entries[(Math.max(index,0)+direction+entries.length)%entries.length];
    if(shuffle && direction>0 && !bag.length)mix();
    const target=direction<0?adjacent:entries.find(t=>t.id===queued) ??
      (shuffle?entries.find(t=>t.id===bag[0]):undefined) ?? (index<0?entries[0]:adjacent);
    load(target,playing,direction>0);
  }
  $effect(()=>{
    if(!playing || player)return;
    const timer=setInterval(()=>{
      if(current && position+1>=current.duration)finish();
      else position++;
    },1000);
    return ()=>clearInterval(timer);
  });
  $effect(()=>{
    const file=current?.file;
    const duration=current?.duration;
    peaks=[];
    if(!file && current){
      // Synthetic envelope only for the explicitly simulated source.
      peaks=Array.from({length:144},(_,i)=>.08+Math.abs(Math.sin(i*.39)*Math.cos(i*.073))*.8);
    }else if(file && duration && duration<=360 && file.size<=12*1024*1024){
      const controller=new AbortController();
      waveform(file,controller.signal).then(values=>{
        if(!controller.signal.aborted)peaks=values;
      }).catch(()=>{ /* The time ruler works without a decoded waveform. */ });
      return ()=>controller.abort();
    }
  });

  // Read one header at a time. Release the previous URL when the list changes.
  $effect(()=>{
    const pending=untrack(()=>entries.filter(t=>t.file && !t.duration && t!==current));
    entries;
    current;
    if(!pending.length)return;
    const probe=new Audio();
    probe.preload='metadata';
    let cursor=0, url='';
    function read(){
      if(url)URL.revokeObjectURL(url);
      const item=pending[cursor++];
      if(!item){url='';return}
      url=URL.createObjectURL(item.file!);
      probe.src=url;
      probe.onloadedmetadata=()=>{
        if(Number.isFinite(probe.duration) && probe.duration>0)item.duration=Math.ceil(probe.duration);
        read();
      };
      probe.onerror=read;
    }
    read();
    return ()=>{probe.onloadedmetadata=probe.onerror=null;probe.removeAttribute('src');probe.load();if(url)URL.revokeObjectURL(url)};
  });
  function change(items:AudioTrack[],name=title,save=true){
    revision++;
    message='';
    if(save)previous={items:entries,name:title};
    entries=items;
    title=name;
    if(queued && !entries.some(t=>t.id===queued))queued=undefined;
    if(!current || (!entries.includes(current) && !playing))load(entries[0],false,false);
    if(shuffle)mix();
  }
  function replace(items:AudioTrack[],name:string){
    stop();
    load(undefined);
    played=[];queued=undefined;previous=undefined;
    change(items,name,false);
  }
  untrack(()=>replace(initial.map(t=>({...t})),'Studio set'));
  function add(batch:File[]){
    if(!batch.length)return;
    const incoming=batch.map(file=>({id:'file-'+(++sequence),name:file.name,file,duration:0}));
    library.push(...incoming);
    playlist?.reset();
    if(entries.length && entries.every(t=>!t.file)){
      // An active simulated clock must not delay the first real file.
      if(!current?.file)stop();
      change(incoming,'Local playlist');
    }
    else change([...entries,...incoming],entries.length?title:'Local playlist');
  }
  function undo(){
    if(!previous)return;
    const last=previous;
    previous=undefined;
    change(last.items,last.name,false);
    playlist?.reset();
  }
  function save(){
    try{
      // Reject a list that would lose identity when written as relative filenames.
      if(entries.length>5000)throw Error('Playlist exceeds 5000 tracks.');
      const text=serializePlaylist(entries);
      if(new Blob([text]).size>1024*1024)throw Error('Playlist exceeds 1 MiB.');
      readPlaylist(text,entries);
      const a=document.createElement('a');
      a.download=(title.trim()||'Playlist')+'.m3u8';
      a.href=URL.createObjectURL(new Blob([text],{type:'application/vnd.apple.mpegurl'}));
      a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),10000);
      message='Saved track order. Audio files stay separate.';
    }catch(e){message=String(e)}
  }
  async function restore(file:File){
    const token=++revision;
    try{
      if(file.size>1024*1024)throw Error('Playlist exceeds 1 MiB.');
      const text=await file.text();
      if(token!==revision)return;
      const pool=[...entries];
      const activeNames=new Set(entries.map(t=>t.name));
      pool.push(...library.filter(t=>!activeNames.has(t.name)));
      const names=new Set(pool.map(t=>t.name));
      pool.push(...initial.filter(t=>!names.has(t.name)));
      const restored=readPlaylist(text,pool);
      const used=new Set<string>();
      const rows=restored.map(t=>{
        if(used.has(t.id))return {...t,id:'copy-'+(++sequence)};
        used.add(t.id);return t;
      });
      change(rows,file.name.replace(/\.m3u8?$/i,''));
      playlist?.reset();
    }catch(e){if(token===revision)message=String(e)}
  }
</script>

{#if active}
  <div class="shell"><div class="studio">
    <PlayerDeck {current} {position} {playing} {volume} {muted} {shuffle} {repeat} {halt} {peaks}
      cue={current?cues[current.id]:undefined} onsetcue={setCue}
      next={next?.name} error={audioError} onstop={stop} onplay={toggle} onstep={step}
      onseek={seek} onmute={()=>{muted=!muted;if(player)player.muted=muted}}
      onvolume={v=>{volume=v;muted=false;if(player){player.volume=v/100;player.muted=false}}}
      onshuffle={()=>{shuffle=!shuffle;mix()}}
      onrepeat={()=>repeat=repeat==='off'?'all':repeat==='all'?'one':'off'}
      onhalt={()=>halt=!halt}/>
    <div class="sheet">
      <Playlist bind:this={playlist} items={entries} bind:name={title} current={current?.id}
        {playing} {queued} onduplicate={duplicate} onplay={t=>load(t,true)} onqueue={t=>queued=t?.id} onchange={items=>change(items)}>
        {#snippet tools()}
          <input hidden bind:this={audioInput} type="file" accept="audio/*" multiple aria-label="Local audio"
            onchange={e=>{add(Array.from(e.currentTarget.files??[]));e.currentTarget.value=''}}/>
          <input hidden bind:this={importInput} type="file" accept=".m3u,.m3u8" aria-label="Import playlist"
            onchange={e=>{const f=e.currentTarget.files?.[0];if(f)void restore(f);e.currentTarget.value=''}}/>
          <div class="tools">
            <button data-cui type="button" onclick={()=>audioInput?.click()}>{entries.some(t=>t.file)?'＋ Add audio':'Open audio files'}</button>
            <button data-cui type="button" title="Add matching audio files before opening an M3U8" onclick={()=>importInput?.click()}>Import</button>
            <button data-cui type="button" disabled={!entries.length} onclick={save}>Save M3U8</button>
            <button data-cui type="button" disabled={!previous} onclick={undo}>Undo</button>
          </div>
          {#if message}<p role="status">{message}</p>{/if}
          {#if current && !entries.includes(current)}
            <p role="status">Current track is outside the playlist. Playback continues.</p>
          {/if}
        {/snippet}
      </Playlist>
      <div class="tools bottom">
        {#if initial.length && entries.some(t=>t.file)}
          <button data-cui type="button" onclick={()=>{playlist?.reset();change(initial.map(t=>({...t})),'Studio set')}}>Use demo playlist</button>
        {/if}
        <button data-cui type="button" disabled={!entries.length} onclick={()=>{change([],'Untitled');playlist?.reset()}}>Clear playlist</button>
      </div>
    </div>
  </div></div>
{:else if current && started && showMini}
  <div class="mini">
    <PlaybackBar title={current.name} duration={current.duration} {position} {playing}
      onopen={()=>onopen?.()} onplay={toggle} onnext={()=>step()} next="Next track"/>
  </div>
{/if}
<style>
  .studio { display:grid;grid-template-columns:minmax(0, .9fr) minmax(0,1.1fr);gap:1rem;align-items:start; }
  .sheet { min-width:0;padding:clamp(.65rem,1.5vw,1.25rem);background:var(--cui-surface,white);
    border:1px solid var(--cui-border,#ccd);border-radius:calc(var(--cui-radius,8px) + 5px);overflow-wrap:anywhere; }
  .mini {position:sticky;bottom:0;z-index:2;margin-top:1rem;}
  .tools {display:flex;align-items:center;gap:.4rem;flex-wrap:wrap;}
  .bottom {justify-content:end;margin-top:1rem}
  button {border:1px solid var(--cui-border,#ccd);background:var(--cui-surface,white);color:inherit;cursor:pointer;
    font:inherit;font-size:.88em;min-height:36px;padding:.4em .65em;border-radius:var(--cui-radius,6px)}
  .tools:not(.bottom) button:first-child {background:var(--cui-accent,#2450bf);color:var(--cui-on-accent,white);border-color:transparent}
  .bottom button {border-color:transparent;}
  p {font-size:.88em}
  .shell { container-type:inline-size; }
  @container(max-width:44rem){.studio{grid-template-columns:minmax(0,1fr)}}
</style>
