import { parseTheme, maxThemeBytes, type Theme } from './theme.js';

export type VisualStyle = 'standard' | 'professional' | 'industrial';
export function validateStyle(value: unknown): asserts value is VisualStyle {
  if (value !== 'standard' && value !== 'professional' && value !== 'industrial')
    throw Error('Unknown visual style');
}
export type Appearance = {
  format: 'commonui.appearance';
  version: 2;
  style: VisualStyle;
  theme: Theme;
};

export function parseAppearance(source: string, fallback: VisualStyle = 'standard'): Appearance {
  if (source.length > maxThemeBytes || new TextEncoder().encode(source).length > maxThemeBytes)
    throw Error('Appearance exceeds 32 KiB');
  const data = JSON.parse(source.replace(/^\uFEFF/, ''));
  const legacy = data?.format === 'commonui.theme';
  if (!legacy && (data?.format !== 'commonui.appearance' || data.version !== 2 ||
      Object.keys(data).length !== 4 || !Object.hasOwn(data,'theme')))
    throw Error('Unsupported appearance format');
  const style: unknown = legacy ? fallback : data.style;
  validateStyle(style);
  const theme = parseTheme(legacy ? source : JSON.stringify(data.theme));
  return { format: 'commonui.appearance', version: 2, style, theme };
}

export function serializeAppearance(theme: Theme, style: VisualStyle) {
  const source = JSON.stringify({format:'commonui.appearance', version:2, style, theme}, null, 2);
  parseAppearance(source);
  return source;
}
