<script lang="ts">
  import './states.css';
  import type { Snippet } from 'svelte';
  type Props = {
    children: Snippet;
    mode?: 'light' | 'dark' | 'auto';
    density?: 'compact' | 'regular' | 'touch';
    accent?: string;
    onAccent?: string;
    radius?: string;
    states?: {
      hover?: string;
      pressed?: string;
      selected?: string;
      selectedText?: string;
      focus?: string;
      disabledOpacity?: number;
      busyOpacity?: number;
    };
  };
  let {
    children,
    mode = 'auto',
    density = 'regular',
    accent,
    onAccent,
    radius,
    states = {},
  }: Props = $props();
</script>

<div
  data-cui-theme
  style:--cui-hover={states.hover}
  style:--cui-pressed={states.pressed}
  style:--cui-selected={states.selected}
  style:--cui-selected-text={states.selectedText}
  style:--cui-focus={states.focus}
  style:--cui-disabled-opacity={states.disabledOpacity}
  style:--cui-busy-opacity={states.busyOpacity}
  data-mode={mode}
  data-density={density}
  style:--cui-accent={accent}
  style:--cui-on-accent={onAccent}
  style:--cui-radius={radius}
>
  {@render children()}
</div>

<style>
  div {
    color-scheme: light;
    --cui-text: light-dark(#192338, #eef2fa);
    --cui-surface: light-dark(#fff, #182235);
    --cui-muted: light-dark(#eef2f8, #25334b);
    --cui-border: light-dark(#cdd6e3, #455570);
    --cui-accent: light-dark(#2851cc, #95b5ff);
    --cui-on-accent: light-dark(white, #0b1b3d);
    --cui-focus: light-dark(#2851cc, #adc5ff);
    --cui-radius: 0.6rem;
    color: var(--cui-text);
    background: var(--cui-surface);
  }
  div[data-mode='dark'] {
    color-scheme: dark;
  }
  div[data-mode='auto'] {
    color-scheme: light dark;
  }
  div[data-density='compact'] {
    font-size: 0.875em;
    --cui-height: 2rem;
    --cui-space: 0.35rem;
  }
  div[data-density='touch'] {
    font-size: 1.125em;
    --cui-height: 3rem;
    --cui-space: 1rem;
  }
</style>
