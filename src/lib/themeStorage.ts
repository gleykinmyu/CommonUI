import { parseTheme, serializeTheme, type Theme } from './theme.js';

import { themeKey, validateThemeArchive, type ThemeArchive } from './themeArchive.js';
// Store each snapshot separately so one bad entry cannot invalidate its neighbours.
export function createThemeStorage(storage: Storage, namespace = 'commonui.v1') {
  const draft = namespace + '.draft';
  const prefix = namespace + '.theme.';
  const key = (name: string) => prefix + themeKey(name);
  return {
    readDraft() {
      const raw = storage.getItem(draft);
      return raw === null ? null : parseTheme(raw);
    },
    writeDraft(theme: Theme) {
      storage.setItem(draft, serializeTheme(theme));
    },
    list() {
      const themes: Theme[] = [];
      let skipped = 0;
      for (let i = 0; i < storage.length; i++) {
        const id = storage.key(i);
        if (!id?.startsWith(prefix)) continue;
        const raw = storage.getItem(id);
        if (raw === null) continue;
        try {
          const theme = parseTheme(raw);
          if (id !== key(theme.name)) throw Error('Name mismatch');
          themes.push(theme);
        } catch {
          skipped++;
        }
      }
      return { themes: themes.sort((a, b) => a.name.localeCompare(b.name)), skipped };
    },
    save(theme: Theme, replace = false) {
      const json = serializeTheme(theme);
      const id = key(theme.name);
      if (!replace && storage.getItem(id) !== null) return false;
      storage.setItem(id, json);
      return true;
    },
    importArchive(archive: ThemeArchive, { replace = false, restoreDraft = false } = {}) {
      validateThemeArchive(archive);
      const changes: { id: string; before: string | null; after: string }[] = [];
      let skipped = 0;
      for (const item of archive.themes) {
        const id = key(item.name);
        const before = storage.getItem(id);
        if (before !== null && !replace) {
          skipped++;
          continue;
        }
        changes.push({ id, before, after: serializeTheme(item) });
      }
      const imported = changes.length;
      if (restoreDraft && archive.draft)
        changes.push({
          id: draft,
          before: storage.getItem(draft),
          after: serializeTheme(archive.draft),
        });
      // Free space first when replacing entries near the storage quota.
      changes.sort(
        (a, b) =>
          a.after.length - (a.before?.length ?? 0) - (b.after.length - (b.before?.length ?? 0)),
      );
      let done = 0;
      try {
        for (const change of changes) {
          storage.setItem(change.id, change.after);
          done++;
        }
      } catch (error) {
        let incomplete = false;
        for (let i = done - 1; i >= 0; i--) {
          const { id, before } = changes[i];
          try {
            if (before === null) storage.removeItem(id);
            else storage.setItem(id, before);
          } catch {
            incomplete = true;
          }
        }
        if (incomplete) throw Error('Rollback incomplete. Check local storage.');
        throw error;
      }
      return { imported, skipped };
    },
    remove(name: string) {
      storage.removeItem(key(name));
    },
  };
}
