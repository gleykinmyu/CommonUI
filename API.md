# CommonUI public API · 0.9.3

Import from `@gleykinmyu/common-ui` in a Svelte 5 application. The [usage guide](README.md) and [design guide](DESIGN.md) include examples. Use Svelte's `ComponentProps<typeof Button>` to obtain the props of an imported component. The root entry exports the following names.

## Components

| Area | Components | Contract |
|---|---|---|
| Controls | `Button`, `ButtonGroup`, `IlluminatedButton`, `Switch`, `SegmentedControl`, `Tabs` | Use pressed for persistent toggle state. The host owns the selected item. |
| Fields | `Field`, `NumberField`, `RangeField`, `SelectField`, `ColorSwatches` | The caller supplies labels and validation feedback. NumberField commits a finite valid number. |
| Presentation | `ThemeProvider`, `Toolbar`, `StatusBar`, `StatusBadge`, `Notice`, `LED`, `NumericDisplay`, `SignalIcon` | Theme scope, labelled groups, status and readouts. Keep icon labels accessible. |
| Actions | `ConnectionPanel`, `RequestButton`, `ConfirmDialog`, `Dialog`, `CommandPalette`, `UndoNotice` | The application owns transports, permissions and undo operations. |
| Files and data | `FileBrowser`, `FilePreview`, `DataTable`, `ReorderList` | Use stable IDs. File management actions belong to the host. |
| Editor | `Workspace`, `ItemTree`, `PropertyInspector` | Bind layout independently of the edited document. |
| Playback | `MediaTransport`, `PlayerDeck`, `AudioPlayer`, `PlaybackBar`, `Playlist` | MediaTransport is a minimal controlled transport. PlayerDeck renders richer controls. AudioPlayer owns local playback. |
| Signal | `Fader`, `Knob`, `ChannelStrip`, `RoutingMatrix`, `QuickLaunch`, `MonitorBar` | ChannelStrip combines controls and metering. Routing and launch actions remain host decisions. |
| Measurements | `LevelMeter`, `PeakMeter`, `StereoMeter`, `ProcessReading`, `TrendChart`, `AlarmList` | Use LevelMeter for simple values, PeakMeter for peak hold and clip, StereoMeter for paired levels. Use milliseconds for trend and event timestamps. |

## State and helpers

| Area | Values | Types |
|---|---|---|
| Appearance | `createTheme`, `validateTheme`, `parseTheme`, `serializeTheme`, `maxThemeBytes`, `parseAppearance`, `serializeAppearance`, `validateStyle`, `contrastRatio`, `checkThemeContrast` | `Theme`, `Palette`, `Appearance`, `VisualStyle` |
| Library | `parseThemeArchive`, `serializeThemeArchive`, `maxArchiveBytes`, `themeKey`, `prepareThemeStorage`, `createThemeStorage`, `createThemeLibrary` | `ThemeArchive` |
| Settings | `bindSetting`, `migrateSettings`, `createSettings`, `createBrowserAdapter`, `createHttpAdapter` | `SettingsAdapter`, `SettingsView`, `Settings`, `JsonValue` |
| Files and editing | `localFiles`, `formatBytes`, `createHistory`, `validateWorkspace` | `FileEntry`, `DirectoryReader`, `WorkspaceLayout`, `Command`, `TreeItem`, `PropertySpec` |
| Media | `createPlayerMixer`, `patchRoute`, `serializePlaylist`, `readPlaylist` | `BusControl`, `Level`, `BusReading`, `PlayerOutput`, `RoutePort`, `Route`, `LaunchPad`, `AudioTrack`, `RepeatMode` |
| Events | `createAlarmLog` | `AlarmEvent`, `AlarmCondition`, `TrendPoint`, `TrendLimit` |

Subpaths include `/settings` for non-Svelte settings, `/settings/file` for the Node file adapter, `/theme-v1.schema.json` and `/indigo.theme.json`.

## Interaction contracts

- Give RequestButton a stable `contextKey` (string or number) identifying a session or destination. Change it when switching units while online. Disabling the button or changing the key clears the previous result and aborts pending work. The host resolves the promise when confirmation arrives. Read actual device state separately. Transport cancellation cannot undo an applied command.
- RequestButton accepts partial `labels` for pending, confirmed, timeout and failed. ConnectionPanel accepts offline, connecting, online, error, connect, disconnect and retry. Omitted entries use the original English text.
- RangeField, Fader and Knob accept `onpreview(value)` during editing and `oncommit(value)` on native change or completed knob drag. Fader and Knob retain the legacy live `onchange(value)`. Use one live handler to avoid double dispatch. A knob double click resets to zero when in range. Cancelled pointer drags do not commit. A commit means the user finished editing, not that a remote device confirmed it.
- Mixer gain is in dB, pan ranges from −100 to 100, and meter values are in dBFS. See DESIGN.md for mute, solo, monitoring and history semantics.
