<script lang="ts">
  import { onDestroy } from 'svelte';
  import { version } from '../package.json';
  import {
    Button,
    ThemeProvider,
    Workspace, validateWorkspace, CommandPalette, AudioPlayer,
    type Command, type WorkspaceLayout, type AudioTrack, createPlayerMixer,
    DataTable,
    ConnectionPanel,
    RequestButton,
    ItemTree,
    createHistory,
    PropertyInspector,
    SelectField,
    parseTheme,
    createThemeStorage,
    createBrowserAdapter,
    validateTheme,
    bindSetting,
    prepareThemeStorage,
    type PropertySpec,
  } from '@gleykinmyu/common-ui';
  import ThemeEditor from './ThemeEditor.svelte';
  import focusTheme from './indigo-focus.theme.json';
  import Studio from './Studio.svelte';
  import Files from './Files.svelte';
  import Basics from '../tests/Example.svelte';

  import Catalog from './Catalog.svelte';
  import {validateStyle, type VisualStyle} from '@gleykinmyu/common-ui';
  import Icon0 from '@lucide/svelte/icons/folder-open';
  import Icon1 from '@lucide/svelte/icons/disc-3';
  import Icon2 from '@lucide/svelte/icons/table-2';
  import Icon3 from '@lucide/svelte/icons/monitor';
  import Icon4 from '@lucide/svelte/icons/panels-top-left';
  import Icon5 from '@lucide/svelte/icons/palette';
  import Icon6 from '@lucide/svelte/icons/sliders-horizontal';
  import Icon7 from '@lucide/svelte/icons/audio-lines';
  import Icon8 from '@lucide/svelte/icons/blocks';
  import Icon9 from '@lucide/svelte/icons/activity';
  import Operator from './Operator.svelte';
  let operatorStyle=$state<VisualStyle>('industrial');
  const icons=[Icon0,Icon1,Icon2,Icon3,Icon4,Icon5,Icon6,Icon7,Icon8,Icon9];
  const pages = [
    ['Files', 'File browser'],
    ['Media', 'Player & playlist'],
    ['Data', 'Search & sort'],
    ['Device', 'Connection & requests'],
    ['Editor', 'Tree & properties'],
    ['Theme', 'Theme settings'],
    ['Basics', 'Controls & dialogs'],
    ['Studio', 'Signal routing'],
    ['Catalog', 'Component catalog'],
    ['Operator', 'Мониторинг медиаплеера'],
  ];
  let active = $state(['#studio','#mixer'].includes(location.hash) ? 7 : location.hash === '#catalog' ? 8 : location.hash === '#operator' ? 9 : 0);
  let operatorOpened=$state(false);
  $effect(()=>{if(active===9)operatorOpened=true});
  function openAdapter() {
    try {
      return createBrowserAdapter(window.localStorage, 'commonui.demo.v1');
    } catch {
      return null;
    }
  }
  const adapter = openAdapter();
  const styleChoice=bindSetting<VisualStyle>(adapter,'visual-style','standard',{validate:validateStyle,delay:120});
  const layout=bindSetting<WorkspaceLayout>(adapter,'workspace',{start:true,end:true,swapped:false,startWidth:190,endWidth:256},
    {validate:validateWorkspace,delay:150});
  const store = adapter ? createThemeStorage(adapter) : null;
  const draft = bindSetting(adapter, 'draft', parseTheme(JSON.stringify(focusTheme)), {
    delay: 350,
    validate: validateTheme,
    prepare: prepareThemeStorage,
  });
  const saveStatus = $derived(
    {
      offline: 'Autosave unavailable · export JSON to keep changes',
      loading: 'Loading draft…',
      restored: 'Draft restored',
      ready: 'Autosave on · 350 ms',
      unreadable: 'Draft unreadable · edit to start a new draft',
      pending: 'Draft pending · 350 ms',
      saving: 'Saving draft…',
      saved: 'Draft saved locally',
      invalid: 'Draft paused · enter a valid name',
      error: 'Draft not saved · export JSON to keep changes',
      conflict: 'Draft changed elsewhere · export your edits before reloading',
      blocked: 'Storage unavailable or unsupported version · export JSON to keep changes',
    }[draft.status],
  );
  const options = (names: string[]) =>
    names.map((label) => ({ label, value: label.toLowerCase() }));
  const samples = [
    { id: 'one', name: 'First light', artist:'North studio', duration: 186 },
    { id: 'two', name: 'Satellites', artist:'Open field', duration: 221 },
    { id: 'three', name: 'Still life', artist:'North studio', duration: 97 },
  ];
  const mixer=createPlayerMixer(['air','cue','rec','room'],{
    monitor:'air',muted:false,routes:[{input:'stereo',output:'air'}]
  });
  onDestroy(()=>mixer.destroy());
  let tracks=$state.raw<readonly AudioTrack[]>([]);
  let now=$state.raw<AudioTrack>();
  let playbackError=$state('');
  let monitoring=$state('Air');
  let live=$derived(!!now?.file);
  let deck:AudioPlayer;
  let playing=$state(false);

  const rows = Array.from({ length: 96 }, (_, i) => ({
    id: String(i + 1),
    name: 'Item ' + (i + 1),
    size: 1 + ((i * 137) % 800),
    status: i % 3 ? 'Ready' : 'Queued',
  }));
  type Row = (typeof rows)[number];
  const columns = [
    { id: 'name', label: 'Name', read: (r: Row) => r.name },
    { id: 'size', label: 'Size (KB)', read: (r: Row) => r.size },
    { id: 'status', label: 'Status', read: (r: Row) => r.status },
  ];

  let connection = $state<'offline' | 'online' | 'connecting' | 'error'>('offline');
  let scenario = $state('success');
  let logs = $state<string[]>([]);
  let timer: ReturnType<typeof setTimeout>;
  function log(message: string) {
    logs = [message, ...logs].slice(0, 6);
  }
  function connect() {
    connection = 'connecting';
    timer = setTimeout(() => {
      connection = scenario === 'failure' ? 'error' : 'online';
      log(connection);
    }, 250);
  }
  onDestroy(() => clearTimeout(timer));
  function send(signal: AbortSignal) {
    const mode = scenario;
    log('Pending');
    return new Promise<void>((resolve, reject) => {
      const task = setTimeout(
        () => {
          if (mode === 'failure') reject(new Error('Rejected'));
          else {
            log('Confirmed');
            resolve();
          }
        },
        mode === 'timeout' ? 2200 : 400,
      );
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(task);
          reject(new Error('Cancelled'));
        },
        { once: true },
      );
    });
  }

  const history = createHistory([
    { id: 'one', name: 'Heading', size: 24, visible: true, align: 'left' },
    { id: 'two', name: 'Caption', size: 16, visible: true, align: 'center' },
  ]);
  let selected = $state('one');
  let palette=$state(false);
  const commands=$derived<Command[]>([
    ...pages.map(([name,title],i)=>({id:'page'+i,title:'Go to '+name,keywords:title,run:()=>active=i})),
    {id:'play',title:playing?'Pause playback':'Start playback',keywords:'music player',run:()=>deck.toggle()},
    {id:'next',title:'Next track',run:()=>deck.step()},
    {id:'mode',title:'Toggle dark mode',keywords:'theme light',run:()=>draft.value.mode=draft.value.mode==='dark'?'light':'dark'},
    {id:'layers',title:'Toggle layers',run:()=>{active=4;layout.value.start=!layout.value.start}},
    {id:'props',title:'Toggle inspector',run:()=>{active=4;layout.value.end=!layout.value.end}},
    {id:'undo',title:'Undo editor change',disabled:!history.canUndo,run:()=>{active=4;history.undo()}}
  ]);
  let item = $derived(history.value.find((e) => e.id === selected));
  let properties = $derived<PropertySpec[]>(
    item
      ? [
          { key: 'name', kind: 'text', label: 'Title', value: item.name },
          { key: 'size', kind: 'number', label: 'Size', min: 10, max: 48, value: item.size },
          {
            key: 'align',
            kind: 'select',
            label: 'Alignment',
            options: options(['Left', 'Center', 'Right']),
            value: item.align,
          },
          { key: 'visible', kind: 'boolean', label: 'Visible', value: item.visible },
        ]
      : [],
  );
  function change(key: string, value: string | number | boolean) {
    history.commit(history.value.map((e) => (e.id === selected ? { ...e, [key]: value } : e)));
  }
</script>

<ThemeProvider visualStyle={active===9?operatorStyle:styleChoice.value} theme={draft.value}>
  <CommandPalette bind:open={palette} {commands}/>
  <div class="layout">
    <aside>
      <header><i></i>CommonUI</header>
      <small>PLAYGROUND</small>
      <nav aria-label="Components">
        {#each icons as Icon, i}
          <button
            data-cui
            type="button"
            data-page={pages[i][0]}
            aria-current={active === i ? 'page' : undefined}
            onclick={() => (active = i)}
          >
            <span class="glyph"><Icon size={19} aria-hidden="true"/></span>
            {pages[i][0]}
          </button>
        {/each}
        <select aria-label="Interface style" data-cui bind:value={()=>active===9?operatorStyle:styleChoice.value,v=>{if(active===9)operatorStyle=v;else styleChoice.value=v}}>
          <option value="standard">Standard</option>
          <option value="professional">Professional</option>
          <option value="industrial">Industrial</option>
        </select>
      </nav>
      <p>v{version} · Svelte 5</p>
      {#if ['offline','error','conflict','blocked'].includes(styleChoice.status)}
        <span role="status">Style not saved. Export appearance in Theme.</span>
      {/if}
    </aside>
    <main>
      <div class="heading">
        <h1>{pages[active][1]}</h1>
        <Button variant="secondary" aria-haspopup="dialog" aria-label="Commands" aria-keyshortcuts="Control+k Meta+k" title="Commands · Ctrl/⌘ K"
          onclick={()=>palette=true}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/></svg><span class="command-label">Commands</span></Button>
        <Button
          variant="secondary"
          data-action="toggle-mode"
          onclick={() => (draft.value.mode = draft.value.mode === 'dark' ? 'light' : 'dark')}
          >{draft.value.mode === 'dark' ? 'Light' : 'Dark'} mode</Button
        >
      </div>
      <div hidden={active !== 0} class="box"><Files /></div>
      {#if active === 2}
        <section class="box">
          <DataTable label="Sample data" {rows} {columns} keyOf={(r) => r.id} pageSize={8} />
        </section>
      {:else if active === 3}
        <div class="columns">
          <section class="box">
            <ConnectionPanel
              label="Simulated device"
              state={connection}
              error="Connection refused"
              details={[
                { label: 'Transport', value: 'Loopback' },
                { label: 'Status', value: connection },
              ]}
              onconnect={connect}
              ondisconnect={() => {
                connection = 'offline';
                log('Disconnected');
              }}
            />
            <hr />
            <SelectField
              label="Response"
              options={options(['Success', 'Failure', 'Timeout'])}
              bind:value={scenario}
            />
            <hr />
            <RequestButton
              label="Send request"
              disabled={connection !== 'online'}
              timeout={1100}
              request={send}
              onerror={(reason) => log(String(reason))}
            />
          </section>
          <section class="box">
            <h2>Recent events</h2>
            {#each logs as entry}<p>{entry}</p>{:else}<p>Connect to start the simulation.</p>{/each}
          </section>
        </div>
      {:else if active === 4}
        <div class="tools">
          <Button onclick={() => history.undo()} disabled={!history.canUndo}>Undo</Button>
          <Button variant="secondary" disabled={!history.canRedo} onclick={() => history.redo()}
            >Redo</Button
          >
        </div>
        <Workspace bind:layout={layout.value} startLabel="Layers" endLabel="Inspector">
          {#snippet start()}
            <ItemTree
              label="Layers"
              bind:value={selected}
              expanded={['root']}
              items={[
                {
                  id: 'root',
                  label: 'Canvas',
                  children: history.value.map((e) => ({ id: e.id, label: e.name || 'Untitled' })),
                },
              ]}
            />
          {/snippet}
          {#snippet end()}
            {#if item}
              <PropertyInspector context={selected} title={'Properties · '+(item.name || 'Untitled')}
                {properties} onchange={change}/>
            {:else}
              <p>Canvas · {history.value.length} layers</p>
              <Button variant="secondary" onclick={()=>history.commit(history.value.map(e=>({...e,visible:true})))}>
                Show all layers
              </Button>
            {/if}
          {/snippet}
          <div class="canvas">
            {#each history.value as e (e.id)}
              {#if e.visible}
                <button data-cui type="button" aria-label={'Edit '+(e.name || 'Untitled')} aria-pressed={selected===e.id}
                  style:font-size={e.size+'px'} style:text-align={e.align}
                  onclick={()=>{selected=e.id;layout.value.end=true}}>{e.name || 'Untitled'}</button>
              {/if}
            {/each}
          </div>
        </Workspace>
      {:else if active === 5}
        <ThemeEditor
          bind:visualStyle={styleChoice.value} bind:theme={draft.value}
          flush={draft.flush}
          canFlush={draft.status === 'error' || draft.status === 'pending'}
          {store}
          {saveStatus}
        />
      {:else if active === 8}
        <Catalog />
      {:else if active === 6}
        <section class="box"><Basics /></section>
      {/if}
      {#if active===1}
        <div class="studio-link">
          <span>{live?'Studio monitor · '+monitoring:'Open local audio to route sound through Studio.'}</span>
          <Button variant="secondary" onclick={()=>active=7}>Open Studio</Button>
        </div>
      {/if}
      {#if operatorOpened}<div hidden={active!==9}><Operator active={active===9}/></div>{/if}
      <div hidden={active!==7}>
        <Studio professional={styleChoice.value==='professional'} active={active===7} {mixer} {live} {tracks} {now} {playing} {playbackError}
          ontoggle={()=>deck.toggle()} ontrack={id=>deck.playTrack(id)} onmedia={()=>active=1} bind:monitoring/>
      </div>
      <AudioPlayer initial={samples} output={mixer} showMini={active!==7}
        ontracks={(items,item,error)=>{tracks=items;now=item;playbackError=error}} bind:this={deck} bind:playing active={active===1} onopen={()=>active=1}/>
    </main>
  </div>
</ThemeProvider>

<style>
  :global(body) {
    margin: 0;
    font:
      16px system-ui,
      sans-serif;
  }
  .layout {
    display: grid;
    grid-template-columns: 14rem minmax(0, 1fr);
    min-height: 100dvh;
    background: var(--cui-muted);
  }
  aside {
    background: var(--cui-surface);
    padding: 2rem 1.25rem;
    border-inline-end: 1px solid var(--cui-border);
  }
  header,
  .heading,
  .tools,
  nav button {
    display: flex;
    align-items: center;
    gap: 0.7rem;
  }
  header {
    font-size: 1.35rem;
    letter-spacing: -0.05em;
    font-weight: 750;
    margin-bottom: 3.2rem;
  }
  i {
    width: 1.62rem;
    height: 1.62rem;
    background: conic-gradient(
      var(--cui-accent) 25%,
      #94baff 25% 50%,
      var(--cui-accent) 50% 75%,
      #94baff 75%
    );
    border-radius: 6px;
    transform: rotate(12deg);
  }
  small {
    display: block;
    letter-spacing: 0.13em;
    opacity: 0.75;
    font-size: 0.7rem;
    font-weight: 700;
    margin-bottom: 1.1rem;
  }
  nav select{min-width:0;width:100%;font:inherit;font-size:.9em;color:inherit;border:1px solid var(--cui-border);padding:.6em;background:var(--cui-surface);border-radius:var(--cui-radius)}
  .glyph{display:flex}
  @media(max-width:820px){nav select{flex:none;width:auto}}
  .layout :global(section), .layout :global(.box) {box-shadow:var(--cui-edge)}
  :global([data-style="industrial"]) .layout :global(h2){letter-spacing:0;font-size:1.05em;font-weight:600}
  :global([data-style="professional"]) main{padding:clamp(.75rem,1.35vw,1.25rem)}
  :global([data-style="professional"]) .heading{margin-bottom:.55rem}
  :global([data-style="professional"]) h1{font-size:1.4em}
  @media(min-width:821px){
    :global([data-style="professional"]) .layout{grid-template-columns:11.5rem minmax(0,1fr)}
    :global([data-style="professional"]) aside{padding:1rem .7rem}
    :global([data-style="professional"]) nav button{padding:.58rem;gap:.5rem}
  }
  :global([data-style="professional"]) .layout :global(section){background-image:linear-gradient(180deg,#8080800a,transparent 4rem)}
  nav {
    display: grid;
    gap: 0.35rem;
  }
  nav button {
    border: 0;
    cursor: pointer;
    border-radius: var(--cui-radius);
    font: inherit;
    color: inherit;
    font-weight: 500;
    background: transparent;
    padding: 0.75rem;
  }
  button[aria-current] {
    background: var(--cui-selected);
    color: var(--cui-selected-text);
    font-weight: 650;
    border-inline-start: 3px solid currentColor;
  }
  nav button:not([aria-current]):hover {
    background: var(--cui-muted);
  }
  svg {
    width: 1.24rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.7;
    stroke-linejoin: round;
  }
  aside p {
    margin: 2rem 0.75rem;
    font-size: 0.8em;
    opacity: 0.72;
  }
  main {
    padding: clamp(0.75rem, 2.6vw, 2.5rem);
    width: 100%;
    max-width: 82rem;
    margin: 0 auto;
    box-sizing: border-box;
  }
  .heading {
    justify-content: space-between;
    margin-bottom: 1rem;
    flex-wrap: wrap;
  }
  h1,
  h2 {
    letter-spacing: -0.04em;
    margin: 0;
  }
  h1 {
    font-size: clamp(1.25rem, 2.5vw, 1.85rem);
  }
  h2 {
    font-size: 1.2em;
  }
  .columns {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 21rem), 1fr));
    gap: 1rem;
  }
  .box {
    border: 1px solid var(--cui-border);
    background: var(--cui-surface);
    padding: clamp(0.6rem, 1.5vw, 1.25rem);
    border-radius: calc(var(--cui-radius) + 6px);
    min-width: 0;
    box-shadow: 0 6px 18px #14274505;
  }
  .tools {
    margin-bottom: 1rem;
    flex-wrap: wrap;
  }
  hr {
    margin: 1.3rem 0;
    border: 0;
    border-top: 1px solid var(--cui-border);
  }
  .heading svg { height:1.1rem; width:1.1rem; }
  .studio-link { display:flex; align-items:center; justify-content:space-between; gap:.5rem;
    flex-wrap:wrap; margin-bottom:1rem; font-size:.92em; }
  .heading h1 { margin-inline-end:auto; }
  .canvas button { width:100%; display:block; border:0; background:transparent; color:inherit;
    padding:.6rem; border-radius:var(--cui-radius); overflow-wrap:anywhere; cursor:pointer; }
  .canvas {
    background: var(--cui-surface);
    padding: 1rem;
    border-radius: var(--cui-radius);
    overflow-wrap: anywhere;
    min-height:12rem;
  }
  @media (max-width: 650px) { .command-label { display:none; } .heading { gap:.35rem; } }
  @media (max-width: 820px) {
    .layout {
      display: block;
    }
    aside {
      padding: .4rem .65rem;
      border-bottom: 1px solid var(--cui-border);
    }
    aside p,
    aside small {
      display: none;
    }
    header {
      display: none;
    }
    .heading { margin-bottom: .5rem; }
    nav {
      display: flex;
      overflow-x: auto;
      padding: 5px;
      gap: .15rem;
    }
    nav button {
      padding: 0.42rem 0.48rem;
      font-size: 0.9rem;
    }
    nav .glyph {
      display: none;
    }
  }
</style>
