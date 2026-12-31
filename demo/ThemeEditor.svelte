<script lang="ts">
  import {
    Button, parseAppearance, serializeAppearance, type VisualStyle,
    ColorSwatches,
    SegmentedControl,
    SelectField,
    RangeField,
    Switch,
    StatusBadge,
    parseTheme,
    serializeTheme,
    maxThemeBytes,
    type Theme,
    type Palette,
  } from '@gleykinmyu/common-ui';

  import focusTheme from './indigo-focus.theme.json';
  import ThemeLibrary from './ThemeLibrary.svelte';
  import Contrast from './Contrast.svelte';
  import type { createThemeStorage } from '@gleykinmyu/common-ui';
  let {
    visualStyle = $bindable(),
    theme = $bindable(),
    store,
    saveStatus,
    flush,
    canFlush,
  }: {
    visualStyle: VisualStyle;
    theme: Theme;
    store: ReturnType<typeof createThemeStorage> | null;
    saveStatus: string;
    flush: () => Promise<boolean>;
    canFlush: boolean;
  } = $props();
  function apply(next: Theme, restored = false) {
    revision++;
    theme = next;
    if (restored) void flush();
    side = next.mode === 'dark' ? 'dark' : 'light';
    feedback('Applied ' + next.name);
  }
  let picker: HTMLInputElement;
  let message = $state(''),
    invalid = $state(false),
    toggled = $state(true);
  let revision = 0;
  let side = $state<'light' | 'dark'>('light');
  let palette = $derived(theme[side]);
  const options = (names: string[]) =>
    names.map((label) => ({ label, value: label.toLowerCase() }));
  const colors = ['#3152c6', '#097365', '#a53944', '#7440b5', '#8a5200'].map((color, i) => ({
    color,
    value: color,
    label: ['Indigo', 'Teal', 'Berry', 'Violet', 'Ochre'][i],
  }));
  const selectionColors = [
    { label: 'Follow accent', value: 'auto', color: 'transparent' },
    ...colors.map((c) => ({ ...c, label: 'Selection ' + c.label })),
  ];
  const roles: Record<Exclude<keyof Palette, 'followAccent'>, string> = {
    surface: 'Surface',
    text: 'Text',
    muted: 'Muted',
    border: 'Border',
    accent: 'Accent fill',
    onAccent: 'Accent text',
    selected: 'Selection fill',
    selectedText: 'Selection text',
    focus: 'Focus',
    hover: 'Hover overlay',
    pressed: 'Press overlay',
    success: 'Success',
    warning: 'Warning',
    danger: 'Danger',
    onDanger: 'Danger text',
  };
  const keys = Object.keys(roles) as (keyof typeof roles)[];
  const percent = (v: number) => Math.round(v * 100) + '%';
  const pixels = (v: number) => v + ' px';

  function preset(key: 'accent' | 'selected', value: string) {
    for (const p of [theme.light, theme.dark]) {
      if (key === 'accent') {
        p.accent = value;
        p.onAccent = '#ffffff';
      } else {
        p.followAccent = value === 'auto';
        if (!p.followAccent) {
          p.selected = value;
          p.selectedText = '#ffffff';
        }
      }
    }
  }
  function feedback(text: string, error = false) {
    message = text;
    invalid = error;
  }
  function reset() {
    revision++;
    theme = parseTheme(JSON.stringify(focusTheme));
    side = 'light';
    feedback('Default theme restored.');
  }
  async function load() {
    const file = picker.files?.[0];
    picker.value = '';
    if (!file) return;
    const token = ++revision;
    try {
      if (file.size > maxThemeBytes) throw Error('Theme exceeds 32 KiB');
      const bytes = await file.arrayBuffer();
      if (token !== revision) return;
      const {theme:next, style} = parseAppearance(new TextDecoder('utf-8', { fatal: true }).decode(bytes), visualStyle);
      visualStyle = style;
      theme = next;
      side = next.mode === 'dark' ? 'dark' : 'light';
      feedback('Imported ' + next.name);
    } catch (error) {
      if (token === revision) feedback('Import failed. ' + String(error), true);
    }
  }
  function save(full = false) {
    try {
      const json = full ? serializeAppearance(theme,visualStyle) : serializeTheme(theme);
      const link = document.createElement('a');
      link.download = full ? 'commonui.appearance.json' : 'commonui.theme.json';
      link.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      feedback('Exported ' + theme.name);
    } catch (error) {
      feedback('Export failed. ' + String(error), true);
    }
  }
</script>

<section class="panel file">
  <h2>Current draft</h2>
  <label>Theme name<input data-cui type="text" maxlength="64" bind:value={theme.name} /></label>
  <div class="tools">
    <input
      hidden
      type="file"
      aria-label="Theme JSON"
      accept=".json,application/json"
      bind:this={picker}
      onchange={load}
    />
    <Button variant="secondary" onclick={() => picker.click()}>Import JSON</Button>
    <Button variant="secondary" onclick={()=>save()}>Export JSON</Button>
    <Button variant="secondary" onclick={()=>save(true)}>Export appearance</Button>
    <button class="reset" type="button" onclick={reset}>Reset theme · Indigo Focus</button>
  </div>
  <span class="autosave" role="status">{saveStatus}</span>
  <Button disabled={!canFlush} variant="secondary" onclick={() => flush()}>Save draft now</Button>
  {#if message}<span role={invalid ? 'alert' : 'status'}>{message}</span>{/if}
</section>

<ThemeLibrary {theme} {store} {apply} />
<Contrast {theme} />
<div class="panels">
  <section class="panel">
    <h2>Appearance</h2>
    <SegmentedControl label="Visual style" options={options(['Standard','Professional','Industrial'])} bind:value={visualStyle} />
    <small>Import JSON accepts themes and full appearances. Export appearance includes the current style.</small>
    <SegmentedControl
      label="Mode"
      options={options(['Light', 'Dark', 'Auto'])}
      bind:value={theme.mode}
    />
    <SegmentedControl
      label="Density"
      options={options(['Compact', 'Regular', 'Touch'])}
      bind:value={theme.density}
    />
    <p>Quick colors apply to both palettes.</p>
    <ColorSwatches
      label="Accent"
      options={colors}
      value={theme.light.accent === theme.dark.accent ? theme.light.accent : ''}
      onchange={(v) => preset('accent', v)}
    />
    <ColorSwatches
      label="Selection"
      options={selectionColors}
      value={theme.light.followAccent && theme.dark.followAccent
        ? 'auto'
        : !theme.light.followAccent &&
            !theme.dark.followAccent &&
            theme.light.selected === theme.dark.selected
          ? theme.light.selected
          : ''}
      onchange={(v) => preset('selected', v)}
    />
    <RangeField label="Corner radius" max={24} bind:value={theme.layout.radius} format={pixels} />
  </section>

  <section class="panel">
    <h2>Interaction states</h2>
    <div class="tools">
      <Button>Primary</Button>
      <Button variant="secondary" aria-pressed={toggled} onclick={() => (toggled = !toggled)}
        >Toggle</Button
      >
      <Button disabled>Disabled</Button><Button busy>Busy</Button>
    </div>
    <div class="tools">
      <Switch label="Show details" checked />
      <StatusBadge label="Ready" tone="success" /><StatusBadge label="Check" tone="warning" />
    </div>
    <RangeField
      label="Hover intensity"
      min={0}
      max={0.6}
      step={0.01}
      bind:value={theme.states.hoverOpacity}
      format={percent}
    />
    <RangeField
      label="Press intensity"
      min={0.1}
      max={0.6}
      step={0.01}
      bind:value={theme.states.pressedOpacity}
      format={percent}
    />
    <RangeField
      label="Disabled opacity"
      min={0.25}
      max={0.85}
      step={0.01}
      bind:value={theme.states.disabledOpacity}
      format={percent}
    />
    <RangeField
      label="Busy opacity"
      min={0.3}
      max={1}
      step={0.01}
      bind:value={theme.states.busyOpacity}
      format={percent}
    />
  </section>

  <section class="panel">
    <h2>Palette details</h2>
    <SegmentedControl
      label="Edit palette"
      options={[
        { label: 'Day colors', value: 'light' },
        { label: 'Night colors', value: 'dark' },
      ]}
      bind:value={side}
    />
    <Switch label="Use accent for selection" bind:checked={palette.followAccent} />
    <div class="palette">
      {#each keys as key}
        <label
          ><input
            type="color"
            bind:value={palette[key]}
            disabled={palette.followAccent && (key === 'selected' || key === 'selectedText')}
          />{roles[key]}</label
        >
      {/each}
    </div>
  </section>

  <section class="panel">
    <h2>Typography & layout</h2>
    <SelectField
      label="Font family"
      options={options(['System', 'Sans', 'Serif', 'Mono'])}
      bind:value={theme.typography.family}
    />
    <RangeField
      label="Font size"
      min={12}
      max={24}
      bind:value={theme.typography.size}
      format={pixels}
    />
    <RangeField
      label="Font weight"
      min={400}
      max={700}
      step={100}
      bind:value={theme.typography.weight}
    />
    <RangeField
      label="Line height"
      min={1}
      max={2}
      step={0.05}
      bind:value={theme.typography.lineHeight}
    />
    <RangeField
      label="Control height"
      min={28}
      max={64}
      bind:value={theme.layout.height}
      format={pixels}
    />
    <RangeField label="Spacing" min={4} max={24} bind:value={theme.layout.space} format={pixels} />
    <p>Density scales the base font size, control height and spacing.</p>
  </section>
</div>

<style>
  .panels {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 23rem), 1fr));
    gap: 1rem;
  }
  .panel {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--cui-space);
    align-content: start;
    min-width: 0;
    border: 1px solid var(--cui-border);
    background: var(--cui-surface);
    padding: clamp(0.75rem, 2vw, 1.7rem);
    border-radius: calc(var(--cui-radius) + 6px);
  }
  .file,
  .tools,
  .palette label {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.6rem;
  }
  .file {
    margin-bottom: 1rem;
    justify-content: space-between;
  }
  .file h2 { flex-basis: 100%; }
  .autosave {
    font-size: 0.85em;
  }
  .file label {
    flex: 1 1 12rem;
    min-width: 0;
  }
  .file span:not(.autosave) {
    flex-basis: 100%;
    overflow-wrap: anywhere;
  }
  .file [role='alert'] {
    color: #892334;
    background: #fff0ef;
    padding: 0.5rem;
    border-radius: 0.4rem;
  }
  input[type='text'] {
    display: block;
    box-sizing: border-box;
    width: 100%;
    background: var(--cui-surface);
    color: var(--cui-text);
    border: 1px solid var(--cui-border);
    padding: 0.5em;
    border-radius: var(--cui-radius);
    font: inherit;
  }
  .palette {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
    gap: var(--cui-space);
  }
  .palette label {
    font-size: 0.9em;
  }
  input[type='color'] {
    width: 2rem;
    height: 2rem;
    border: 1px solid var(--cui-border);
    background: none;
    cursor: pointer;
    padding: 0.12rem;
  }
  input:disabled {
    opacity: var(--cui-disabled-opacity);
  }
  h2,
  p {
    margin: 0;
  }
  h2 {
    font-size: 1.16em;
  }
  p {
    font-size: 0.88em;
    opacity: 0.82;
  }
  .reset {
    font: 500 14px system-ui;
    background: white;
    color: #26364e;
    border: 1px solid #a2b0c2;
    border-radius: 8px;
    padding: 10px 12px;
    cursor: pointer;
  }
</style>
