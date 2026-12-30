import { validateTheme, type Theme } from './theme.js';

export type ThemeArchive = {
  format: 'commonui.theme-library';
  version: 1;
  themes: Theme[];
  draft: Theme | null;
};
export const maxArchiveBytes = 16 * 1024 * 1024;
export const themeKey = (name: string) => name.trim().normalize('NFC').toLowerCase();

export function validateThemeArchive(value: unknown): asserts value is ThemeArchive {
  const item = value as ThemeArchive;
  if (
    !item ||
    item.format !== 'commonui.theme-library' ||
    item.version !== 1 ||
    !Array.isArray(item.themes) ||
    Object.keys(item).some((k) => !['format', 'version', 'themes', 'draft'].includes(k))
  )
    throw Error('Expected a v1 theme library');
  if (item.draft !== null) validateTheme(item.draft);
  const names = new Set<string>();
  for (const theme of item.themes) {
    validateTheme(theme);
    const id = themeKey(theme.name);
    if (names.has(id)) throw Error('Duplicate name: ' + theme.name);
    names.add(id);
  }
}
function limit(source: string) {
  if (source.length > maxArchiveBytes || new TextEncoder().encode(source).length > maxArchiveBytes)
    throw Error('Library exceeds 16 MiB');
}
export function parseThemeArchive(source: string): ThemeArchive {
  limit(source);
  let value: unknown;
  try {
    value = JSON.parse(source.replace(/^\uFEFF/, ''));
  } catch {
    throw Error('Invalid JSON');
  }
  validateThemeArchive(value);
  return value;
}
export function serializeThemeArchive(themes: Theme[], draft: Theme | null = null) {
  const archive = { format: 'commonui.theme-library', version: 1, themes, draft };
  validateThemeArchive(archive);
  const json = JSON.stringify(archive, null, 2) + '\n';
  limit(json);
  return json;
}
