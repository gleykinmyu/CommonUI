export type AudioTrack = { id:string; name:string; duration:number; file?:File; artist?:string };
export type RepeatMode = 'off'|'all'|'one';

export function clock(n:number){
  const seconds=Math.max(0,Math.floor(n));
  const pad=(v:number)=>String(v).padStart(2,'0');
  return (seconds>=3600?Math.floor(seconds/3600)+':':'')+
    pad(Math.floor(seconds/60)%60)+':'+pad(seconds%60);
}

export function serializePlaylist(items:readonly AudioTrack[]){
  return ['#EXTM3U',...items.flatMap(t=>{
    const name=t.file?.name??t.name;
    if(/[\r\n]/.test(name)) throw Error('Invalid filename');
    return ['#EXTINF:'+(t.duration||-1)+','+name,'./'+name];
  })].join('\n')+'\n';
}

// Treat entries as references to already selected files. Never open a path or URL.
export function readPlaylist(text:string, available:readonly AudioTrack[]){
  const byName=new Map<string,AudioTrack>();
  for(const t of available){
    const name=t.file?.name??t.name;
    const previous=byName.get(name);
    if(previous && previous.file!==t.file && (previous.file?.size!==t.file?.size ||
        previous.file?.lastModified!==t.file?.lastModified))
      throw Error('Ambiguous filename: '+name);
    if(!previous)byName.set(name,t);
  }
  const names=text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(s=>s.trim() && !s.startsWith('#'));
  if(!names.length || names.length>5000)throw Error('Expected 1–5000 tracks.');
  return names.map(path=>{
    const name=path.split(/[\\/]/).at(-1)!;
    const track=byName.get(name);
    if(!track)throw Error('Add the matching file first: '+name);
    return track;
  });
}

export async function waveform(file:File, signal:AbortSignal){
  const bytes=await file.arrayBuffer();
  signal.throwIfAborted();
  const buffer=await new OfflineAudioContext(1,1,12000).decodeAudioData(bytes);
  signal.throwIfAborted();
  const peaks=Array<number>(144).fill(0);
  for(let channel=0;channel<buffer.numberOfChannels;channel++){
    const samples=buffer.getChannelData(channel);
    for(let i=0;i<samples.length;i++){
      const index=Math.floor(i*peaks.length/samples.length);
      peaks[index]=Math.max(peaks[index],Math.abs(samples[i]));
    }
  }
  return peaks;
}
