import schema from './theme-v1.schema.json';
import indigo from './indigo.theme.json';

export type Palette = typeof indigo.light;
export type Theme = Omit<
  typeof indigo,
  'format' | 'version' | 'mode' | 'density' | 'typography'
> & {
  format: 'commonui.theme';
  version: 1;
  mode: 'light' | 'dark' | 'auto';
  density: 'regular' | 'compact' | 'touch';
  typography: Omit<typeof indigo.typography, 'family' | 'weight'> & {
    family: 'system' | 'sans' | 'serif' | 'mono';
    weight: 400 | 500 | 600 | 700;
  };
};

export const maxThemeBytes = 32768;

export function createTheme(): Theme {
  return structuredClone(indigo) as Theme;
}

// Only the keywords used in our bundled v1 contract. Never evaluate a supplied schema.
type Rule = {
  $ref?: string;
  type?: string;
  const?: unknown;
  enum?: unknown[];
  pattern?: string;
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  properties?: Record<string, Rule>;
};

function check(value: unknown, rule: Rule, path: string): void {
  if (rule.$ref) {
    const key = rule.$ref.split('/').at(-1) as keyof typeof schema.definitions;
    return check(value, schema.definitions[key], path);
  }
  if ('const' in rule) {
    if (value !== rule.const) throw Error(path + ' must be ' + rule.const);
    return;
  }
  if (rule.enum && !rule.enum.includes(value))
    throw Error(path + ' must be one of ' + rule.enum.join(', '));
  if (rule.type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value))
      throw Error(path + ' must be an object');
    const fields = rule.properties!;
    for (const key of Object.keys(value)) {
      if (!Object.hasOwn(fields, key))
        throw Error('Unexpected field ' + path + '.' + key.slice(0, 64));
    }
    for (const [key, child] of Object.entries(fields)) {
      if (!Object.hasOwn(value, key)) throw Error('Missing field ' + path + '.' + key);
      check((value as Record<string, unknown>)[key], child, path + '.' + key);
    }
    return;
  }
  if (rule.type === 'number' || rule.type === 'integer') {
    if (
      typeof value !== 'number' ||
      !Number.isFinite(value) ||
      (rule.type === 'integer' && !Number.isInteger(value)) ||
      value < (rule.minimum ?? -Infinity) ||
      value > (rule.maximum ?? Infinity)
    ) {
      throw Error(
        path + ' must be a valid ' + rule.type + ' in ' + rule.minimum + '…' + rule.maximum,
      );
    }
    return;
  }
  if (rule.type === 'string') {
    if (
      typeof value !== 'string' ||
      [...value].length < (rule.minLength ?? 0) ||
      [...value].length > (rule.maxLength ?? Infinity) ||
      (rule.pattern && !new RegExp(rule.pattern, 'u').test(value))
    )
      throw Error('Invalid ' + path);
    return;
  }
  if (rule.type !== 'boolean' || typeof value !== 'boolean') throw Error('Invalid ' + path);
}

export function validateTheme(value: unknown): asserts value is Theme {
  check(value, schema, 'theme');
}

export function parseTheme(source: string): Theme {
  if (source.length > maxThemeBytes || new TextEncoder().encode(source).byteLength > maxThemeBytes)
    throw Error('Theme exceeds 32 KiB');
  let value: unknown;
  try {
    value = JSON.parse(source.replace(/^\uFEFF/, ''));
  } catch {
    throw Error('Invalid JSON');
  }
  validateTheme(value);
  return value;
}

export function serializeTheme(theme: Theme): string {
  validateTheme(theme);
  return JSON.stringify(theme, null, 2) + '\n';
}

export function resolveTheme(theme: Theme, density: Theme['density']) {
  const { light, dark, typography, layout, states } = theme;
  const fonts = {
    system: 'system-ui, sans-serif',
    sans: 'Arial, Helvetica, sans-serif',
    serif: 'Georgia, serif',
    mono: 'ui-monospace, Consolas, monospace',
  };
  const scale = { compact: 0.875, regular: 1, touch: 1.125 }[density];
  const px = (value: number) => Math.round(value * scale) + 'px';
  const pair = (a: string, b: string) => 'light-dark(' + a + ', ' + b + ')';
  const color = (key: Exclude<keyof Palette, 'followAccent'>) => pair(light[key], dark[key]);
  const overlay = (key: 'hover' | 'pressed', opacity: number) => {
    const alpha = Math.round(opacity * 255)
      .toString(16)
      .padStart(2, '0');
    return pair(light[key] + alpha, dark[key] + alpha);
  };
  return {
    color,
    pair,
    fontFamily: fonts[typography.family],
    fontSize: px(typography.size),
    fontWeight: typography.weight,
    lineHeight: typography.lineHeight,
    height: px(layout.height),
    space: px(layout.space),
    radius: layout.radius + 'px',
    hover: overlay('hover', states.hoverOpacity),
    pressed: overlay('pressed', states.pressedOpacity),
  };
}
