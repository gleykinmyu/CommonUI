<script lang="ts">
  import {
    Button,
    parseThemeArchive,
    serializeThemeArchive,
    maxArchiveBytes,
    themeKey,
    type ThemeArchive,
    createTheme,
    parseTheme,
    serializeTheme,
    type Theme,
    type createThemeStorage,
  } from '@gleykinmyu/common-ui';
  import lagoon from './lagoon.theme.json';
  let {
    theme,
    store,
    apply,
  }: {
    theme: Theme;
    store: ReturnType<typeof createThemeStorage> | null;
    apply: (t: Theme, restored?: boolean) => void;
  } = $props();
  const libraryId = $props.id();
  const presets = [createTheme(), parseTheme(JSON.stringify(lagoon))];
  let saved = $state<Theme[]>([]);
  let warning = $state('');
  let status = $state('');
  let picker: HTMLInputElement;
  let pending = $state<ThemeArchive | null>(null);
  let replace = $state(false);
  let restoreDraft = $state(false);
  let busy = $state(false);
  const conflicts = $derived.by(() => {
    const existing = new Set(saved.map((t) => themeKey(t.name)));
    return pending?.themes.filter((t) => existing.has(themeKey(t.name))) ?? [];
  });
  function backup() {
    if (!store) return;
    try {
      const { themes, skipped } = store.list();
      if (
        skipped &&
        !confirm('Skip ' + skipped + ' unreadable entries and export the remaining themes?')
      )
        return;
      const json = serializeThemeArchive(themes, theme);
      const link = document.createElement('a');
      link.download = 'commonui.library.json';
      link.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      status = 'Exported ' + themes.length + ' saved themes and draft. Skipped: ' + skipped;
    } catch (error) {
      status = 'Library export failed. ' + String(error);
    }
  }
  async function preview() {
    const file = picker.files?.[0];
    picker.value = '';
    if (!file) return;
    busy = true;
    status = '';
    pending = null;
    replace = false;
    restoreDraft = false;
    try {
      if (file.size > maxArchiveBytes) throw Error('Library exceeds 16 MiB');
      const archive = parseThemeArchive(
        new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()),
      );
      if (archive.themes.some((t) => presets.some((p) => themeKey(p.name) === themeKey(t.name))))
        throw Error('Preset names are reserved');
      refresh();
      pending = archive;
    } catch (error) {
      status = 'Library import failed. ' + String(error);
    } finally {
      busy = false;
    }
  }
  function merge() {
    if (!store || !pending) return;
    if (
      (replace || restoreDraft) &&
      !confirm('Replace the selected local data with the imported copies?')
    )
      return;
    try {
      const result = store.importArchive(pending, { replace, restoreDraft });
      if (restoreDraft && pending.draft) apply(parseTheme(serializeTheme(pending.draft)), true);
      status = 'Imported: ' + result.imported + ' · Skipped: ' + result.skipped;
      pending = null;
    } catch (error) {
      status = 'Library import failed. ' + String(error);
    }
    refresh();
  }
  function refresh() {
    if (!store) return;
    try {
      const { themes, skipped } = store.list();
      saved = themes;
      warning = skipped ? 'Unreadable library entries skipped: ' + skipped : '';
    } catch {
      warning = 'Cannot read local library.';
    }
  }
  refresh();
  function save() {
    if (!store) return;
    status = '';
    if (presets.some((t) => themeKey(t.name) === themeKey(theme.name))) {
      status = 'Choose a new theme name to save a copy of a preset.';
      return;
    }
    try {
      if (!store.save(theme)) {
        if (!confirm('Replace saved theme “' + theme.name + '”?')) return;
        store.save(theme, true);
      }
      status = 'Saved ' + theme.name;
      refresh();
    } catch {
      status = 'Save failed. Check the name and available storage.';
    }
  }
  function remove(name: string) {
    if (!store || !confirm('Delete “' + name + '” from the library? The current draft stays.'))
      return;
    try {
      store.remove(name);
      status = 'Deleted ' + name;
      refresh();
    } catch {
      status = 'Delete failed.';
    }
  }
</script>

<svelte:window onstorage={refresh} />
<section aria-label="Theme library">
  <header>
    <h2>Theme library</h2>
    <div class="actions">
      <input
        hidden
        type="file"
        aria-label="Library JSON"
        accept=".json,application/json"
        bind:this={picker}
        onchange={preview}
      />
      <Button variant="secondary" disabled={!store || busy} onclick={() => picker.click()}
        >Import library</Button
      >
      <Button variant="secondary" disabled={!store} onclick={backup}>Export library</Button>
      <Button disabled={!store} onclick={save}>Save to library</Button>
    </div>
  </header>
  <p>Apply replaces the draft. Save a named copy first to keep it.</p>
  {#if pending}
    <div class="preview">
      <strong
        >Library preview · {pending.themes.length} themes · {conflicts.length} matching names</strong
      >
      <p>{pending.themes.map((t) => t.name).join(' · ')}</p>
      {#if conflicts.length}
        <label><input type="checkbox" bind:checked={replace} /> Replace matching themes</label>
        <p>{conflicts.map((t) => t.name).join(' · ')}</p>
      {/if}
      {#if pending.draft}<label
          ><input type="checkbox" bind:checked={restoreDraft} /> Restore draft · {pending.draft
            .name}</label
        >{/if}
      <div class="actions">
        <Button
          onclick={merge}
          disabled={!restoreDraft && !replace && pending.themes.length === conflicts.length}
          >Merge library</Button
        >
        <Button
          variant="secondary"
          onclick={() => {
            pending = null;
            status = '';
          }}>Cancel import</Button
        >
      </div>
    </div>
  {/if}
  <div class="grid">
    {#each [...presets, ...saved] as item, i}
      <div class="card">
        <button
          class="apply"
          aria-label={'Apply ' + item.name}
          aria-describedby={libraryId + '-' + i}
          onclick={() => {
            status = '';
            apply(parseTheme(serializeTheme(item)));
          }}
        >
          <span class="samples" aria-hidden="true">
            {#each [item.light, item.dark] as palette}
              <span style:background={palette.surface} style:color={palette.text}
                ><i style:background={palette.accent}></i><i
                  style:background={palette.followAccent ? palette.accent : palette.selected}
                ></i></span
              >
            {/each}
          </span>
          <strong>{item.name}</strong>
        </button>
        <Button variant="secondary" aria-label={'Colors only · '+item.name} onclick={()=>{
          const {light,dark}=parseTheme(serializeTheme(item));
          status='';
          apply({...theme,light,dark});
        }}>Colors only</Button>
        <small id={libraryId + '-' + i}
          >{i < 2 ? 'Preset' : 'Saved'} · {item.mode} · {item.density}</small
        >
        {#if i >= 2}<button
            class="remove"
            aria-label={'Delete ' + item.name}
            onclick={() => remove(item.name)}>Delete</button
          >{/if}
      </div>
    {/each}
  </div>
  {#if status}<p role="status">{status}</p>{/if}
  {#if warning}<p role="alert">{warning}</p>{/if}
</section>

<style>
  section {
    display: grid;
    gap: 0.7rem;
    margin-bottom: 1rem;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .preview {
    display: grid;
    gap: 0.6rem;
    background: var(--cui-surface);
    padding: 1rem;
    border: 1px solid var(--cui-border);
    border-radius: var(--cui-radius);
    overflow-wrap: anywhere;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  h2,
  p {
    margin: 0;
    overflow-wrap: anywhere;
  }
  h2 {
    font-size: 1.16em;
  }
  p,
  small {
    font-size: 0.86em;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr));
    gap: 0.75rem;
  }
  .card {
    display: flex;
    flex-direction: column;
    border: 1px solid var(--cui-border);
    border-radius: var(--cui-radius);
    background: var(--cui-surface);
  }
  button {
    background: transparent;
    color: inherit;
    cursor: pointer;
    font: inherit;
    border: none;
    border-radius: inherit;
    overflow-wrap: anywhere;
  }
  button:hover,
  button:focus-visible {
    outline: 2px solid var(--cui-focus);
  }
  .apply {
    text-align: left;
    padding: 0.6rem;
    display: grid;
    gap: 0.25rem;
  }
  .remove {
    font-size: 0.85em;
    text-decoration: underline;
    padding: 0.5rem;
    align-self: start;
  }
  .samples {
    display: flex;
    border-radius: calc(var(--cui-radius) * 0.65);
    overflow: hidden;
    border: 1px solid var(--cui-border);
    margin-bottom: 0.25rem;
  }
  .samples span::before {
    content: 'Aa';
  }
  .card small {
    padding: 0 0.6rem 0.6rem;
    overflow-wrap: anywhere;
  }
  .samples span {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    flex: 1;
    padding: 0.7rem 0.45rem;
    font: 600 15px system-ui;
  }
  i {
    height: 0.85rem;
    width: 0.85rem;
    border-radius: 50%;
  }
  i:first-child {
    margin-left: auto;
  }
</style>
