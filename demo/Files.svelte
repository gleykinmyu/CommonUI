<script lang="ts">
  import {
    Switch,
    FileBrowser,
    localFiles,
    FilePreview,
    UndoNotice,
    Button,
    Dialog,
    ConfirmDialog,
    Notice,
    type FileEntry,
    type DirectoryReader,
  } from '@gleykinmyu/common-ui';

  type Row = FileEntry & { parent: string | null };
  let rows: Row[] = [
    { id: 'a', name: 'Documents', parent: null, kind: 'folder' },
    { id: 'b', name: 'Recordings', parent: null, kind: 'folder' },
    { id: 'c', name: 'Design', parent: null, kind: 'folder' },
    { id: 'd', name: 'Drafts', parent: 'a', kind: 'folder' },
    ...[
      'Read me.txt',
      'Timeline.csv',
      'Notes.md',
      'Summary.pdf',
      'Archive.zip',
      'Index.json',
      'Outline.txt',
      'Schedule.csv',
      'Budget.csv',
      'Field notes.txt',
      'Outline 2.md',
      'Outline 10.md',
      'Session.wav',
    ].map((name, i) => ({
      id: 'item' + i,
      name,
      kind: 'file' as const,
      parent: i < 7 ? null : i < 12 ? 'a' : 'b',
      size: [213, 3652, 1408, 638090, 6217502, 502, 0][i] ?? i * 2854,
      modified: Date.UTC(2026, 1, 18 - i),
    })),
  ];
  const sample: DirectoryReader = async (folder) => rows.filter((r) => r.parent === folder);
  let local = $state.raw<ReturnType<typeof localFiles> | null>(null);
  let chosen = $state.raw<FileEntry | null>(null),
    preview = $state(false);
  let favorites=$state<FileEntry[][]>([]);
  let localFavorites=$state<FileEntry[][]>([]);
  let browser:FileBrowser;
  let removed=$state.raw<{rows:Row[]; files:Map<string,File>; favorites:FileEntry[][]} | null>(null);
  let action = $state(''),
    dialog = $state(false),
    remove = $state(false),
    name = $state(''),
    error = $state('');
  let selected: FileEntry[] = [],
    dest: string | null = null,
    reload: () => void,
    seq = 1;
  let picker = $state(false),
    many = $state(false),
    menu = $state(false);
  let opened = $state.raw<FileEntry[]>([]);
  let uploaded = new Map<string, File>();
  let upload: HTMLInputElement;
  let entry = $state.raw<FileEntry | null>(null);
  let problem = $state('');
  function store(input: HTMLInputElement) {
    if (!input.files?.length) return;
    const batch = Array.from(input.files);
    input.value = '';
    const names = new Set(rows.filter((r) => r.parent === dest).map((r) => r.name));
    for (const f of batch) {
      if (names.has(f.name)) {
        problem = 'Name already used: ' + f.name;
        return;
      }
      names.add(f.name);
    }
    removed=null;
    for (const file of batch) {
      const id = 'new' + seq++;
      uploaded.set(id, file);
      rows.push({
        id,
        parent: dest,
        kind: 'file',
        name: file.name,
        type: file.type,
        size: file.size,
        modified: file.lastModified,
      });
    }
    problem = '';
    reload();
  }
  function download(e: FileEntry) {
    const file = uploaded.get(e.id);
    if (!file) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = e.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  let files: HTMLInputElement, folders: HTMLInputElement;
  function pick(input: HTMLInputElement) {
    if (input.files?.length) {
      opened = [];
      problem = '';
      removed=null;
      localFavorites=[];
      local = localFiles(input.files);
      input.value = '';
    }
  }
  function start(kind: string, items: FileEntry[], folder: string | null, refresh: () => void) {
    action = kind;
    selected = [...items];
    dest = folder;
    reload = refresh;
    error = '';
    name = kind === 'Rename' ? items[0].name : '';
    if (kind === 'Delete') remove = true;
    else dialog = true;
  }
  function apply() {
    const clean = name.trim();
    if (!clean || clean.includes('/') || clean.includes('\\') || clean === '.' || clean === '..') {
      error = 'Choose a valid name.';
      return;
    }
    if (
      rows.some(
        (r) =>
          r.parent === dest && r.name === clean && (action !== 'Rename' || r.id !== selected[0].id),
      )
    ) {
      error = 'Name already used.';
      return;
    }
    removed=null;
    if (action === 'Rename') {
      browser.updateLocations(e=>e.id===selected[0].id?{...e,name:clean}:e);
      rows = rows.map((r) => (r.id === selected[0].id ? { ...r, name: clean } : r));
    } else rows.push({ id: 'new' + seq++, name: clean, parent: dest, kind: 'folder' });
    dialog = false;
    reload();
  }
  function erase() {
    const ids = new Set(selected.map((r) => r.id));
    for (const id of ids) for (const r of rows) if (r.parent === id) ids.add(r.id);
    removed={rows:rows.filter(r=>ids.has(r.id)),
      files:new Map([...uploaded].filter(([id])=>ids.has(id))),
      favorites:favorites.filter(path=>path.some(e=>ids.has(e.id)))};
    browser.updateLocations(e=>ids.has(e.id)?null:e);
    for (const id of ids) uploaded.delete(id);
    rows = rows.filter((r) => !ids.has(r.id));
    reload();
  }
  function restore(){
    if(!removed)return;
    rows.push(...removed.rows);
    for(const [id,file] of removed.files)uploaded.set(id,file);
    favorites=[...favorites,...removed.favorites];
    removed=null;
    reload();
  }
  function content(e:FileEntry){
    if(local)return local.getFile(e.id);
    const file=uploaded.get(e.id);
    if(file)return file;
    if(e.id==='item2')return new Blob(['# Notes\n\nCheck the recording and export the final mix.'],{type:'text/plain'});
    if(e.id==='item5')return new Blob(['{\n  "tracks": 3,\n  "title": "First light"\n}'],{type:'application/json'});
    return undefined;
  }
</script>

<div class="tools">
  <input hidden type="file" multiple bind:this={files} onchange={() => pick(files)} />
  <input hidden type="file" webkitdirectory bind:this={folders} onchange={() => pick(folders)} />
  <input
    hidden
    type="file"
    multiple
    aria-label="Upload files"
    bind:this={upload}
    onchange={() => store(upload)}
  />
  <Button aria-haspopup="dialog" onclick={() => (picker = true)}>Open document…</Button>
  <Button variant="secondary" onclick={() => folders.click()}>Open folder</Button>
  <Button variant="secondary" onclick={() => files.click()}>Choose files</Button>
  {#if local}<Button
      variant="secondary"
      onclick={() => {
        local = null;
        opened = [];
      }}>Use samples</Button
    >{/if}
</div>
<p>
  {local
    ? 'Local selection · Read only. Nothing is uploaded.'
    : 'Sample drive · Uploads and edits stay in memory until you reload.'}
</p>
{#if problem}<Notice
    tone="error"
    message={problem}
    dismissLabel="Dismiss"
    ondismiss={() => (problem = '')}
  />{/if}
{#if opened.length}<Notice
    tone="success"
    message={'Opened: ' + opened.map((e) => e.name).join(', ')}
    dismissLabel="Dismiss"
    ondismiss={() => (opened = [])}
  />{/if}
{#if removed}
  <UndoNotice message={'Deleted '+removed.rows.map(e=>e.name).join(', ')} onundo={restore} ondismiss={()=>removed=null}/>
{/if}
<FileBrowser
  bind:this={browser}
  bind:favorites={()=>local?localFavorites:favorites, value=>{if(local)localFavorites=value??[];else favorites=value??[]}}
  showHistory
  mode="manage"
  list={local?.list ?? sample}
  root={local ? 'Local' : 'Workspace'}
  pageSize={8}
  onopen={(item) => {
    chosen = item;
    preview = true;
  }}
>
  {#snippet actions(items, folder, refresh)}
    {#if !local}
      <Button
        variant="secondary"
        onclick={() => {
          dest = folder;
          reload = refresh;
          upload.click();
        }}>Upload</Button
      >
      <Button
        aria-haspopup="dialog"
        variant="secondary"
        onclick={() => start('New folder', items, folder, refresh)}>New folder</Button
      >
    {/if}
  {/snippet}
  {#snippet itemActions(row, folder, refresh)}
    {#if !local}
      <button
        data-cui
        class="more"
        aria-haspopup="dialog"
        type="button"
        aria-label={'Actions for ' + row.name}
        onclick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          entry = row;
          dest = folder;
          reload = refresh;
          menu = true;
        }}>•••</button
      >
    {/if}
  {/snippet}
</FileBrowser>

<Dialog bind:open={picker} title="Open document" width="54rem">
  {#if picker}
    <Switch label="Multiple files" bind:checked={many} />
    <FileBrowser
      mode="pick"
      multiple={many}
      list={local?.list ?? sample}
      root={local ? 'Local' : 'Workspace'}
      pageSize={6}
      onconfirm={(items) => {
        opened = items;
        picker = false;
      }}
      oncancel={() => (picker = false)}
    />
  {/if}
</Dialog>
<Dialog bind:open={menu} title={entry?.name ?? 'Actions'}>
  {#if entry}
    <div class="tools">
      {#if uploaded.has(entry.id)}
        <Button
          onclick={() => {
            if (entry) download(entry);
            menu = false;
          }}>Download</Button
        >
      {/if}
      <Button
        variant="secondary"
        onclick={() => {
          menu = false;
          if (entry) start('Rename', [entry], dest, reload);
        }}>Rename</Button
      >
      <Button
        variant="danger"
        onclick={() => {
          menu = false;
          if (entry) start('Delete', [entry], dest, reload);
        }}>Delete</Button
      >
      <Button variant="secondary" onclick={() => (menu = false)}>Cancel</Button>
    </div>
  {/if}
</Dialog>
<Dialog bind:open={dialog} title={action}>
  <form
    onsubmit={(e) => {
      e.preventDefault();
      apply();
    }}
  >
    <label>Name<input type="text" bind:value={name} /></label>
    {#if error}<Notice message={error} tone="error" />{/if}
    <div class="tools">
      <Button variant="secondary" onclick={() => (dialog = false)}>Cancel</Button><Button
        type="submit">Apply</Button
      >
    </div>
  </form>
</Dialog>
<ConfirmDialog
  bind:open={remove}
  title="Delete selection?"
  message="Selected sample items and their contents will be removed."
  cancelLabel="Cancel"
  confirmLabel="Delete items"
  danger
  onconfirm={erase}
/>
<Dialog bind:open={preview} title={chosen?.name ?? 'File'}>
  {#if chosen}
    <FilePreview entry={chosen} file={content(chosen)} downloadLabel={local || uploaded.has(chosen.id)?'Download copy':undefined}/>
  {/if}
  {#snippet actions()}
    <Button onclick={() => (preview = false)}>Close</Button>
  {/snippet}
</Dialog>

<style>
  .more {
    color: inherit;
    background: none;
    border: 0;
    padding: 0.65rem;
    cursor: pointer;
    border-radius: var(--cui-radius, 0.5rem);
  }
  @media (max-width: 520px) {
    .tools { font-size: .88em; }
    p { font-size: .8rem; }
  }
  .tools {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  p {
    font-size: 0.92em;
    margin: .45rem 0 .75rem;
    opacity: 0.82;
  }
  input[type='text'] {
    display: block;
    font: inherit;
    width: 100%;
    box-sizing: border-box;
    padding: 0.65rem;
    margin: 0.6rem 0;
  }
</style>
