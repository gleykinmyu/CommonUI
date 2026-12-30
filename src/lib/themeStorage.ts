import { parseTheme, serializeTheme, validateTheme, type Theme } from './theme.js';

import { themeKey, validateThemeArchive, type ThemeArchive } from './themeArchive.js';
import { createBrowserAdapter, createSettings, migrateSettings } from './settings.js';
import type { SettingsView, SettingsAdapter } from './settingsTypes.js';
type Options = { replace?: boolean; restoreDraft?: boolean };
const draft = 'draft';
const prefix = 'theme.';
const key = (name: string) => prefix + themeKey(name);
export function prepareThemeStorage(view: SettingsView, phase: 'read' | 'write' = 'write') {
  // A known legacy schema can be read and backed up even at the storage quota.
  if (phase === 'read') {
    const version = view.get('themeSchema');
    if (version === undefined || version === 0 || version === 1) return;
    throw Error('Unsupported settings version: themeSchema');
  }
  migrateSettings(view, 'themeSchema', [
    (v) => {
      // Unversioned libraries already used draft and theme.*. Keep canonical records byte-for-byte.
      for (const id of v.keys(prefix)) {
        const target = key(id.slice(prefix.length));
        if (target === id) continue;
        const raw = v.raw(id);
        if (raw === null) continue;
        let theme: Theme;
        try {
          theme = parseTheme(raw);
        } catch {
          continue;
        }
        if (key(theme.name) !== target || v.raw(target) !== null) continue;
        v.set(target, theme);
        v.remove(id);
      }
    },
  ]);
}
function operations(view: SettingsView) {
  prepareThemeStorage(view, 'read');
  function write(id: string, theme: Theme) {
    validateTheme(theme);
    view.set(id, theme);
  }
  return {
    readDraft() {
      const value = view.raw(draft);
      return value === null ? null : parseTheme(value);
    },
    writeDraft(theme: Theme) {
      prepareThemeStorage(view);
      write(draft, theme);
    },
    list() {
      const themes: Theme[] = [];
      let skipped = 0;
      const legacy = view.get('themeSchema') !== 1;
      const seen = new Set<string>();
      for (const id of view.keys(prefix)) {
        const raw = view.raw(id);
        if (raw === null) continue;
        try {
          const theme = parseTheme(raw);
          const target = key(theme.name);
          if (
            id !== target &&
            (!legacy ||
              key(id.slice(prefix.length)) !== target ||
              view.raw(target) !== null ||
              seen.has(target))
          )
            throw Error('Name mismatch');
          seen.add(target);
          themes.push(theme);
        } catch {
          skipped++;
        }
      }
      return { themes: themes.sort((a, b) => a.name.localeCompare(b.name)), skipped };
    },
    save(theme: Theme, replace = false) {
      prepareThemeStorage(view);
      const id = key(theme.name);
      if (!replace && view.raw(id) !== null) return false;
      write(id, theme);
      return true;
    },
    importArchive(archive: ThemeArchive, { replace = false, restoreDraft = false }: Options = {}) {
      validateThemeArchive(archive);
      prepareThemeStorage(view);
      let skipped = 0;
      for (const item of archive.themes) {
        if (!replace && view.raw(key(item.name)) !== null) {
          skipped++;
          continue;
        }
        write(key(item.name), item);
      }
      if (restoreDraft && archive.draft) write(draft, archive.draft);
      return { imported: archive.themes.length - skipped, skipped };
    },
    remove(name: string) {
      prepareThemeStorage(view);
      view.remove(key(name));
    },
  };
}
type Operations = ReturnType<typeof operations>;
export function createThemeStorage(
  storage: Storage | ReturnType<typeof createBrowserAdapter>,
  namespace = 'commonui.v1',
): Operations {
  const adapter =
    typeof storage.run === 'function'
      ? storage
      : createBrowserAdapter(storage as Storage, namespace);
  function run<T>(action: (ops: Operations) => T): T {
    return adapter.run((v: SettingsView) => action(operations(v)));
  }
  return {
    readDraft: () => run((o) => o.readDraft()),
    writeDraft: (t) => run((o) => o.writeDraft(t)),
    list: () => run((o) => o.list()),
    save: (t, r) => run((o) => o.save(t, r)),
    importArchive: (a, opts) => run((o) => o.importArchive(a, opts)),
    remove: (name) => run((o) => o.remove(name)),
  };
}
export function createThemeLibrary(adapter: SettingsAdapter) {
  const settings = createSettings(adapter);
  function run<T>(action: (ops: Operations) => T) {
    return settings.transaction((v) => action(operations(v)));
  }
  return {
    readDraft: () => run((o) => o.readDraft()),
    writeDraft: async (t: Theme) => {
      const copy = parseTheme(serializeTheme(t));
      return run((o) => o.writeDraft(copy));
    },
    list: () => run((o) => o.list()),
    save: async (t: Theme, r = false) => {
      const copy = parseTheme(serializeTheme(t));
      return run((o) => o.save(copy, r));
    },
    importArchive: async (a: ThemeArchive, opts: Options = {}) => {
      const copy = JSON.parse(JSON.stringify(a));
      const options = { ...opts };
      return run((o) => o.importArchive(copy, options));
    },
    remove: (name: string) => run((o) => o.remove(name)),
  };
}
