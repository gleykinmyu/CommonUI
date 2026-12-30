<script lang="ts">
  import { ColorSwatches, LevelMeter, Button, ConfirmDialog, Dialog, Notice, NumberField, RangeField,
    SelectField, Switch, Tabs } from '@gleykinmyu/common-ui';

  let color = $state('ocean');
  const palette = [
    { value: 'ocean', label: 'Ocean', color: '#2965a7' },
    { value: 'lime', label: 'Lime', color: '#89c44b', disabled: true },
    { value: 'sand', label: 'Sand', color: '#f4bc6a' }
  ];
  let amount = $state<number | undefined>(2);
  let last = $state(2);
  let enabled = $state(true);
  let volume = $state(50);
  let previews = $state(0);
  let commits = $state(0);
  let saved = $state(50);
  let mode = $state('first');
  let tab = $state('first');
  let notice = $state(true);
  let modal = $state(false);
  let confirm = $state(false);
  let accepted = $state(0);
  let cancelled = $state(0);
  const items = [
    { label: 'First', value: 'first' },
    { label: 'Second', value: 'second', disabled: true },
    { label: 'Third', value: 'third' }
  ];
</script>

<section>
  <Tabs label="Sections" {items} bind:value={tab}>
    {#snippet children(current)}Section {current}{/snippet}
  </Tabs>
  <Switch label="Allow edits" bind:checked={enabled} />
  <SelectField label="Mode" options={items} bind:value={mode} disabled={!enabled}
    hint="Choose a mode" />
  <NumberField label="Count" min={1} max={10} required bind:value={amount}
    error={mode === 'third' ? 'Unavailable' : undefined} oncommit={n => last = n} />
  <p id="last">{mode} / {last}</p>
  <RangeField label="Level" bind:value={volume} format={n => n + '%'}
    onpreview={() => previews++} oncommit={n => { saved = n; commits++; }} />
  <p id="range">{previews} / {commits} / {saved}</p>
  {#if notice}
    <Notice message="Example warning" tone="warning" dismissLabel="Dismiss" ondismiss={() => notice = false} />
  {/if}
  <ColorSwatches label="Accent" options={palette} bind:value={color} />
  <LevelMeter label="Reading" value={enabled ? volume : null} min={-20} max={75}
    format={n => n + ' units'} unavailable="No data" />
  <Button aria-haspopup="dialog" onclick={() => modal = true}>Details</Button>
  <Dialog bind:open={modal} title="Details">
    Example content
    {#snippet actions()}<Button onclick={() => modal = false}>Close</Button>{/snippet}
  </Dialog>
  <Button aria-haspopup="dialog" onclick={() => confirm = true}>Remove</Button>
  <ConfirmDialog bind:open={confirm} title="Remove item?" message="This cannot be undone."
    confirmLabel="Proceed" cancelLabel="Cancel" danger
    onconfirm={() => accepted++} oncancel={() => cancelled++} />
  <p id="result">{accepted} / {cancelled}</p>
</section>

<style>
  section { display: grid; gap: .8rem; font: 1rem system-ui; max-width: 36rem; margin: 2rem auto; }
  p { margin: 0; }
</style>
