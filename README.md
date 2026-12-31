# CommonUI

Small Svelte 5 components with TypeScript props, scoped styles and CSS custom properties.
The library exports Svelte source and has no runtime dependencies beyond Svelte.

See the [maintainer handoff](https://github.com/gleykinmyu/CommonUI/blob/main/HANDOFF.md) for the verified baseline, open checks and next integration steps.

## Try the playground

Run `npm ci` and `npm run demo`, then open `dist/demo/index.html` directly.
The single file contains all playground examples. It needs no server or network.
Use `npx vite` for interactive development. The examples use synthetic data.
The player starts with a simulated playlist. Choose Open audio files for real local playback.
The connection example simulates responses. See the [design guide](DESIGN.md) for theme roles.

## Routing and monitoring

Open **Studio** or append `#studio` to the playground URL. Built-in tracks use simulation.
For live routing, open local files in Media, start playback and choose Open Studio.
The player feeds four virtual buses. Monitor selects one bus for the browser audio output.
Rec is a bus label only. No recording, microphone input or OS mixer changes are involved.

- The channel check preset feeds Air from stereo, Cue from the left channel, Rec
  from the right and Room from the mono sum. Mix mode averages the selected signals.
  Mute buses affects playback even when Studio is hidden. The player reports the
  monitored bus, mute or missing route. Switching away keeps the graph and routes.
- The meters sample RMS and peak from both channels after routing, before monitor
  selection. They update at 20 Hz while Studio is open. The floor is −60 dBFS.
  These are sampled readings, not true-peak or loudness measurements.
- Under Quick launch choose Track pads → Assign tracks. Each of six buttons starts
  its assigned playlist entry from the beginning, replacing the current playback.
  Bindings follow row IDs and last for the page session. The same shortcuts 1–6
  apply to the selected bank. A removed row disables its pad until restored or reassigned.

To integrate the Web Audio mixer, pass the result of `createPlayerMixer(outputIds, config)`
as the stable `output` prop of AudioPlayer. Config includes `routes`, `monitor` and
`muted`. Use input IDs stereo, left, right or mono. Call `configure(config)` for updates,
`read()` to sample buses and `destroy()` on teardown. The graph starts on playback.
Keep the default AudioPlayer output for plain HTML audio without routing.
Use `ontracks(items, current, error)` and the component method `playTrack(id)` for
external controls. Set `showMini={false}` on screens that already provide transport controls.

- **RoutingMatrix** takes named input and output ports and confirmed `Route[]`.
  The default exclusive mode replaces the connection for one output. Mix mode
  toggles a single crosspoint. Clicking an active route disconnects it. Arrow keys
  navigate cells, Home and End reach row boundaries, and Enter or Space toggles.
  `onchange(next, point)` proposes a change. Apply it after acknowledgement.
  Supply pending crosspoints, disabled ports, or a blocked predicate. Route locks
  with dependencies across outputs must also be enforced by the host.
- **PeakMeter** takes a numeric value and optional peak in the same units. Defaults
  are −60 to 0 dBFS, warning at −12, danger at −3, and peak hold for 1400 ms.
  A peak at or above maximum latches CLIP. Change the numeric reset prop to clear
  the latch and held marker. A currently clipping input immediately trips again.
  Null, non-finite readings, or invalid scales clear the meter. Provide precomputed
  levels from your source. The component performs no audio capture or DSP.
- **QuickLaunch** accepts `LaunchPad[]` and an `onlaunch(id)` callback.
  Omit active for a one-shot action, use a boolean for a toggle, and provide
  pending or disabled to block activation. Single-key shortcuts are opt-in.
  Assign unique keys and enable shortcuts for only the active view.
  In simulation the demo uses keys 1–3 for presets, 4 for mute, 5 for a test pulse, 6 for reset.
  Disable them with Keys 1–6. Use Studio response to try rejection and timeout.

```svelte
<script lang="ts">
  import { RoutingMatrix, PeakMeter, QuickLaunch, type Route } from '@gleykinmyu/common-ui';
  let routes = $state<Route[]>([]);
</script>
<RoutingMatrix inputs={[{id:'mic',label:'Mic'}]} outputs={[{id:'bus',label:'Main'}]}
  {routes} onchange={next => routes = next} />
<PeakMeter label="Main" value={routes.length ? -16 : null} />
<QuickLaunch pads={[{id:'clear',label:'Disconnect',disabled:!routes.length}]}
  onlaunch={() => routes = []} />
```

## Player and playlist

Use `AudioPlayer` once above routing. Bind `playing` to observe state. Call `toggle()` or
`step(1)` / `step(-1)` for external commands. Keep the component mounted and set
`active={false}` to switch to the compact bar. The audio element stays alive.

```svelte
<script lang="ts">
  import { AudioPlayer } from '@gleykinmyu/common-ui';
  let expanded = $state(true);
</script>
<AudioPlayer active={expanded} onopen={() => expanded = true} />
<button onclick={() => expanded = !expanded}>Toggle player view</button>
```

For a custom backend use `PlayerDeck` and `Playlist` independently. The deck accepts
controlled playback flags, elapsed and total seconds, volume from 0 to 100, optional
normalized waveform peaks and callbacks. Override `--cui-player-surface` and
`--cui-player-signal` together with a contrast check. Each playlist row needs a unique
stable ID even when two rows point to the same file. Initial tracks without a File
are simulated and need positive durations. Only the simulation uses synthetic peaks.

- Click a track name to start it. Check rows for batch operations. Play next takes
  precedence over automatic repeat. Stop after takes precedence over both and clears
  when playback stops. Manual Next skips even in repeat-one mode.
- Set cue marks the current second for the row. Cue returns there. Cue points and
  playback modes are session state, outside the interchange format.
- Reorder by dragging or with arrows. Search preserves selection and locks reordering.
  Undo restores one list edit. Removing a playing row lets it finish.
- Open audio files replaces the demo list. Add audio appends more local files.
  A plus after total time indicates unknown durations. The browser probes metadata
  sequentially. A waveform is attempted only for the current file up to 12 MiB
  and six minutes. Other files retain the time ruler.
- Save M3U8 exports UTF-8 relative filenames and durations. The list contains no
  audio. After reloading, select the matching files before importing a list.
  The reader never fetches URLs. Missing names abort import. Use unique filenames.
  The session retains selected File references for reopening playlists until teardown.
  Limits are 1 MiB and 5000 rows for playlist interchange.

## Reusable workflows

- **CommandPalette** accepts an array of `Command` objects with a stable id, title, optional keywords and disabled flag, and a run callback. Mount once above page routing. Ctrl+K and Cmd+K toggle it. Use arrows and Enter to run a command. Escape cancels. Set `shortcut={false}` for an application-owned shortcut.
- **Workspace** takes start, end and children snippets. Bind a `WorkspaceLayout` to persist side order, visibility and preferred widths. Narrow containers stack the panels. In Editor open Layout to resize or swap them.
- **PropertyInspector** accepts a context key. Supply the selected object ID so draft fields reset on selection changes. Store editor snapshots outside the inspector. Click a layer or select it directly on the canvas.
- **FileBrowser** supports `showHistory` and optional `bind:favorites` with a separate array of folder paths per data source. Keep stable IDs and call the component method `updateLocations(entry => ...)` on a rename or removal. Return the updated entry or null for a deleted folder, then refresh. History is limited to 100 paths. Demo favorites live in memory.
- **FilePreview** takes an entry and an optional Blob. Text previews are plain text capped at 16 KiB by default. PNG, JPEG, GIF and WebP images use temporary object URLs. Pass a downloadLabel to offer the original. Other types show metadata.
- **UndoNotice** takes a message and onundo / ondismiss callbacks. The host owns the reversible change. The Files example keeps one deletion with descendants and uploaded blobs until the next mutation, source change, dismissal or reload.
- **PlaybackBar** takes a title, position and duration in seconds, playing state and onplay / onopen / optional onnext callbacks. Share an audio owner with MediaTransport above the page switch. The demo revokes object URLs on track changes and teardown.

```svelte
<script lang="ts">
  import { Workspace, bindSetting, validateWorkspace, type WorkspaceLayout,
    type SettingsAdapter } from '@gleykinmyu/common-ui';
  let { adapter }: { adapter: SettingsAdapter | null } = $props();
  const layout = bindSetting<WorkspaceLayout>(adapter, 'workspace', {
    start: true, end: true, swapped: false, startWidth: 200, endWidth: 260
  }, { validate: validateWorkspace });
</script>

<Workspace bind:layout={layout.value} startLabel="Layers" endLabel="Inspector">
  {#snippet start()}Layer list{/snippet}
  {#snippet end()}Properties for the current layer{/snippet}
  Canvas
</Workspace>
```

## Installation

See the [public API](API.md) and [release notes](CHANGELOG.md). For a local
candidate, run `npm pack --ignore-scripts` at the source root and install the
resulting file from the consuming Svelte 5 application.

```sh
npm install ./gleykinmyu-common-ui-0.9.3.tgz
```

### Use from GitHub

In a Svelte 5 project with the Svelte Vite plugin, install from GitHub.
Replace `COMMIT_SHA` below with an existing reviewed commit. A local candidate is available from its tarball before the commit is published.

```sh
npm install github:gleykinmyu/CommonUI#COMMIT_SHA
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

For a button that opens a modal, set `aria-haspopup="dialog"`. The button
takes focus before opening so browsers can return focus when the modal closes.
Give each dialog a visible title and use an explicit cancel action for destructive
operations.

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
  let opened = $state<string[]>([]);
</script>

<input type="file" multiple onchange={event => {
  source = localFiles(event.currentTarget.files ?? []);
  opened = [];
}} />

<FileBrowser mode="pick" list={source.list} multiple pageSize={40}
  onconfirm={entries => opened = entries.map(e => e.name)} />
<p>{opened.join(', ')}</p>
```

- Use `webkitdirectory` on the input for folder selection in supporting browsers.
  The adapter indexes relative paths and keeps references to the chosen files.
  Empty folders cannot be reconstructed from a FileList. Select again to see disk changes.
- `list` can also wrap a host's storage API. Switching readers resets navigation.
  Replaced reads are aborted and late results ignored. Failed reads offer retry.
  The reader supplies one complete directory. Search, natural sorting, filtering
  and paging happen locally. Only the current page renders.
Use `formatBytes(size)` for a compact display in B, KiB, MiB, GiB or TiB.
Missing, negative and non-finite sizes display as an em dash.
`FileBrowser.onselect` receives an array of entries, including an empty
array when selection clears. `ItemTree.onselect` receives one tree item.

### Two modes, one directory reader

| Mode | File click | Selection | Available commands |
| --- | --- | --- | --- |
| `manage` | Calls `onopen(entry)` | No checkboxes | Host toolbar and row actions |
| `pick` | Toggles a draft | One file or several with `multiple` | Open and optional Cancel |

Folders navigate in either mode. The picker never renders management snippets
or calls `onopen`. Use `onconfirm(files)` to receive the actual choice, even for
one file. The optional `onselect` reports draft changes only. Cancel clears
the draft and calls `oncancel`. When wrapping the picker in a modal, unmount
it on close to discard partial choices on Escape. `Dialog` accepts a CSS `width`.

Migration from 0.3: set `mode` explicitly. Without it, `multiple` implies
`pick` and requires an `onconfirm` handler to enable Open. Otherwise the default
is `manage`. Move per-entry commands to `itemActions`. The host implements
storage, permissions and confirmation for destructive actions.

```svelte
<FileBrowser mode="manage" {list} onopen={preview}>
  {#snippet actions(items, folder, refresh)}
    <Button onclick={() => upload(folder, refresh)}>Upload</Button>
  {/snippet}
  {#snippet itemActions(entry, folder, refresh)}
    {#if entry.kind === 'file'}
      <Button onclick={() => download(entry)}>Download</Button>
    {/if}
  {/snippet}
</FileBrowser>
```

- Use `bind:view` for list/grid, `root` for the root caption and `labels` for translations.
  Back/forward history retains up to 100 locations. Select page applies only to visible files.
  Selection survives filtering and paging,
  including hidden entries. Navigation and refresh clear it.
- The optional `actions(selected, folderId, refresh)` snippet lets the host implement
  custom commands. Check permissions in the storage service. Call refresh after success.
  See [the example](demo/Files.svelte) for in-memory upload, download, create, rename
  and confirmed delete. Only uploaded files have downloadable bytes in the sample
  drive. The local reader is read-only. The demo can preview text (first 16 KiB)
  and selected raster image formats without uploading content.

## Composed controls

| Export | Contract |
| --- | --- |
| MediaTransport | Controlled play state, position and duration in seconds, volume 0–100. Provide `onplay`, `onseek`, `onvolume` and optional previous/next actions. The host owns playback. |
| ReorderList | Supply immutable `items`, `keyOf`, a child snippet and `onchange`. Drag a row or use its move buttons to receive a reordered copy. |
| DataTable | Supply `rows`, unique `keyOf`, and columns with `id`, `label`, `read(row)`. Search, sort and paginate client-side. Optional `cell(row, columnId)` customizes rendering. |
| ConnectionPanel | Render offline, connecting, online or error from the host. Pass diagnostic `details`, `onconnect` and `ondisconnect`. |
| RequestButton | Pass `request(signal)` returning a promise that resolves on confirmation. One pending request at a time. Timeout defaults to 10000 ms. Disabling or removing the button aborts a pending request. Disabling it or changing `contextKey` clears feedback from the previous session. The host must respect cancellation. A timeout does not undo remote work. |
| ItemTree | Nested labelled items with unique IDs, `bind:value` for selection and `bind:expanded` for expanded IDs. |
| PropertyInspector | Supply a title and keyed text, number, boolean or select properties. Handle `onchange(key,value)` to commit edits. Key the inspector by object ID when switching objects. |
| createHistory | Bounded undo/redo for immutable snapshots. Use `value`, `commit`, `undo`, `redo`, `canUndo`, `canRedo`, `reset`. New edits discard redo. Default capacity is 50 edits. |
| ThemeProvider | Wrap any subtree. Choose light, dark or auto mode, compact, regular or touch density, and optional `radius`, `accent`, `onAccent`. Uses CSS light-dark() and color-scheme. |

See [the playground source](demo/App.svelte) for examples of all five groups.
Use separate theme scopes when different parts of a page need different colors.
The density variables `--cui-space` and `--cui-height` affect supporting controls.

## Persistent settings

Use one adapter instance per storage location. The standalone settings entry
points work without Svelte and expose TypeScript declarations.

```ts
import { createBrowserAdapter, createSettings } from '@gleykinmyu/common-ui/settings';

const adapter = createBrowserAdapter(localStorage, 'example.v1');
const settings = createSettings(adapter);
await settings.set('layout', { sidebar: 280, collapsed: false });
const layout = await settings.get('layout');
await settings.transaction(view => {
  view.set('table.columns', ['title', 'date']);
  view.remove('table.oldColumns');
});
const keys = await settings.keys('table.');
```

Values are JSON. Missing keys return `undefined` and stored `null` stays null.
Use synchronous transaction callbacks. Throw to discard staged writes.
Browser writes retain the existing prefix and per-key format. Use distinct,
non-overlapping prefixes for different apps. Browser rollback is best effort,
and concurrent tabs can still race.

### Files and servers

```ts
// Node.js only, in a backend or desktop main process
import { createFileAdapter } from '@gleykinmyu/common-ui/settings/file';
const file = createFileAdapter('./preferences.json');
```

Use a dedicated path in an existing writable directory. File writes create
an exclusive sibling lock, check the previous contents, flush a temporary file
and rename it over the target. A second writer may encounter a conflict or
`EEXIST`. After a crash, verify that no writer is active before removing a stale
`.lock`. Keep Node imports out of browser bundles.

```ts
import { createHttpAdapter } from '@gleykinmyu/common-ui/settings';
const remote = createHttpAdapter('/api/preferences');
```

The HTTP adapter expects one resource per user and application. GET returns
200 with a strong ETag or 404 for an absent document. PUT must enforce
`If-Match` for updates and `If-None-Match: *` for creation. Return 2xx on
success or 409/412 on conflict. Reload and reconcile conflicting edits in
the application. For cross-origin requests expose ETag and allow the conditional
headers. Pass a fetch-compatible function as the second argument for custom
request options. The host application supplies the endpoint and access control.

Files and HTTP share the `commonui.settings` v1 document. Its `values` object
maps keys to serialized JSON strings. Reads fetch the entire document. Batch
related edits in a transaction and debounce frequent input in the application.
The adapter queues operations, including reads, across clients sharing that
instance. A failed operation leaves the queue available for subsequent calls.

### Bind a Svelte 5 setting

Create the binding during component initialization. The demo uses the same
binding for the live theme draft with `prepareThemeStorage` and `validateTheme`.

```svelte
<script lang="ts">
  import { bindSetting, createBrowserAdapter } from '@gleykinmyu/common-ui';

  const adapter = typeof window === 'undefined'
    ? null
    : createBrowserAdapter(window.localStorage, 'example.v1');
  const layout = bindSetting(adapter, 'layout', { sidebar: 280 }, {
    delay: 350,
    validate(value) {
      if (!value || typeof value !== 'object' || !('sidebar' in value)
          || typeof value.sidebar !== 'number' || !Number.isFinite(value.sidebar))
        throw Error('Invalid sidebar width');
    }
  });
</script>

<label>Width <input type="range" min="160" max="480" bind:value={layout.value.sidebar} /></label>
<button onclick={() => layout.flush()}>Save now</button>
<span role="status">{layout.status}</span>
```

Primitive defaults infer mutable number, string or boolean values.
For example, `bindSetting(adapter, 'volume', 50)` accepts 72. Use an explicit
type such as `bindSetting<'auto' | 'manual'>(adapter, 'mode', 'auto')` to
restrict assignments. Validate stored data independently of TypeScript.

Read and edit `value` directly, including nested properties. Edits restart a
350 ms timer by default. An invalid edit leaves the last valid snapshot queued.
The default value is not written on startup. Pass null for in-memory editing
when storage is unavailable. Catch access errors when obtaining localStorage
in restricted browsers.

Await `ready` for asynchronous loading. An edit made while loading takes
precedence over the incoming value. Watch `status` and `error` for failures.
A failed initial transaction blocks writes. A malformed value can be replaced
by a valid edit. If the stored value changes before a delayed write, the
binding reports `conflict`. Keep a copy of local edits before reloading.
Use `await layout.flush()` to retry a failed save or persist pending edits.
A false result indicates the current edit is not saved. Components attempt
a flush when hidden, on pagehide and on teardown. Await the flush before
closing a desktop application because asynchronous writes may be interrupted.

### Ordered migrations

```ts
import { migrateSettings } from '@gleykinmyu/common-ui/settings';

await settings.transaction(view => migrateSettings(view, 'layoutSchema', [
  v => {
    const width = v.get('sidebarWidth');
    if (typeof width === 'number' && v.get('layout') === undefined) {
      v.set('layout', { sidebar: width });
      v.remove('sidebarWidth');
    }
  }
]));
```

Start at zero for absent version metadata. Append one synchronous step per
version. Steps and the version key commit together. A thrown error discards
the transaction. Unsupported newer versions fail before any changes.
Use the same call inside a binding's synchronous `prepare(view)` callback
to check the version before reads and writes.

### Themes on any adapter

```ts
import { createThemeLibrary, createTheme } from '@gleykinmyu/common-ui';

const themes = createThemeLibrary(adapter);
await themes.save({ ...createTheme(), name: 'Morning' });
const { themes: saved } = await themes.list();
```

Pass the same adapter to `createSettings` and `createThemeLibrary`. Reserve
`draft`, `theme.*` and `themeSchema` for the library. Reads and exports of
legacy themes work without writing metadata. The first successful write
transaction records schema 1. The binding passes `'read'` or `'write'` as the
second argument to `prepare`. Both phases reject unknown future versions.
The upgrade preserves canonical keys and moves valid noncanonical
names only when their destination is free. Unreadable and conflicting records
are left untouched. Named saves and archive merges remain immediate. The asynchronous library also supports
`readDraft`, `writeDraft`, `remove` and `importArchive`. One archive merge uses
a single transaction. Existing synchronous `createThemeStorage(storage, namespace)`
calls keep working and use the browser adapter internally.

## Portable themes

Open **Theme** in the playground. Try **Import JSON** with
[Lagoon](demo/lagoon.theme.json), or edit [Indigo](src/lib/indigo.theme.json).
Quick colors update both palettes. Day colors and Night colors edit them separately.
The playground autosaves the last valid draft in local browser storage.
**Reset theme** restores Indigo and keeps named snapshots. Use **Export JSON**
to move a theme to another device, browser or local HTML file. Storage for
local files can vary by browser and file path.
Files are processed locally. Invalid imports leave the current theme intact.

```svelte
<script lang="ts">
  import { ThemeProvider, Button, createTheme, parseTheme, serializeTheme }
    from '@gleykinmyu/common-ui';

  let theme = $state(createTheme());
  function load(source: string) {
    theme = parseTheme(source);
  }
  function save() {
    return serializeTheme(theme);
  }
</script>

<ThemeProvider {theme}>
  <Button>Continue</Button>
</ThemeProvider>
```

Handle thrown errors at the application boundary. For parsed data, call
`validateTheme(value)` to assert the exported `Theme` type before use.
`createTheme()` returns a fresh editable copy. Explicit provider props override
the corresponding theme settings within that subtree.

The [v1 JSON Schema](src/lib/theme-v1.schema.json) defines required fields and ranges.
Use UTF-8 up to 32 KiB, `format: "commonui.theme"` and `version: 1`.
Extra fields and unsupported versions are rejected.

- `mode` selects light, dark or auto (system preference). Both palettes contain
  six-digit HEX colors. Set `followAccent` to use the accent pair for selection.
- `states` controls hover and press overlays and disabled and busy opacity.
  Focus and selection colors belong to each palette.
- `typography` selects a local system, sans, serif or mono stack, base size,
  weight and unitless line height. No fonts are downloaded.
- `layout` gives height, spacing and radius in pixels. Compact, regular and
  touch densities scale base font size, height and spacing by 0.875, 1 and 1.125.
  Check contrast in both modes before distributing a theme.

### Local library and drafts

Give the draft a unique name and choose **Save to library**. Selecting a card
replaces the draft with a copy. Later edits leave the snapshot intact. Saving
under the same name prompts before replacement. Deleting a snapshot keeps the
draft. Indigo and Lagoon are read-only presets. Clearing browser data can remove
both the draft and the library. If storage is unavailable, use JSON files.

```ts
import { createThemeStorage, createTheme } from '@gleykinmyu/common-ui';

const library = createThemeStorage(window.localStorage, 'example.v1');
const theme = library.readDraft() ?? createTheme();
theme.name = 'Morning';
library.writeDraft(theme);
const added = library.save(theme);
const { themes, skipped } = library.list();
```

Call these methods in the browser and handle storage and validation exceptions.
`themeKey(name)` trims, NFC-normalizes and lowercases the name for lookup. A collision returns
`false` from `save`. Pass `true` as its second argument to explicitly replace.
`remove(name)` deletes one snapshot. Unreadable snapshots contribute to
`skipped` while valid entries remain available.

### Back up a library and upgrade

**Export library** downloads `commonui.library.json` with all readable named
snapshots and the current draft. Built-in presets ship with the playground.
Export requires a valid draft. Unreadable entries are reported before export.

**Import library** previews names and conflicts. **Merge library** adds new
names and keeps existing snapshots by default. Opt in separately to replace
matching names or restore the draft. Unrelated local themes stay in place.
The editor rejects reserved preset names, duplicates and invalid archives before
writing. If a write fails, the importer attempts to undo completed writes.
Avoid simultaneous edits in other tabs during a restore.

```ts
import { parseThemeArchive, serializeThemeArchive } from '@gleykinmyu/common-ui';

const { themes: snapshots, skipped: unreadable } = library.list();
if (unreadable) throw Error('Check unreadable entries before backup');
const backup = serializeThemeArchive(snapshots, library.readDraft());
const result = library.importArchive(parseThemeArchive(backup));
```

The UTF-8 limits are `maxArchiveBytes` (16 MiB) for a library and
`maxThemeBytes` (32 KiB) for an individual theme. Format `commonui.theme-library` version 1
contains `themes` (an array of v1 themes) and `draft` (a v1 theme or null).
The options `replace` and `restoreDraft` default to false.

Keep the storage namespace stable across releases. The demo retains
`commonui.demo.v1` from 0.6.0. The suffix tracks the storage format.
Keep the same browser profile and web origin (scheme, host and port).
For standalone use, update the same file in place, e.g. `CommonUI.html`.
Browser storage for file URLs is implementation-dependent. Back up before
moving or renaming a file, switching browsers or clearing site data.
For a future incompatible format, migrate into a new namespace, validate the
new data and keep the original entries available for rollback.

After building the demo, run `node tests/upgrade.mjs path/to/previous.html`
to verify an in-place update using temporary copies and an isolated browser.

### Contrast

Expand **Contrast** to inspect both palettes. The report checks surface, muted,
accent, selection, danger and focus, including hover and press overlays on
button backgrounds. It follows the selection setting for each palette.
The targets use [WCAG text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
for normal text (4.5:1) and [non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
for focus against the surface (3:1). Check rendered components separately,
especially custom backgrounds, provider overrides and focus placement.

Use `contrastRatio('#ffffff', '#000000')` for a single pair or
`checkThemeContrast(theme).filter(row => !row.pass)` for all failing pairs.
The comparison uses unrounded ratios. Warnings never block saving or exporting.

## Interaction states

Use one `ThemeProvider` to change the entire subtree. Resting styles come from
the component variant. Hover and physical press are transient overlays. A
persistent selection follows checked, aria-pressed, aria-current or aria-selected.
Use `aria-pressed` on a toggle button and keep its boolean in application state.
Busy buttons are disabled and use a separate opacity. The common rules in
[states.css](src/lib/states.css) target marked controls within a theme.
Add `data-cui` to a custom native button to opt in.

```svelte
<ThemeProvider mode="auto" states={{
  hover: 'light-dark(#14224014, #ffffff20)',
  pressed: 'light-dark(#14224040, #ffffff40)',
  selected: 'light-dark(#185848, #92ead1)',
  selectedText: 'light-dark(white, #102920)',
  focus: 'light-dark(#3152c6, #adc5ff)',
  disabledOpacity: 0.45,
  busyOpacity: 0.8
}}>
  <Button variant="secondary" aria-pressed={pinned}
    onclick={() => pinned = !pinned}>Pin</Button>
</ThemeProvider>
```

All overrides are optional. Selection follows the accent by default. Use translucent
colors for overlays, and a matching text color if you override the selection fill.
Try Theme in the playground to adjust the selection, press intensity and disabled opacity.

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

### Browser and accessibility checks

Run `npm test` for the default Edge suite. For additional engines, install
the Playwright builds with `npx playwright-core install firefox webkit`.
After building the examples and demo, set `ENGINE` to `firefox` or `webkit`
and run `npm run test:browser`. The engine selector applies to the component,
playground and accessibility tests. The following commands use PowerShell.

```powershell
$env:ENGINE = 'firefox'
npm run test:browser
$env:ENGINE = 'webkit'
npm run test:browser
Remove-Item Env:ENGINE
```

`npm run test:a11y` scans the built playground in both palettes with axe-core,
including the file picker, a selection and the confirmation dialog. It also
checks focus restoration and page width at 320 CSS pixels. These checks
complement keyboard tests. Before release, review with a screen reader and
check zoom, focus visibility and reading order manually.

For native Safari, dispatch **Safari on macOS** in GitHub Actions or run
`node tests/safari.mjs` on a Mac with Safari remote automation enabled
after `npm run demo`. This uses SafariDriver. The standalone Playwright
WebKit suite runs separately.

Run `npm run test:package` to verify the public entry points, API names and package file list.
Before a release, run `npm run test:consumer`. It installs the local tarball
in temporary projects with the minimum and development Svelte versions.
It requires npm registry access or cached packages and checks strict TypeScript,
Vite development and production builds, and persistence after a browser reload.
Keep Svelte rune modules as `.svelte.js` with matching `.svelte.d.ts`
declarations so Vite can optimize the installed package with its default settings.

Keep contributions limited to reusable components, generic examples, documentation
and tests. Use fictional data. Keep application screenshots, deployment details
and integration code outside this repository. The package is distributed via GitHub.
