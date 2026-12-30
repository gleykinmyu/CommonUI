<script lang="ts">
  import {
    FileBrowser,
    localFiles,
    formatBytes,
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
    preview = $state(false),
    text = $state(''),
    url = $state('');
  let action = $state(''),
    dialog = $state(false),
    remove = $state(false),
    name = $state(''),
    error = $state('');
  let selected: FileEntry[] = [],
    dest: string | null = null,
    reload: () => void,
    seq = 1;
  let files: HTMLInputElement, folders: HTMLInputElement;
  function pick(input: HTMLInputElement) {
    if (input.files?.length) {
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
    if (action === 'Rename')
      rows = rows.map((r) => (r.id === selected[0].id ? { ...r, name: clean } : r));
    else rows.push({ id: 'new' + seq++, name: clean, parent: dest, kind: 'folder' });
    dialog = false;
    reload();
  }
  function erase() {
    const ids = new Set(selected.map((r) => r.id));
    for (const id of ids) for (const r of rows) if (r.parent === id) ids.add(r.id);
    rows = rows.filter((r) => !ids.has(r.id));
    reload();
  }
  $effect(() => {
    if (!preview || !chosen) return;
    const file = local?.getFile(chosen.id);
    text = '';
    url = '';
    if (!file) return;
    let active = true;
    const link = URL.createObjectURL(file);
    url = link;
    if (file.type.startsWith('text/') || /\.(txt|json|md|csv)$/i.test(file.name)) {
      file
        .slice(0, 16384)
        .text()
        .then((v) => {
          if (active) text = v + (file.size > 16384 ? '…' : '');
        })
        .catch(() => {
          if (active) text = 'Preview unavailable.';
        });
    }
    return () => {
      active = false;
      URL.revokeObjectURL(link);
    };
  });
</script>

<div class="tools">
  <input hidden type="file" multiple bind:this={files} onchange={() => pick(files)} />
  <input hidden type="file" webkitdirectory bind:this={folders} onchange={() => pick(folders)} />
  <Button onclick={() => folders.click()}>Open folder</Button>
  <Button variant="secondary" onclick={() => files.click()}>Choose files</Button>
  {#if local}<Button variant="secondary" onclick={() => (local = null)}>Use samples</Button>{/if}
</div>
<p>
  {local
    ? 'Local selection · Read only. Nothing is uploaded.'
    : 'Sample drive · Edits stay in memory. Local files open read-only.'}
</p>
<FileBrowser
  list={local?.list ?? sample}
  root={local ? 'Local' : 'Workspace'}
  multiple
  pageSize={8}
  onopen={(item) => {
    chosen = item;
    preview = true;
  }}
>
  {#snippet actions(items, folder, refresh)}
    {#if !local}
      <Button variant="secondary" onclick={() => start('New folder', items, folder, refresh)}
        >New folder</Button
      >
      {#if items.length === 1}<Button
          variant="secondary"
          onclick={() => start('Rename', items, folder, refresh)}>Rename</Button
        >{/if}
      {#if items.length}<Button
          variant="danger"
          onclick={() => start('Delete', items, folder, refresh)}>Delete</Button
        >{/if}
    {/if}
  {/snippet}
</FileBrowser>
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
    <p>{chosen.type || 'File'} · {formatBytes(chosen.size)}</p>
    {#if text}<pre>{text}</pre>{:else if url && /^image\/(png|jpeg|gif|webp)$/.test(chosen.type ?? '')}
      <img src={url} alt={chosen.name} />
    {:else if !url}<p>Sample metadata only</p>{/if}
  {/if}
  {#snippet actions()}
    {#if url}<a href={url} download={chosen?.name}>Download copy</a>{/if}
    <Button onclick={() => (preview = false)}>Close</Button>
  {/snippet}
</Dialog>

<style>
  .tools {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  p {
    font-size: 0.92em;
    margin: 1rem 0 1.5rem;
    opacity: 0.82;
  }
  a {
    color: inherit;
    align-self: center;
  }
  input[type='text'] {
    display: block;
    font: inherit;
    width: 100%;
    box-sizing: border-box;
    padding: 0.65rem;
    margin: 0.6rem 0;
  }
  pre {
    max-height: 45vh;
    overflow: auto;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  img {
    max-width: 100%;
    max-height: 50vh;
  }
</style>
