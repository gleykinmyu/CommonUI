# CommonUI

Small Svelte 5 components with TypeScript props, scoped styles and CSS custom properties.
The library exports Svelte source and has no runtime dependencies beyond Svelte.

## Try the playground

Run `npm ci` and `npm run demo`, then open `dist/demo/index.html` directly.
The single file contains all seven examples. It needs no server or network.
Use `npx vite` for interactive development. The examples use synthetic data.
The player simulates a clock and the connection example simulates responses.

## Use from GitHub

In a Svelte 5 project with the Svelte Vite plugin, install from GitHub.
For reproducible builds, replace `main` with a reviewed commit SHA.

```sh
npm install github:gleykinmyu/CommonUI#main
```

```svelte
<script lang="ts">
  import { Button, SegmentedControl, StatusBadge } from '@gleykinmyu/common-ui';

  let view = $state('list');
  const options = [
    { value: 'list', label: 'List' },
    { value: 'grid', label: 'Grid' }
  ];
</script>

<SegmentedControl label="View" {options} bind:value={view} />
<Button onclick={() => view = 'list'}>Reset</Button>
<StatusBadge label="Ready" tone="success" />
```

| Component | Contract |
| --- | --- |
| Button | Native button attributes and children. Defaults to `type="button"`. Variants are `primary`, `secondary` and `danger`. Set `busy` while waiting to disable interaction and show progress. |
| SegmentedControl | A labelled radio group. Supply unique string values, labels and optional per-option `disabled`. Bind `value` to a selected option. The optional `onchange` callback receives the new string. Set a unique `name` for form submission. |
| StatusBadge | Supply a visible `label` and a tone of `neutral`, `success`, `warning` or `error`. Use `announce` for polite live updates. |
| Field | Label with optional `hint` or `error`. The child snippet receives the control ID and optional description ID. Attach these to `id` and `aria-describedby`. |
| SelectField | Native select with a visible label, string `value`, `options`, optional `onchange`, `hint`, `error`, `required`, `disabled` and `name`. |
| NumberField | Numeric draft with optional `min`, `max` and `step`. Bind `value` as `number \| undefined`. On native change, `oncommit` receives only finite, valid numbers with no external error. |
| RangeField | Bind a numeric draft within the configured range. `onpreview` follows native input and `oncommit` follows native change. `format` supplies both display and accessible text. |
| Switch | Labelled native checkbox with `bind:checked`, optional `name`, `disabled` and `onchange(boolean)`. |
| ColorSwatches | Radio group with `label`, `bind:value` and `options` containing a string value, label and CSS color. A disabled option is skipped. The selected label remains visible. |
| LevelMeter | Read-only numeric reading with `label`, `min`, `max` and optional `format`. Values are clipped to the scale. Null, non-finite readings and invalid scales show `unavailable` instead of a meter. |
| Tabs | Supply a group `label`, `items` and `bind:value`. The child snippet receives the active string key. Only the active content mounts. Store drafts outside the snippet. Arrow keys, Home and End skip disabled items. |
| Dialog | Native modal with `title`, `bind:open`, children and optional `actions` snippet. Include a visible close action. Escape calls `oncancel`. |
| ConfirmDialog | Use `bind:open`, `title`, `message`, `confirmLabel`, `cancelLabel` and `onconfirm`. Cancel receives focus first. Cancel and Escape call the optional `oncancel`. Use `danger` for destructive actions. |
| Notice | Inline message with the same tones as StatusBadge. Pass both `ondismiss` and `dismissLabel` for a close button. The parent controls visibility. |

### Preview and commit

Keep the editing value separate from the last saved value. A pointer drag can generate many input events before one change. Keyboard steps can each emit a change.

```svelte
<script lang="ts">
  import { RangeField, LevelMeter } from '@gleykinmyu/common-ui';

  let draft = $state(40);
  let saved = $state(40);
  const percent = (value: number) => value + '%';
</script>

<RangeField label="Level" bind:value={draft} format={percent}
  oncommit={(value) => saved = value} />
<LevelMeter label="Saved" value={saved} format={percent} />
```

For tabs and selectors use unique string keys and an enabled initial selection.
Tabs display the first enabled item if the current key is unavailable. This fallback
does not change the parent value or emit an event.

## File browser

Provide a stable listing function. It receives a folder ID (`null` at the root)
and an AbortSignal. Return an array of entries, synchronously or asynchronously.
Each entry needs a stable string ID, a name and a kind of `file` or `folder`.
Optional metadata includes size in bytes, a modification time in epoch milliseconds
and MIME type. Use unique IDs even when names repeat.

```svelte
<script lang="ts">
  import { FileBrowser, localFiles } from '@gleykinmyu/common-ui';

  let source = $state.raw(localFiles([]));
  let opened = $state('');
</script>

<input type="file" multiple onchange={event => {
  source = localFiles(event.currentTarget.files ?? []);
  opened = '';
}} />

<FileBrowser list={source.list} multiple pageSize={40}
  onopen={entry => opened = source.getFile(entry.id)?.name ?? ''} />
<p>{opened}</p>
```

- Use `webkitdirectory` on the input for folder selection in supporting browsers.
  The adapter indexes relative paths and keeps references to the chosen files.
  Empty folders cannot be reconstructed from a FileList. Select again to see disk changes.
- `list` can also wrap a host's storage API. Switching readers resets navigation.
  Replaced reads are aborted and late results ignored. Failed reads offer retry.
  The reader supplies one complete directory. Search, natural sorting, filtering
  and paging happen locally. Only the current page renders.
- Use `bind:view` for list/grid, `root` for the root caption and `labels` for translations.
  Back/forward history retains up to 100 locations. Files trigger `onopen`.
  In multiple mode checkboxes control `onselect`. Selection survives filtering and paging,
  including hidden entries. Navigation and refresh clear it.
- The optional `actions(selected, folderId, refresh)` snippet lets the host implement
  custom commands. Check permissions in the storage service. Call refresh after success.
  See [the example](demo/Files.svelte) for in-memory create, rename and confirmed delete.
  These actions are unavailable for local files. The demo can preview text (first 16 KiB)
  and selected raster image formats without uploading content.

## Composed controls

| Export | Contract |
| --- | --- |
| MediaTransport | Controlled play state, position and duration in seconds, volume 0–100. Provide `onplay`, `onseek`, `onvolume` and optional previous/next actions. The host owns playback. |
| ReorderList | Supply immutable `items`, `keyOf`, a child snippet and `onchange`. Drag a row or use its move buttons to receive a reordered copy. |
| DataTable | Supply `rows`, unique `keyOf`, and columns with `id`, `label`, `read(row)`. Search, sort and paginate client-side. Optional `cell(row, columnId)` customizes rendering. |
| ConnectionPanel | Render offline, connecting, online or error from the host. Pass diagnostic `details`, `onconnect` and `ondisconnect`. |
| RequestButton | Pass `request(signal)` returning a promise that resolves on confirmation. One pending request at a time. Timeout defaults to 10000 ms. Disabling or removing the button aborts a pending request. The host must respect cancellation. A timeout does not undo remote work. |
| ItemTree | Nested labelled items with unique IDs, `bind:value` for selection and `bind:expanded` for expanded IDs. |
| PropertyInspector | Supply a title and keyed text, number, boolean or select properties. Handle `onchange(key,value)` to commit edits. Key the inspector by object ID when switching objects. |
| createHistory | Bounded undo/redo for immutable snapshots. Use `value`, `commit`, `undo`, `redo`, `canUndo`, `canRedo`, `reset`. New edits discard redo. Default capacity is 50 edits. |
| ThemeProvider | Wrap any subtree. Choose light, dark or auto mode, compact, regular or touch density, and optional `radius`, `accent`, `onAccent`. Uses CSS light-dark() and color-scheme. |

See [the playground source](demo/App.svelte) for examples of all five groups.
Use separate theme scopes when different parts of a page need different colors.
The density variables `--cui-space` and `--cui-height` affect supporting controls.

## Theme

Set variables on a parent element. Check text and focus contrast when replacing colors.

```css
.example {
  --cui-accent: #176454;
  --cui-on-accent: white;
  --cui-focus: #137a88;
  --cui-radius: 0.75rem;
}
```

Additional variables include `--cui-text`, `--cui-surface`, `--cui-muted`,
`--cui-border`, `--cui-success`, `--cui-warning` and `--cui-danger`.

## Development

Use Node.js 22.12+ and npm. Run `npm ci`, `npm run check` and `npm test`.
Tests build the sample form and run it in a locally installed Edge browser.
Set `BROWSER_CHANNEL=chrome` or `BROWSER_PATH` for a different Chromium executable.
Run `npx vite` and open `/tests/index.html` to try the form.

Keep contributions limited to reusable components, generic examples, documentation
and tests. Use fictional data. Keep application screenshots, deployment details
and integration code outside this repository. The package is distributed via GitHub.
