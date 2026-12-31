<script lang="ts">
  import './states.css';
  import { resolveTheme, type Theme } from './theme.js';
  import type { Snippet } from 'svelte';
  type Props = {
    children: Snippet;
    visualStyle?: import('./appearance.js').VisualStyle;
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
  let { children, visualStyle = "standard", theme, mode, density, accent, onAccent, radius, states = {} }: Props = $props();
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
  data-style={visualStyle}
  style:--cui-hover={states.hover ?? resolved?.hover}
  style:--cui-pressed={states.pressed ?? resolved?.pressed}
  style:--cui-selected={states.selected ?? selected}
  style:--cui-selected-text={states.selectedText ?? selectedText}
  style:--cui-focus={states.focus ?? resolved?.color('focus')}
  style:--cui-disabled-opacity={states.disabledOpacity ?? theme?.states.disabledOpacity}
  style:--cui-busy-opacity={states.busyOpacity ?? theme?.states.busyOpacity}
  data-mode={mode ?? theme?.mode ?? 'auto'}
  data-density={sizing}
  style:--cui-target={sizing === 'touch' ? '44px' : '0px'}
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
  style:--cui-radius={radius ?? (visualStyle === 'standard' ? resolved?.radius : visualStyle === 'professional' ? '4px' : '3px')}
>
  {@render children()}
</div>

<style>
  div {
    --cui-meter-track: var(--cui-muted);
    --cui-meter-normal: var(--cui-success,light-dark(#067554,#56e0b5));
    --cui-meter-warning: var(--cui-warning,light-dark(#925700,#ffce68));
    --cui-meter-danger: var(--cui-danger,light-dark(#be2443,#ff7272));
    --cui-meter-peak: var(--cui-text);
    --cui-panel: var(--cui-surface);
    --cui-edge: none;
    --cui-face: none;
    --cui-meter-height: 14px;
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
  div[data-style="professional"] {
    --cui-panel: linear-gradient(to bottom, var(--cui-surface), color-mix(in srgb,var(--cui-muted) 55%,var(--cui-surface)));
    --cui-edge: 0 2px 4px #0002, inset 0 1px #ffffff20;
    --cui-face: inset 0 1px #ffffff36, 0 1px 2px #0003;
    --cui-meter-height: 11px;
    --cui-meter-width: 9px;
    --cui-fader-length: 148px;
  }
  div[data-style="industrial"] {
    --cui-panel: var(--cui-surface);
    --cui-meter-height: 10px;
    --cui-meter-width: 10px;
    --cui-meter-normal: color-mix(in srgb,var(--cui-text) 68%,var(--cui-surface));
    --cui-fader-length: 156px;
    font-variant-numeric: tabular-nums;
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
