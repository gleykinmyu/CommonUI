<script lang="ts">
  import {
    FileBrowser,
    RequestButton, Knob, Fader,
    type DirectoryReader,
    type FileEntry,
  } from '@gleykinmyu/common-ui';
  let complete: (() => void) | undefined;
  let attempts = 0;
  let cancelled = $state(false);
  const list: DirectoryReader = (id, signal) => {
    if (id === 'slow')
      return new Promise<FileEntry[]>((resolve) => {
        signal.addEventListener('abort', () => (cancelled = true));
        complete = () => resolve([{ name: 'Stale result', id: 'old', kind: 'file' }]);
      });
    if (id === 'retry' && !attempts++) throw new Error('Unavailable');
    if (id === 'retry') return [{ name: 'Recovered', id: 'ok', kind: 'file' }];
    return [
      { id: 'slow', name: 'Slow', kind: 'folder' },
      { id: 'retry', name: 'Retry', kind: 'folder' },
    ];
  };
  let finish: (() => void) | undefined;
  let calls = 0;
  let contextKey = $state(0), disabled = $state(false), hold = $state(false);
  let aborts = $state(0);
  const request = (signal: AbortSignal) =>
    new Promise<void>((resolve) => {
      signal.addEventListener('abort',()=>aborts++,{once:true});
      if (++calls === 1 || hold) finish = resolve;
      else resolve();
    });
  let previews=$state(0), commits=$state(0), changes=$state(0);
  const handlers={onpreview:()=>previews++,oncommit:()=>commits++,onchange:()=>changes++};
  let picking = $state(false);
  let picked = $state('');
  const testFiles: DirectoryReader = () => [{ kind: 'file', name: 'Choice.txt', id: 'choice' }];
</script>

<FileBrowser {list} root="Remote" />
<button type="button" disabled={!cancelled} onclick={() => complete?.()}>Complete stale read</button
>
<RequestButton label="Submit" {request} {contextKey} {disabled} timeout={hold?10000:100}
  labels={hold?{pending:'Ожидание', confirmed:'Принято'}:{}} />
<button type="button" onclick={()=>contextKey++}>Change session</button>
<button type="button" onclick={()=>disabled=!disabled}>Toggle availability</button>
<button type="button" onclick={()=>hold=!hold}>Hold response</button>
<Knob label="Test knob" {...handlers}/>
<Fader label="Test fader" {...handlers}/>
<span id="events">{previews}/{commits}/{changes}</span>
<span id="aborts">{aborts}</span>
<button type="button" onclick={() => finish?.()}>Complete old request</button>
<button type="button" onclick={() => (picking = !picking)}>Change mode</button>
<FileBrowser
  mode={picking ? 'pick' : 'manage'}
  list={testFiles}
  root="Example files"
  multiple
  onopen={() => (picked = 'preview')}
  onconfirm={(entries) => (picked = entries[0].name)}
>
  {#snippet actions()}<button type="button">Manage files</button>{/snippet}
  {#snippet itemActions()}<button type="button">Manage row</button>{/snippet}
</FileBrowser>
<p id="picked">{picked}</p>
