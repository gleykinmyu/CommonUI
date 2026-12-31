<script lang="ts">
  import Button from './Button.svelte';
  import { untrack, type Snippet } from 'svelte';
  import { formatBytes, type DirectoryReader, type FileEntry } from './files.js';

  type Props = {
    list: DirectoryReader;
    root?: string;
    favorites?: FileEntry[][];
    showHistory?: boolean;
    mode?: 'manage' | 'pick';
    multiple?: boolean;
    onconfirm?: (files: FileEntry[]) => void;
    oncancel?: () => void;
    itemActions?: Snippet<[FileEntry, string | null, () => void]>;
    pageSize?: number;
    view?: 'list' | 'grid';
    onopen?: (entry: FileEntry) => void;
    onselect?: (entries: FileEntry[]) => void;
    actions?: Snippet<[FileEntry[], string | null, () => void]>;
    labels?: Partial<typeof defaults>;
  };
  const defaults = {
    confirm: 'Open',
    cancel: 'Cancel',
    favorites: 'Favorites',
    favorite: 'Favorite folder',
    history: 'Location history',
    back: 'Back',
    forward: 'Forward',
    up: 'Up',
    refresh: 'Refresh',
    search: 'Search folder',
    sort: 'Sort by',
    name: 'Name',
    size: 'Size',
    modified: 'Modified',
    order: 'Reverse order',
    list: 'List',
    grid: 'Grid',
    selected: 'selected',
    all: 'Select page',
    clear: 'Clear selection',
    loading: 'Loading…',
    error: 'Could not load folder',
    empty: 'Empty folder',
    missing: 'No results',
    next: 'Next',
    prev: 'Previous',
    items: 'items',
    item: 'item',
    outside: 'selected outside this page',
    remove: 'Remove',
    select: 'Select',
    directory: 'Folder',
    folders: 'Folders',
    files: 'Files',
    filter: 'Show',
    both: 'All types',
  };
  let {
    list,
    root = 'Files',
    favorites = $bindable(),
    showHistory = false,
    mode,
    multiple = false,
    onconfirm,
    oncancel,
    itemActions,
    pageSize = 50,
    view = $bindable('list'),
    onopen,
    onselect,
    actions,
    labels,
  }: Props = $props();
  const picking = $derived(mode === 'pick' || (mode === undefined && multiple));
  let t = $derived({ ...defaults, ...labels });
  let path = $state.raw<FileEntry[]>([]);
  let history = $state.raw<FileEntry[][]>([[]]);
  let cursor = $state(0);
  let folder = $derived(path.at(-1)?.id ?? null);
  let entries = $state.raw<readonly FileEntry[]>([]);
  let selection = $state.raw<FileEntry[]>([]);
  let ids = $derived(new Set(selection.map((e) => e.id)));
  let query = $state(''),
    filter = $state('all'),
    sort = $state('name');
  let descending = $state(false),
    page = $state(0),
    revision = $state(0);
  let busy = $state(true),
    failed = $state(false);
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const dates = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
  const count = $derived(Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 50);
  const sorted = $derived.by(() => {
    const text = query.trim().toLocaleLowerCase();
    return entries
      .filter(
        (e) => (filter === 'all' || e.kind === filter) && e.name.toLocaleLowerCase().includes(text),
      )
      .sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
        const diff =
          sort === 'size'
            ? (a.size ?? -1) - (b.size ?? -1)
            : sort === 'modified'
              ? (a.modified ?? 0) - (b.modified ?? 0)
              : 0;
        return (descending ? -1 : 1) * (diff || collator.compare(a.name, b.name));
      });
  });
  const pages = $derived(Math.max(1, Math.ceil(sorted.length / count)));
  const index = $derived(Math.min(page, pages - 1));
  const visible = $derived(sorted.slice(index * count, (index + 1) * count));
  const outside = $derived(selection.length - visible.filter(e => ids.has(e.id)).length);
  const eligible = $derived(visible.filter((e) => e.kind === 'file'));
  const all = $derived(eligible.length > 0 && eligible.every((e) => ids.has(e.id)));

  function choose(next: FileEntry[]) {
    selection = next;
    onselect?.([...next]);
  }
  function toggle(entry: FileEntry) {
    if (entry.kind !== 'file') return;
    choose(
      ids.has(entry.id)
        ? selection.filter((e) => e.id !== entry.id)
        : multiple
          ? [...selection, entry]
          : [entry],
    );
  }
  function finish(confirm: boolean) {
    if (confirm && (!selection.length || !picking || busy || failed)) return;
    const result = selection.slice();
    choose([]);
    if (confirm) onconfirm?.(result);
    else oncancel?.();
  }
  $effect(() => {
    // A change of mode or selection cardinality starts a fresh draft.
    picking;
    multiple;
    untrack(() => {
      if (selection.length) choose([]);
    });
  });
  function reset() {
    if (selection.length) choose([]);
    page = 0;
    entries = [];
    busy = true;
    failed = false;
  }
  function go(next: FileEntry[], at?: number) {
    if (at === undefined) {
      history = [...history.slice(0, cursor + 1), next].slice(-100);
      cursor = history.length - 1;
    } else cursor = at;
    reset();
    path = next;
    query = '';
    filter = 'all';
    revision++;
  }
  function refresh() {
    reset();
    revision++;
  }
  function open(entry: FileEntry) {
    if (entry.kind === 'folder') go([...path, entry]);
    else if (picking) toggle(entry);
    else {
      choose([entry]);
      onopen?.(entry);
    }
  }
  const pinned = $derived(favorites?.some(p=>p.at(-1)?.id===folder));
  function pin() {
    if(!favorites || !path.length)return;
    favorites=pinned ? favorites.filter(p=>p.at(-1)?.id!==folder)
      : [...favorites,path.map(({id,name,kind})=>({id,name,kind}))];
  }
  // Apply a folder rename or removal to navigation metadata without mutating caller records.
  export function updateLocations(map:(entry:FileEntry)=>FileEntry|null){
    function update(p:FileEntry[]){
      const next=p.map(map);
      return next.every(e=>e!==null)?next:null;
    }
    const current=update(path);
    if(favorites)favorites=favorites.map(update).filter(p=>p!==null);
    const before=history.slice(0,cursor).map(update).filter(p=>p!==null);
    const after=history.slice(cursor+1).map(update).filter(p=>p!==null);
    history=[...before,current??[],...after];
    cursor=before.length;
    if(current)path=current;
    else go([],cursor);
  }
  let previous: DirectoryReader | undefined;
  $effect(() => {
    const read = list;
    if (previous && previous !== read) {
      untrack(() => {
        history = [[]];
        go([], 0);
      });
    }
    previous = read;
    const target = folder;
    revision;
    const controller = new AbortController();
    const signal = controller.signal;
    void (async () => {
      try {
        const result = await untrack(() => read(target, signal));
        if (signal.aborted) return;
        if (new Set(result.map((e) => e.id)).size !== result.length)
          throw Error('Duplicate entry ID');
        entries = result;
      } catch {
        if (!signal.aborted) failed = true;
      } finally {
        if (!signal.aborted) busy = false;
      }
    })();
    return () => controller.abort();
  });
</script>

<section aria-label={root}>
  <div class="row">
    <button
      data-cui
      type="button"
      aria-label={t.back}
      disabled={!cursor}
      onclick={() => go(history[cursor - 1], cursor - 1)}>←</button
    >
    <button
      data-cui
      type="button"
      aria-label={t.forward}
      disabled={cursor === history.length - 1}
      onclick={() => go(history[cursor + 1], cursor + 1)}>→</button
    >
    <button
      data-cui
      type="button"
      aria-label={t.up}
      disabled={!path.length}
      onclick={() => go(path.slice(0, -1))}>↑</button
    >
    <nav aria-label={root}>
      <button data-cui type="button" onclick={() => go([])}>{root}</button>
      {#each path as crumb, i}
        <span>/</span><button data-cui type="button" onclick={() => go(path.slice(0, i + 1))}
          >{crumb.name}</button
        >
      {/each}
    </nav>
    <button data-cui type="button" aria-label={t.refresh} onclick={refresh}>↻</button>
  </div>
  {#if (favorites && (path.length || favorites.length)) || (showHistory && history.length>1)}
    <div class="row places">
      {#if favorites && path.length}
        <button data-cui type="button" aria-label={t.favorite} aria-pressed={!!pinned} onclick={pin}>
          {pinned?'★':'☆'} {t.favorite}
        </button>
      {/if}
      {#if favorites?.length}
        <select data-cui aria-label={t.favorites} onchange={e=>{
          const index=e.currentTarget.selectedIndex-1;
          e.currentTarget.selectedIndex=0;
          if(favorites?.[index])go(favorites[index]);
        }}>
          <option disabled selected>{t.favorites}</option>
          {#each favorites as place}<option>{place.map(p=>p.name).join(' / ')}</option>{/each}
        </select>
      {/if}
      {#if showHistory && history.length>1}
        <select data-cui aria-label={t.history} onchange={e=>{
          const index=e.currentTarget.selectedIndex-1;
          e.currentTarget.selectedIndex=0;
          if(history[index])go(history[index],index);
        }}>
          <option disabled selected>{t.history}</option>
          {#each history as place,i}<option disabled={cursor===i}>{i+1} · {[root,...place.map(p=>p.name)].join(' / ')}</option>{/each}
        </select>
      {/if}
    </div>
  {/if}
  <div class="row controls">
    <input
      data-cui
      type="search"
      aria-label={t.search}
      placeholder={t.search}
      bind:value={query}
      oninput={() => (page = 0)}
    />
    <select data-cui aria-label={t.filter} bind:value={filter} onchange={() => (page = 0)}>
      <option value="all">{t.both}</option><option value="folder">{t.folders}</option><option
        value="file">{t.files}</option
      >
    </select>
    <select data-cui aria-label={t.sort} bind:value={sort} onchange={() => (page = 0)}>
      <option value="name">{t.name}</option><option value="size">{t.size}</option><option
        value="modified">{t.modified}</option
      >
    </select>
    <button
      data-cui
      type="button"
      aria-label={t.order}
      aria-pressed={descending}
      onclick={() => {
        descending = !descending;
        page = 0;
      }}>{descending ? '↓' : '↑'}</button
    >
    <button
      data-cui
      type="button"
      aria-label={t.list}
      aria-pressed={view === 'list'}
      onclick={() => (view = 'list')}>☰</button
    >
    <button
      data-cui
      type="button"
      aria-label={t.grid}
      aria-pressed={view === 'grid'}
      onclick={() => (view = 'grid')}>▦</button
    >
  </div>
  <div class="row meta">
    {#if picking && multiple}
      <label
        ><input
          data-cui
          type="checkbox"
          disabled={!eligible.length}
          checked={all}
          indeterminate={!all && eligible.some((e) => ids.has(e.id))}
          onchange={() =>
            choose(
              all
                ? selection.filter((e) => !eligible.includes(e))
                : [...selection, ...eligible.filter((e) => !ids.has(e.id))],
            )}
        />
        {t.all}
      </label>
    {/if}
    <span>{sorted.length} {sorted.length === 1 ? (labels?.item ?? labels?.items ?? t.item) : t.items}</span>
    {#if picking}
      <span role="status">{selection.length} {t.selected}</span>
      {#if selection.length}
        <button data-cui type="button" onclick={() => choose([])}>{t.clear}</button>
      {/if}
    {/if}
    {#if !picking && !busy && !failed}{@render actions?.(selection, folder, refresh)}{/if}
  </div>
  <div aria-busy={busy}>
    {#if busy}<p role="status">{t.loading}</p>
    {:else if failed}<p role="alert">
        {t.error} <button data-cui type="button" onclick={refresh}>{t.refresh}</button>
      </p>
    {:else if !visible.length}<p role="status">{entries.length ? t.missing : t.empty}</p>
    {:else}
      <ul class={view}>
        {#each visible as entry (entry.id)}
          <li data-cui-row data-selected={ids.has(entry.id)}>
            {#if picking && entry.kind === 'file'}
              <input
                data-cui
                type="checkbox"
                aria-label={t.select + ' ' + entry.name}
                checked={ids.has(entry.id)}
                onchange={() => toggle(entry)}
              />
            {/if}
            <button
              data-cui
              type="button"
              class="entry"
              title={entry.name}
              onclick={() => open(entry)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {#if entry.kind === 'folder'}<path
                    fill="#d99721"
                    d="M2 6Q2 4 4 4H10L13 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18Z"
                  /><path fill="#ffc959" d="M2 9H22V18Q22 20 20 20H4Q2 20 2 18Z" />
                {:else}<path fill="currentColor" opacity=".15" d="M5 2H14L20 8V22H5Z" /><path
                    stroke="currentColor"
                    fill="none"
                    stroke-linejoin="round"
                    stroke-width="1.5"
                    d="M5 2H14L20 8V22H5ZM14 2V8H20M8 13H17M8 17H14"
                  />{/if}
              </svg>
              <strong>{entry.name}</strong><small
                >{entry.kind === 'folder' ? t.directory : formatBytes(entry.size)}</small
              >
              {#if view === 'list'}<small class="date"
                  >{entry.modified != null && Number.isFinite(new Date(entry.modified).getTime())
                    ? dates.format(entry.modified)
                    : '—'}</small
                >{/if}
            </button>
            {#if !picking && itemActions}
              <div class="item-actions">{@render itemActions(entry, folder, refresh)}</div>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </div>
  {#if pages > 1}<div class="row">
      <button data-cui type="button" disabled={!index} onclick={() => (page = index - 1)}
        >{t.prev}</button
      >
      {index + 1} / {pages}
      <button
        data-cui
        type="button"
        disabled={index === pages - 1}
        onclick={() => (page = index + 1)}>{t.next}</button
      >
    </div>{/if}
  {#if picking}
    <footer>
      <div class={['selection', { warning: outside > 0 }]} aria-live="polite">
        {#if outside > 0}<strong>{outside} {t.outside}</strong>{/if}
        {#if multiple && selection.length}
          <details>
            <summary>{selection.length} {t.selected}</summary>
            <div class="chosen">
              {#each selection as entry (entry.id)}
                <button data-cui type="button" aria-label={t.remove + ' ' + entry.name}
                  onclick={() => toggle(entry)}>{entry.name} ×</button>
              {/each}
            </div>
          </details>
        {:else}
          {selection[0]?.name ?? ''}
        {/if}
      </div>
      {#if oncancel}<Button variant="secondary" onclick={() => finish(false)}>{t.cancel}</Button
        >{/if}
      <Button
        disabled={!selection.length || !onconfirm || busy || failed}
        onclick={() => finish(true)}>{t.confirm}</Button
      >
    </footer>
  {/if}
</section>

<style>
  footer {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    flex-wrap: wrap;
    position: sticky;
    bottom: 0;
    padding-block: 0.8rem;
    border-top: 1px solid var(--cui-border, #dce2ed);
    background: var(--cui-surface, white);
  }
  .selection.warning {
    padding-inline-start: .7rem;
    border-inline-start: 3px solid var(--cui-warning, currentColor);
  }
  .selection strong {
    display: block;
    color: var(--cui-warning, inherit);
    font-size: .9em;
    white-space: normal;
  }
  summary { cursor: pointer; }
  .chosen { display: grid; gap: .25rem; }
  .chosen button { overflow-wrap: anywhere; min-width: 0; }
  .selection {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
    max-height: 25vh;
    overflow: auto;
  }
  .grid .item-actions {
    position: absolute;
    top: 0.25rem;
    right: 0.25rem;
  }
  .grid li:has(.item-actions) .entry {
    padding-top: 2.6rem;
  }
  li[data-selected='true'] {
    box-shadow: inset 3px 0 var(--cui-selected, var(--cui-accent, #244dcc));
  }

  section {
    container-type: inline-size;
    color: var(--cui-text, #192132);
  }
  .row,
  nav,
  li,
  label {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }
  .places select { min-width:0; max-width:100%; }
  .row {
    flex-wrap: wrap;
    margin-bottom: 0.75rem;
  }
  nav {
    flex: 1;
    overflow: auto;
  }
  nav button {
    border: none;
    white-space: nowrap;
    color: inherit;
  }
  button,
  select,
  input[type='search'] {
    font: inherit;
    color: inherit;
    padding: 0.5em 0.68em;
    background: var(--cui-surface, white);
    border: 1px solid var(--cui-border, #cad2dd);
    border-radius: var(--cui-radius, 0.55rem);
    cursor: pointer;
    min-height: var(--cui-height, 2.4rem);
  }
  input[type='search'] {
    flex: 1 1 11rem;
    min-width: 0;
    cursor: text;
  }
  input[type='checkbox'] {
    width: 1rem;
    height: 1rem;
    accent-color: var(--cui-accent, #244dcc);
  }
  button:disabled {
    opacity: 0.45;
    cursor: default;
  }
  button[aria-pressed='true'] {
    background: var(--cui-accent, #244dcc);
    color: var(--cui-on-accent, white);
  }
  button:enabled:hover {
    box-shadow: inset 0 0 0 1px var(--cui-accent, #244dcc);
  }
  .meta {
    font-size: 0.9em;
    gap: 0.9rem;
  }
  .meta span {
    margin-inline-end: auto;
  }
  ul {
    list-style: none;
    margin: 0 0 0.8rem;
    padding: 0;
  }
  li {
    padding: 0.2rem;
    border-bottom: 1px solid var(--cui-border, #dce2ed);
    min-width: 0;
  }
  li[data-selected='true'],
  li:hover {
    background: var(--cui-muted, #edf1f6);
  }
  .entry {
    display: flex;
    gap: 0.7rem;
    align-items: center;
    flex: 1;
    text-align: start;
    min-width: 0;
    background: transparent;
    border: none;
  }
  strong {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 500;
    max-width: 100%;
  }
  svg {
    width: 1.65rem;
    flex: none;
    color: var(--cui-accent, #244dcc);
  }
  small {
    width: 6rem;
    text-align: end;
    opacity: 0.8;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(9rem, 100%), 1fr));
    gap: 0.6rem;
  }
  .grid li {
    position: relative;
    border: 1px solid var(--cui-border, #dce2ed);
    border-radius: var(--cui-radius, 0.55rem);
  }
  .grid input {
    position: absolute;
    inset: 0.25rem auto auto 0.25rem;
  }
  .grid .entry {
    flex-direction: column;
    padding: 1.6rem 0.6rem 0.8rem;
  }
  .grid svg {
    width: 2.6rem;
  }
  .grid small {
    width: auto;
  }
  p {
    text-align: center;
    padding: 2rem;
  }
  @container (max-width:32rem) {
    nav:has(button:nth-of-type(2)) { justify-content: safe end; }
    .selection:not(:empty) { flex-basis: 100%; }
    footer { justify-content: end; }
    .controls {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr)) repeat(3, max(2.15rem, var(--cui-target, 0px)));
      gap: 0.25rem;
    }
    .controls input {
      grid-column: 1/-1;
    }
    .controls select,
    .controls button {
      min-width: 0;
      padding: 0.38rem 0.22rem;
      font-size: 0.86em;
    }
    .date {
      display: none;
    }
    small {
      width: auto;
    }
    .entry {
      padding-inline: 0.25rem;
      gap: 0.3rem;
    }
    input[type='search'] {
      flex-basis: 100%;
    }
  }
</style>
