<script lang="ts">
  import {
    Button,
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
    apply: (t: Theme) => void;
  } = $props();
  const presets = [createTheme(), parseTheme(JSON.stringify(lagoon))];
  let saved = $state<Theme[]>([]);
  let warning = $state('');
  let status = $state('');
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
    if (presets.some((t) => t.name.toLowerCase() === theme.name.trim().toLowerCase())) {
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
    <Button disabled={!store} onclick={save}>Save to library</Button>
  </header>
  <p>Apply replaces the draft. Save a named copy first to keep it.</p>
  <div class="grid">
    {#each [...presets, ...saved] as item, i}
      <div class="card">
        <button
          class="apply"
          aria-label={'Apply ' + item.name}
          onclick={() => {
            status = '';
            apply(parseTheme(serializeTheme(item)));
          }}
        >
          <span class="samples" aria-hidden="true">
            {#each [item.light, item.dark] as palette}
              <span style:background={palette.surface} style:color={palette.text}
                >Aa<i style:background={palette.accent}></i><i
                  style:background={palette.followAccent ? palette.accent : palette.selected}
                ></i></span
              >
            {/each}
          </span>
          <strong>{item.name}</strong><small
            >{i < 2 ? 'Preset' : 'Saved'} · {item.mode} · {item.density}</small
          >
        </button>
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
