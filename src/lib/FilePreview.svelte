<script lang="ts">
  import {formatBytes,type FileEntry} from './files.js';
  let {entry,file,limit=16384,downloadLabel,unavailable='No preview available',loading='Loading…'}:
    {entry:FileEntry;file?:Blob;limit?:number;downloadLabel?:string;unavailable?:string;loading?:string}=$props();
  let url=$state(''), text=$state<string|null>(null), busy=$state(false);
  const image=$derived(/^image\/(png|jpeg|gif|webp)$/i.test(file?.type??''));
  $effect(()=>{
    const source=file;
    text=null;
    url='';
    busy=false;
    if(!source)return;
    const link=URL.createObjectURL(source);
    url=link;
    let active=true;
    if(source.type.startsWith('text/') || /\.(txt|json|md|csv)$/i.test(entry.name)){
      busy=true;
      const bytes=Number.isFinite(limit)?Math.max(0,Math.floor(limit)):16384;
      source.slice(0,bytes).text().then(value=>{
        if(active)text=value+(source.size>bytes?'…':'');
      }).catch(()=>{if(active)text=null}).finally(()=>{if(active)busy=false});
    }
    return ()=>{active=false;URL.revokeObjectURL(link)};
  });
</script>
<p>{entry.type || file?.type || 'File'} · {formatBytes(entry.size ?? file?.size)}</p>
{#if busy}<p role="status">{loading}</p>
{:else if text!==null}<pre>{text}</pre>
{:else if url && image}<img src={url} alt={entry.name}/>
{:else}<p>{unavailable}</p>{/if}
{#if url && downloadLabel}<a href={url} download={entry.name}>{downloadLabel}</a>{/if}
<style>
  pre { max-height:45dvh; overflow:auto; white-space:pre-wrap; overflow-wrap:anywhere;
    background:var(--cui-muted,#eee); padding:1rem; }
  img { display:block; max-height:45dvh; max-width:100%; }
  a { color:inherit; }
</style>
