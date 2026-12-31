# CommonUI appearance and signal controls

ThemeProvider accepts visualStyle with values standard (default), professional and industrial. The nearest provider sets surface, text, selection, focus, meter colors, corner radius, panel edge and button treatment. Its mode and density props still override theme.mode and theme.density. The radius prop overrides the style. Standard uses the theme radius.

The editor's Colors only button copies both light and dark palettes into the draft. Applying a whole theme also changes its typography, layout, state opacities, mode and density. A named theme or library backup keeps its v1 format. Export appearance includes the style.

```svelte
<script lang="ts">
  import { ThemeProvider, ChannelStrip, parseAppearance, serializeAppearance,
    createTheme, type BusControl } from '@gleykinmyu/common-ui';
  const settings = parseAppearance(serializeAppearance(createTheme(), 'professional'));
  let control = $state<BusControl>({ db: 0, pan: 0, mute: false, solo: false });
</script>

<ThemeProvider theme={settings.theme} visualStyle={settings.style}>
  <ChannelStrip label="A" bind:control />
</ThemeProvider>
```

## Professional and Industrial

Professional gives active routes an accent fill and checkmark. In ChannelStrip, a filled M indicates manual mute and an outlined S indicates solo. Solo cut means another bus is soloed. For the wide strip layout, place four ChannelStrip components in a grid with `container: cui-strips / inline-size` at a minimum container width of 63rem. Smaller grids use vertical strips. Touch density keeps 44px targets.

MonitorBar is a sticky controlled component. Bind selected to a valid output ID, pass outputs, value (RMS in dBFS or null), peak, status, disabled and reset. Its parent bounds the sticky area. Use --cui-monitor-top below a fixed application header. The demo keeps simulated and real monitor selections separate. Changing the style preserves routing, playback and the selected output.

Industrial uses flat surfaces with shared dividers. Normal signal levels use neutral ink. Warning and overload colors come from the palette. The touch target size is still controlled by density.

## Operator components

Open the demo with #operator. This page starts in Industrial and keeps its style local to the page. The media output status, simulated samples, scenarios and illustrative limits belong to the demo. No hardware is connected. Changing pages pauses sampling and preserves the in-memory log until reload.

- ProcessReading is a selectable reading with a short trend, unit and status. The host supplies the tone and selects the detailed chart.
- TrendChart accepts time-ordered { time, value } samples, a visible from/to interval, min/max and optional warning/alarm limits. Times use milliseconds. Send null for invalid readings. Set maxGap in milliseconds to break the line after missing samples. Inspect points with the pointer or keyboard arrows. Escape returns to the latest sample.
- AlarmList renders open or completed occurrences and calls onacknowledge with the occurrence ID. Labels and clock formatting are replaceable.
- createAlarmLog(historyLimit) is optional in-memory state. Use a stable key per condition and priority. Send true to raise, false to clear and null for unknown state. Omitting a key leaves it unchanged. Each new occurrence gets its own ID. An occurrence moves to history only when both acknowledged and cleared. Only completed history is capped. In production, supply an authoritative external event source and handle acknowledgement on that system.

```ts
import { createAlarmLog } from '@gleykinmyu/common-ui';

const log = createAlarmLog(50);
log.update([{key:'hdmi', label:'HDMI disconnected', priority:'alarm', active:true}], Date.now());
const {open} = log.snapshot();
log.acknowledge(open[0].id, Date.now());
// Still open until the next update explicitly clears the condition.
```

## Storage

A complete file has format commonui.appearance, version 2, style and a nested v1 theme. parseAppearance(text, currentStyle) also accepts a v1 theme, preserving currentStyle or falling back to standard. Unknown styles and versions fail before the UI applies changes. The 32 KiB limit applies to the entire input.

The demo keeps its existing draft and library keys. A separate visual-style setting uses bindSetting and validateStyle. Browsers can isolate local storage by origin or file URL. Export before moving the demo. The library archive does not include this application preference.

## Controls

- Toolbar, ButtonGroup and StatusBar are wrapping, labelled groups with native tab order. Use a live region only for important status changes.
- IlluminatedButton binds pressed. LED exposes the state in text. NumericDisplay accepts a number or null. SignalIcon is decorative and needs adjacent text or an accessible name on its parent.
- Fader and Knob bind value. Both support the range input keyboard commands. Drag the knob up or right to increase, hold Shift for precision, double click to center a bipolar knob.
- PeakMeter supports vertical orientation, visual attack and release in milliseconds, hold and reset. StereoMeter takes left and right readings in dBFS. Readings use RMS and sample peaks, without true-peak oversampling. Clip stays latched until reset or signal removal.
- ChannelStrip binds a BusControl. Attach readings from mixer.read()[id]. Pass controls keyed by output ID to mixer.configure along with routes, muted and monitor. Omit controls for the original unity behavior. Pan ranges from -100 to +100. Gain ranges from -60 (off) to 0 dB. Multiple Solo buttons can be active. Mute wins over Solo. Monitoring stays on the chosen bus. The outputs are virtual buses mixed to one browser audio destination.
- The demo uses separate simulation and playback controls. Open a local audio file in Media, play it and switch to Studio. Simulation does not play audio. Any demo files remain local.

The demo imports individual Lucide icons from a development dependency. The component package has no icon runtime dependency.
