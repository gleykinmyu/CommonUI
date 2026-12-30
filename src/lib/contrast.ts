import type { Theme } from './theme.js';

function rgb(hex: string) {
  if (!/^#[a-f\d]{6}$/i.test(hex)) throw Error('Expected #RRGGBB');
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}
function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrastRatio(a: string, b: string) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function mix(base: string, layer: string, opacity: number) {
  const top = rgb(layer);
  const alpha = Math.round(opacity * 255) / 255;
  return (
    '#' +
    rgb(base)
      .map((v, i) =>
        Math.round(v + (top[i] - v) * alpha)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
export function checkThemeContrast(theme: Theme) {
  return (['light', 'dark'] as const).flatMap((side) => {
    const p = theme[side];
    const row = (label: string, ink: string, background: string, minimum = 4.5) => {
      const ratio = contrastRatio(ink, background);
      return { side, label, ink, background, minimum, ratio, pass: ratio >= minimum };
    };
    const states = (label: string, ink: string, base: string) => [
      row(label, ink, base),
      row(label + ' · hover', ink, mix(base, p.hover, theme.states.hoverOpacity)),
      row(label + ' · press', ink, mix(base, p.pressed, theme.states.pressedOpacity)),
    ];
    return [
      ...states('Surface', p.text, p.surface),
      row('Muted', p.text, p.muted),
      ...states('Accent', p.onAccent, p.accent),
      ...states(
        'Selection',
        p.followAccent ? p.onAccent : p.selectedText,
        p.followAccent ? p.accent : p.selected,
      ),
      ...states('Danger', p.onDanger, p.danger),
      row('Focus', p.focus, p.surface, 3),
    ];
  });
}
