<script lang="ts">
  import { onDestroy } from 'svelte';
  import {
    Button,
    ThemeProvider,
    DataTable,
    ReorderList,
    MediaTransport,
    ConnectionPanel,
    RequestButton,
    ItemTree,
    createHistory,
    PropertyInspector,
    SelectField,
    ColorSwatches,
    SegmentedControl,
    RangeField,
    Switch,
    StatusBadge,
    type PropertySpec,
  } from '@gleykinmyu/common-ui';
  import Files from './Files.svelte';
  import Basics from '../tests/Example.svelte';

  const pages = [
    ['Files', 'File browser', 'M2 6h7l2 3h11v11H2ZM2 9h9'],
    ['Media', 'Player & queue', 'M6 3l14 9-14 9Z'],
    ['Data', 'Search & sort', 'M3 4h18v16H3ZM3 9h18M3 14h18M9 4v16'],
    ['Device', 'Connection & requests', 'M3 4h18v13H3ZM12 17v4M7 21h10'],
    ['Editor', 'Tree & properties', 'M4 4v14h6M4 7h6M10 4h10v6H10ZM10 15h10v6H10Z'],
    ['Theme', 'Theme settings', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM12 2v20M12 7l5 5-5 5'],
    ['Basics', 'Controls & dialogs', 'M3 7h5M12 7h9M3 17h9M16 17h5M8 4v6h4V4ZM12 14v6h4v-6Z'],
  ];
  let active = $state(0);
  let theme = $state('light'),
    density = $state('regular'),
    accent = $state('#3152c6'),
    radius = $state(10);
  const options = (names: string[]) =>
    names.map((label) => ({ label, value: label.toLowerCase() }));
  const colors = ['#3152c6', '#097365', '#a53944', '#7440b5', '#8a5200'].map((color, i) => ({
    color,
    value: color,
    label: ['Indigo', 'Teal', 'Berry', 'Violet', 'Ochre'][i],
  }));

  let selectionColor = $state('auto');
  let strength = $state(24);
  let dim = $state(48);
  let toggled = $state(true);
  const selectionColors = [
    { label: 'Follow accent', value: 'auto', color: 'transparent' },
    ...colors.map((c) => ({ ...c, label: 'Selection ' + c.label })),
  ];
  let tracks = $state([
    { id: 'one', name: 'First light', duration: 186 },
    { id: 'two', name: 'Satellites', duration: 221 },
    { id: 'three', name: 'Still life', duration: 97 },
  ]);
  let track = $state('one'),
    playing = $state(false),
    position = $state(0),
    volume = $state(65);
  const current = $derived(tracks.find((t) => t.id === track)!);
  function play(id: string) {
    track = id;
    position = 0;
  }
  function step(offset: number) {
    play(tracks[(tracks.indexOf(current) + offset + tracks.length) % tracks.length].id);
  }
  $effect(() => {
    if (!playing || active !== 1) return;
    const timer = setInterval(() => {
      if (position >= current.duration - 1) step(1);
      else position++;
    }, 1000);
    return () => clearInterval(timer);
  });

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

<ThemeProvider
  mode={theme === 'dark' ? 'dark' : theme === 'auto' ? 'auto' : 'light'}
  density={density === 'touch' ? 'touch' : density === 'compact' ? 'compact' : 'regular'}
  {accent}
  onAccent="white"
  states={{
    selected: selectionColor === 'auto' ? accent : selectionColor,
    selectedText: 'white',
    disabledOpacity: dim / 100,
    pressed: 'light-dark(rgb(8 17 40 / ' + strength + '%),rgb(255 255 255 / ' + strength + '%))',
  }}
  radius={radius + 'px'}
>
  <div class="layout">
    <aside>
      <header><i></i>CommonUI</header>
      <small>PLAYGROUND</small>
      <nav aria-label="Components">
        {#each pages as page, i}
          <button
            data-cui
            type="button"
            aria-current={active === i ? 'page' : undefined}
            onclick={() => (active = i)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={page[2]} /></svg>
            {page[0]}
          </button>
        {/each}
      </nav>
      <p>v0.4.0 · Svelte 5</p>
    </aside>
    <main>
      <div class="heading">
        <h1>{pages[active][1]}</h1>
        <Button variant="secondary" onclick={() => (theme = theme === 'dark' ? 'light' : 'dark')}
          >{theme === 'dark' ? 'Light' : 'Dark'} mode</Button
        >
      </div>
      <div hidden={active !== 0} class="box"><Files /></div>
      {#if active === 1}
        <div class="columns">
          <section class="box">
            <small>SIMULATED PLAYBACK</small>
            <MediaTransport
              title={current.name}
              duration={current.duration}
              {playing}
              {position}
              {volume}
              onplay={(v) => (playing = v)}
              onprevious={() => step(-1)}
              onnext={() => step(1)}
              onvolume={(v) => (volume = v)}
              onseek={(v) => (position = v)}
            />
          </section>
          <section class="box">
            <h2>Queue</h2>
            <ReorderList
              label="Queue"
              items={tracks}
              keyOf={(t) => t.id}
              onchange={(v) => (tracks = v)}
            >
              {#snippet children(t)}
                <button
                  data-cui
                  type="button"
                  class="track"
                  aria-current={t.id === track ? 'true' : undefined}
                  onclick={() => play(t.id)}>{t.name}</button
                >
              {/snippet}
            </ReorderList>
          </section>
        </div>
      {:else if active === 2}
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
        <div class="columns">
          <section class="box">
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
            <div class="canvas">
              {#each history.value as e}
                {#if e.visible}<p style:font-size={e.size + 'px'} style:text-align={e.align}>
                    {e.name}
                  </p>{/if}
              {/each}
            </div>
          </section>
          <section class="box">
            {#if item}{#key selected}<PropertyInspector
                  title="Properties"
                  {properties}
                  onchange={change}
                />{/key}
            {:else}<p>Choose a layer to edit.</p>{/if}
          </section>
        </div>
      {:else if active === 5}
        <div class="columns">
          <section class="box settings">
            <SegmentedControl
              label="Appearance"
              options={options(['Light', 'Dark', 'Auto'])}
              bind:value={theme}
            />
            <SegmentedControl
              label="Density"
              options={options(['Compact', 'Regular', 'Touch'])}
              bind:value={density}
            />
            <ColorSwatches label="Accent" options={colors} bind:value={accent} />
            <RangeField
              label="Corner radius"
              max={24}
              bind:value={radius}
              format={(n) => n + ' px'}
            />
          </section>
          <section class="box settings">
            <h2>Interaction states</h2>
            <ColorSwatches
              label="Selection"
              options={selectionColors}
              bind:value={selectionColor}
            />
            <RangeField
              label="Press intensity"
              min={10}
              max={60}
              bind:value={strength}
              format={(n) => n + '%'}
            />
            <RangeField
              label="Disabled opacity"
              min={25}
              max={85}
              bind:value={dim}
              format={(n) => n + '%'}
            />
            <div class="tools">
              <Button
                variant="secondary"
                aria-pressed={toggled}
                onclick={() => (toggled = !toggled)}>Toggle</Button
              >
              <Button disabled>Disabled</Button>
              <Button busy>Busy</Button>
            </div>
            <div class="tools">
              <Button>Primary</Button><Button variant="secondary">Secondary</Button>
            </div>
            <Switch label="Show details" checked />
            <div><StatusBadge label="Ready" tone="success" /></div>
            <SelectField label="Display" options={options(['List', 'Grid'])} value="list" />
          </section>
        </div>
      {:else if active === 6}
        <section class="box"><Basics /></section>
      {/if}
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
  nav {
    display: grid;
    gap: 0.35rem;
  }
  nav button,
  .track {
    border: 0;
    cursor: pointer;
    border-radius: var(--cui-radius);
    font: inherit;
    color: inherit;
    font-weight: 500;
    background: transparent;
    padding: 0.75rem;
  }
  .track {
    text-align: start;
    overflow-wrap: anywhere;
    max-width: 100%;
  }
  button[aria-current] {
    background: var(--cui-accent);
    color: var(--cui-on-accent);
  }
  nav button:not([aria-current]):hover,
  .track:not([aria-current]):hover {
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
    padding: clamp(1rem, 4vw, 4rem);
    width: 100%;
    max-width: 82rem;
    margin: 0 auto;
    box-sizing: border-box;
  }
  .heading {
    justify-content: space-between;
    margin-bottom: 1.75rem;
    flex-wrap: wrap;
  }
  h1,
  h2 {
    letter-spacing: -0.04em;
    margin: 0;
  }
  h1 {
    font-size: clamp(1.6rem, 3.4vw, 2.5rem);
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
    padding: clamp(0.75rem, 2vw, 1.7rem);
    border-radius: calc(var(--cui-radius) + 6px);
    min-width: 0;
    box-shadow: 0 6px 18px #14274505;
  }
  .tools {
    margin-bottom: 1rem;
    flex-wrap: wrap;
  }
  .settings {
    display: grid;
    gap: 1.4rem;
    align-content: start;
  }
  hr {
    margin: 1.3rem 0;
    border: 0;
    border-top: 1px solid var(--cui-border);
  }
  .canvas {
    background: var(--cui-muted);
    padding: 1rem;
    border-radius: var(--cui-radius);
    overflow-wrap: anywhere;
    margin-top: 1rem;
  }
  @media (max-width: 820px) {
    .layout {
      display: block;
    }
    aside {
      padding: 1rem;
      border: 0;
    }
    aside p,
    aside small {
      display: none;
    }
    header {
      margin-bottom: 1rem;
    }
    nav {
      display: flex;
      flex-wrap: wrap;
    }
    nav button {
      padding: 0.42rem 0.48rem;
      font-size: 0.9rem;
    }
    nav svg {
      display: none;
    }
  }
</style>
