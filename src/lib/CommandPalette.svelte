<script lang="ts" module>
  export type Command = { id:string; title:string; keywords?:string; disabled?:boolean; run:()=>void };
</script>
<script lang="ts">
  import Dialog from './Dialog.svelte';
  import Button from './Button.svelte';
  import { tick } from 'svelte';
  let { commands, open=$bindable(false), title='Commands', placeholder='Find a command',
    empty='No commands found', close='Close', shortcut=true }:
    {commands:readonly Command[]; open?:boolean; title?:string; placeholder?:string;
      empty?:string; close?:string; shortcut?:boolean}=$props();
  let query=$state(''), input:HTMLInputElement, list:HTMLDivElement;
  const matches=$derived(commands.filter(c=>(c.title+' '+(c.keywords??'')).toLocaleLowerCase()
    .includes(query.toLocaleLowerCase().trim())));
  $effect(()=>{ if(open) { query=''; void tick().then(()=>{if(open)input.focus()}); } });
  function keys(e:KeyboardEvent) {
    if(e.defaultPrevented || e.isComposing || e.altKey) return;
    if(shortcut && (e.metaKey||e.ctrlKey) && !e.shiftKey && e.key.toLowerCase()==='k'){
      if(!open && document.querySelector('dialog[open]')) return;
      e.preventDefault();
      if(!e.repeat)open=!open;
      return;
    }
    if(!open || !list || (e.target!==input && !list.contains(e.target as Node))) return;
    const buttons=Array.from(list.querySelectorAll('button:enabled')) as HTMLButtonElement[];
    if(e.key==='Enter' && e.target===input){e.preventDefault();buttons[0]?.click();}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();
      const cycle=[input,...buttons];
      const index=cycle.indexOf(e.target as HTMLButtonElement);
      cycle[(index+(e.key==='ArrowDown'?1:-1)+cycle.length)%cycle.length]?.focus();
    }
  }
  async function execute(command:Command){
    if(!open||command.disabled)return;
    open=false;
    await tick();
    command.run();
  }
</script>
<svelte:window onkeydown={keys}/>
<Dialog bind:open {title} width="35rem">
  <input data-cui bind:this={input} {placeholder} aria-label={placeholder} bind:value={query}/>
  <div bind:this={list}>
    {#each matches as command (command.id)}
      <button data-cui type="button" disabled={command.disabled} onclick={()=>execute(command)}>{command.title}</button>
    {:else}<p role="status">{empty}</p>{/each}
  </div>
  {#snippet actions()}<Button variant="secondary" onclick={()=>open=false}>{close}</Button>{/snippet}
</Dialog>
<style>
  input,button { width:100%; box-sizing:border-box; text-align:start; font:inherit; color:inherit;
    background:transparent; padding:.65rem; border-radius:var(--cui-radius,.5rem); }
  input { border:1px solid var(--cui-border,#aaa); }
  button { border:0; cursor:pointer; overflow-wrap:anywhere; }
  div { margin-top:.7rem; max-height:45dvh; overflow:auto; padding:5px; }
  input:focus + div button:enabled:not(button:enabled ~ button),button:focus { background:var(--cui-selected,#deebff);color:var(--cui-selected-text,#123); }
</style>
