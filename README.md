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
