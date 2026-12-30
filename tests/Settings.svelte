<script lang="ts">
  import { bindSetting } from '@gleykinmyu/common-ui';
  import { documentAdapter } from '@gleykinmyu/common-ui/settings';

  let unlock: () => void;
  const gate = new Promise<void>((resolve) => {
    unlock = resolve;
  });
  let saved = $state(10);
  let fail = true;
  const adapter = documentAdapter(async () => {
    await gate;
    return {
      text: JSON.stringify({
        format: 'commonui.settings',
        version: 1,
        values: { layout: JSON.stringify({ size: saved }) },
      }),
      async commit(text) {
        if (fail) {
          fail = false;
          throw Error('Transient failure');
        }
        saved = JSON.parse(JSON.parse(text).values.layout).size;
      },
    };
  });
  const layout = bindSetting(adapter, 'layout', { size: 0 }, { delay: 10000 });
</script>

<button onclick={() => layout.value.size++}>Edit</button>
<button onclick={() => unlock()}>Load</button>
<button onclick={() => layout.flush()}>Flush</button>
<output>{layout.status} / {layout.value.size} / {saved}</output>
