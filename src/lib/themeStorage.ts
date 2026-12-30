import { parseTheme, serializeTheme, type Theme } from './theme.js';

// Store each snapshot separately so one bad entry cannot invalidate its neighbours.
export function createThemeStorage(storage: Storage, namespace = 'commonui.v1') {
  const draft = namespace + '.draft';
  const prefix = namespace + '.theme.';
  const key = (name: string) => prefix + name.trim().normalize('NFC').toLowerCase();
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
    remove(name: string) {
      storage.removeItem(key(name));
    },
  };
}
