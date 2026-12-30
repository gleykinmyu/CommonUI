# CommonUI

Small Svelte 5 components with TypeScript props, scoped styles and CSS custom properties.
The library exports Svelte source and has no runtime dependencies beyond Svelte.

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
