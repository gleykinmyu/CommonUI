<script lang="ts">
  import Controls from './Controls.svelte';
  import { Button, SegmentedControl, StatusBadge } from '@gleykinmyu/common-ui';

  let busy = $state(false);
  let view = $state('list');
  let changes = $state(0);
  const options = [
    { value: 'list', label: 'List' },
    { value: 'grid', label: 'Grid' },
    { value: 'map', label: 'Map', disabled: true }
  ];
</script>

<form>
  <SegmentedControl label="View" name="view" {options} bind:value={view}
    onchange={() => changes++} />
  <output>{view} / {changes}</output>
  <div>
    <Button {busy} onclick={() => busy = true}>Save</Button>
    <Button variant="secondary" onclick={() => busy = false}>Reset</Button>
    <Button variant="danger" disabled>Delete</Button>
  </div>
  <StatusBadge label={busy ? 'Saving' : 'Ready'} tone={busy ? 'warning' : 'success'} announce />
</form>
<Controls />

<style>
  form { font: 1rem system-ui; max-width: 36rem; margin: 10vh auto; }
  div { display: flex; gap: .5rem; flex-wrap: wrap; margin: 1rem 0; }
  output { display: block; margin-top: 1rem; }
</style>
