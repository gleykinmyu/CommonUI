<script lang="ts">
  import './states.css';
  import { resolveTheme, type Theme } from './theme.js';
  import type { Snippet } from 'svelte';
  type Props = {
    children: Snippet;
    theme?: Theme;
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
  let { children, theme, mode, density, accent, onAccent, radius, states = {} }: Props = $props();
  const sizing = $derived(density ?? theme?.density ?? 'regular');
  const resolved = $derived(theme ? resolveTheme(theme, sizing) : undefined);
  const selected = $derived(
    theme && resolved
      ? resolved.pair(
          theme.light.followAccent ? (accent ?? theme.light.accent) : theme.light.selected,
          theme.dark.followAccent ? (accent ?? theme.dark.accent) : theme.dark.selected,
        )
      : undefined,
  );
  const selectedText = $derived(
    theme && resolved
      ? resolved.pair(
          theme.light.followAccent ? (onAccent ?? theme.light.onAccent) : theme.light.selectedText,
          theme.dark.followAccent ? (onAccent ?? theme.dark.onAccent) : theme.dark.selectedText,
        )
      : undefined,
  );
</script>

<div
  data-cui-theme
  style:--cui-hover={states.hover ?? resolved?.hover}
  style:--cui-pressed={states.pressed ?? resolved?.pressed}
  style:--cui-selected={states.selected ?? selected}
  style:--cui-selected-text={states.selectedText ?? selectedText}
  style:--cui-focus={states.focus ?? resolved?.color('focus')}
  style:--cui-disabled-opacity={states.disabledOpacity ?? theme?.states.disabledOpacity}
  style:--cui-busy-opacity={states.busyOpacity ?? theme?.states.busyOpacity}
  data-mode={mode ?? theme?.mode ?? 'auto'}
  data-density={sizing}
  style:font-family={resolved?.fontFamily}
  style:font-size={resolved?.fontSize}
  style:font-weight={resolved?.fontWeight}
  style:line-height={resolved?.lineHeight}
  style:--cui-height={resolved?.height}
  style:--cui-space={resolved?.space}
  style:--cui-surface={resolved?.color('surface')}
  style:--cui-muted={resolved?.color('muted')}
  style:--cui-border={resolved?.color('border')}
  style:--cui-text={resolved?.color('text')}
  style:--cui-warning={resolved?.color('warning')}
  style:--cui-success={resolved?.color('success')}
  style:--cui-danger={resolved?.color('danger')}
  style:--cui-on-danger={resolved?.color('onDanger')}
  style:--cui-accent={accent ?? resolved?.color('accent')}
  style:--cui-on-accent={onAccent ?? resolved?.color('onAccent')}
  style:--cui-radius={radius ?? resolved?.radius}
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
