<script lang="ts" module>
  export type LaunchPad = {
    id: string;
    label: string;
    hint?: string;
    key?: string;
    active?: boolean;
    disabled?: boolean;
    pending?: boolean;
    tone?: 'normal' | 'danger';
  };
</script>
<script lang="ts">
  let { pads, onlaunch, label = 'Quick launch', shortcuts = false, disabled = false }: {
    pads: readonly LaunchPad[];
    onlaunch: (id: string) => void;
    label?: string;
    shortcuts?: boolean;
    disabled?: boolean;
  } = $props();

  function launch(pad: LaunchPad) {
    if (!disabled && !pad.pending && !pad.disabled) onlaunch(pad.id);
  }
  function shortcut(event: KeyboardEvent) {
    if (!shortcuts || disabled || event.defaultPrevented || event.repeat || event.isComposing ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.key.length !== 1 ||
        document.querySelector('dialog[open]')) return;
    if (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable],[role="textbox"]')) return;
    const pad = pads.find(p => p.key?.toLowerCase() === event.key.toLowerCase());
    if (!pad || pad.disabled || pad.pending) return;
    event.preventDefault();
    launch(pad);
  }
</script>

<svelte:window onkeydown={shortcut}/>
<div role="group" aria-label={label}>
  {#each pads as pad (pad.id)}
    <button data-cui type="button" aria-pressed={pad.active} aria-busy={!!pad.pending}
      aria-keyshortcuts={shortcuts ? pad.key : undefined} data-tone={pad.tone}
      aria-disabled={!!(disabled || pad.disabled || pad.pending)} onclick={()=>launch(pad)}>
      <span>
        {#if shortcuts && pad.key}<kbd aria-hidden="true">{pad.key}</kbd>{/if}
        <b>{pad.label}</b>
        <i aria-hidden="true">{pad.pending ? '…' : pad.active ? '✓' : ''}</i>
      </span>
      {#if pad.hint}<small>{pad.hint}</small>{/if}
    </button>
  {/each}
</div>

<style>
  div { display:grid;grid-template-columns:var(--cui-pad-columns,repeat(auto-fit,minmax(min(100%,var(--cui-pad-width,9rem)),1fr)));gap:var(--cui-space,.65rem); }
  button { border:1px solid var(--cui-border,#c6d2e0); background:var(--cui-surface,white); color:inherit;
    border-radius:var(--cui-radius,8px); font:inherit; text-align:start; padding:.8em; cursor:pointer;
    min-height:4.6rem; min-width:0; overflow-wrap:anywhere; }
  span { display:flex; align-items:center; gap:.5em; }
  small { display:block; margin-top:.4em; }
  i { margin-inline-start:auto; font-style:normal; font-weight:bold; }
  kbd { border:1px solid currentColor; border-radius:4px; padding:.05rem .32rem; font-size:.8em; }
  button[data-tone=danger] { color:var(--cui-danger,#b42334); border-color:currentColor; }
  button[aria-pressed=true] { border-color:currentColor; color:var(--cui-selected-text,#153b75); background:var(--cui-selected,#dceaff); }
  button[aria-disabled=true] { cursor:default; }
  button[aria-disabled=true]:not([aria-busy=true]) { opacity:var(--cui-disabled-opacity,.5); }
  button[aria-busy=true] { outline:2px dashed var(--cui-warning,#b45309); outline-offset:-3px; cursor:progress; }
</style>
